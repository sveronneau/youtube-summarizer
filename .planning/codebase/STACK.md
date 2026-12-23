---
last_mapped_commit: 82f155208ea57fe2237bffe9a56db2569cc9c6fd
last_mapped_at: 2026-12-16
---
# Technology Stack

**Analysis Date:** 2026-12-16

## Languages

**Primary:**
- Python 3.10+ (`.venv` running `3.12.10`) - FastAPI backend, LLM orchestration, media processing, and test suite (`run.py`, `app/*.py`, `tests/*.py`)

**Secondary:**
- HTML5 / CSS3 / ES6+ JavaScript - Zero-build web SPA (`app/static/index.html`, `app/static/style.css`, `app/static/app.js`) and static presentation site (`deck-site/src/`, `deck-site/css/*.css`, `deck-site/js/*.js`)
- JavaScript (ESM) - Node build script for the presentation deck (`deck-site/build.mjs`)
- Markdown - Documentation and talk slides (`README.md`, `DECK.md`, `deck-site/README.md`, `deck-site/CONTRACT.md`)

## Runtime

**Environment:**
- Python `3.12.10` inside `.venv` (`run.py` auto-detects and re-execs into `.venv` on Windows and POSIX when invoked with a system Python)
- Uvicorn `0.54.0` ASGI server (`run.py` launches `app.main:app`)
- Node.js `v26.13.1` locally (requires Node >= 18) for building `deck-site/index.html` via `deck-site/build.mjs`

**Package Manager:**
- `pip` (`25.0.1` in `.venv`) installing from `requirements.txt`
- Lockfile: Missing (`requirements.txt` specifies range constraints only; no `package.json` or lockfile for `deck-site/`)

## Frameworks

**Core:**
- FastAPI (`>=0.100.0,<1.0.0`, installed `0.165.0`) + Starlette (`1.10.0`) - REST & NDJSON streaming API server and static file serving (`app/main.py`)
- Pydantic (`>=2.0.0,<3.0.0`, installed `2.14.4`) - Request body validation (`VideoInfoRequest`, `SummarizeRequest` in `app/main.py`)

**Frontend:**
- Zero-build HTML5/CSS3/ES6+ SPA (`app/static/`) - Bilingual (`EN` / `EN-FR` / `FR`) UI with native `<details>` disclosure, ARIA live regions, `:has()`, `clamp()` fluid typography, and `Fetch` NDJSON stream parsing (`app/static/app.js`)
- Vendored client libraries: `marked` `v15.0.7` (`app/static/vendor/marked.min.js`) and `DOMPurify` `v3.2.4` (`app/static/vendor/purify.min.js`) for offline Markdown rendering and sanitization (`safeSetHTML` uses native `Element.prototype.setHTML` when present, falling back to `DOMPurify.sanitize`)
- Static presentation site (`deck-site/`): Zero-dependency HTML/CSS/JS using `light-dark()`, `color-scheme`, View Transitions API, `animation-timeline: view()`, native `<dialog>` with `closedby="any"` and Invoker Commands (`commandfor`), and strict Content Security Policy (`deck-site/src/_head.html`)

**Testing:**
- Python stdlib `unittest` - Deck synchronization and CSP/invariant regression tests (`tests/test_deck_sync.py`)
- Standalone Python / `asyncio` test scripts with `unittest.mock` and `httpx.ASGITransport` - Unit and endpoint integration tests (`tests/test_backend.py`, `tests/test_errors.py`, `tests/test_api_endpoints.py`)

**Build/Dev:**
- Uvicorn auto-reload (`DEV_RELOAD=true` watching `app/` in `run.py`)
- `deck-site/build.mjs` - Zero-dependency Node script concatenating `deck-site/src/_head.html`, numbered `deck-site/src/sections/*.html`, and `deck-site/src/_foot.html` into `deck-site/index.html` while linting for CSP violations and duplicate IDs

## Key Dependencies

**Critical:**
- `google-genai>=1.0.0` (installed `3.6.1`) - Google Gemini API SDK supporting both `client.interactions.create` (Gemini 4 `thinking_level`) and `client.models.generate_content` / `generate_content_stream` (`app/llm_service.py`)
- `httpx>=0.24.0,<1.0.0` (installed `0.29.0`) - Shared `httpx.AsyncClient` and sync `httpx.Client` for local Lemonade Server calls, Gemini Interactions REST fallback, YouTube oEmbed, subtitle downloads, LRCLIB lookups, and ASGI tests (`app/llm_service.py`, `app/transcription_service.py`, `app/youtube_service.py`, `tests/test_api_endpoints.py`)
- `youtube-transcript-api>=0.6.1,<2.0.0` (installed `1.2.5`) - Primary YouTube caption/transcript retrieval (`app/youtube_service.py`)
- `yt-dlp>=2024.0.0` (installed `2026.11.23`) - Fallback metadata/subtitle extraction (`json3`, `vtt`, `srv1`, `ttml`) and bounded media download when captions are absent (`app/youtube_service.py`)
- `faster-whisper>=1.0.0,<2.0.0` (installed `1.2.1`) - Offline CPU speech-to-text transcription fallback (`ctranslate2` `4.9.1`, `onnxruntime` `1.32.0`, `huggingface_hub` `2.5.0`) with VAD and 2nd-pass song-lyrics tuning (`app/transcription_service.py`)
- `av>=12.0.0,<21.0.0` (installed `19.0.2`, PyAV) - Container audio stream probing (`has_audio_stream`), 16 kHz mono 16-bit PCM WAV resampling (`_extract_wav_16k_mono`), and seeking/decoding keyframes (`extract_video_frames_base64`) with `_ensure_pyav_compat()` shim for PyAV >= 17 (`app/transcription_service.py`)
- `Pillow>=10.0.0,<15.0.0` (installed `13.0.0`) - Frame thumbnailing (`768x768` max) and base64 JPEG encoding for multimodal prompts (`app/transcription_service.py`)

**Infrastructure:**
- `python-multipart>=0.0.6,<1.0.0` (installed `0.0.34`) - Multipart form and media upload handling in FastAPI (`app/main.py`)
- `python-dotenv>=1.0.0,<2.0.0` (installed `1.2.4`) - `.env` loading at startup and dynamic `LEMONADE_API_KEY` lookup (`run.py`, `app/main.py`, `app/llm_service.py`)

## Configuration

**Environment:**
- Configured via `.env` (gitignored in `.gitignore`; template at `.env.example`; `.env` not currently present in repo root)
- LLM & API vars: `GEMINI_API_KEY` (or `GOOGLE_API_KEY`), `LEMONADE_HOST` (default `http://127.0.0.1:13305`), `LEMONADE_API_KEY`, `LEMONADE_DEFAULT_MODEL` (default `Gemma-4-E4B-it-GGUF`), `LEMONADE_ASR_ENABLED` (default `1`), `MAX_TRANSCRIPT_CHARS` (default `120000`)
- Media & Whisper vars: `WHISPER_MODEL_SIZE` (default `base`), `WHISPER_COMPUTE_TYPE` (default `int8`), `MAX_CONCURRENT_TRANSCRIPTIONS` (default `2`), `MAX_UPLOAD_MB` (default `500`), `MAX_YT_FALLBACK_MB` (default `100`), `MAX_YT_FALLBACK_DURATION_SEC` (default `14400`)
- Server & logging vars: `HOST` (default `0.0.0.0`), `PORT` (default `8000`), `DEV_RELOAD` (default `true`), `LOG_LEVEL` (default `info`, supports `trace` through `critical`)

**Build & CLI:**
- Python dependencies: `requirements.txt`
- Runtime entrypoint: `run.py` (flags: `--warmup` to pre-cache Faster-Whisper weights offline, `--trace`, `--log-level <level>`)
- Deck site build: `deck-site/build.mjs` (`node deck-site/build.mjs`)

## Platform Requirements

**Development:**
- Python 3.10+ (`3.12` recommended), `pip`, and optional Node.js >= 18 for rebuilding `deck-site/index.html`
- Optional local Lemonade Server running on port `13305` for Way 3 local LLM/vision inference and NPU/Turbo ASR (`README.md`)
- ~16 GB RAM and ~10 GB disk recommended when running local Gemma 4 (`Gemma-4-E4B-it-GGUF`) alongside `whisper-v3-turbo-FLM` (`README.md`)

**Production:**
- Self-hosted local or LAN FastAPI/Uvicorn server (`HOST=0.0.0.0`, `PORT=8000` by default; `HOST=127.0.0.1` for localhost-only binding)
- Static deck (`deck-site/index.html`) runs directly from `file://` or any static HTTP server with zero backend dependencies (`deck-site/README.md`)
- No `Dockerfile` or cloud deployment manifest exists in the repository

---

*Stack analysis: 2026-12-16*
