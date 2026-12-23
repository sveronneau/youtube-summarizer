# Google Developer Groups — Prompt. Build. Ship. • AI Video & Song Summarizer

Bilingual (**EN / FR**) AI-powered YouTube and local media (video/audio) summarizer built for **"Prompt. Build. Ship."** (**Google Developer Groups — Show & Tell · Follow-Along Session for Builders**).

The session takes one task—summarizing a video—and shows five ways builders can tackle it, ready to follow along live or afterward. **This repository is the app behind Ways 2 and 3.** Ways 1, 4, and 5 live elsewhere and are summarized below so you can reproduce the entire set.

📊 **Talk slides / Diapositives :** [DECK.md](./DECK.md) (`Release 31`, 27 slides) · [Google Slides](https://docs.google.com/presentation/d/1i-ieLYZEYNI8sJBeOQ2NtxfSNQqWbFaN4cOuw8AxfA4/edit) · 🌐 **Interactive website / Site interactif :** [deck-site/](./deck-site/README.md) (open `deck-site/index.html`)

---

## 🖐️ One task, five ways / Une tâche, cinq façons

| # | Way / Façon | Interface | App | Video input | Model | Hosted |
|---|---|---|---|---|---|---|
| 1 | All-in on Google Cloud | Web form | Flask | YouTube URL (Gemini watches it) | `gemini-4-hydrogen` via Agent Platform | Cloud Run |
| 2 | Local + Gemini API (**this repo**) | HTML + JS | FastAPI | Captions → Lemonade NPU / Whisper → keyframes | Gemini 4 Hydrogen · Neon · Argon · Carbon | `localhost:8000` |
| 3 | Fully local + Gemma 4 (**this repo**) | HTML + JS | FastAPI | Local file → `whisper-v3-turbo-FLM` (NPU) → keyframes | Loaded local models via **Lemonade Server** | Your laptop |
| 4 | Full SaaS | Generated | Generated | YouTube URL | `gemini-4-hydrogen` via Gemini API | Cloud Run (AI Studio) |
| 5 | Why build it at all? | `notebook.google` | — | YouTube source | Gemini (managed) | Google SaaS |

### Way 1 — All-in on Google Cloud (the codelab, finished)

**Stack:** Cloud Shell Editor, Cloud Code Flask template, Python + Flask, `google-genai` SDK on Agent Platform (formerly Vertex AI), `gemini-4-hydrogen`, Cloud Build, Cloud Run.

1. The form posts the YouTube link and an optional extra prompt to `/summarize`.
2. Flask wraps the link as a video part and sends it to Gemini with the prompt.
3. Gemini fetches the video itself and processes the frames and the audio.
4. The summary comes back and Flask renders it.
5. Deploy with `gcloud run deploy --source .` — Cloud Build makes the container (no Dockerfile), Cloud Run serves it.

Not in this repo. Follow the codelab: <https://codelabs.developers.google.com/devsite/codelabs/build-youtube-summarizer>.

**Three edits are needed for the codelab to work:**

| File | Codelab says | Change to |
|---|---|---|
| `app.py` | `PROJECT_ID = "REPLACE_WITH_YOUR_PROJECT_ID"` | your own Google Cloud project ID |
| `app.py` | client location `us-central1` | `global` |
| `templates/index.html` | model `gemini-2.0-flash-001` (retired) | `gemini-4-hydrogen` |

The first is expected and easy to miss; the other two are not in the codelab's instructions. The location is the one the app uses to call the model, not the Cloud Run region you deploy to.

### Way 2 — Local app + Gemini API (this repo, Wi-Fi on)

**Stack:** FastAPI + Uvicorn, zero-build HTML/CSS/JS frontend, `youtube-transcript-api`, `yt-dlp`, PyAV + Pillow, Lemonade Server ASR (`whisper-v3-turbo-FLM` on NPU) with `faster-whisper` CPU fallback, `google-genai` SDK (Interactions API), key in `.env` (or optional UI key drawer).

1. The app validates the YouTube link and fetches the title and channel.
2. It fetches the captions (`youtube-transcript-api`).
3. No captions: it downloads the audio (`yt-dlp`) and transcribes it locally via loaded Lemonade ASR (`whisper-v3-turbo-FLM` on NPU) or `faster-whisper` CPU fallback.
4. No speech: it extracts up to 8 evenly spaced keyframes (PyAV + Pillow) for multimodal analysis.
5. It builds one structured prompt: executive summary, key points, your optional context, and output language.
6. It calls the chosen Gemini 4 model (**Hydrogen**, **Neon**, **Argon**, or **Carbon**) at the selected reasoning depth (`thinking_level`, defaulting to `medium`) and streams the answer over NDJSON.
7. The browser renders the Markdown safely offline (vendored `marked` + `DOMPurify`). "View Transcript" shows exactly what the model read.

An uploaded local file skips steps 1–2 and goes straight to Whisper / keyframe extraction.

### Way 3 — Fully local + Gemma 4 via Lemonade Server (this repo)

**Stack:** The same FastAPI app, PyAV 16 kHz mono WAV extraction, `faster-whisper` (cached CPU fallback), plus a local **Lemonade Server** runtime with **loaded-only model & ASR discovery**:
- **Lemonade Server** (`127.0.0.1:13305`) — discovers loaded LLMs & ASR models via `GET /api/v1/health` (`all_models_loaded` with `model_loaded` fallback; LLMs exposed at `/api/lemonade/models`), auto-prefers `whisper-v3-turbo-FLM` (NPU) via `POST /api/v1/audio/transcriptions` (falling back to `Whisper-Large-v3-Turbo` or CPU `faster-whisper`), and generates/streams summaries via `POST /api/v1/chat/completions`.

1. The uploaded media file is saved to a temporary file.
2. PyAV extracts a 16 kHz mono WAV and sends it to `whisper-v3-turbo-FLM` (NPU) via Lemonade Server when loaded (or falls back to CPU `faster-whisper`; PyAV + Pillow extract up to 8 keyframes if there is no speech).
3. The same structured prompt as Way 2 is built.
4. It goes over localhost HTTP to whichever loaded model you picked in the **Lemonade** selector, streaming tokens back to the browser.
5. The temporary file is deleted. Nothing leaves your machine.

During the live Show & Tell, Wi-Fi stays on to stream the event while live **Lemonade Server** logs prove that both audio extraction (`whisper-v3-turbo-FLM` on NPU) and model inference (Gemma 4) run 100% locally. When truly offline, local uploaded files work without any internet access once `whisper-v3-turbo-FLM` is loaded in Lemonade or `python run.py --warmup` has cached `faster-whisper` on disk (the startup banner then shows `Whisper CPU: ✅ Cached offline`); a YouTube link still requires internet access. Plan for ~16 GB RAM and ~10 GB disk when running local models like Gemma 4 (`Gemma-4-E4B-it-GGUF`) alongside `whisper-v3-turbo-FLM` (0.61 GB).

### Way 4 — Full SaaS (AI Studio Build)

**Stack:** AI Studio Build mode, a generated web app, the Gemini API (`gemini-4-hydrogen`), Cloud Run through the Starter Tier.

1. Describe the app in one sentence, for example: *"Build a web app that summarizes a YouTube video from a link, with a choice of style: short, detailed, or like I'm five."*
2. The agent generates the code and a live preview.
3. Test it and adjust by chatting.
4. *Publish* deploys it to Cloud Run and returns a public URL.

Not in this repo: <https://aistudio.google.com>.

### Way 5 — Why build it at all? (Gemini Notebook)

**Stack:** Gemini Notebook (formerly NotebookLM). No code.

1. Add the YouTube link as a source.
2. Notebook ingests it, mostly the transcript.
3. Ask for a summary; the answer cites the source.
4. Optionally, Audio Overview turns it into a two-host podcast.

Not in this repo: <https://notebook.google>.

---

## ✨ Features / Fonctionnalités

- **📺 YouTube & local media**: Any YouTube link (watch, shorts, live, youtu.be, embed) or local file (`.mp4`, `.mkv`, `.mov`, `.avi`, `.webm`, `.m4v`, `.mp3`, `.wav`, `.m4a`, `.flac`, `.ogg`, `.aac`).
- **🎬 Audio and visual fallback**: Captions → Lemonade NPU speech transcription (`whisper-v3-turbo-FLM` via `/api/v1/audio/transcriptions`) with offline CPU fallback (`faster-whisper`) → up to 8 visual keyframes (`PyAV` + `Pillow`) for silent videos, plus native YouTube multimodal fallback on Gemini.
- **🎵 Song mode**: Optional 2nd-pass lyrics extraction with `LRCLIB` lookup and music-tuned Faster-Whisper fallback when captions are missing.
- **🍋 Local Lemonade Server (loaded-only discovery)**: Only currently loaded LLM/vision models appear in the dropdown (`/api/lemonade/models` via `/api/v1/health`), loaded ASR (`whisper-v3-turbo-FLM` NPU > `Whisper-Large-v3-Turbo`) is auto-detected for audio transcription, and Markdown renders cleanly via offline-vendored `marked` + `DOMPurify`.
- **☁️ Gemini 4 family (Interactions API)**: **Gemini 4 Hydrogen** (`gemini-4-hydrogen`), **Gemini 4 Neon** (`gemini-4-neon`), **Gemini 4 Argon** (`gemini-4-argon`), and **Gemini 4 Carbon** (`gemini-4-carbon`) with configurable `thinking_level` (`medium` default; `xhigh` unlocked on Hydrogen and Neon) and an optional per-request API key drawer. Neon, Argon, and Carbon require a paid-tier key.
- **⚡ Live NDJSON streaming & export**: Real-time Markdown streaming (`/api/summarize/stream`, `/api/summarize-upload/stream`) with stage announcements, one-click cancel, collapsible transcript viewer, clipboard copy, and `.md` download (batch JSON routes `/api/summarize` and `/api/summarize-upload` also included).
- **🌐 Accessible bilingual web UI (`EN` / `EN-FR` / `FR`)**: Zero-build HTML5/CSS3/ES6+ frontend with progressive enhancement (`:has()`, `appearance: base-select`, `field-sizing: content`, fluid `clamp()` typography, live status regions). In bilingual mode the model outputs English first, then French.

---

## 🚀 Quick Start / Démarrage rapide

### 1. Prerequisites
- **Python 3.10+** (**3.12** recommended)
- **Lemonade Server** (optional, for Way 3 & NPU ASR): load a Gemma 4 model (e.g. `Gemma-4-E4B-it-GGUF`) **and** `whisper-v3-turbo-FLM` (NPU) in Lemonade Server on port `13305` and click **Refresh** in the UI (`faster-whisper` runs as automatic CPU fallback)
- **Gemini API key** (optional, for Way 2): set `GEMINI_API_KEY` in `.env`, or paste it per request in the UI

### 2. Installation

**macOS / Linux:**
```bash
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env
```

**Windows (PowerShell):**
```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
```

### 3. Configuration & Run

Edit `.env` as needed (already gitignored):
- `GEMINI_API_KEY` — Gemini API key for Way 2 (optional if entered in the UI)
- `LEMONADE_HOST` — Lemonade Server base URL (default `http://127.0.0.1:13305`)
- `LEMONADE_API_KEY` — Optional Bearer token if your Lemonade Server enables auth
- `LEMONADE_DEFAULT_MODEL` — Fallback Lemonade model ID when none is selected (default `Gemma-4-E4B-it-GGUF`)
- `LEMONADE_ASR_ENABLED` — Auto-detect loaded Lemonade ASR models via `/api/v1/health` (`1` default; set `0` to force CPU `faster-whisper`)
- `HOST` / `PORT` / `DEV_RELOAD` / `LOG_LEVEL` / `MAX_CONCURRENT_TRANSCRIPTIONS` — server bind (`0.0.0.0:8000` by default), reload, log verbosity (`info` default; `debug` / `trace` supported), and Whisper concurrency cap (`2`)

**macOS / Linux:**
```bash
.venv/bin/python run.py --warmup   # once while online: caches Faster-Whisper offline
.venv/bin/python run.py            # add --trace or --log-level debug for verbose logs
```

**Windows (PowerShell):**
```powershell
.\.venv\Scripts\python.exe -X utf8 run.py --warmup   # once while online
.\.venv\Scripts\python.exe -X utf8 run.py            # add --trace or --log-level debug for verbose logs
```

Open `http://localhost:8000`.

By default the server listens on `0.0.0.0`, so devices on your local network can reach it and use any configured `.env` keys. On an untrusted network, bind localhost only (`HOST=127.0.0.1`). Keep `.env` out of Git.

---

## 🧪 Tests

**macOS / Linux:**
```bash
.venv/bin/python -m tests.test_backend
.venv/bin/python -m tests.test_errors
.venv/bin/python -m tests.test_api_endpoints
.venv/bin/python -m tests.test_deck_sync
```

**Windows (PowerShell):**
```powershell
.\.venv\Scripts\python.exe -X utf8 -m tests.test_backend
.\.venv\Scripts\python.exe -X utf8 -m tests.test_errors
.\.venv\Scripts\python.exe -X utf8 -m tests.test_api_endpoints
.\.venv\Scripts\python.exe -X utf8 -m tests.test_deck_sync
```
