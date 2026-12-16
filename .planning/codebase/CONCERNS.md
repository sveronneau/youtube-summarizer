---
last_mapped_commit: 82f155208ea57fe2237bffe9a56db2569cc9c6fd
last_mapped_at: 2026-12-16
---
# Codebase Concerns

**Analysis Date:** 2026-12-16

## Tech Debt

**Dead streaming path and duplicated Gemini fallback orchestration:**
- Issue: `_is_gemini_reasoning_model` (`app/llm_service.py` lines 180-183) returns `True` for `"flash"`, `"hydrogen"`, `"neon"`, `"argon"`, and `"carbon"`. Inside `_stream_summary_with_gemini` (`app/llm_service.py` lines 971-992), `if is_gemini4:` immediately delegates to the non-streaming `generate_summary_with_gemini`, making lines 994-1081 (`generate_content_stream` queue producer and fallback loop) unreachable for every mapped Gemini model.
- Files: `app/llm_service.py`
- Impact: Gemini streaming requests wait for the full completion before emitting a single `"chunk"` event instead of streaming tokens incrementally, and ~88 lines of streaming thread/queue code remain dead and unexercised.
- Fix approach: Implement true streaming via `client.interactions.create(..., stream=True)` or separate `gemini-3.8-flash` from Interactions-only Gemini 4 models, and remove or exercise the dead queue-streaming branch.

**Duplicated batch vs. streaming endpoint setup in FastAPI:**
- Issue: `/api/summarize` and `/api/summarize/stream` (`app/main.py` lines 243-421) duplicate YouTube metadata/transcript orchestration, placeholder refresh logic, language label resolution, and `full_transcript` formatting. Likewise, `/api/summarize-upload` and `/api/summarize-upload/stream` (`app/main.py` lines 424-683) duplicate extension checks, temp directory management, transcription invocation, keyframe extraction, and metadata construction.
- Files: `app/main.py`
- Impact: Bug fixes applied to one path can miss its sibling (for example, `temp_dir` cleanup or metadata formatting divergence).
- Fix approach: Extract shared helper functions for YouTube media preparation and uploaded-media preparation returning a normalized context object consumed by both JSON and NDJSON handlers.

**Duplicated Lemonade `/api/v1/health` discovery parsers:**
- Issue: `get_lemonade_models` (`app/llm_service.py` lines 255-351, async) and `detect_loaded_lemonade_asr_model` (`app/transcription_service.py` lines 223-283, sync) independently query Lemonade `/api/v1/health`, unpack `all_models_loaded` / `model_loaded`, and maintain separate type-exclusion sets (`non_llm_types` vs. `_NON_ASR_TYPES`).
- Files: `app/llm_service.py`, `app/transcription_service.py`
- Impact: Any Lemonade Server health schema change requires coordinated edits in two modules.
- Fix approach: Centralize Lemonade health payload normalization in a shared module or helper.

**Monolithic service and frontend controller files:**
- Issue: Core application logic is concentrated in large single files (`app/llm_service.py` at 1,358 lines, `app/static/app.js` at 1,345 lines, `app/static/style.css` at 1,415 lines, `app/youtube_service.py` at 707 lines, `app/transcription_service.py` at 688 lines, `app/main.py` at 683 lines). `_build_summary_prompt` (`app/llm_service.py` lines 1084-1246) also repeats three near-identical language branches (`fr`, `en`, `bi`) for standard and song modes.
- Files: `app/llm_service.py`, `app/main.py`, `app/youtube_service.py`, `app/transcription_service.py`, `app/static/app.js`, `app/static/style.css`
- Impact: High cognitive load when modifying provider adapters, prompt templates, or UI state transitions.
- Fix approach: Split `app/llm_service.py` into provider modules (`lemonade`, `gemini`, `prompts`) and decompose `app/static/app.js` into focused state/i18n/streaming/UI modules.

**Import-time environment capture and repeated `.env` disk reads:**
- Issue: Module constants (`MAX_UPLOAD_BYTES` in `app/main.py` line 74; `LEMONADE_HOST`, `LEMONADE_DEFAULT_MODEL`, `MAX_TRANSCRIPT_CHARS` in `app/llm_service.py` lines 22-24; `_MAX_CONCURRENT_JOBS` in `app/transcription_service.py` line 25; `_MAX_FALLBACK_DOWNLOAD_BYTES` and `_MAX_FALLBACK_DURATION_SEC` in `app/youtube_service.py` lines 46-47) are bound at import time, while `_lemonade_resolve_api_key` (`app/llm_service.py` lines 102-120) re-parses `.env` on disk via `dotenv_values(_ENV_FILE)` on every Lemonade health/chat/ASR request.
- Files: `app/main.py`, `app/llm_service.py`, `app/transcription_service.py`, `app/youtube_service.py`, `run.py`
- Impact: Runtime env overrides in tests require patching module globals rather than `os.environ`, and Lemonade ASR/LLM calls incur repeated synchronous file I/O.
- Fix approach: Centralize configuration in a settings helper or read `os.environ` consistently, caching `.env` reads by file mtime.

**Committed generated build artifact (`deck-site/index.html`) without CI verification:**
- Issue: `deck-site/index.html` (2,099 lines) is generated from `deck-site/src/_head.html`, `deck-site/src/sections/*.html`, and `deck-site/src/_foot.html` by `deck-site/build.mjs`, and both sources and build output are committed without an automated CI check.
- Files: `deck-site/build.mjs`, `deck-site/index.html`, `deck-site/src/_head.html`, `deck-site/src/_foot.html`
- Impact: Direct edits to partials in `deck-site/src/` can drift out of sync with `deck-site/index.html` if `node deck-site/build.mjs` is forgotten.
- Fix approach: Add a CI workflow or pre-commit check verifying `deck-site/index.html` matches `node deck-site/build.mjs` output and runs `tests.test_deck_sync`.

## Known Bugs

**Broken metadata placeholder refresh condition (`"YouTube Creator"` vs. `"YouTube"`):**
- Issue: `/api/summarize` (`app/main.py` line 263) and `/api/summarize/stream` (`app/main.py` line 350) check `if metadata.get("author_name") == "YouTube Creator":` to re-fetch `_metadata_cache` after `yt-dlp` enriches metadata during `get_video_transcript`. However, `get_video_metadata` (`app/youtube_service.py` line 186) actually returns `"author_name": "YouTube"` in its fallback dict.
- Symptoms: When YouTube oEmbed fails and `yt-dlp` later populates real title/channel metadata into `_metadata_cache` (`app/youtube_service.py` lines 566-581), the endpoint never refreshes `metadata` and returns the generic `"YouTube Video (<id>)"` / `"YouTube"` placeholder.
- Files: `app/main.py`, `app/youtube_service.py`
- Trigger: Any summarize request where oEmbed times out or returns non-200 while `yt-dlp` succeeds.
- Workaround: A subsequent request for the same `video_id` hits the enriched `_metadata_cache`.

**Gemini stream fallback drops selected `lang` parameter:**
- Issue: In `_stream_summary_with_gemini` (`app/llm_service.py` lines 1058-1066), the fallback call to `generate_summary_with_gemini` omits `lang=lang`, causing `lang` to default to `"bi"` instead of `"en"` or `"fr"`.
- Symptoms: `model_used` badge switches to bilingual `"reasoning / réflexion: ..."` even when the user selected `en` or `fr`.
- Files: `app/llm_service.py`
- Trigger: Triggering the `youtube_url` stream fallback branch when `is_gemini4` is `False`.
- Workaround: None in UI; requires passing `lang=lang` at `app/llm_service.py` line 1065.

**Shared mutable dictionaries returned from in-memory caches:**
- Issue: `_cache_get` (`app/youtube_service.py` lines 66-80) returns cached `dict` objects (including nested `formatted_segments` and `video_frames` lists) directly by reference without copying.
- Symptoms: Any caller modifying returned metadata or transcript dicts mutates the shared cache entry for subsequent requests.
- Files: `app/youtube_service.py`
- Trigger: In-process callers mutating `metadata` or `transcript_result` returned by `get_video_metadata` / `get_video_transcript`.
- Workaround: Return shallow/deep copies or treat cached dicts as strictly immutable.

**Streaming `meta` header displays client-estimated `thinking_level` and raw `lemonade:` prefix before `done`:**
- Issue: During NDJSON streaming (`app/static/app.js` lines 854-857, 720-744), the `meta` event invokes `populateResultHeader(..., effectiveModel)` using the raw UI `thinkingSelect.value` (which is not clamped to `high` for Argon/Carbon if previously set to `xhigh` via DOM/state, and shows `lemonade:<id>` if `effectiveModel` lacks translation in the `startsWith('lemonade:')` branch—actually `lemonade:<id>` converts to `Lemonade (<id>)`, while `thinking_level` is not normalized).
- Symptoms: The model badge can briefly show an unnormalized reasoning level until the `done` event replaces it with `data.model_used`.
- Files: `app/static/app.js`
- Trigger: Streaming summary requests before `done` arrives.
- Workaround: Overwritten when `done` event arrives (`app/static/app.js` line 872).

**Language switch mid-flight overwrites active status/error messages:**
- Issue: `setLanguage` (`app/static/app.js` lines 398-408) overwrites all `[data-i18n]` elements indiscriminately, resetting `#loading-status` (`data-i18n="loadingTitle"`) and `#error-title` (`data-i18n="errorTitleDefault"`) even when a stage-specific loading message or classified error title is currently displayed.
- Symptoms: Switching `EN` / `EN-FR` / `FR` while a request is streaming or an error banner is open reverts the status/error heading to generic defaults.
- Files: `app/static/app.js`, `app/static/index.html`
- Trigger: Clicking a language button during active summarization or while an error is shown.
- Workaround: Re-run or ignore until completion.

## Security Considerations

**Unauthenticated LAN exposure with shared host API keys and expensive compute endpoints:**
- Risk: `run.py` line 98 binds `HOST=0.0.0.0` by default. `app/main.py` has no authentication, rate limiting, or origin (`Sec-Fetch-Site` / CORS) restrictions on `/api/summarize`, `/api/summarize/stream`, `/api/summarize-upload`, `/api/summarize-upload/stream`, or `/api/lemonade/models`. Any host on the local network can invoke `yt-dlp` downloads, 500 MB uploads, Whisper CPU/NPU transcription, or consume the server's `GEMINI_API_KEY` / `LEMONADE_API_KEY`.
- Files: `run.py`, `app/main.py`, `README.md`
- Current mitigation: `README.md` line 153 documents setting `HOST=127.0.0.1` on untrusted networks.
- Recommendations: Default `HOST` to `127.0.0.1` (requiring explicit `--lan` or `HOST=0.0.0.0`), add per-IP rate limiting / upload concurrency caps, and enforce `Sec-Fetch-Site` / `Origin` checks on mutating POST routes.

**Missing Content-Security-Policy (CSP) on the main FastAPI web app:**
- Risk: `add_security_headers` (`app/main.py` lines 110-127) sets `X-Content-Type-Options`, `Referrer-Policy`, and `X-Frame-Options`, but omits a `Content-Security-Policy` header (unlike `deck-site/src/_head.html` line 7). Meanwhile `app/static/index.html` lines 13-25 loads Google Fonts and FontAwesome from external CDNs (`fonts.googleapis.com`, `cdnjs.cloudflare.com`), breaking 100% offline icon/font rendering and expanding third-party script/style trust surface.
- Files: `app/main.py`, `app/static/index.html`
- Current mitigation: Locally vendored `marked.min.js` and `purify.min.js` (`app/static/vendor/`), `integrity` SRI hash on FontAwesome CSS, and `safeSetHTML` (`app/static/app.js` lines 40-53) for Markdown rendering.
- Recommendations: Add an explicit CSP response header in `app/main.py` (`script-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `frame-src https://www.youtube.com`) and consider vendoring FontAwesome CSS/webfonts locally if full offline UI fidelity is required.

**Remaining `innerHTML` sinks in `app/static/app.js`:**
- Risk: Five DOM updates in `app/static/app.js` assign `innerHTML` directly (lines 344, 405, 541, 688, 750) instead of constructing DOM nodes with `textContent` or `safeSetHTML`. While dynamic strings at lines 344, 541, 688, and 750 are wrapped in `escapeHtml()`, omitting `escapeHtml()` in a future edit would introduce XSS from YouTube channel names, filenames, or model metadata.
- Files: `app/static/app.js`
- Current mitigation: `escapeHtml()` helper (`app/static/app.js` lines 26-34) wraps dynamic interpolations at those sites, and summary Markdown uses `safeSetHTML` (`setHTML` / `DOMPurify`).
- Recommendations: Replace all remaining `innerHTML` assignments in `app/static/app.js` with `document.createElement` + `textContent` (matching the strict no-`innerHTML` discipline used in `deck-site/`).

**Prompt injection via untrusted video titles, transcripts, and `custom_context`:**
- Risk: `_build_summary_prompt` (`app/llm_service.py` lines 1084-1246) concatenates untrusted YouTube metadata (`title`, `author`), `transcript_text`, and `custom_context` into a single markdown-delimited prompt sent as a single `role: "user"` message (`_build_lemonade_messages` line 389). Adversarial text in captions or descriptions can override formatting or summary instructions.
- Files: `app/llm_service.py`
- Current mitigation: `SummarizeRequest` bounds `custom_context` (`max_length=8000`) and `url` (`max_length=2048`), and `_fit_transcript_to_budget` caps transcript size.
- Recommendations: Separate system instructions (`role: "system"` / `system_instruction`) from untrusted transcript/metadata content and clearly fence untrusted inputs.

**Unredacted exception strings in `app/main.py` and plaintext LAN key transport:**
- Risk: Top-level exception handlers in `app/main.py` (lines 319-321, 411-415, 534-536, 670-674) return `str(exc)` without calling `_scrub_secret` (`app/llm_service.py` lines 85-91). Additionally, when accessed over LAN (`http://<lan_ip>:8000`), optional user-supplied `api_key` values traverse the local network without TLS.
- Files: `app/main.py`, `app/llm_service.py`
- Current mitigation: `app/llm_service.py` scrubs `api_key` in LLM error paths and `httpcore` logging is set to `WARNING` (`app/main.py` line 47).
- Recommendations: Pass any caught error messages in `app/main.py` through `_scrub_secret` and document TLS/localhost recommendations for custom API keys.

## Performance Bottlenecks

**Non-pooled synchronous `httpx.Client` instances and full-WAV multipart uploads:**
- Problem: Every call to `detect_loaded_lemonade_asr_model` (`app/transcription_service.py` line 240), `_transcribe_with_lemonade_asr` (line 419), `_fetch_lrclib_lyrics` (`app/youtube_service.py` line 283), and `yt-dlp` subtitle fetch (`app/youtube_service.py` line 611) constructs and tears down a new `httpx.Client`. Furthermore, `_extract_wav_16k_mono` (`app/transcription_service.py` lines 285-318) decodes the entire audio stream to an uncompressed 16 kHz PCM WAV (~115 MB/hour) on temp disk before posting the whole file to Lemonade ASR.
- Files: `app/transcription_service.py`, `app/youtube_service.py`
- Cause: Per-call `with httpx.Client(...)` blocks and single-shot WAV transcoding.
- Improvement path: Reuse a shared `httpx.Client` (with lifecycle cleanup) and consider chunking long audio files for Lemonade ASR or streaming compressed audio when supported.

**Sequential 3-stage fallback in `generate_summary_with_gemini`:**
- Problem: When `is_gemini4` is `True` and `youtube_url` is absent, `generate_summary_with_gemini` (`app/llm_service.py` lines 825-905) attempts SDK `interactions.create`, then raw REST `POST /v1beta/interactions` (`timeout=180.0`), then SDK `models.generate_content` sequentially if non-fatal errors occur.
- Files: `app/llm_service.py`
- Cause: Defensive fallback across SDK vs. REST Interactions API endpoints without a tighter overall deadline.
- Improvement path: Enforce an overall request deadline/budget across fallbacks and skip redundant REST retries when the SDK already returned a definitive API error.

**Full upload written to disk before streaming response starts:**
- Problem: `/api/summarize-upload/stream` (`app/main.py` lines 567-576) saves the entire upload (up to `MAX_UPLOAD_BYTES` = 500 MB) to `tempfile.mkdtemp` before returning `StreamingResponse`.
- Files: `app/main.py`
- Cause: FastAPI `UploadFile` is read completely prior to entering `_upload_event_stream`.
- Improvement path: Enforce a concurrent upload cap or track active temp directories, and document reverse-proxy upload/stream timeout settings.

**Repeated regex/DOM scans on `app.js` language switches:**
- Problem: `setLanguage` (`app/static/app.js` lines 398-408) queries and re-renders all `[data-i18n]` elements and rebuilds `<option>` nodes in `#lemonade-model-select` on every toggle.
- Files: `app/static/app.js`
- Cause: Full DOM pass per language switch.
- Improvement path: Low impact at current DOM size, though caching element references would clean up coupling.

## Fragile Areas

**Global PyAV `av.open` monkey-patch without locking:**
- Files: `app/transcription_service.py` (lines 29-53)
- Why fragile: `_ensure_pyav_compat()` mutates `av.open` globally without holding a lock and catches any `TypeError` to strip `metadata_errors` and retry. Genuine `TypeError`s from invalid arguments to `av.open` are retried once before failing, and concurrent first calls can double-wrap `av.open`.
- Safe modification: Guard `_ensure_pyav_compat()` with `_model_lock` and inspect the `TypeError` message (or signature via `inspect.signature`) before retrying without `metadata_errors`.
- Test coverage: `test_visual_video_frame_extraction` (`tests/test_backend.py`) exercises `av.open` indirectly, not the `TypeError` fallback path itself.

**Hardcoded speculative Gemini 4 model names and `Api-Revision` header:**
- Files: `app/llm_service.py` (lines 32-49, 146-209, 844-857), `app/static/index.html` (lines 230-318), `app/static/app.js` (lines 561-603, 720-744)
- Why fragile: Model identifiers (`gemini-4-hydrogen`, `gemini-4-neon`, `gemini-4-argon`, `gemini-4-carbon`, `gemini-3.8-flash`), `thinking_level` (`xhigh` gating), and `"Api-Revision": "2026-05-20"` are duplicated across backend string-matching helpers and frontend HTML/JS conditionals.
- Safe modification: Drive capability flags (`supports_xhigh`, canonical model IDs, display labels) from a single backend capability registry or `/api/models` metadata instead of substring checks (`"neon" in low`, `"flash" in low`).
- Test coverage: `test_model_resolution` (`tests/test_backend.py`) verifies mapping strings, not live API acceptance of model IDs or `Api-Revision`.

**`yt-dlp` and YouTube DOM/extractor coupling:**
- Files: `app/youtube_service.py` (lines 320-453, 547-697)
- Why fragile: YouTube frequently changes caption/stream signatures, causing `youtube-transcript-api` or `yt-dlp` format strings (`best[ext=mp4][height<=360]...`) to break or fail silently (`_QuietYtdlpLogger` swallows info/warnings and logs errors only at `DEBUG`).
- Safe modification: Preserve fallback chains (`youtube-transcript-api` -> `yt-dlp` subtitles -> `LRCLIB` / `faster-whisper` -> keyframes -> description/chapters) and surface structured failure reasons in debug/trace logs.
- Test coverage: No automated mock tests cover `yt-dlp` subtitle/audio extraction or `_parse_vtt_or_json3`.

**`run.py` auto-reexec into `.venv` and `8.8.8.8` UDP socket probe:**
- Files: `run.py` (lines 12-32, 60-65)
- Why fragile: `get_lan_ip()` connects a UDP socket to `8.8.8.8:80` on startup (falling back to `127.0.0.1` when offline/sandboxed). On Windows, auto-reexec uses `subprocess.call` which spawns a nested Python process that does not replace the parent PID, and `uvicorn` reload (`DEV_RELOAD=true` default) watches `app/` while leaving `run.py` and `static/` edits outside Python reload semantics.
- Safe modification: Keep the `try/except` fallback in `get_lan_ip()` and consider defaulting `DEV_RELOAD` to `false` in production/demo startup scripts.
- Test coverage: `run.py` has no automated tests.

## Scaling Limits

**Per-process in-memory caches and semaphores:**
- Current capacity: `_metadata_cache` and `_transcript_cache` (`app/youtube_service.py` lines 26-28, 41-43) cap at 128 items (16 visual-frame items, 1-hour TTL) per process; `_transcription_semaphore` (`app/transcription_service.py` lines 25-26) caps concurrent Whisper/PyAV jobs at `MAX_CONCURRENT_TRANSCRIPTIONS` (default `2`) per process; `_gemini_clients` (`app/llm_service.py` lines 52, 80) caches up to 16 SDK clients per process.
- Limit: Running multiple Uvicorn workers (`--workers > 1`) multiplies RAM/CPU load (`N_workers × 2` Whisper jobs and duplicated model weights in RAM) and fragments caches across workers.
- Scaling path: Keep single-worker Uvicorn with async I/O + bounded thread pool for local desktop/LAN use, or move job queuing and metadata caching to an external worker/Redis store for multi-worker deployment.

**Disk exhaustion risk from concurrent large media uploads:**
- Current capacity: `MAX_UPLOAD_BYTES` defaults to 500 MB per upload (`app/main.py` line 74), written to system temp (`tempfile.mkdtemp`).
- Limit: Concurrent uploads are not bounded before disk write, and if a client aborts mid-upload on `/api/summarize-upload/stream` before `_upload_event_stream` runs its `finally` block, temp files may linger until GC/connection close or crash.
- Scaling path: Enforce an upload concurrency semaphore or total temp-dir quota and periodically sweep stale `upload_*` / `yt_media_*` temp directories.

**Transcript budget truncation on multi-hour videos:**
- Current capacity: `MAX_TRANSCRIPT_CHARS` defaults to `120000` (`app/llm_service.py` line 24), sampling 25% intro, 5 middle windows (45%), and 25% outro (`_fit_transcript_to_budget` lines 211-252).
- Limit: Long conferences or multi-hour streams lose intermediate context (~30%+ gaps between middle windows) even when Gemini 4's 1M-token window could accommodate far more text, while local Lemonade models with smaller `ctx_size` (e.g., 8k–32k tokens) can still overflow 120k chars (~30k tokens) plus prompt/frames.
- Scaling path: Compute `max_chars` dynamically from the selected model's reported `context_length` (available from `/api/lemonade/models`) vs. Gemini's 1M context window.

## Dependencies at Risk

**`google-genai>=1.0.0` (unbounded upper version & preview Interactions API):**
- Risk: `requirements.txt` line 3 has no upper version bound (`google-genai>=1.0.0`). `app/llm_service.py` lines 740-748 and 844-861 rely on `client.interactions.create(...)` and `POST /v1beta/interactions` with hardcoded `"Api-Revision": "2026-05-20"` and `"thinking_level"`, which are sensitive to SDK/API schema changes.
- Impact: Upgrading `google-genai` or Google deprecating the `2026-05-20` API revision can break Gemini 4 reasoning requests.
- Migration plan: Pin a tested `google-genai` minor range in `requirements.txt` and add mocked integration tests against the expected Interactions request/response shapes.

**`yt-dlp>=2024.0.0` (unbounded upper version & upstream YouTube churn):**
- Risk: `requirements.txt` line 5 pins only a 2024 lower bound. YouTube regularly rotates player JS/cipher logic, breaking older `yt-dlp` builds or changing `extract_info` fields.
- Impact: Caption-less YouTube audio/visual fallback (`app/youtube_service.py` lines 345-446, 550-688) silently degrades to description/chapters or failure.
- Migration plan: Document periodic `yt-dlp` upgrades and surface actionable diagnostics when `yt-dlp` fails due to extractor breakage.

**`faster-whisper` + `av` (PyAV >= 17 `metadata_errors` incompatibility):**
- Risk: `requirements.txt` lines 6-7 allow `faster-whisper>=1.0.0,<2.0.0` and `av>=12.0.0,<21.0.0`. `faster-whisper` passes `metadata_errors` to `av.open`, which PyAV >= 17 removed, requiring the runtime monkey-patch `_ensure_pyav_compat` (`app/transcription_service.py` lines 29-53).
- Impact: Future `av` or `faster-whisper` releases could alter `av.open` behavior or break the `TypeError` workaround.
- Migration plan: Pin compatible `av` / `faster-whisper` bounds or remove the shim once `faster-whisper` drops `metadata_errors`.

**External CDN assets in `app/static/index.html`:**
- Risk: `app/static/index.html` lines 13-25 load Google Fonts (`fonts.googleapis.com`) and FontAwesome 6.4.0 (`cdnjs.cloudflare.com`) over the internet, whereas Markdown rendering (`app/static/vendor/marked.min.js`, `purify.min.js`) and `deck-site/` are 100% locally vendored.
- Impact: Offline/airgapped demos lose icon glyphs (FontAwesome) and custom typography, and CDN outages affect UI polish.
- Migration plan: Vendor FontAwesome CSS/woff2 subsets under `app/static/vendor/` or replace icons with inline SVGs.

## Missing Critical Features

**No automated test runner configuration or CI pipeline:**
- Problem: Tests in `tests/` are mostly standalone `__main__` scripts (`tests/test_backend.py`, `tests/test_api_endpoints.py`, `tests/test_errors.py`) rather than a unified `pytest` / `unittest` suite, and there is no `.github/workflows/` CI or pre-commit automation.
- Blocks: One-command regression verification across backend, endpoint streaming, and `deck-site/` build/sync checks.

**No dark mode support in the main summarizer web UI (`app/static/style.css`):**
- Problem: While `deck-site/` implements 3-state `system`/`light`/`dark` theming via `light-dark()` (`deck-site/css/base.css`, `deck-site/js/app.js`), the FastAPI app UI (`app/static/style.css`, `app/static/index.html`) is light-mode only with hardcoded light palette variables (`--bg-page: #F8FAFC`, `--card-bg: #FFFFFF`).
- Blocks: OS dark-mode respect and visual consistency between the talk companion site and the live app.

**No health/readiness endpoint on the FastAPI app (`app/main.py`):**
- Problem: `app/main.py` has no `/health` or `/ready` endpoint reporting Whisper cache readiness, Lemonade Server connectivity, or configured provider status (this info is only printed to stdout at startup in `run.py` lines 106-129).
- Blocks: Container/Cloud Run health probes and programmatic status checks.

## Test Coverage Gaps

**Live-network and live-localhost dependencies in unit tests:**
- What's not tested: Isolated behavior of `test_youtube_metadata_and_transcript` (`tests/test_backend.py` lines 450-462) and `res_local_404` (`tests/test_errors.py` lines 25-37), both of which hit real external/localhost sockets without mocks. `test_youtube_metadata_and_transcript` passes even when `transcript_res["success"]` is `False`.
- Files: `tests/test_backend.py`, `tests/test_errors.py`
- Risk: Tests produce non-deterministic results offline or behind proxies and mask regressions in error classification.
- Priority: High

**Gemini Interactions API, REST fallback, and streaming paths untested:**
- What's not tested: `generate_summary_with_gemini`, `_stream_summary_with_gemini`, `_sync_sdk_generate`, and `_is_fatal_api_error` (`app/llm_service.py` lines 643-660, 729-1081) have zero mocked unit/integration tests covering SDK Interactions, REST `v1beta/interactions` fallback, `video_frames` multimodal parts, or YouTube URI parts.
- Files: `app/llm_service.py`, `tests/test_backend.py`, `tests/test_errors.py`
- Risk: Regressions like the dead streaming branch (`app/llm_service.py` lines 994-1081) and missing `lang=lang` forwarding (line 1065) go undetected.
- Priority: High

**Lemonade streaming and vision-fallback paths untested:**
- What's not tested: `_stream_summary_with_lemonade` (`app/llm_service.py` lines 509-641) and the non-200 multimodal-to-text retry in `generate_summary_with_lemonade` (lines 436-438) and `_stream_summary_with_lemonade` (lines 554-570).
- Files: `app/llm_service.py`
- Risk: SSE parsing edge cases, 401/403/404 handling in stream mode, or text-only fallback for non-vision Lemonade models can break silently.
- Priority: High

**YouTube `yt-dlp` fallback, `_parse_vtt_or_json3`, and LRCLIB lyrics lookup untested:**
- What's not tested: `_parse_vtt_or_json3`, `_fetch_lrclib_lyrics`, `_extract_youtube_song_audio_transcript`, and `get_video_transcript` Attempt 2 (`app/youtube_service.py` lines 193-453, 547-697).
- Files: `app/youtube_service.py`
- Risk: Caption parsing bugs, `yt-dlp` option regressions, or Song Mode LRCLIB formatting issues are only discovered during live runs.
- Priority: Medium

**Upload streaming happy path and frontend JS/DOM behavior untested:**
- What's not tested: `/api/summarize-upload/stream` (`app/main.py` lines 542-683) success/visual-fallback flow is not covered in `tests/test_api_endpoints.py` (only `whisper_unavailable` error is tested), and `app/static/app.js` + `deck-site/js/*.js` have no automated browser/DOM test coverage.
- Files: `app/main.py`, `tests/test_api_endpoints.py`, `app/static/app.js`, `deck-site/js/app.js`, `deck-site/js/diagram.js`, `deck-site/js/scorecard.js`
- Risk: Frontend regressions in NDJSON chunk buffering, `safeSetHTML`, i18n switching, or upload streaming progress stages are caught only by manual testing.
- Priority: Medium

---

*Concerns audit: 2026-12-16*
