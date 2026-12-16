---
last_mapped_commit: 82f155208ea57fe2237bffe9a56db2569cc9c6fd
last_mapped_at: 2026-12-16
---
<!-- refreshed: 2026-12-16 -->
# Architecture

**Analysis Date:** 2026-12-16

## System Overview

The repository contains two complementary web deliverables: the primary **Video Summarizer** FastAPI + vanilla SPA application (`run.py`, `app/`), and a static, zero-network **Prompt. Build. Ship.** presentation website (`deck-site/`) compiled from `DECK.md`.

```text
┌───────────────────────────────────────────────────────────────────────────┐
│                     Browser Clients (Zero-Build SPA)                      │
│   `app/static/index.html` · `app/static/app.js` · `app/static/style.css`  │
│   Vendored Markdown/Sanitizer: `app/static/vendor/{marked,purify}.min.js` │
└───────────────────────────────┬───────────────────────────────────────────┘
                                │ HTTP JSON / Multipart / NDJSON Stream
                                ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                   FastAPI Web & Streaming Layer                           │
│                     `app/main.py` (via `run.py`)                          │
│  Routes: `/`, `/api/lemonade/models`, `/api/video-info`,                  │
│          `/api/summarize{,/stream}`, `/api/summarize-upload{,/stream}`    │
└──────────┬───────────────────────┬────────────────────────┬───────────────┘
           │                       │                        │
           ▼                       ▼                        ▼
┌─────────────────────┐ ┌─────────────────────┐ ┌───────────────────────────┐
│ YouTube Ingestion   │ │ Media Transcription │ │ LLM Orchestration         │
│ `app/youtube_       │ │ `app/transcription_ │ │ `app/llm_service.py`      │
│  service.py`        │ │  service.py`        │ │                           │
│ • URL ID validation │ │ • Lemonade ASR      │ │ • Model alias resolution  │
│ • oEmbed metadata   │ │ • faster-whisper    │ │ • Transcript budgeting    │
│ • Captions / yt-dlp │ │ • PyAV 16kHz WAV    │ │ • Localized prompts       │
│ • LRCLIB lyrics     │ │ • PyAV/PIL frames   │ │ • Batch & SSE streaming   │
└──────────┬──────────┘ └──────────┬──────────┘ └───────┬───────────┬───────┘
           │                       │                    │           │
           ▼                       ▼                    ▼           ▼
┌─────────────────────┐ ┌──────────────────────────────┐ ┌──────────────────┐
│ YouTube / LRCLIB    │ │ Local Lemonade Server        │ │ Google Gemini    │
│ `youtube.com`       │ │ `http://127.0.0.1:13305`     │ │ `google-genai`   │
│ `lrclib.net`        │ │ `/api/v1/{health,audio,chat}`│ │ Interactions API │
└─────────────────────┘ └──────────────────────────────┘ └──────────────────┘
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| Process Launcher | Auto-activates `.venv`, warms Whisper cache (`--warmup`), probes ASR/Whisper status, launches Uvicorn | `run.py` |
| API & Static Server | Serves SPA, enforces security headers, validates requests/uploads, streams NDJSON progress and tokens | `app/main.py` |
| YouTube Ingestion | Validates 11-char video IDs, caches oEmbed metadata and transcripts, orchestrates caption/audio/visual fallbacks | `app/youtube_service.py` |
| Audio & Visual Processing | Extracts 16 kHz mono WAV, routes ASR to Lemonade NPU/GPU or `faster-whisper`, extracts JPEG keyframes | `app/transcription_service.py` |
| LLM Orchestration | Resolves local/remote models, fits transcripts to context budget, builds EN/FR/BI prompts, runs batch/streaming inference | `app/llm_service.py` |
| Summarizer Frontend | Bilingual EN/EN-FR/FR UI, YouTube/upload tabs, NDJSON stream consumer, `setHTML`/`DOMPurify` Markdown renderer | `app/static/app.js` |
| Talk Deck Site Builder | Zero-dependency Node script assembling 27 slide partials into standalone `deck-site/index.html` with CSP lints | `deck-site/build.mjs` |

## Pattern Overview

**Overall:** Modular three-layer service architecture (Browser SPA -> FastAPI Route Controller -> Domain Services) paired with a static HTML partial generator for the companion talk deck.

**Key Characteristics:**
- **Dual-runtime AI abstraction:** Local-first execution via OpenAI-compatible Lemonade Server (`http://127.0.0.1:13305/api/v1`) and cloud reasoning via Google Gemini (`google-genai` SDK and Interactions API), exposed through unified batch and async-generator streaming interfaces in `app/llm_service.py`.
- **Multi-tier media fallback pipeline:** YouTube inputs fall back sequentially from captions (`youtube-transcript-api`) -> `yt-dlp` subtitles -> `LRCLIB` lyrics (when `song_mode=True`) -> bounded `yt-dlp` download + ASR (`whisper-v3-turbo-FLM` / `faster-whisper`) -> 8 visual JPEG keyframes -> video description and chapters (`app/youtube_service.py`).
- **Async boundary isolation:** Blocking I/O and CPU-heavy tasks (`youtube-transcript-api`, `yt-dlp`, PyAV decoding, `faster-whisper` inference, synchronous `google-genai` SDK calls, file writes) are offloaded via `asyncio.to_thread` (`app/main.py`, `app/llm_service.py`) or bridged through `asyncio.Queue` (`app/llm_service.py`).
- **Zero-build static frontends:** Both the summarizer UI (`app/static/`) and the interactive talk deck (`deck-site/`) run without frontend bundlers or runtime npm dependencies; Markdown rendering libraries are vendored locally in `app/static/vendor/`.

## Layers

**Presentation Layer (Summarizer SPA):**
- Purpose: Collects YouTube URLs or local media files, discovers loaded Lemonade models, renders live NDJSON streaming Markdown, and exports `.md` summaries.
- Location: `app/static/index.html`, `app/static/app.js`, `app/static/style.css`
- Contains: IIFE state manager, i18n dictionary (`en`, `fr`, `bi`), `AbortController`-managed `fetch` calls, `requestAnimationFrame`-throttled Markdown rendering, native `<details>` drawers.
- Depends on: FastAPI REST/NDJSON endpoints in `app/main.py`, vendored `app/static/vendor/marked.min.js` and `app/static/vendor/purify.min.js`.
- Used by: End users via browser (`GET /`).

**API & Transport Layer:**
- Purpose: Request validation (Pydantic models and upload checks), non-blocking chunked upload persistence, response streaming (`application/x-ndjson`), and lifecycle management.
- Location: `app/main.py`
- Contains: `VideoInfoRequest`, `SummarizeRequest`, `add_security_headers` middleware, `lifespan` client teardown, batch and streaming route handlers.
- Depends on: `app/youtube_service.py`, `app/transcription_service.py`, `app/llm_service.py`.
- Used by: `app/static/app.js` and external HTTP clients (`run.py` -> Uvicorn).

**Media Ingestion & Processing Layer:**
- Purpose: Retrieves metadata, captions, lyrics, spoken audio transcripts, and visual keyframes from YouTube URLs or local media containers.
- Location: `app/youtube_service.py`, `app/transcription_service.py`
- Contains: Strict URL parser (`extract_video_id`), TTL/LRU caches, `yt-dlp` & `LRCLIB` clients, PyAV container probing/resampling/keyframe seeking, Lemonade ASR client, `faster-whisper` singleton.
- Depends on: `app.llm_service._lemonade_api_base` and `_lemonade_headers` (`app/transcription_service.py`), `yt-dlp`, `youtube-transcript-api`, `av`, `faster-whisper`, `Pillow`, `httpx`.
- Used by: `app/main.py`.

**LLM Orchestration Layer:**
- Purpose: Normalizes model identifiers, enforces transcript context budgets, constructs localized prompts, and executes batch or token-streamed inference against Lemonade Server or Gemini.
- Location: `app/llm_service.py`
- Contains: `resolve_model_name`, `_fit_transcript_to_budget`, `_build_summary_prompt`, `get_lemonade_models`, `generate_youtube_summary`, `stream_youtube_summary`.
- Depends on: `httpx.AsyncClient`, `google.genai`, `python-dotenv`.
- Used by: `app/main.py` (and Lemonade URL/header helpers imported by `app/transcription_service.py`).

**Companion Deck Site Layer:**
- Purpose: Compiles `DECK.md` slide content into a standalone, offline-capable, `file://`-compatible interactive presentation.
- Location: `deck-site/build.mjs`, `deck-site/src/`, `deck-site/css/`, `deck-site/js/`
- Contains: Build concatenator with CSP lint checks, 27 slide HTML partials (`deck-site/src/sections/`), shell controller (`deck-site/js/app.js`), and slide module scripts.
- Depends on: Node.js `>=18` standard library at build time only; zero network dependencies at runtime.
- Used by: Presenters and attendees opening `deck-site/index.html`.

## Data Flow

### Primary Request Path (YouTube Streaming Summary)

1. User submits a YouTube URL, model (`lemonade:<id>` or `hydrogen`/`neon`/`argon`/`carbon`), `thinking_level`, `lang`, optional `custom_context`, optional `api_key`, and `song_mode` via `POST /api/summarize/stream` (`app/static/app.js:962`, `app/main.py:324`).
2. `app/main.py:327` validates the URL via `extract_video_id()`, emits `{"type": "stage", "stage": "transcript"}`, and concurrently runs `get_video_metadata()` and `asyncio.to_thread(get_video_transcript, ...)` (`app/main.py:342-349`).
3. `get_video_transcript()` checks `_transcript_cache`, then attempts `youtube-transcript-api`, `yt-dlp` subtitles, `LRCLIB` (if `song_mode`), `yt-dlp` media download + `transcribe_local_video()` / `extract_video_frames_base64()`, or description/chapters fallback (`app/youtube_service.py:455-698`).
4. `app/main.py:376-383` emits `{"type": "meta", ...}` and `{"type": "stage", "stage": "llm"}`, then iterates `stream_youtube_summary()`.
5. `stream_youtube_summary()` builds the prompt (`_build_summary_prompt`) and routes to `_stream_summary_with_lemonade()` (SSE `POST /api/v1/chat/completions`) or `_stream_summary_with_gemini()` (`app/llm_service.py:1310-1353`).
6. `app/main.py:396-410` forwards `chunk` and final `done` events as NDJSON lines; `consumeNdjsonStream()` in `app/static/app.js:808-882` accumulates tokens and renders sanitized Markdown on `requestAnimationFrame`.

### Local Media Upload Flow

1. User selects or drops a media file; `app/static/app.js:1005` posts `multipart/form-data` to `POST /api/summarize-upload/stream` (batch variant: `POST /api/summarize-upload`).
2. `app/main.py:553-576` validates the file extension against `ALLOWED_VIDEO_EXTENSIONS` and streams chunks via `_save_upload_file_nonblocking()` into a temporary directory (`tempfile.mkdtemp`) before opening the `StreamingResponse`, enforcing `MAX_UPLOAD_BYTES` (default 500 MB).
3. Inside `_upload_event_stream()`, `transcribe_local_video()` checks for an audio stream (`has_audio_stream`), tries loaded Lemonade ASR (`POST /api/v1/audio/transcriptions` with 16 kHz mono WAV), and falls back to `faster-whisper` (`app/transcription_service.py:473-595`).
4. If no speech is found (and Whisper was not missing offline), `extract_video_frames_base64(safe_temp_path, 8)` extracts up to 8 downscaled JPEG keyframes (`app/main.py:600-604`).
5. `stream_youtube_summary()` generates the summary from transcript and/or keyframes; the `finally` block in `app/main.py:675-677` removes the temporary upload directory.

**State Management:**
- **Server-side:** Stateless per request except for bounded in-memory TTL/LRU caches (`_metadata_cache`, `_transcript_cache` in `app/youtube_service.py:42-43`), lazy `_whisper_model` singleton (`app/transcription_service.py:20`), shared `httpx.AsyncClient` instances, and a 16-entry `OrderedDict` of `genai.Client` instances keyed by SHA-256 hash of API key (`app/llm_service.py:52, 72-82`).
- **Client-side:** In-memory `state` object inside `app/static/app.js:9-24`; only the interface language (`devfest_lang`) is persisted in `localStorage`. Custom Gemini API keys remain transient in memory/DOM and are never persisted.
- **Deck-site:** `localStorage` keys `pbs.lang` and `color-scheme` store language and theme preferences (`deck-site/js/app.js:16-17`).

## Key Abstractions

**Unified Summary Result & Stream Event Contract:**
- Purpose: Decouples route handlers and UI from whether inference ran on Lemonade Server or Google Gemini, and whether input came from captions, ASR, or visual keyframes.
- Examples: `app/llm_service.py:1249-1358`, `app/main.py:376-410`
- Pattern: Batch functions return `{"success": bool, "summary": str, "model_used": str}` or `{"success": False, "error": str}`; streaming generators yield tagged event dicts (`stage`, `meta`, `chunk`, `done_llm`/`done`, `error`).

**Normalized Transcript Dictionary:**
- Purpose: Standardizes outputs across `youtube-transcript-api`, `yt-dlp` subtitle parsers, `LRCLIB`, Lemonade ASR, `faster-whisper`, and keyframe extraction.
- Examples: `app/youtube_service.py:303-314, 533-540`, `app/transcription_service.py:385-398, 567-578`
- Pattern: Dict carrying `success`, `transcript_text`, `formatted_segments`, `language_code`, `language_name`, `segment_count`, and optional `video_frames` (`List[str]` base64 JPEGs).

**Model Resolution & Capability Normalization:**
- Purpose: Maps legacy aliases (`gemma4`, `flash`, `pro`), explicit Lemonade IDs (`lemonade:<model_id>`), and Gemini 4 variants (`hydrogen`, `neon`, `argon`, `carbon`) to canonical targets and clamps `thinking_level`.
- Examples: `resolve_model_name`, `_canonical_gemini4_model`, `_normalize_thinking_level` in `app/llm_service.py:146-208`
- Pattern: Lookup table (`MODEL_MAPPING`) plus prefix/substring normalization.

## Entry Points

**Server CLI Entry Point:**
- Location: `run.py`
- Triggers: `python run.py`, `python run.py --warmup`, `python run.py --trace`, `python run.py --log-level <level>`
- Responsibilities: Re-execs into `.venv` if invoked globally, loads `.env`, optionally pre-downloads `faster-whisper` weights, prints LAN URL and ASR/Whisper diagnostics, and runs `uvicorn.run("app.main:app", ...)`.

**ASGI Application Entry Point:**
- Location: `app/main.py` (`app`)
- Triggers: Uvicorn (`app.main:app`) or ASGI test transports (`httpx.ASGITransport(app=app)` in `tests/test_api_endpoints.py:65`)
- Responsibilities: Mounts `/static`, registers HTTP middleware and `lifespan` cleanup, and exposes HTML and JSON/NDJSON API endpoints.

**Deck Site Build Entry Point:**
- Location: `deck-site/build.mjs`
- Triggers: `node deck-site/build.mjs`
- Responsibilities: Reads `deck-site/src/_head.html`, sorted `deck-site/src/sections/*.html`, and `deck-site/src/_foot.html`, validates CSP/HTML rules, and writes `deck-site/index.html`.

## Architectural Constraints

- **Concurrency & threading:** Heavy transcription and keyframe extraction run synchronously inside worker threads bounded by `_transcription_semaphore` (`threading.BoundedSemaphore`, default `2` via `MAX_CONCURRENT_TRANSCRIPTIONS` in `app/transcription_service.py:25-26`) to avoid OOM or CPU thrashing under multi-client LAN access.
- **Global mutable state:** Module-level singletons exist for shared `httpx.AsyncClient` instances (`app/youtube_service.py:45`, `app/llm_service.py:51`), `_gemini_clients` LRU cache (`app/llm_service.py:52`), `_whisper_model` guarded by `_model_lock` (`app/transcription_service.py:20-21`), `_pyav_patched` monkey-patch flag (`app/transcription_service.py:22`), and `_metadata_cache`/`_transcript_cache` guarded by `_cache_lock` (`app/youtube_service.py:41-43`).
- **Circular import avoidance:** `app/transcription_service.py:15` imports `_lemonade_api_base` and `_lemonade_headers` from `app/llm_service.py`, while `app/youtube_service.py:18-21` imports from `app/transcription_service.py`. `app/llm_service.py` must not import either sibling service module to keep the dependency DAG acyclic (`llm_service` <- `transcription_service` <- `youtube_service` <- `main`).
- **PyAV compatibility shim:** `app/transcription_service.py:29-53` patches `av.open` globally on first use to drop `metadata_errors` when `TypeError` occurs, ensuring `faster-whisper` compatibility with PyAV `>=17`.
- **Upload buffering on streaming route:** `/api/summarize-upload/stream` saves the entire `UploadFile` to disk *before* returning `StreamingResponse` (`app/main.py:567-576`) because FastAPI closes multipart request file streams once the endpoint handler returns.
- **Strict CSP on `deck-site/`:** `deck-site/src/_head.html:7` enforces `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'`, prohibiting inline scripts, inline `style=""`, `on*=` attributes, external network calls, and ES modules (for `file://` compatibility).

## Anti-Patterns

### Bypassing `safeSetHTML` or `escapeHtml` in UI Updates

**What happens:** Writing raw LLM Markdown output or untrusted video metadata directly to `innerHTML` introduces XSS risks if a video title, transcript, or prompt injection emits HTML/script tags.
**Why it's wrong:** `app/static/app.js` renders dynamic HTML for Markdown summaries and metadata headers.
**Do this instead:** Route all Markdown HTML rendering through `safeSetHTML()` (`app/static/app.js:40-53`, which prefers native `Element.prototype.setHTML` and falls back to `DOMPurify.sanitize`) and wrap interpolated metadata strings in `escapeHtml()` (`app/static/app.js:26-34`) or assign `.textContent`. In `deck-site/js/`, build DOM exclusively with `createElement`/`textContent` (`deck-site/CONTRACT.md:10`).

### Calling Blocking SDKs or Media Decoders Directly on the Event Loop

**What happens:** Invoking `yt-dlp`, `youtube-transcript-api`, PyAV, `faster-whisper`, or synchronous `client.models.generate_content` / `client.interactions.create` directly inside an `async def` route stalls Uvicorn's single event loop for all concurrent LAN clients.
**Why it's wrong:** NDJSON streaming, `/api/lemonade/models`, and concurrent `/api/video-info` requests freeze during long transcriptions or network retries.
**Do this instead:** Wrap synchronous calls in `await asyncio.to_thread(...)` (`app/main.py:255, 454, 602`, `app/llm_service.py:829, 893`) or stream from a worker thread over `asyncio.Queue` (`app/llm_service.py:994-1081`).

### Returning `visual` Fallback When Whisper Is Missing Offline

**What happens:** Falling back to silent keyframe extraction when `transcribe_local_video` fails with `reason == "whisper_unavailable"` produces a misleading summary for spoken-word videos when offline.
**Why it's wrong:** Users think the model analyzed speech when Whisper weights were simply not cached (`tests/test_api_endpoints.py:316-346`).
**Do this instead:** Check `transcribe_res.get("reason") == "whisper_unavailable"` immediately in `/api/summarize-upload` and `/api/summarize-upload/stream` (`app/main.py:457-464, 584-594`) and surface the explicit `--warmup` error before attempting frame extraction.

## Error Handling

**Strategy:** Structured JSON/NDJSON error envelopes with explicit provider classification and secret scrubbing rather than raw stack traces.

**Patterns:**
- **API error envelopes:** `/api/video-info` raises `HTTPException(400)` for invalid YouTube URLs (`app/main.py:234-237`); `/api/summarize` and `/api/summarize-upload` return `{"success": False, "error": "..."}`; streaming endpoints emit `{"type": "error", "error": "..."}` NDJSON lines (`app/main.py:331-415, 557-674`).
- **Secret scrubbing:** `_scrub_secret()` replaces configured API keys with `[REDACTED_API_KEY]` before logging or returning error strings (`app/llm_service.py:85-91`), and `httpcore` logging is capped at `WARNING` even when `LOG_LEVEL=debug` (`app/main.py:46-47`).
- **Fatal error short-circuiting:** `_is_fatal_api_error()` (`app/llm_service.py:643-660`) prevents fallback retries on 401/403 auth errors, 429/quota errors, or DNS failures, and `_format_gemini_error()` maps HTTP codes to actionable UI messages (`app/llm_service.py:663-712`).
- **Frontend classification:** `classifyAndShowModelError()` (`app/static/app.js:791-806`) groups errors into Whisper, Lemonade, Gemini, or Transcript headings in the active UI language.

## Cross-Cutting Concerns

**Logging:**
- Configured at import time in `app/main.py:19-50` via `_configure_logging()`, honoring `LOG_LEVEL` (`trace`, `debug`, `info`, `warning`, `error`, `critical`) resolved by `run.py:_resolve_log_level()`.
- Middleware logs per-request latency at `DEBUG` level (`app/main.py:118-126`).

**Validation:**
- Pydantic schemas (`VideoInfoRequest`, `SummarizeRequest` in `app/main.py:136-174`) enforce string lengths (`url` max 2048, `custom_context` max 8000, `api_key` max 512).
- `extract_video_id()` (`app/youtube_service.py:108-151`) restricts domains to `_VALID_YOUTUBE_HOSTS` and IDs to 11-character `_VIDEO_ID_RE` tokens.
- Upload handlers validate extensions (`ALLOWED_VIDEO_EXTENSIONS`), strip directory traversal via `os.path.basename()`, and abort transfers exceeding `MAX_UPLOAD_BYTES` (`app/main.py:437-452`).

**Authentication:**
- No end-user login or session auth; the server is designed for localhost/LAN use (`run.py:98`, `README.md:153`).
- Optional outbound credentials: `GEMINI_API_KEY` / `GOOGLE_API_KEY` (env var or per-request `api_key` form/JSON field) and `LEMONADE_API_KEY` (`os.getenv` or live `.env` read via `dotenv_values` in `app/llm_service.py:102-119`).

---

*Architecture analysis: 2026-12-16*
