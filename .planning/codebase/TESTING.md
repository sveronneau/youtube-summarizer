---
last_mapped_commit: 82f155208ea57fe2237bffe9a56db2569cc9c6fd
last_mapped_at: 2026-12-16
---
# Testing Patterns

**Analysis Date:** 2026-12-16

## Test Framework

**Runner:**
- Python standard library execution (`python -m tests.<module>`) — no `pytest` or third-party test runner is installed in `requirements.txt`.
- `tests/test_deck_sync.py` uses `unittest.TestCase` (`unittest.main(verbosity=2)`).
- `tests/test_backend.py`, `tests/test_api_endpoints.py`, and `tests/test_errors.py` are standalone executable modules driven by `if __name__ == "__main__":` and `asyncio.run(...)`.
- Config: None (no `pytest.ini`, `pyproject.toml`, or `tox.ini`).

**Assertion Library:**
- Built-in Python `assert` statements with descriptive failure messages (`tests/test_backend.py`, `tests/test_api_endpoints.py`, `tests/test_errors.py`).
- `unittest.TestCase` assertions (`self.assertEqual`, `self.assertIn`, `self.assertNotIn`, `self.assertGreater`, `self.assertIsNotNone`, `self.assertTrue`, `self.assertFalse`) in `tests/test_deck_sync.py`.

**Run Commands:**
```powershell
# Windows (PowerShell) — -X utf8 avoids console encoding errors on emoji output
.\.venv\Scripts\python.exe -X utf8 -m tests.test_backend
.\.venv\Scripts\python.exe -X utf8 -m tests.test_errors
.\.venv\Scripts\python.exe -X utf8 -m tests.test_api_endpoints
.\.venv\Scripts\python.exe -X utf8 -m tests.test_deck_sync
```

```bash
# macOS / Linux
.venv/bin/python -m tests.test_backend
.venv/bin/python -m tests.test_errors
.venv/bin/python -m tests.test_api_endpoints
.venv/bin/python -m tests.test_deck_sync
```

```powershell
# Rebuild and lint deck-site static output before running test_deck_sync
node deck-site/build.mjs
```

## Test File Organization

**Location:**
- Separate top-level `tests/` directory mirroring functional domains rather than 1:1 per-module files.

**Naming:**
- `test_<area>.py` under `tests/`.

**Structure:**
```
tests/
├── __init__.py               # Package docstring
├── test_backend.py            # Unit tests (URL parsing, model resolution, prompt/budget, ASR/frame extraction, live YouTube check)
├── test_errors.py            # LLM error handling (missing Gemini key, Lemonade 401/404 & unreachable host)
├── test_api_endpoints.py     # FastAPI route & NDJSON streaming integration tests via httpx.ASGITransport
└── test_deck_sync.py         # Stdlib unittest regression suite for DECK.md, README.md, and deck-site/
```

## Test Structure

**Suite Organization:**
- Unit and error scripts define `test_*` functions (sync or `async def`) invoked sequentially in `if __name__ == "__main__":` and print `✅ ... passed.` progress lines (`tests/test_backend.py`, `tests/test_errors.py`).
- API integration tests group scenario assertions inside a single `async def run_endpoint_tests() -> None:` using a shared `httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://testserver")` (`tests/test_api_endpoints.py`).
- Regression tests in `tests/test_deck_sync.py` inherit from `unittest.TestCase` and load shared artifacts once in `@classmethod def setUpClass(cls) -> None:`.

```python
# Actual pattern from tests/test_api_endpoints.py
async def run_endpoint_tests() -> None:
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
        res_index = await client.get("/")
        assert res_index.status_code == 200
        assert res_index.headers.get("X-Content-Type-Options") == "nosniff"
```

**Patterns:**
- Setup/Teardown: Use `tempfile.TemporaryDirectory()` context managers for generated audio/video fixtures (`tests/test_backend.py`) and explicitly close shared async HTTP clients (`await close_youtube_client()`, `await close_llm_client()`) at the end of async test runners.
- Assertion pattern: Assert both positive behavior (`"success" is True`, exact `model_used` string, expected NDJSON `stage` → `meta` → `chunk` → `done` sequence) and negative security/routing invariants (secrets scrubbed from error messages, Lemonade requests never routed to Gemini, retired routes return `404`).

## Mocking

**Framework:** `unittest.mock.patch` and `unittest.mock.patch.object` / `patch.dict` from the Python standard library.

**Patterns:**
- Define lightweight inline fake classes (`_FakeResp`, `_FakeClient`, `_FakeLemonadeClient`, `_FakeWhisper`) and async stub functions (`_fake_summary`, `_fake_stream_summary`, `_fail_if_gemini`) scoped inside the test function (`tests/test_backend.py`, `tests/test_errors.py`, `tests/test_api_endpoints.py`).
- Patch symbol references at the module where they are looked up (`app.main.*` for route handlers, `app.llm_service.get_llm_http_client` for Lemonade HTTP calls, `app.transcription_service.httpx.Client` for ASR probes):

```python
# Actual pattern from tests/test_api_endpoints.py
with (
    patch("app.llm_service.generate_summary_with_lemonade", new=_fake_lemonade_batch),
    patch("app.llm_service._stream_summary_with_lemonade", new=_fake_lemonade_stream),
    patch("app.llm_service.generate_summary_with_gemini", new=_fail_if_gemini),
    patch("app.llm_service._stream_summary_with_gemini", new=_fail_if_gemini_stream),
    patch(
        "app.main.get_video_transcript",
        return_value={"success": True, "transcript_text": "...", "language_name": "English", "segment_count": 1},
    ),
):
    res_lem_sum = await client.post("/api/summarize", json={...})
```

- Use `patch.object(main_mod, "MAX_UPLOAD_BYTES", 64)` to test upload size enforcement without generating a 500 MB payload (`tests/test_api_endpoints.py`).

**What to Mock:**
- Local Lemonade Server HTTP endpoints (`/api/v1/health`, `/api/v1/chat/completions`, `/api/v1/audio/transcriptions`) via `get_llm_http_client` or `httpx.Client`.
- Remote Gemini API functions (`generate_summary_with_gemini`, `_stream_summary_with_gemini`) and `get_video_transcript` during FastAPI route/dispatch tests.
- `transcribe_local_video` and `get_whisper_model` when testing silent-video keyframe fallback, `whisper_unavailable` guards, and Lemonade ASR priority over `faster-whisper`.

**What NOT to Mock:**
- Pure deterministic logic (`extract_video_id`, `resolve_model_name`, `_fit_transcript_to_budget`, `_build_summary_prompt`, `_format_gemini_error`, `_has_meaningful_lyrics`).
- Media encoding/decoding pipelines when validating PyAV/Pillow behavior (`_extract_wav_16k_mono`, `has_audio_stream`, `extract_video_frames_base64`) — test against real synthetic `.wav` and `.mp4` files.
- Note on network-touching checks: `test_youtube_metadata_and_transcript()` in `tests/test_backend.py`, the `POST /api/video-info` check in `tests/test_api_endpoints.py`, and the initial unmocked `generate_summary_with_lemonade()` check in `tests/test_errors.py` make real local/network requests if run as-is.

## Fixtures and Factories

**Test Data:**
- Generate synthetic silent MP4 video bytes in memory via PyAV (`av.open(buf, mode="w", format="mp4")`) + `PIL.Image.new(...)` (`_make_silent_mp4_bytes()` in `tests/test_api_endpoints.py` and `test_visual_video_frame_extraction()` in `tests/test_backend.py`).
- Generate synthetic 44.1 kHz stereo PCM WAV audio files via stdlib `wave` + `struct.pack` + `math.sin` (`test_lemonade_asr_autodetect_and_fallback()` in `tests/test_backend.py`).

```python
# Actual pattern from tests/test_api_endpoints.py
def _make_silent_mp4_bytes() -> bytes:
    buf = io.BytesIO()
    container = av.open(buf, mode="w", format="mp4")
    stream = container.add_stream("mpeg4", rate=5)
    stream.width, stream.height, stream.pix_fmt = 160, 120, "yuv420p"
    for i in range(8):
        img = Image.new("RGB", (160, 120), color=(40 * i % 255, 120, 200))
        for packet in stream.encode(av.VideoFrame.from_image(img)):
            container.mux(packet)
    for packet in stream.encode():
        container.mux(packet)
    container.close()
    return buf.getvalue()
```

**Location:**
- Inline factory helpers inside the test module that consumes them; no `conftest.py` or external fixture data directory.

## Coverage

**Requirements:** None enforced (`coverage` / `pytest-cov` is not installed or configured).

**View Coverage:**
- Not configured.

## Test Types

**Unit Tests:**
- `tests/test_backend.py`: Tests YouTube URL ID extraction, model alias resolution and thinking-level clamping, bilingual English-first prompt formatting, transcript context budgeting, Gemini error classification & secret scrubbing, song lyrics detection, PyAV keyframe extraction, and Lemonade `/api/v1/health` + ASR auto-detection/fallback.
- `tests/test_errors.py`: Tests missing `GEMINI_API_KEY` handling and Lemonade HTTP `401` / `404` / connection-error responses.

**Integration Tests:**
- `tests/test_api_endpoints.py`: Exercises FastAPI routes in-process via `httpx.ASGITransport(app=app)` covering `GET /`, security response headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`), `GET /api/lemonade/models`, retired route `404`, `POST /api/video-info`, `POST /api/summarize`, `POST /api/summarize/stream` (NDJSON event lifecycle), `POST /api/summarize-upload`, and `POST /api/summarize-upload/stream`.
- `tests/test_deck_sync.py`: Validates synchronization and HTML/CSP/SVG invariants across `DECK.md`, `README.md`, `deck-site/CONTRACT.md`, `deck-site/index.html`, `deck-site/src/`, and `deck-site/css/` using `html.parser.HTMLParser` and `xml.etree.ElementTree`.

**E2E Tests:**
- Not used for Python/browser automation (no Playwright, Selenium, or pytest-playwright setup).
- Frontend static build/lint check for the slide deck: `node deck-site/build.mjs` warns on CSP violations and duplicate DOM IDs.

## Common Patterns

**Async Testing:**
- Write `async def test_*` functions and run them via `asyncio.run(...)` at module entrypoint (`tests/test_backend.py`, `tests/test_errors.py`, `tests/test_api_endpoints.py`).
- Mock async streaming generators by defining `async def` functions that `yield` event dicts (`chunk`, `done_llm`) and using `yield {}  # pragma: no cover` in unreachable error-raising stream stubs so Python treats them as async generators (`_fail_if_gemini_stream` in `tests/test_api_endpoints.py`).

**Error & Stream Testing:**
- Parse NDJSON `StreamingResponse` output line by line (`[json.loads(line) for line in res.text.splitlines() if line.strip()]`) and assert event ordering (`"stage"`, `"meta"`, `"chunk"`, and final `events[-1]["type"] == "done"` or `"error"`).
- Assert secret redaction explicitly in `_format_gemini_error()` by passing a synthetic dummy key into an error message and verifying it is stripped from the returned error string (`tests/test_backend.py`).

---

*Testing analysis: 2026-12-16*
