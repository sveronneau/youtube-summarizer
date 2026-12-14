"""Local video audio transcription and visual frame extraction service."""

import base64
import io
import logging
import os
import tempfile
import threading
import time
from typing import Any, Dict, List, Optional
import wave

import httpx

from app.llm_service import _lemonade_api_base, _lemonade_headers

logger = logging.getLogger(__name__)

# Cache model instance to avoid re-loading weights on every request
_whisper_model = None
_model_lock = threading.Lock()
_pyav_patched = False

# Bound simultaneous heavy CPU/media jobs when serving multiple LAN clients
_MAX_CONCURRENT_JOBS = max(1, int(os.getenv("MAX_CONCURRENT_TRANSCRIPTIONS", "2")))
_transcription_semaphore = threading.BoundedSemaphore(_MAX_CONCURRENT_JOBS)


def _ensure_pyav_compat() -> None:
    """
    Shim av.open for PyAV >= 17 compatibility where 'metadata_errors' was removed,
    which faster-whisper 1.2.1 still passes inside decode_audio().
    """
    global _pyav_patched
    if _pyav_patched:
        return
    try:
        import av

        orig_open = av.open

        def _compat_open(*args: Any, **kwargs: Any) -> Any:
            try:
                return orig_open(*args, **kwargs)
            except TypeError:
                kwargs.pop("metadata_errors", None)
                return orig_open(*args, **kwargs)

        av.open = _compat_open
        _pyav_patched = True
    except Exception as exc:
        logger.debug("PyAV shim skipped: %s", exc)


class WhisperModelUnavailableError(RuntimeError):
    """Raised when the Faster-Whisper speech model is not cached locally and cannot be downloaded."""


def is_whisper_model_cached(model_size: Optional[str] = None) -> bool:
    """Return True if the requested Faster-Whisper model weights are already present on disk."""
    size = model_size or os.getenv("WHISPER_MODEL_SIZE", "base")
    if os.path.isdir(size):
        return True
    try:
        from faster_whisper.utils import download_model

        path = download_model(size, local_files_only=True)
        return bool(path and os.path.isdir(path))
    except Exception:
        return False


def has_audio_stream(file_path: str) -> bool:
    """Inspect container headers via PyAV to determine whether the media file contains an audio stream."""
    if not file_path or not os.path.exists(file_path):
        return False
    _ensure_pyav_compat()
    try:
        import av

        with av.open(file_path, mode="r") as container:
            return bool(container.streams.audio)
    except Exception:
        # Assume audio may be present if container probe fails so Whisper can still attempt decode
        return True


def get_whisper_model() -> Any:
    """
    Lazily initialize and cache the faster-whisper model in a thread-safe manner.
    Tries `local_files_only=True` first so cached offline setups never stall on captive-portal Wi-Fi,
    falling back to Hugging Face download only when weights are not yet cached.
    """
    global _whisper_model
    _ensure_pyav_compat()
    if _whisper_model is None:
        with _model_lock:
            if _whisper_model is None:
                model_size = os.getenv("WHISPER_MODEL_SIZE", "base")
                compute_type = os.getenv("WHISPER_COMPUTE_TYPE", "int8")
                cpu_threads = max(1, (os.cpu_count() or 4) // _MAX_CONCURRENT_JOBS)
                try:
                    from faster_whisper import WhisperModel
                except Exception as exc:
                    logger.error("faster-whisper import failed: %s", exc)
                    raise WhisperModelUnavailableError(
                        f"Faster-Whisper library is unavailable: {exc}"
                    ) from exc

                try:
                    _whisper_model = WhisperModel(
                        model_size,
                        device="cpu",
                        compute_type=compute_type,
                        cpu_threads=cpu_threads,
                        local_files_only=True,
                    )
                except Exception:
                    try:
                        _whisper_model = WhisperModel(
                            model_size,
                            device="cpu",
                            compute_type=compute_type,
                            cpu_threads=cpu_threads,
                            local_files_only=False,
                        )
                    except Exception as exc:
                        logger.error("Failed to load or download WhisperModel '%s': %s", model_size, exc)
                        raise WhisperModelUnavailableError(
                            f"Offline Speech Model Not Cached: Faster-Whisper model '{model_size}' is not "
                            "downloaded on this machine and there is no internet connection to fetch it. "
                            "Connect once or run `python run.py --warmup` before going offline."
                        ) from exc
    return _whisper_model


def _extract_segments(
    segments: Any, deduplicate_repeats: bool = False
) -> tuple[list[str], list[Dict[str, Any]]]:
    """Collect non-empty text lines and timestamped segment dicts from a Whisper generator."""
    text_parts: list[str] = []
    formatted_segments: list[Dict[str, Any]] = []
    repeat_count = 0
    last_norm = ""

    for segment in segments:
        start_sec = int(segment.start)
        minutes = start_sec // 60
        seconds = start_sec % 60
        timestamp = f"{minutes:02d}:{seconds:02d}"
        text = segment.text.strip()

        if text:
            norm = text.lower().strip(" .,!?♪♫")
            if deduplicate_repeats and norm == last_norm:
                repeat_count += 1
                if repeat_count >= 2:
                    continue
            else:
                repeat_count = 0
                last_norm = norm

            text_parts.append(text)
            formatted_segments.append(
                {"timestamp": timestamp, "seconds": start_sec, "text": text}
            )
    return text_parts, formatted_segments


_NON_ASR_TYPES = frozenset(
    {
        "llm",
        "vision",
        "embedding",
        "embeddings",
        "reranking",
        "tts",
        "image",
        "classification",
    }
)
_ASR_TYPES = frozenset({"transcription", "asr", "audio"})
_WHISPER_SIZE_RANK = (
    "large-v3-turbo",
    "v3-turbo",
    "large-v3",
    "large",
    "medium",
    "small",
    "base",
    "tiny",
)


def _asr_candidate_sort_key(item: Dict[str, str]) -> tuple[int, int, str]:
    """Rank loaded Lemonade ASR models so FLM NPU Whisper beats Turbo Whisper."""
    name_low = item["model_name"].lower()
    recipe_low = item["recipe"].lower()
    device_low = item["device"].lower()

    if name_low == "whisper-v3-turbo-flm" or (
        recipe_low == "flm" and ("npu" in device_low or "turbo" in name_low)
    ):
        tier = 0
    elif name_low == "whisper-large-v3-turbo":
        tier = 1
    elif recipe_low == "flm" or "npu" in device_low:
        tier = 2
    elif "whisper" in name_low or recipe_low == "whispercpp":
        tier = 3
    else:
        tier = 4

    size_rank = len(_WHISPER_SIZE_RANK)
    for idx, tok in enumerate(_WHISPER_SIZE_RANK):
        if tok in name_low:
            size_rank = idx
            break

    return (tier, size_rank, name_low)


def detect_loaded_lemonade_asr_model() -> Optional[Dict[str, str]]:
    """
    Query Lemonade Server `/api/v1/health` and pick the best currently loaded
    ASR/transcription model, preferring `whisper-v3-turbo-FLM` (NPU) first,
    then `Whisper-Large-v3-Turbo`. Returns None if disabled or none loaded.
    """
    if os.getenv("LEMONADE_ASR_ENABLED", "1").strip().lower() in (
        "0",
        "false",
        "no",
        "off",
    ):
        return None

    url = f"{_lemonade_api_base()}/health"
    headers = _lemonade_headers()
    try:
        with httpx.Client(timeout=2.0) as client:
            res = client.get(url, headers=headers)
        if res.status_code != 200:
            return None
        data = res.json()
    except Exception as exc:
        logger.debug("Lemonade ASR health probe skipped: %s", exc)
        return None

    raw_loaded = data.get("all_models_loaded")
    if not isinstance(raw_loaded, list) or len(raw_loaded) == 0:
        fallback_name = str(data.get("model_loaded") or "").strip()
        raw_loaded = (
            [{"model_name": fallback_name, "type": "transcription"}]
            if fallback_name and "whisper" in fallback_name.lower()
            else []
        )

    candidates: List[Dict[str, str]] = []
    for entry in raw_loaded:
        if not isinstance(entry, dict):
            continue
        name = str(
            entry.get("model_name") or entry.get("id") or entry.get("name") or ""
        ).strip()
        if not name:
            continue
        model_type = str(entry.get("type") or "").strip().lower()
        if model_type in _NON_ASR_TYPES:
            continue
        if model_type in _ASR_TYPES or (not model_type and "whisper" in name.lower()):
            candidates.append(
                {
                    "model_name": name,
                    "recipe": str(entry.get("recipe") or "").strip(),
                    "device": str(entry.get("device") or "").strip(),
                }
            )

    if not candidates:
        return None
    candidates.sort(key=_asr_candidate_sort_key)
    return candidates[0]


def _extract_wav_16k_mono(file_path: str, wav_path: str) -> bool:
    """Decode and resample an audio stream via PyAV to a 16 kHz mono 16-bit PCM WAV file."""
    _ensure_pyav_compat()
    bytes_written = 0
    try:
        import av

        with av.open(file_path, mode="r") as container:
            if not container.streams.audio:
                return False
            audio_stream = container.streams.audio[0]
            resampler = av.AudioResampler(format="s16", layout="mono", rate=16000)

            with wave.open(wav_path, "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(2)
                wf.setframerate(16000)

                for frame in container.decode(audio_stream):
                    for out_frame in resampler.resample(frame):
                        pcm = bytes(out_frame.planes[0])[: out_frame.samples * 2]
                        if pcm:
                            wf.writeframes(pcm)
                            bytes_written += len(pcm)

                for out_frame in resampler.resample(None):
                    pcm = bytes(out_frame.planes[0])[: out_frame.samples * 2]
                    if pcm:
                        wf.writeframes(pcm)
                        bytes_written += len(pcm)
        return bytes_written > 0
    except Exception as exc:
        logger.warning("Could not extract 16 kHz mono WAV from %s: %s", file_path, exc)
        return False


def _format_lemonade_asr_result(
    payload: Any,
    asr_info: Dict[str, str],
    song_mode: bool,
) -> Optional[Dict[str, Any]]:
    """Normalize a Lemonade `/audio/transcriptions` response into the shared transcript dict."""
    if isinstance(payload, str):
        raw_text = payload.strip()
        raw_segments: List[Dict[str, Any]] = []
        lang_code = "en"
        duration = 0
    elif isinstance(payload, dict):
        raw_text = str(payload.get("text") or "").strip()
        raw_segments = (
            payload.get("segments")
            if isinstance(payload.get("segments"), list)
            else []
        )
        lang_code = str(payload.get("language") or "en").strip() or "en"
        duration = payload.get("duration") or 0
    else:
        return None

    text_parts: List[str] = []
    formatted_segments: List[Dict[str, Any]] = []

    for seg in raw_segments:
        if not isinstance(seg, dict):
            continue
        seg_text = str(seg.get("text") or "").strip()
        if not seg_text:
            continue
        start_sec = max(0, int(float(seg.get("start") or 0)))
        timestamp = f"{start_sec // 60:02d}:{start_sec % 60:02d}"
        text_parts.append(seg_text)
        formatted_segments.append(
            {"timestamp": timestamp, "seconds": start_sec, "text": seg_text}
        )

    if not text_parts and raw_text:
        for line in raw_text.splitlines():
            clean = line.strip()
            if clean:
                text_parts.append(clean)
                formatted_segments.append(
                    {"timestamp": "00:00", "seconds": 0, "text": clean}
                )

    full_text = "\n".join(text_parts).strip()
    if not full_text:
        return None

    model_name = asr_info["model_name"]
    recipe_low = asr_info.get("recipe", "").lower()
    device_low = asr_info.get("device", "").lower()
    is_npu = recipe_low == "flm" or "npu" in device_low

    badge_parts = [model_name]
    if is_npu:
        badge_parts.append("NPU")
    if song_mode:
        badge_parts.append("🎵 Song")
    lang_name = f"{lang_code.upper()} (🍋 {' · '.join(badge_parts)})"

    return {
        "success": True,
        "reason": "ok",
        "has_audio_stream": True,
        "transcript_text": full_text,
        "formatted_segments": formatted_segments,
        "language_code": lang_code,
        "language_name": lang_name,
        "duration": duration,
        "segment_count": len(formatted_segments),
        "pass_used": 1,
        "backend": "lemonade",
        "asr_model": model_name,
    }


def _transcribe_with_lemonade_asr(
    file_path: str,
    asr_info: Dict[str, str],
    song_mode: bool = False,
) -> Optional[Dict[str, Any]]:
    """Extract 16 kHz mono WAV and transcribe via Lemonade Server `/api/v1/audio/transcriptions`."""
    model_name = asr_info["model_name"]
    t0 = time.monotonic()
    url = f"{_lemonade_api_base()}/audio/transcriptions"
    headers = _lemonade_headers()

    try:
        with tempfile.TemporaryDirectory(prefix="lemonade_asr_") as tmp_dir:
            wav_path = os.path.join(tmp_dir, "audio.wav")
            if not _extract_wav_16k_mono(file_path, wav_path):
                return None

            res: Optional[httpx.Response] = None
            with httpx.Client(timeout=180.0) as client:
                for fmt in ("verbose_json", "json"):
                    with open(wav_path, "rb") as audio_fh:
                        res = client.post(
                            url,
                            headers=headers,
                            data={"model": model_name, "response_format": fmt},
                            files={"file": ("audio.wav", audio_fh, "audio/wav")},
                        )
                    if res.status_code not in (400, 422):
                        break

            if res is None or res.status_code != 200:
                status = res.status_code if res is not None else "none"
                logger.warning(
                    "Lemonade ASR '%s' returned HTTP %s; falling back to faster-whisper.",
                    model_name,
                    status,
                )
                return None

            try:
                parsed: Any = res.json()
            except ValueError:
                parsed = res.text

            result = _format_lemonade_asr_result(parsed, asr_info, song_mode)
            if not result:
                logger.info(
                    "Lemonade ASR '%s' returned empty text; falling back to faster-whisper.",
                    model_name,
                )
                return None

            elapsed = time.monotonic() - t0
            logger.info(
                "Transcribed %s via Lemonade ASR '%s' (%s/%s) in %.2fs (%d segments).",
                os.path.basename(file_path),
                model_name,
                asr_info.get("recipe") or "auto",
                asr_info.get("device") or "auto",
                elapsed,
                result["segment_count"],
            )
            return result
    except Exception as exc:
        logger.warning(
            "Lemonade ASR '%s' failed (%s); falling back to faster-whisper.",
            model_name,
            exc,
        )
        return None


def transcribe_local_video(
    file_path: str, song_mode: bool = False
) -> Dict[str, Any]:
    """
    Transcribe a local video or audio file. Prefers an already-loaded Lemonade
    Server ASR model (`whisper-v3-turbo-FLM` on NPU, then `Whisper-Large-v3-Turbo`),
    and falls back seamlessly to local `faster-whisper` when none is loaded or on error.
    When song_mode=True, uses music-tuned vocal detection (low VAD threshold=0.25,
    chorus anti-repetition penalty, no_repeat_ngram_size=3) and falls back to
    unfiltered audio if needed.
    """
    if not os.path.exists(file_path):
        return {
            "success": False,
            "reason": "file_missing",
            "error": "Uploaded media file not found.",
        }

    if not has_audio_stream(file_path):
        return {
            "success": False,
            "reason": "no_audio_stream",
            "has_audio_stream": False,
            "error": "Media file contains no audio stream.",
        }

    with _transcription_semaphore:
        lemonade_asr = detect_loaded_lemonade_asr_model()
        if lemonade_asr is not None:
            lemonade_res = _transcribe_with_lemonade_asr(
                file_path, lemonade_asr, song_mode=song_mode
            )
            if lemonade_res is not None:
                return lemonade_res

        try:
            model = get_whisper_model()

            if song_mode:
                segments_song, info = model.transcribe(
                    file_path,
                    beam_size=5,
                    vad_filter=True,
                    vad_parameters={
                        "threshold": 0.25,
                        "min_silence_duration_ms": 1500,
                        "speech_pad_ms": 400,
                    },
                    condition_on_previous_text=False,
                    repetition_penalty=1.15,
                    no_repeat_ngram_size=3,
                )
                text_parts, formatted_segments = _extract_segments(
                    segments_song, deduplicate_repeats=True
                )
                pass_used = 2

                if len(formatted_segments) < 3:
                    segments_unfiltered, info = model.transcribe(
                        file_path,
                        beam_size=5,
                        vad_filter=False,
                        condition_on_previous_text=False,
                        repetition_penalty=1.2,
                        no_repeat_ngram_size=3,
                    )
                    text_parts, formatted_segments = _extract_segments(
                        segments_unfiltered, deduplicate_repeats=True
                    )
            else:
                segments_p1, info = model.transcribe(
                    file_path,
                    beam_size=5,
                    vad_filter=True,
                    vad_parameters={"min_silence_duration_ms": 500},
                )
                text_parts, formatted_segments = _extract_segments(segments_p1)
                pass_used = 1

            full_text = "\n".join(text_parts)

            if not full_text.strip():
                return {
                    "success": False,
                    "reason": "no_speech",
                    "has_audio_stream": True,
                    "error": "No spoken speech or sung lyrics could be transcribed from the audio.",
                }

            lang_code = getattr(info, "language", "en")
            lang_name = getattr(info, "language", "English").upper()
            if pass_used == 2:
                lang_name = f"{lang_name} (🎵 2nd-Pass Lyrics)"

            return {
                "success": True,
                "reason": "ok",
                "has_audio_stream": True,
                "transcript_text": full_text,
                "formatted_segments": formatted_segments,
                "language_code": lang_code,
                "language_name": lang_name,
                "duration": getattr(info, "duration", 0),
                "segment_count": len(formatted_segments),
                "pass_used": pass_used,
            }

        except WhisperModelUnavailableError as exc:
            logger.error("Whisper model unavailable while transcribing %s: %s", file_path, exc)
            return {
                "success": False,
                "reason": "whisper_unavailable",
                "has_audio_stream": True,
                "error": str(exc),
            }
        except Exception as exc:
            logger.warning("Local audio transcription failed for %s: %s", file_path, exc)
            return {
                "success": False,
                "reason": "transcription_error",
                "has_audio_stream": True,
                "error": f"Transcription error: {str(exc)}",
            }


def _encode_pil_to_jpeg_b64(img: Any) -> str:
    """Downscale a PIL image immediately to 768x768 max and encode as base64 JPEG."""
    rgb_img = img.convert("RGB")
    rgb_img.thumbnail((768, 768))
    buf = io.BytesIO()
    rgb_img.save(buf, format="JPEG", quality=80)
    return base64.b64encode(buf.getvalue()).decode("ascii")


def extract_video_frames_base64(
    file_path: str, max_frames: int = 8
) -> List[str]:
    """
    Extract up to `max_frames` evenly spaced keyframes across the full duration of a
    local video file as base64-encoded JPEGs with minimal RAM footprint.
    """
    if not file_path or not os.path.exists(file_path) or max_frames <= 0:
        return []

    _ensure_pyav_compat()
    frames_b64: List[str] = []

    with _transcription_semaphore:
        try:
            import av

            with av.open(file_path, mode="r") as container:
                if not container.streams.video:
                    return []

                video_stream = container.streams.video[0]
                duration_us = container.duration  # in av.time_base (microseconds)

                # Strategy 1: Seek evenly across full video duration for >3s videos (low RAM, 100% coverage)
                if duration_us and duration_us > 3_000_000 and max_frames > 1:
                    seen_pts: set[int] = set()
                    for i in range(max_frames):
                        frac = 0.05 + 0.90 * (i / (max_frames - 1))
                        target_us = int(duration_us * frac)
                        try:
                            container.seek(target_us, backward=True, any_frame=False)
                            for frame in container.decode(video_stream):
                                pts = frame.pts if frame.pts is not None else i
                                if pts not in seen_pts:
                                    seen_pts.add(pts)
                                    frames_b64.append(
                                        _encode_pil_to_jpeg_b64(frame.to_image())
                                    )
                                break
                        except Exception:
                            continue

                    if frames_b64:
                        return frames_b64

                # Strategy 2: Short clips or unseekable streams — downscale immediately per frame
                container.seek(0)
                video_stream.codec_context.skip_frame = "NONKEY"
                encoded_candidates: List[str] = []
                for frame in container.decode(video_stream):
                    encoded_candidates.append(_encode_pil_to_jpeg_b64(frame.to_image()))
                    if len(encoded_candidates) >= max_frames * 4:
                        break

                if not encoded_candidates:
                    container.seek(0)
                    video_stream.codec_context.skip_frame = "DEFAULT"
                    for idx, frame in enumerate(container.decode(video_stream)):
                        if idx % 10 == 0:
                            encoded_candidates.append(
                                _encode_pil_to_jpeg_b64(frame.to_image())
                            )
                        if len(encoded_candidates) >= max_frames * 3:
                            break

                if not encoded_candidates:
                    return []

                total = len(encoded_candidates)
                if total <= max_frames:
                    return encoded_candidates

                indices = [
                    int(round(i * (total - 1) / (max_frames - 1)))
                    for i in range(max_frames)
                ]
                frames_b64 = [encoded_candidates[idx] for idx in indices]
        except Exception as exc:
            logger.warning("Could not extract video frames from %s: %s", file_path, exc)

    return frames_b64
