"""Unit tests for YouTube URL parsing, model resolution, context budgeting, and frame extraction."""

import asyncio
import math
import os
import struct
import tempfile
from unittest.mock import patch
import wave

import av
from PIL import Image

from app.llm_service import (
    _build_interactions_input,
    _build_summary_prompt,
    _canonical_gemini4_model,
    _fit_transcript_to_budget,
    _format_gemini_error,
    _is_gemini4_reasoning_model,
    _is_gemini_reasoning_model,
    _is_lemonade_model,
    _normalize_thinking_level,
    _strip_lemonade_prefix,
    get_lemonade_models,
    resolve_model_name,
)
from app.transcription_service import (
    _extract_wav_16k_mono,
    detect_loaded_lemonade_asr_model,
    extract_video_frames_base64,
    has_audio_stream,
    transcribe_local_video,
)
from app.youtube_service import (
    _has_meaningful_lyrics,
    close_youtube_client,
    extract_video_id,
    get_video_metadata,
    get_video_transcript,
)


def test_extract_video_id() -> None:
    """Verify strict 11-char video ID extraction and rejection of non-video/non-YouTube URLs."""
    valid_urls = [
        ("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"),
        ("https://music.youtube.com/watch?v=pjd86X7Zx2s&feature=share", "pjd86X7Zx2s"),
        ("https://youtu.be/dQw4w9WgXcQ?t=42", "dQw4w9WgXcQ"),
        ("youtu.be/dQw4w9WgXcQ", "dQw4w9WgXcQ"),
        ("https://www.youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"),
        ("https://www.youtube.com/embed/dQw4w9WgXcQ", "dQw4w9WgXcQ"),
        ("https://www.youtube.com/live/dQw4w9WgXcQ", "dQw4w9WgXcQ"),
    ]
    for url, expected in valid_urls:
        vid = extract_video_id(url)
        assert vid == expected, f"Failed for {url}: expected {expected}, got {vid}"

    invalid_urls = [
        "",
        "https://example.com/dQw4w9WgXcQ",
        "https://www.youtube.com/channel/UC_x5XG1OV2P6uZZ5FSM9Ttw",
        "https://www.youtube.com/@GoogleDevelopers",
        "https://www.youtube.com/playlist?list=PL12345678901",
        "https://www.youtube.com/watch?v=too_short",
        "https://www.youtube.com/watch?v=way_too_long_video_id_123",
    ]
    for bad_url in invalid_urls:
        assert extract_video_id(bad_url) is None, f"Expected None for {bad_url}"

    print("✅ Strict Video ID extraction tests passed.")


def test_model_resolution() -> None:
    """Verify model alias resolution for local Lemonade Server and remote Gemini models."""
    assert resolve_model_name("") == "lemonade:Gemma-4-E4B-it-GGUF"
    assert resolve_model_name("gemma4") == "lemonade:Gemma-4-E4B-it-GGUF"
    assert resolve_model_name("gemma") == "lemonade:Gemma-4-E4B-it-GGUF"
    assert resolve_model_name("local") == "lemonade:Gemma-4-E4B-it-GGUF"
    assert resolve_model_name("lemonade") == "lemonade:Gemma-4-E4B-it-GGUF"
    assert resolve_model_name("lemonade-gemma4") == "lemonade:Gemma-4-E4B-it-GGUF"
    assert resolve_model_name("lemonade:Gemma-4-26B-A4B-it-GGUF") == "lemonade:Gemma-4-26B-A4B-it-GGUF"
    assert resolve_model_name("lemonade:user.Gemma-4-E4B-IT") == "lemonade:user.Gemma-4-E4B-IT"
    assert _is_lemonade_model("lemonade")
    assert _is_lemonade_model("lemonade:Gemma-4-E4B-it-GGUF")
    assert not _is_lemonade_model("gemini-4-neon")
    assert _strip_lemonade_prefix("lemonade:Gemma-4-E4B-it-GGUF") == "Gemma-4-E4B-it-GGUF"
    assert _strip_lemonade_prefix("user.Gemma-4-E4B-IT") == "user.Gemma-4-E4B-IT"
    assert resolve_model_name("flash") == "gemini-3.8-flash"
    assert resolve_model_name("hydrogen") == "gemini-4-hydrogen"
    assert resolve_model_name("gemini-hydrogen") == "gemini-4-hydrogen"
    assert resolve_model_name("neon") == "gemini-4-neon"
    assert resolve_model_name("neo") == "gemini-4-neon"
    assert resolve_model_name("gemini-neon") == "gemini-4-neon"
    assert resolve_model_name("gemini-4-neon") == "gemini-4-neon"
    assert resolve_model_name("argon") == "gemini-4-argon"
    assert resolve_model_name("pro") == "gemini-4-argon"
    assert resolve_model_name("carbon") == "gemini-4-carbon"
    assert resolve_model_name("gemini-carbon") == "gemini-4-carbon"
    assert resolve_model_name("gemini-3.8-flash") == "gemini-3.8-flash"
    assert resolve_model_name("gemini-4-hydrogen") == "gemini-4-hydrogen"
    assert resolve_model_name("gemini-4-argon") == "gemini-4-argon"
    assert resolve_model_name("gemini-4-carbon") == "gemini-4-carbon"
    assert _is_gemini4_reasoning_model("gemini-4-hydrogen")
    assert _is_gemini4_reasoning_model("gemini-4-neon")
    assert _is_gemini4_reasoning_model("gemini-4-argon")
    assert _is_gemini4_reasoning_model("gemini-4-carbon")
    assert not _is_gemini4_reasoning_model("gemini-3.8-flash")
    assert _is_gemini_reasoning_model("gemini-3.8-flash")
    assert _is_gemini_reasoning_model("gemini-4-hydrogen")
    assert _is_gemini_reasoning_model("gemini-4-neon")
    assert _is_gemini_reasoning_model("gemini-4-argon")
    assert _is_gemini_reasoning_model("gemini-4-carbon")
    assert _canonical_gemini4_model("gemini-3.8-flash") == "gemini-3.8-flash"
    assert _canonical_gemini4_model("gemini-4-hydrogen") == "gemini-4-hydrogen"
    assert _canonical_gemini4_model("gemini-4-neon") == "gemini-4-neon"
    assert _canonical_gemini4_model("gemini-4-argon") == "gemini-4-argon"
    assert _canonical_gemini4_model("gemini-4-carbon") == "gemini-4-carbon"
    assert _normalize_thinking_level("gemini-4-hydrogen", "xhigh") == "xhigh"
    assert _normalize_thinking_level("gemini-4-neon", "xhigh") == "xhigh"
    assert _normalize_thinking_level("gemini-4-argon", "xhigh") == "high"
    assert _normalize_thinking_level("gemini-4-hydrogen", "") == "medium"
    assert _normalize_thinking_level("gemini-4-neon", "") == "medium"
    assert _normalize_thinking_level("gemini-4-argon", "") == "medium"
    assert _normalize_thinking_level("gemini-4-carbon", "") == "medium"
    assert _normalize_thinking_level("gemini-3.8-flash", "medium") == "medium"
    mm_input = _build_interactions_input("Summarize frames", ["YWJj"])
    assert isinstance(mm_input, list) and mm_input[0]["type"] == "image"
    print("✅ Model resolution tests passed.")


def test_bilingual_prompt_english_first() -> None:
    """Verify bilingual prompt defaults to English first, then French."""
    prompt, _, _, _ = _build_summary_prompt(
        video_metadata={"title": "Demo", "author_name": "Google Developer Groups", "url": "https://youtu.be/dQw4w9WgXcQ"},
        transcript_text="Sample transcript content.",
        custom_context="",
        lang="bi",
        song_mode=False,
        video_frames=None,
    )
    assert "English first, then French" in prompt
    assert "## Executive Summary / Résumé Exécutif" in prompt
    print("✅ Bilingual English-first prompt tests passed.")


def test_context_budget_and_gemini_error_classification() -> None:
    """Verify long transcript fitting and HTTP 400 vs Auth classification."""
    long_text = "\n".join(f"Line {i}: conference content segment" for i in range(6000))
    fitted = _fit_transcript_to_budget(long_text, max_chars=4000)
    assert len(fitted) <= 4500
    assert "Line 0:" in fitted
    assert "Line 5999:" in fitted

    # Non-auth HTTP 400 must NOT claim the API key is invalid
    req_err = _format_gemini_error(
        "gemini-3.8-flash", "400 INVALID_ARGUMENT: Unsupported video URI", "AIzaSecretKey123"
    )
    assert "Request Error" in req_err["error"]
    assert "Authentication Error" not in req_err["error"]

    # Auth error must scrub leaked secret and classify as Authentication Error
    auth_err = _format_gemini_error(
        "gemini-3.8-flash", "400 API_KEY_INVALID for key AIzaSecretKey123", "AIzaSecretKey123"
    )
    assert "Authentication Error" in auth_err["error"]
    assert "AIzaSecretKey123" not in auth_err["error"]
    print("✅ Context budget & Gemini error classification tests passed.")


def test_song_lyrics_detection() -> None:
    """Verify detection of noise-only captions vs real song lyrics for 2nd-pass Song Mode."""
    assert not _has_meaningful_lyrics("")
    assert not _has_meaningful_lyrics("[Music]\n[Musique]\n♪ ♫\n[Applause]")
    assert _has_meaningful_lyrics(
        "We're no strangers to love, you know the rules and so do I. "
        "A full commitment's what I'm thinking of, you wouldn't get this from any other guy."
    )
    print("✅ Song Mode lyrics detection tests passed.")


def test_visual_video_frame_extraction() -> None:
    """Verify keyframe extraction from both short (<3s) and longer (>4s seekable) MP4 videos."""
    with tempfile.TemporaryDirectory() as tmp_dir:
        for name, total_frames in (("short_demo.mp4", 10), ("seekable_demo.mp4", 30)):
            video_path = os.path.join(tmp_dir, name)
            container = av.open(video_path, mode="w")
            stream = container.add_stream("mpeg4", rate=5)
            stream.width = 320
            stream.height = 240
            stream.pix_fmt = "yuv420p"

            for i in range(total_frames):
                img = Image.new("RGB", (320, 240), color=((i * 15) % 255, 100, 180))
                frame = av.VideoFrame.from_image(img)
                for packet in stream.encode(frame):
                    container.mux(packet)
            for packet in stream.encode():
                container.mux(packet)
            container.close()

            assert has_audio_stream(video_path) is False
            no_audio_res = transcribe_local_video(video_path)
            assert no_audio_res["reason"] == "no_audio_stream"
            frames_b64 = extract_video_frames_base64(video_path, max_frames=4)
            assert 0 < len(frames_b64) <= 4, f"Unexpected frame count for {name}"

    print("✅ Visual video frame extraction tests (short & seekable) passed.")


async def test_loaded_only_model_discovery() -> None:
    """Verify Lemonade (/api/v1/health) returns only currently loaded LLM models."""

    class _FakeResp:
        def __init__(self, status_code: int, payload: dict) -> None:
            self.status_code = status_code
            self._payload = payload

        def json(self) -> dict:
            return self._payload

    class _FakeClient:
        def __init__(self, routes: dict) -> None:
            self.routes = routes
            self.last_headers: dict = {}

        async def get(self, url: str, headers: dict = None, **_kwargs) -> _FakeResp:
            self.last_headers = headers or {}
            for suffix, payload in self.routes.items():
                if url.endswith(suffix):
                    return _FakeResp(200, payload)
            return _FakeResp(404, {})

    lemonade_payload = {
        "status": "ok",
        "all_models_loaded": [
            {
                "model_name": "Gemma-4-E4B-it-GGUF",
                "type": "llm",
                "recipe": "llamacpp",
                "device": "gpu",
                "recipe_options": {"ctx_size": 32768},
            },
            {
                "model_name": "nomic-embed-text-v1.5",
                "type": "embedding",
                "recipe": "llamacpp",
                "device": "cpu",
            },
        ],
    }

    fake_client = _FakeClient({"/api/v1/health": lemonade_payload})
    with patch("app.llm_service.get_llm_http_client", return_value=fake_client):
        lem_res = await get_lemonade_models(api_key_override="lemonade-test-token")
        assert lem_res["success"] is True and lem_res["loaded_only"] is True
        assert lem_res["count"] == 1
        assert lem_res["models"][0]["name"] == "Gemma-4-E4B-it-GGUF"
        assert lem_res["models"][0]["recipe"] == "llamacpp"
        assert lem_res["models"][0]["device"] == "gpu"
        assert lem_res["models"][0]["context_length"] == 32768
        assert lem_res["models"][0]["loaded"] is True
        assert fake_client.last_headers.get("Authorization") == "Bearer lemonade-test-token"

        with patch.dict(os.environ, {"LEMONADE_API_KEY": "env-lemonade-token"}):
            lem_env_res = await get_lemonade_models()
            assert lem_env_res["success"] is True and lem_env_res["count"] == 1
            assert fake_client.last_headers.get("Authorization") == "Bearer env-lemonade-token"

    fallback_client = _FakeClient(
        {
            "/api/v1/health": {"status": "ok", "all_models_loaded": [], "model_loaded": "Gemma-4-E4B-it-GGUF"},
        }
    )
    with patch("app.llm_service.get_llm_http_client", return_value=fallback_client):
        lem_fb = await get_lemonade_models()
        assert lem_fb["success"] is True and lem_fb["count"] == 1
        assert lem_fb["models"][0]["name"] == "Gemma-4-E4B-it-GGUF"

    empty_client = _FakeClient(
        {"/api/v1/health": {"status": "ok", "all_models_loaded": []}}
    )
    with patch("app.llm_service.get_llm_http_client", return_value=empty_client):
        lem_empty = await get_lemonade_models()
        assert lem_empty["success"] is True and lem_empty["count"] == 0

    print("✅ Loaded-only model discovery tests (Lemonade /api/v1/health) passed.")


def test_lemonade_asr_autodetect_and_fallback() -> None:
    """Verify Lemonade ASR auto-detection (FLM NPU > Turbo > faster-whisper fallback)."""

    class _FakeResp:
        def __init__(self, status_code: int, payload: dict) -> None:
            self.status_code = status_code
            self._payload = payload
            self.text = str(payload)

        def json(self) -> dict:
            return self._payload

    def _run_with_client(fake_client_cls):
        with patch("app.transcription_service.httpx.Client", fake_client_cls):
            return detect_loaded_lemonade_asr_model()

    # 1a. Prefers whisper-v3-turbo-FLM (NPU) over Whisper-Large-v3-Turbo and ignores LLM
    class _BothAsrClient:
        def __init__(self, **_kwargs) -> None:
            pass

        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return False

        def get(self, _url: str, headers=None):
            return _FakeResp(
                200,
                {
                    "status": "ok",
                    "all_models_loaded": [
                        {"model_name": "Gemma-4-E4B-it-GGUF", "type": "llm", "recipe": "llamacpp", "device": "gpu"},
                        {"model_name": "Whisper-Large-v3-Turbo", "type": "transcription", "recipe": "whispercpp", "device": "gpu"},
                        {"model_name": "whisper-v3-turbo-FLM", "type": "transcription", "recipe": "flm", "device": "npu"},
                    ],
                },
            )

    picked = _run_with_client(_BothAsrClient)
    assert picked is not None and picked["model_name"] == "whisper-v3-turbo-FLM"

    # 1b. Picks Whisper-Large-v3-Turbo when FLM is absent
    class _TurboOnlyClient(_BothAsrClient):
        def get(self, _url: str, headers=None):
            return _FakeResp(
                200,
                {
                    "status": "ok",
                    "all_models_loaded": [
                        {"model_name": "Gemma-4-E4B-it-GGUF", "type": "llm", "recipe": "llamacpp", "device": "gpu"},
                        {"model_name": "Whisper-Large-v3-Turbo", "type": "transcription", "recipe": "whispercpp", "device": "gpu"},
                    ],
                },
            )

    picked_turbo = _run_with_client(_TurboOnlyClient)
    assert picked_turbo is not None and picked_turbo["model_name"] == "Whisper-Large-v3-Turbo"

    # 1c. Returns None when only LLMs (no ASR) are loaded
    class _NoAsrClient(_BothAsrClient):
        def get(self, _url: str, headers=None):
            return _FakeResp(
                200,
                {
                    "status": "ok",
                    "all_models_loaded": [
                        {"model_name": "Gemma-4-E4B-it-GGUF", "type": "llm", "recipe": "llamacpp", "device": "gpu"},
                    ],
                },
            )

    assert _run_with_client(_NoAsrClient) is None

    # 2. Real WAV extraction + Lemonade ASR verbose_json transcription (no Whisper load)
    with tempfile.TemporaryDirectory() as tmp_dir:
        src_wav = os.path.join(tmp_dir, "sample_44k.wav")
        out_wav = os.path.join(tmp_dir, "resampled_16k.wav")
        sample_rate = 44100
        num_samples = sample_rate // 2
        with wave.open(src_wav, "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(sample_rate)
            frames = bytearray()
            for i in range(num_samples):
                val = int(12000 * math.sin(2 * math.pi * 440 * i / sample_rate))
                frames.extend(struct.pack("<hh", val, val))
            wf.writeframes(bytes(frames))

        assert _extract_wav_16k_mono(src_wav, out_wav) is True
        with wave.open(out_wav, "rb") as rf:
            assert rf.getnchannels() == 1
            assert rf.getframerate() == 16000
            assert rf.getnframes() > 0

        posted = {}

        class _TranscribeSuccessClient(_BothAsrClient):
            def post(self, url: str, headers=None, data=None, files=None):
                posted["url"] = url
                posted["model"] = (data or {}).get("model")
                posted["wav_bytes"] = files["file"][1].read()
                return _FakeResp(
                    200,
                    {
                        "text": "Hello from NPU Whisper.",
                        "language": "en",
                        "duration": 0.5,
                        "segments": [{"start": 0.0, "end": 0.5, "text": "Hello from NPU Whisper."}],
                    },
                )

        def _fail_whisper():
            raise AssertionError("faster-whisper should not initialize when Lemonade ASR succeeds!")

        with (
            patch("app.transcription_service.httpx.Client", _TranscribeSuccessClient),
            patch("app.transcription_service.get_whisper_model", side_effect=_fail_whisper),
        ):
            res = transcribe_local_video(src_wav)
            assert res["success"] is True
            assert res["backend"] == "lemonade"
            assert res["asr_model"] == "whisper-v3-turbo-FLM"
            assert res["transcript_text"] == "Hello from NPU Whisper."
            assert "whisper-v3-turbo-FLM" in res["language_name"]
            assert posted["url"].endswith("/api/v1/audio/transcriptions")
            assert posted["model"] == "whisper-v3-turbo-FLM"
            assert posted["wav_bytes"].startswith(b"RIFF")

        # 3. Falls back cleanly to faster-whisper when Lemonade ASR returns HTTP 500
        class _TranscribeFailClient(_BothAsrClient):
            def post(self, url: str, headers=None, data=None, files=None):
                return _FakeResp(500, {"error": "backend failure"})

        class _FakeSegment:
            def __init__(self, start: float, text: str) -> None:
                self.start = start
                self.text = text

        class _FakeInfo:
            language = "en"
            duration = 1.0

        class _FakeWhisper:
            def transcribe(self, *_args, **_kwargs):
                return [_FakeSegment(0.0, "Fallback Whisper line.")], _FakeInfo()

        with (
            patch("app.transcription_service.httpx.Client", _TranscribeFailClient),
            patch("app.transcription_service.get_whisper_model", return_value=_FakeWhisper()),
        ):
            fb_res = transcribe_local_video(src_wav)
            assert fb_res["success"] is True
            assert fb_res["transcript_text"] == "Fallback Whisper line."

    print("✅ Lemonade ASR auto-detect & faster-whisper fallback tests passed.")


async def test_youtube_metadata_and_transcript() -> None:
    """Verify metadata structure and fallback transcript handling."""
    test_id = "dQw4w9WgXcQ"
    meta = await get_video_metadata(test_id)
    assert meta["video_id"] == test_id
    assert "title" in meta
    assert "thumbnail_url" in meta
    print("✅ Metadata fetch test passed:", meta["title"])

    transcript_res = get_video_transcript(test_id)
    print("Transcript test result success:", transcript_res.get("success"))
    await close_youtube_client()


if __name__ == "__main__":
    test_extract_video_id()
    test_model_resolution()
    test_bilingual_prompt_english_first()
    test_context_budget_and_gemini_error_classification()
    test_song_lyrics_detection()
    test_visual_video_frame_extraction()
    test_lemonade_asr_autodetect_and_fallback()
    asyncio.run(test_loaded_only_model_discovery())
    asyncio.run(test_youtube_metadata_and_transcript())
