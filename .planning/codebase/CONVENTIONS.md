---
last_mapped_commit: 82f155208ea57fe2237bffe9a56db2569cc9c6fd
last_mapped_at: 2026-12-16
---
# Coding Conventions

**Analysis Date:** 2026-12-16

## Naming Patterns

**Files:**
- Python backend modules: `snake_case.py` grouped under `app/` (`app/main.py`, `app/llm_service.py`, `app/transcription_service.py`, `app/youtube_service.py`).
- Python test modules: `test_<domain>.py` under `tests/` (`tests/test_backend.py`, `tests/test_api_endpoints.py`, `tests/test_errors.py`, `tests/test_deck_sync.py`).
- Web app static assets (`app/static/`): lowercase filenames (`index.html`, `style.css`, `app.js`, `favicon.svg`).
- Slide deck static site (`deck-site/`): two-digit ordered HTML partials `NN-slug.html` under `deck-site/src/sections/` (`01-title.html` through `27-thanks.html`), underscore-prefixed layout fragments (`deck-site/src/_head.html`, `deck-site/src/_foot.html`), and feature-scoped CSS/JS pairs (`deck-site/css/diagram.css` + `deck-site/js/diagram.js`, `deck-site/css/scorecard.css` + `deck-site/js/scorecard.js`).

**Functions:**
- Python: `snake_case` for all functions and async coroutines (`extract_video_id`, `get_video_metadata`, `generate_youtube_summary`). Prefix module-private helpers with a single underscore (`_configure_logging`, `_scrub_secret`, `_ndjson_line`, `_sync_sdk_generate`, `_cache_get`).
- JavaScript (`app/static/app.js` and `deck-site/js/*.js`): `camelCase` for all functions (`switchSourceMode`, `consumeNdjsonStream`, `populateResultHeader`, `enhanceCopyButtons`). Keep short DOM helpers consistent per module (`$$` for `querySelectorAll`, `bi` for bilingual fragment builders in `deck-site/js/`).

**Variables:**
- Python: `snake_case` for local variables and parameters (`transcript_text`, `video_frames`, `song_mode`); `UPPER_SNAKE_CASE` for module-level configuration constants (`MAX_UPLOAD_BYTES`, `LEMONADE_HOST`, `MODEL_MAPPING`, `ALLOWED_VIDEO_EXTENSIONS`); `_UPPER_SNAKE_CASE` or `_lower_snake_case` for private module singletons and locks (`_MAX_CACHE_SIZE`, `_CACHE_TTL_SECONDS`, `_cache_lock`, `_llm_http_client`, `_transcription_semaphore`).
- JavaScript: `camelCase` for state and locals (`selectedModel`, `currentLang`, `previewAbortController`); `UPPER_SNAKE_CASE` for module constants in `deck-site/js/*.js` (`LS_LANG`, `LS_THEME`, `BUDGET_S`, `PLAY_MS`, `WAYS`, `COLS`).

**Types & Classes:**
- Python: `PascalCase` for Pydantic request schemas (`VideoInfoRequest`, `SummarizeRequest`), custom exception subclasses (`WhisperModelUnavailableError`), and internal helper classes (`_QuietYtdlpLogger`).
- CSS: lowercase `kebab-case` in `app/static/style.css` (`lang-pill-group`, `model-card`, `transcript-drawer`), and BEM-style `block__element` / `block--modifier` in `deck-site/css/*.css` (`slide--divider`, `diagram__steps`, `rail__link`).
- HTML IDs and attributes: `kebab-case` for IDs (`summarize-form`, `lemonade-model-select`, `video-preview-card`) and `data-*` attributes (`data-i18n`, `data-source-mode`, `data-copy-target`, `data-step`).

## Code Style

**Formatting:**
- No automated formatter config (`.prettierrc`, `pyproject.toml`, `ruff.toml`) is present in the repository; formatting is maintained manually and checked via custom build/test guards.
- Python: 4-space indentation, double quotes for strings, trailing commas on multi-line collections and function signatures, ~88–110 character soft line wrapping.
- JavaScript (`app/static/app.js`): 4-space indentation, semicolons required, single quotes for code identifiers/selectors and double quotes for localized display strings, ES6+ `const`/`let`, arrow functions, `async`/`await`, template literals.
- JavaScript (`deck-site/js/*.js`): 2-space indentation, semicolons required, ES5-compatible `var` / `function () {}` inside `"use strict"` IIFEs to support opening `deck-site/index.html` directly over `file://`.
- Line endings / encoding: Always read and write files as UTF-8 (`encoding="utf-8"` in Python `Path.read_text`, `"utf8"` with BOM stripping `.replace(/^\uFEFF/, "")` in `deck-site/build.mjs`). On Windows PowerShell, invoke Python with `-X utf8` when printing emoji status output (`README.md`).

**Linting & Static Guards:**
- No ESLint, Ruff, Flake8, or mypy config files are configured.
- Enforce `deck-site` CSP and HTML hygiene through `deck-site/build.mjs`, which warns on inline `<script>`, inline `style=""` attributes, `on*=` attributes, and duplicate `id="..."` values during build.
- Enforce `deck-site` and documentation invariants through `tests/test_deck_sync.py` (no inline styles/handlers, no local filesystem paths, valid local asset dimensions/alt text, strict zero-network CSP, synchronized EN/FR SVG nodes).

## Import Organization

**Python Order (`app/*.py`, `run.py`, `tests/*.py`):**
1. Standard library imports, sorted alphabetically (`asyncio`, `base64`, `hashlib`, `json`, `logging`, `os`, `pathlib`, `re`, `tempfile`, `typing`).
2. Third-party imports (`dotenv`, `fastapi`, `httpx`, `google.genai`, `pydantic`, `av`, `PIL`, `youtube_transcript_api`).
3. Local `app.*` imports (`from app.llm_service import ...`, `from app.transcription_service import ...`, `from app.youtube_service import ...`).

Use `# noqa: E402` only when environment/logging setup must precede imports (e.g., `run.py` virtualenv re-exec before `uvicorn` import, `app/main.py` `_configure_logging()` before service imports).

**JavaScript:**
- Zero bundler / zero ES module imports in browser code.
- `app/static/index.html` loads vendored globals (`marked.min.js`, `purify.min.js`) and `app/static/app.js` via classic `<script>` tags.
- `deck-site/src/_head.html` pre-wires all CSS `<link>` and classic `<script defer>` tags; `deck-site/build.mjs` uses Node built-ins (`node:fs`, `node:path`, `node:url`).

**Path Aliases:**
- None. Always import Python modules using repo-root package paths (`from app.llm_service import ...`) and resolve repo paths via `Path(__file__).resolve().parent`.

## Error Handling

**Python Service Boundary Pattern:**
- Return structured result dictionaries (`{"success": bool, ...}`) from service functions and API endpoints (`/api/summarize`, `/api/summarize-upload`, `generate_youtube_summary`, `get_lemonade_models`, `transcribe_local_video`) rather than letting raw third-party exceptions propagate to callers.
- Reserve FastAPI `HTTPException` for synchronous request validation or missing static resources (`/api/video-info` returns HTTP `400` on invalid URL; `/favicon.ico` returns HTTP `404` if missing).
- Wrap NDJSON streaming generators (`/api/summarize/stream`, `/api/summarize-upload/stream`, `_stream_summary_with_lemonade`, `_stream_summary_with_gemini`) in `try ... except Exception` and emit `{"type": "error", "error": ...}` events cleanly.
- Always scrub secrets from logs and returned error strings using `_scrub_secret(msg, secret)` in `app/llm_service.py`:

```python
except Exception as exc:
    logger.warning("Unexpected Lemonade error: %s", _scrub_secret(str(exc), resolved_key))
    return {
        "success": False,
        "error": _scrub_secret(f"Local Lemonade Unexpected Error: {str(exc)}", resolved_key),
    }
```

- Classify fatal non-retryable upstream errors via `_is_fatal_api_error()` (`401`, `403`, `429`, `RESOURCE_EXHAUSTED`, DNS errors) before attempting fallback code paths, and map raw exceptions to user-facing messages in `_format_gemini_error()`.
- Fail loudly on missing offline dependencies rather than degrading silently: `transcribe_local_video()` returns `{"success": False, "reason": "whisper_unavailable", ...}` when `WhisperModelUnavailableError` is raised so `app/main.py` does not misclassify speech videos as silent visual-only videos.
- Always clean up temporary upload/media directories in `finally:` blocks (`shutil.rmtree(temp_dir, ignore_errors=True)`).

**Frontend Error Handling (`app/static/app.js`):**
- Swallow `localStorage` errors in `try / catch (_)` for private-browsing compatibility.
- Ignore `AbortError` when cancelling or superseding `fetch` requests (`previewAbortController`, `summarizeAbortController`).
- Route backend error strings through `classifyAndShowModelError(errMsg)` to show localized EN/FR titles in the accessible `#error-container` banner.

## Logging

**Framework:** Python standard library `logging` configured centrally in `app/main.py` (`_configure_logging()`).

**Patterns:**
- Instantiate module loggers with `logger = logging.getLogger(__name__)` so all app modules inherit the `"app"` logger hierarchy (`propagate = False`, `StreamHandler` with `"%(asctime)s %(levelname)-5s [%(name)s] %(message)s"`).
- Support `TRACE` (level `5`), `DEBUG`, `INFO`, `WARNING`, `ERROR`, and `CRITICAL` via `LOG_LEVEL` env var or `--log-level` / `--trace` CLI flags in `run.py`.
- Keep `httpcore` pinned to `WARNING` even at `DEBUG` log level (`app/main.py`) so raw HTTP headers and API keys are never logged.
- Use lazy `%s` formatting in logger calls (`logger.error("Error in /api/summarize: %s", exc)`), never f-strings with un-scrubbed secrets.
- Silence noisy third-party CLI loggers like `yt-dlp` via `_QuietYtdlpLogger` in `app/youtube_service.py`, forwarding errors only to `logger.debug`.

## Comments

**When to Comment:**
- Explain non-obvious constraints, hardware/API compatibility workarounds, and resource caps (e.g., PyAV `metadata_errors` shim in `app/transcription_service.py`, LRU visual frame cap in `app/youtube_service.py`, CSP/security rationale in `deck-site/js/*.js`).
- Use section banner comments (`/* ---------------- Section ---------------- */`) to organize long classic JS IIFEs (`app/static/app.js`, `deck-site/js/app.js`).

**Docstrings:**
- Every Python module starts with a single-line module docstring.
- Every public function, async handler, Pydantic model, and non-trivial private helper has a concise triple-quoted docstring describing behavior, fallbacks, and side effects (`app/main.py`, `app/llm_service.py`, `app/youtube_service.py`, `app/transcription_service.py`).
- Python functions use PEP 484 type annotations (`Optional[str]`, `Dict[str, Any]`, `AsyncIterator[bytes]`, `-> None`).

## Function Design

**Concurrency & Blocking Boundaries:**
- Keep the FastAPI async event loop non-blocking: wrap synchronous I/O and CPU-heavy work (`get_video_transcript`, `transcribe_local_video`, `extract_video_frames_base64`, `_sync_sdk_generate`, `open`/`write`/`close` on uploaded chunks) in `await asyncio.to_thread(...)`.
- Bound concurrent local transcription/frame-extraction jobs with `_transcription_semaphore = threading.BoundedSemaphore(_MAX_CONCURRENT_JOBS)` in `app/transcription_service.py`.
- Share long-lived `httpx.AsyncClient` instances via lazy getters (`get_http_client`, `get_llm_http_client`) and close them cleanly in FastAPI's `lifespan` hook (`app/main.py`).

**Streaming & NDJSON Protocol:**
- Stream multi-stage progress and tokens as newline-delimited JSON (`_ndjson_line()`) using typed event envelopes: `stage` (`transcript`, `frames`, `llm`), `meta`, `chunk` (`delta`), `done` (or `done_llm` internally), and `error`.
- Batch DOM updates during streaming in `app/static/app.js` with `requestAnimationFrame` (`rafPending` flag).

**Security & DOM Construction (Frontend):**
- Never inject raw Markdown HTML with unguarded `innerHTML`. Use `safeSetHTML(el, rawHtml)` in `app/static/app.js` (prefers native `Element.prototype.setHTML` with `DOMPurify.sanitize` fallback and `ALLOW_ARIA_ATTR: false`, `ALLOW_DATA_ATTR: false`, `KEEP_CONTENT: false`).
- Escape dynamic text interpolated into UI strings with `escapeHtml()` in `app/static/app.js`.
- In `deck-site/js/*.js`, strictly forbid `innerHTML`, `outerHTML`, `insertAdjacentHTML`, and `document.write`; build all nodes with `document.createElement`, `textContent`, `replaceChildren`, and `style.setProperty()` per `deck-site/CONTRACT.md`.

**Bilingual UI Convention:**
- Support `EN` (`en`), `FR` (`fr`), and bilingual (`bi` / `both`, with English presented first, then French).
- In `app/static/app.js`, drive translations via the `translations` dictionary and `data-i18n` attributes.
- In `deck-site/`, render sibling `[lang="en"]` and `[lang="fr"]` elements inside sections and SVGs, toggled via `html[data-lang="both|en|fr"]` CSS rules without duplicating language-toggle state.

## Module Design

**Exports:**
- Python modules define cohesive service layers without `__all__` lists; `app/main.py` imports specific public functions from `app.llm_service`, `app.transcription_service`, and `app.youtube_service`.
- Frontend scripts wrap all logic in an IIFE `(() => { ... })();` (`app/static/app.js`) or `(function () { "use strict"; ... })();` (`deck-site/js/*.js`) to avoid polluting `window`. Only shared `deck-site` modules expose a minimal read-only/init namespace (`window.Deck`, `window.DeckDiagram`, `window.DeckScorecard`).

**Barrel Files:**
- Not used. `app/__init__.py` and `tests/__init__.py` contain module docstrings only.

---

*Convention analysis: 2026-12-16*
