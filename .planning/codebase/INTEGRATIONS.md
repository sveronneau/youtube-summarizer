---
last_mapped_commit: 82f155208ea57fe2237bffe9a56db2569cc9c6fd
last_mapped_at: 2026-12-16
---
# External Integrations

**Analysis Date:** 2026-12-16

## APIs & External Services

**Cloud LLM & Multimodal Reasoning:**
- Google Gemini API (`gemini-4-hydrogen`, `gemini-4-neon`, `gemini-4-argon`, `gemini-4-carbon`, `gemini-3.8-flash`) - Video/audio transcript, YouTube URI, and keyframe summarization with configurable `thinking_level` (`low`, `medium`, `high`, `xhigh` on Hydrogen & Neon) (`app/llm_service.py`)
  - SDK/Client: `google-genai` (`genai.Client` cached per SHA-256 key hash in `_gemini_clients`, using `client.interactions.create`, `client.models.generate_content`, and `client.models.generate_content_stream`)
  - Direct REST Fallback: `httpx.AsyncClient` `POST https://generativelanguage.googleapis.com/v1beta/interactions` with header `Api-Revision: 2026-05-20`
  - Auth: `GEMINI_API_KEY` or `GOOGLE_API_KEY` env var, or per-request `api_key` field in `SummarizeRequest` / multipart upload form (`app/main.py`, `app/llm_service.py`)

**Local Model Server (LLM, Vision & ASR):**
- Lemonade Server (default `http://127.0.0.1:13305`, normalized to `/api/v1`) - Local private LLM inference, multimodal keyframe analysis, and hardware-accelerated speech transcription (`app/llm_service.py`, `app/transcription_service.py`)
  - Model Discovery: `GET /api/v1/health` (`all_models_loaded` with `model_loaded` fallback) exposes loaded LLMs via `GET /api/lemonade/models` (`app/main.py`, `app/llm_service.py`) and selects the best loaded ASR model (`whisper-v3-turbo-FLM` NPU > `Whisper-Large-v3-Turbo` > other Whisper/FLM models) in `detect_loaded_lemonade_asr_model()` (`app/transcription_service.py`)
  - Chat Completions: `POST /api/v1/chat/completions` via `httpx.AsyncClient` (OpenAI-compatible JSON and SSE streaming, sending base64 JPEG keyframes as `image_url` data URIs with automatic text-only retry on non-auth/non-404 errors; default `Gemma-4-E4B-it-GGUF`)
  - Speech Transcription: `POST /api/v1/audio/transcriptions` via `httpx.Client` uploading 16 kHz mono 16-bit PCM WAV extracted by PyAV (`verbose_json` / `json`), falling back cleanly to CPU `faster-whisper` on error or empty text (`app/transcription_service.py`)
  - Auth: Optional Bearer token (`Authorization: Bearer <LEMONADE_API_KEY>`) resolved from override, environment, or `.env` (`_lemonade_resolve_api_key` in `app/llm_service.py`)

**YouTube Metadata, Captions & Media:**
- YouTube oEmbed & Thumbnails (`https://www.youtube.com/oembed`, `https://i.ytimg.com/vi/{video_id}/hqdefault.jpg`) - Video preview metadata fetched via `httpx.AsyncClient` (`app/youtube_service.py`)
- YouTube Embed Player (`https://www.youtube.com/embed/{video_id}`) - Client-side video preview iframe (`app/static/app.js`)
- YouTube Transcripts & Subtitles - Primary lookup via `youtube-transcript-api` (`YouTubeTranscriptApi`); fallback via `yt-dlp` (`yt_dlp.YoutubeDL`) extracting subtitle URLs (`json3`, `vtt`, `srv1`, `ttml`) fetched with `httpx.Client` (`app/youtube_service.py`)
- YouTube Media Fallback - `yt-dlp` bounded download (`MAX_YT_FALLBACK_MB`, `MAX_YT_FALLBACK_DURATION_SEC`, skipping livestreams) for local speech transcription or keyframe extraction when captions are absent (`app/youtube_service.py`)

**Music Lyrics Lookup:**
- LRCLIB (`https://lrclib.net/api/search`) - Public lyrics API queried via `httpx.Client` when `song_mode=True` before falling back to audio transcription (`_fetch_lrclib_lyrics` in `app/youtube_service.py`)
  - Auth: None

**Speech Model Weight Distribution:**
- Hugging Face Hub (`huggingface_hub` via `faster-whisper`) - Downloads `WHISPER_MODEL_SIZE` (default `base`) on `--warmup` or first online transcription when not yet cached locally (`local_files_only=True` attempted first in `get_whisper_model` in `app/transcription_service.py`)

**Frontend Browser CDNs (Main UI only):**
- Google Fonts (`https://fonts.googleapis.com`, `https://fonts.gstatic.com`) - `Plus Jakarta Sans` and `Space Grotesk` (`app/static/index.html`)
- Cloudflare CDN (`https://cdnjs.cloudflare.com`) - FontAwesome `6.4.0` CSS pinned with SHA-384 Subresource Integrity (`app/static/index.html`)
- Note: `marked.min.js` and `purify.min.js` are locally vendored in `app/static/vendor/`; `deck-site/` makes zero external network requests (`deck-site/README.md`)

## Data Storage

**Databases:**
- None (application is stateless with no SQL or NoSQL database)

**File Storage:**
- Local temporary filesystem (`tempfile.mkdtemp`) for uploaded media (`upload_media_*`, `upload_stream_*` in `app/main.py`), YouTube fallback downloads (`yt_media_*` in `app/youtube_service.py`), and 16 kHz mono WAV extraction (`lemonade_asr_*` in `app/transcription_service.py`); cleaned up in `finally` blocks
- Local disk cache for Faster-Whisper model weights managed by `faster-whisper` / `huggingface_hub`

**Caching:**
- In-memory thread-safe TTL + LRU `OrderedDict` caches (`_metadata_cache` and `_transcript_cache` in `app/youtube_service.py`: max `128` entries, max `16` visual-keyframe entries, `3600s` TTL)
- Browser `localStorage`: stores UI language preference (`devfest_lang` in `app/static/app.js`; `pbs.lang` and theme preference in `deck-site/js/app.js`); API keys are never persisted

## Authentication & Identity

**Auth Provider:**
- None (no user accounts or server-side login; anyone able to reach `HOST:PORT` can invoke endpoints)
- Outbound credentials: `GEMINI_API_KEY` / `GOOGLE_API_KEY` (server `.env` or per-request UI drawer) and optional `LEMONADE_API_KEY` Bearer token

## Monitoring & Observability

**Error Tracking:**
- None

**Logs:**
- Python stdlib `logging` (`app` logger formatted in `_configure_logging` in `app/main.py` using `LOG_LEVEL`) + Uvicorn access logs (`run.py`)
- `httpcore` logger clamped to `WARNING` and `_scrub_secret()` applied across `app/llm_service.py` to prevent API keys from appearing in logs or error payloads

## CI/CD & Deployment

**Hosting:**
- Self-hosted local / LAN FastAPI server (`run.py`)
- Standalone static HTML presentation (`deck-site/index.html`) runnable from `file://` or any static web server

**CI Pipeline:**
- None detected (no `.github/workflows`, `Dockerfile`, or cloud deployment configuration present)

## Environment Configuration

**Required env vars:**
- None required for Way 3 local-only usage with Lemonade Server or offline Faster-Whisper
- `GEMINI_API_KEY` (or `GOOGLE_API_KEY`) required for Way 2 cloud summarization unless provided per request in the UI

**Secrets location:**
- `.env` in repository root (gitignored; `.env.example` template tracked; `.env` not currently present on disk)

## Webhooks & Callbacks

**Incoming:**
- None (streaming uses HTTP chunked NDJSON responses on `POST /api/summarize/stream` and `POST /api/summarize-upload/stream` in `app/main.py`)

**Outgoing:**
- None

---

*Integration audit: 2026-12-16*
