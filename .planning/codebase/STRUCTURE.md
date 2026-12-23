---
last_mapped_commit: 82f155208ea57fe2237bffe9a56db2569cc9c6fd
last_mapped_at: 2026-12-16
---
# Codebase Structure

**Analysis Date:** 2026-12-16

## Directory Layout

```text
youtube-summarizer/
├── run.py                          # CLI entry point (.venv bootstrap, --warmup, Uvicorn launcher)
├── requirements.txt                # Python runtime dependencies
├── .env.example                    # Template for optional runtime environment variables
├── .gitignore                      # Excludes __pycache__, .venv, .env, logs/temp files
├── README.md                       # Project documentation, 5-way comparison, Quick Start, test commands
├── DECK.md                         # Release 30 bilingual slide deck source (27 slides)
├── app/                            # FastAPI application package
│   ├── __init__.py                 # Package docstring marker
│   ├── main.py                     # FastAPI routes, middleware, upload handling, NDJSON streaming
│   ├── llm_service.py              # Lemonade Server & Gemini 4/3.8 orchestration + prompt builder
│   ├── transcription_service.py    # Lemonade ASR, faster-whisper CPU fallback, PyAV WAV & keyframe extraction
│   ├── youtube_service.py          # YouTube URL parsing, TTL/LRU caches, oEmbed, captions, yt-dlp & LRCLIB
│   └── static/                     # Zero-build summarizer web UI
│       ├── index.html              # Single-page app HTML with bilingual data-i18n hooks
│       ├── app.js                  # Frontend controller, NDJSON stream reader, safeSetHTML Markdown renderer
│       ├── style.css               # Google/GDG 4-color developer theme styles
│       ├── favicon.ico             # Root favicon served at /favicon.ico
│       ├── favicon.svg             # Vector favicon
│       ├── stacy-profile.jpg       # Speaker avatar in footer
│       ├── video-placeholder.png   # Fallback video thumbnail
│       ├── video-placeholder.svg   # Vector placeholder graphic
│       └── vendor/                 # Locally vendored offline JS libraries
│           ├── marked.min.js       # Markdown parser (v15.0.7)
│           └── purify.min.js       # HTML sanitizer fallback (v3.2.4)
├── deck-site/                      # Standalone static talk companion website (no runtime deps)
│   ├── build.mjs                   # Zero-dependency Node build script (src/ -> index.html)
│   ├── index.html                  # GENERATED full 27-slide presentation (never hand-edit)
│   ├── CONTRACT.md                 # Markup, CSP, ownership, and MWG build contract
│   ├── README.md                   # Build, preview, shortcuts, and security docs for deck-site
│   ├── favicon.ico                 # Deck site favicon
│   ├── favicon.svg                 # Deck site vector favicon
│   ├── css/                        # Modular stylesheets (base, intro, diagram, ways12, ways345, scorecard, finale)
│   ├── js/                         # Classic deferred scripts matching css/ modules
│   ├── img/                        # Local portrait, 7 brand logos, and 3 QR PNGs
│   └── src/                        # HTML source partials concatenated by build.mjs
│       ├── _head.html              # Document <head> (strict CSP), header toolbar, rail, presenter HUD
│       ├── _foot.html              # Closing </main>, footer, keyboard shortcuts <dialog>
│       └── sections/               # Ordered slide partials (01-title.html through 27-thanks.html)
├── tests/                          # Standalone & unittest verification suites
│   ├── __init__.py                 # Package marker
│   ├── test_api_endpoints.py       # FastAPI integration, security headers, upload & NDJSON stream tests
│   ├── test_backend.py             # Unit tests for URL parsing, model mapping, prompts, ASR, keyframes
│   ├── test_deck_sync.py           # Stdlib unittest regression suite for DECK.md / deck-site / README sync
│   └── test_errors.py              # Error classification & missing-key/401/404 handling tests
└── .planning/                      # GSD planning and codebase mapping artifacts
    └── codebase/                   # Architecture, structure, stack, conventions, and concerns docs
```

## Directory Purposes

**`app/`:**
- Purpose: Core Python FastAPI backend and browser UI for summarizing YouTube videos and local media files (Ways 2 and 3 in `README.md`).
- Contains: ASGI app (`app/main.py`), domain services (`app/youtube_service.py`, `app/transcription_service.py`, `app/llm_service.py`), and static assets (`app/static/`).
- Key files: `app/main.py`, `app/llm_service.py`, `app/transcription_service.py`, `app/youtube_service.py`.

**`app/static/`:**
- Purpose: Zero-build frontend served by FastAPI at `/` and `/static/*`.
- Contains: Semantic HTML5 (`app/static/index.html`), vanilla ES6+ controller (`app/static/app.js`), CSS (`app/static/style.css`), media assets, and offline vendored parsers (`app/static/vendor/`).
- Key files: `app/static/index.html`, `app/static/app.js`, `app/static/style.css`, `app/static/vendor/marked.min.js`, `app/static/vendor/purify.min.js`.

**`deck-site/`:**
- Purpose: Self-contained bilingual talk website mirroring `DECK.md` (`Release 30`, 27 slides), usable directly via `file://` without a web server or network access.
- Contains: Build script (`deck-site/build.mjs`), generated `deck-site/index.html`, source templates (`deck-site/src/`), stylesheets (`deck-site/css/`), scripts (`deck-site/js/`), and local images (`deck-site/img/`).
- Key files: `deck-site/build.mjs`, `deck-site/CONTRACT.md`, `deck-site/src/_head.html`, `deck-site/src/_foot.html`, `deck-site/index.html`.

**`tests/`:**
- Purpose: Automated regression and integration checks for backend services, FastAPI routes, error handling, and talk-deck synchronization.
- Contains: Async/sync assertion scripts runnable with `python -m tests.<name>` and `unittest` cases in `tests/test_deck_sync.py`.
- Key files: `tests/test_api_endpoints.py`, `tests/test_backend.py`, `tests/test_deck_sync.py`, `tests/test_errors.py`.

## Key File Locations

**Entry Points:**
- `run.py`: Local server CLI entrypoint (`.venv` re-exec, `--warmup`, `--trace`/`--log-level`, Uvicorn runner).
- `app/main.py`: FastAPI `app` ASGI entrypoint and HTTP/NDJSON route definitions.
- `deck-site/build.mjs`: Static deck site build entrypoint (`node deck-site/build.mjs`).
- `deck-site/index.html`: Generated browser entrypoint for the interactive talk deck.

**Configuration:**
- `.env.example`: Documented environment variables (`LEMONADE_HOST`, `LEMONADE_API_KEY`, `LEMONADE_ASR_ENABLED`, `GEMINI_API_KEY`).
- `requirements.txt`: Python dependency constraints.
- `.gitignore`: Ignore rules for `.venv/`, `__pycache__/`, `.env`, and temporary artifacts.
- `deck-site/CONTRACT.md`: Build rules, CSP constraints, and component markup contracts for `deck-site/`.

**Core Logic:**
- `app/llm_service.py`: Model resolution (`MODEL_MAPPING`), transcript budgeting (`_fit_transcript_to_budget`), bilingual/song prompt assembly (`_build_summary_prompt`), Lemonade & Gemini execution.
- `app/youtube_service.py`: Strict URL validation (`extract_video_id`), LRU+TTL caches, oEmbed metadata, `youtube-transcript-api` + `yt-dlp` + `LRCLIB` caption/audio fallback chain.
- `app/transcription_service.py`: Lemonade ASR health probe & WAV upload, `faster-whisper` CPU transcription (standard and 2nd-pass song mode), PyAV keyframe extraction (`extract_video_frames_base64`).
- `app/static/app.js`: Form orchestration, NDJSON stream parsing (`consumeNdjsonStream`), i18n dictionary switching, Markdown rendering (`renderMarkdownIntoSummary`).

**Testing:**
- `tests/test_backend.py`: Unit tests for ID extraction, model aliases, prompts, context budgeting, Whisper/Lemonade ASR, and PyAV frame extraction.
- `tests/test_api_endpoints.py`: `httpx.AsyncClient` ASGI tests for all FastAPI routes, security headers, upload limits, and NDJSON streaming.
- `tests/test_errors.py`: Missing Gemini key and Lemonade 401/404 error-handling tests.
- `tests/test_deck_sync.py`: Stdlib `unittest` checks for CSP rules, local image dimensions/existence, bilingual SVG tags, and `DECK.md` / `README.md` / `deck-site/` parity.

## Naming Conventions

**Files:**
- Python backend modules: `snake_case` suffixed by role (`*_service.py`, e.g., `app/llm_service.py`, `app/youtube_service.py`, `app/transcription_service.py`).
- Python test modules: `test_*.py` inside `tests/` (`tests/test_backend.py`, `tests/test_api_endpoints.py`, `tests/test_deck_sync.py`, `tests/test_errors.py`).
- Deck slide partials: two-digit zero-padded slide number + kebab-case slug (`NN-slug.html`, e.g., `deck-site/src/sections/01-title.html`, `deck-site/src/sections/27-thanks.html`).
- Deck layout partials: underscore-prefixed (`deck-site/src/_head.html`, `deck-site/src/_foot.html`).
- Deck CSS/JS modules: paired basenames matching feature area (`base`, `intro`, `diagram`, `ways12`, `ways345`, `scorecard`, `finale`).

**Directories:**
- Lowercase package names for Python (`app/`, `tests/`).
- Kebab-case for multi-word frontend workspace (`deck-site/`).

## Where to Add New Code

**New API Endpoint or Request Field:**
- Route & Pydantic schema: `app/main.py`
- Endpoint integration tests: `tests/test_api_endpoints.py`
- Client invocation & UI controls: `app/static/index.html` and `app/static/app.js`

**New LLM Provider or Model Alias:**
- Model alias mapping, resolution, and inference functions: `app/llm_service.py` (`MODEL_MAPPING`, `resolve_model_name`, generation/streaming helpers)
- Frontend card/selector & label mapping: `app/static/index.html` and `app/static/app.js` (`selectModel`, `populateResultHeader`)
- Resolution & error tests: `tests/test_backend.py` and `tests/test_errors.py`

**New Media Format or Transcription/Visual Fallback:**
- Extension allowlist: `ALLOWED_VIDEO_EXTENSIONS` in `app/main.py` and `handleFileSelected` in `app/static/app.js`
- Audio decoding, ASR, or frame extraction: `app/transcription_service.py`
- YouTube-specific extraction fallback: `app/youtube_service.py`

**New Talk Slide or Deck Component:**
- Slide content source: `DECK.md`
- Slide partial HTML: `deck-site/src/sections/NN-slug.html` (rebuild via `node deck-site/build.mjs`)
- Styling/behavior: matching module in `deck-site/css/` and `deck-site/js/` (registered in `deck-site/src/_head.html`)
- Regression checks: `tests/test_deck_sync.py`

## Special Directories

**`.venv/` (gitignored):**
- Purpose: Project Python 3.12+ virtual environment; automatically re-execed by `run.py`.
- Generated: Yes (local setup via `python -m venv .venv`).
- Committed: No (`.gitignore`).

**`.env` (gitignored):**
- Purpose: Local environment overrides and optional API secrets (`GEMINI_API_KEY`, `LEMONADE_API_KEY`).
- Generated: Copied manually from `.env.example`.
- Committed: No (`.gitignore`).

**`app/static/vendor/`:**
- Purpose: Vendored browser libraries (`marked.min.js`, `purify.min.js`) enabling 100% offline Markdown rendering in `app/static/index.html`.
- Generated: No (pre-vendored minified artifacts).
- Committed: Yes.

**`deck-site/index.html`:**
- Purpose: Built single-file presentation output consumed directly by browsers.
- Generated: Yes (via `node deck-site/build.mjs`).
- Committed: Yes (checked by `tests/test_deck_sync.py`).

---

*Structure analysis: 2026-12-16*
