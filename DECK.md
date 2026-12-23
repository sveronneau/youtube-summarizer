# 📊 Prompt. Build. Ship. — Talk Slides / Diapositives de la conférence

> **Five Ways to Build a Gemini-Powered YouTube Summarizer and More.**
> **Cinq façons de bâtir un outil de synthèse YouTube avec Gemini et plus.**
>
> - **Community / Communauté :** `{ GDG }` — **Google Developer Groups** · Online / Live Session
> - **Format / Format :** Show & Tell · Follow-Along Session / Démo à suivre en direct
> - **Audience / Public cible :** Builders / Bâtisseurs
> - **Speaker / Conférencier :** Stacy Véronneau
> - **Google Slides :** <https://docs.google.com/presentation/d/1i-ieLYZEYNI8sJBeOQ2NtxfSNQqWbFaN4cOuw8AxfA4/edit>
> - **Version :** Release 31 (`2026-12-23 12:30`) — *Story Arc* (neutral Google/GDG branding, opening question, running scorecard, English-first, Builders Show & Tell / image de marque Google/GDG neutre, question d'ouverture, tableau de pointage progressif, anglais d'abord, démo pour bâtisseurs)
> - **Code (Ways 2 & 3 / Façons 2 & 3) :** [README.md](./README.md)
> - **Architecture :** one diagram per way, under slides 9, 13, 16, 20 and 23 / un diagramme par façon, sous les diapositives 9, 13, 16, 20 et 23

---

## Slide 1 — Prompt. Build. Ship.

**Five Ways to Build a Gemini-Powered YouTube Summarizer and More.**
*Cinq façons de bâtir un outil de synthèse YouTube avec Gemini et plus.*

- **Community / Communauté :** `{ GDG }` · **Google Developer Groups** (`Builders 2026`)
- **Format · Audience / Public cible :** Show & Tell · Follow-Along (Builders) / Démo à suivre en direct (Bâtisseurs)
- **Speaker / Conférencier :** Stacy Véronneau
- **Version :** Release 31 (`2026-12-23 12:30`)
- **AI Disclosure:** Claude and Gemini were used to generate this presentation.
- **Mention d'IA :** Claude et Gemini ont été utilisés pour générer cette présentation.

---

## Slide 2 — IF IT WORKS WITHOUT CODE… / SI ÇA MARCHE SANS CODE…

- **EN :** …why write any? The answer comes at the end, in three questions.
- **FR :** …pourquoi en écrire? La réponse à la fin, en trois questions.

---

## Slide 3 — On the menu / Au menu

*Roughly in this order. Roughly.* / *À peu près dans cet ordre. À peu près.*

- **Pacing / Rythme :** `⏱ ~45 min · Show & Tell · Follow-Along (Builders)` | `Démo à suivre en direct (Bâtisseurs)`

| Part / Partie | Timing | EN | FR | Preview / Aperçu |
|---|---|---|---|---|
| **01 · Intro** | `~2 min` | **Intro** — Who's talking and why you should (kinda) listen. | **Intro** — Qui parle et pourquoi écouter (un peu). | `💾 20+ floppies → ✨ AI agents` / `20+ disquettes → agents IA` |
| **02 · Demos** | `~30 min` | **One task, five ways** — Cloud, local, 100% local, SaaS, zero code. | **Une tâche, cinq façons** — Cloud, local, 100 % local, SaaS, zéro code. | `1` `2` `3` `4` `5` · `5 live demos · running scorecard` / `5 démos live · pointage en direct` |
| **03 · Verdict** | `~10 min` | **So, build it or not?** — *Prompt. Build. Ship* — when each approach wins. | **Alors, on code ou pas?** — *Prompt. Build. Ship* — quelle approche, et quand. | `PROMPT` `BUILD` `SHIP` · `3 questions · 1 decision rule` / `3 questions · 1 règle de choix` |

> **EN :** Same YouTube link, **5 live demos** — and a 3-question rule to decide when to **prompt, build, or ship**.
> **FR :** Même lien YouTube, **5 démos live** — et une règle en 3 questions pour choisir entre **prompt, build ou ship**.

---

## Slide 4 — Why listen to me? / Pourquoi m'écouter?

*From 20+ floppies to AI agents* / *De 20+ disquettes aux agents IA*

**Stacy Véronneau**
- **EN :** Senior Technical Solutions Advisor & Google Cloud Ambassador (Infra · Security) @ TELUS Digital
- **FR :** Conseiller principal en solutions techniques et ambassadeur Google Cloud (Infra · Sécurité) @ TELUS Numérique
- **Badges :** `GDE · Cloud (2026)` · `GDG Mentor · Eastern Canada` · `GDG Montréal` · `30 yrs Infra & Security`

| Act / Acte | Era / Période | EN | FR |
|---|---|---|---|
| **Act 1** | **💾 1995 · Infra & Security** | **30 years keeping systems up & locked down.** Dot-com Bubble, Great Cloud Migration & 20+ floppy-disk OS installs — Infra, Security & DevOps. | **30 ans à bâtir et sécuriser des systèmes.** Bulle Dot-com, Grande Migration cloud et OS sur 20+ disquettes — Infra, sécurité et DevOps. |
| **Act 2** | **☁️ 2006 → 2026 · Cloud & Community** | **S3 + EC2 pioneer → Cloud & GDG leader.** Early cloud (2006), Google Cloud Advocate (2018), GDG Montréal (2020), GDE & Mentor (2026). | **Pionnier S3 + EC2 → Leader Cloud et GDG.** Débuts cloud (2006), Évangéliste Google Cloud (2018), GDG Montréal (2020), GDE et mentor (2026). |
| **Act 3** | **✨ 2022 → Today · The Plot Twist** | **GenAI addict — not a full-time dev.** Today, an agent writes the code — and helped me build & ship all 5 demos you're about to see. | **Accro à l'IA — pas dev à temps plein.** Aujourd'hui, un agent écrit le code — et m'a aidé à bâtir et livrer les 5 démos qui suivent. |

> **EN :** **My lens tonight:** speed vs. cost vs. security — what actually ships, and the catch, no hype.
> **FR :** **Mon angle ce soir :** vitesse vs coût vs sécurité — ce qui livre vraiment, et le hic, sans fla-fla.

---

## Slide 5 — ONE TASK. FIVE WAYS. / UNE TÂCHE. CINQ FAÇONS.

- **EN :** Same video. Same prompt. Pick your level of laziness.
- **FR :** Même vidéo. Même prompt. Choisissez votre niveau de paresse.

---

## Slide 6 — Same task. Five ways. / Même tâche. Cinq façons.

*Link in, summary out. The rest? Your call.* / *Un lien entre, un résumé sort. Le reste? À vous de voir.*

**Pipeline :** `Link · Lien (YouTube)` → `App (your call · votre choix)` → `Model · Modèle (Gemini · Gemma)` → `Summary · Résumé (text · texte)`

| # | Lane / Voie | Way (EN) | Façon (FR) | Stack |
|---|---|---|---|---|
| **1** | `SHIP` | All-in on Google Cloud | Tout dans Google Cloud | Cloud Shell Editor · Cloud Run · Gemini |
| **2** | `BUILD` | Local + Gemini API | En local + API Gemini | Antigravity · FastAPI · Gemini API |
| **3** | `BUILD` | Fully local + Gemma 4 | Tout en local + Gemma 4 | Antigravity · FastAPI · Lemonade · Gemma 4 |
| **4** | `PROMPT` `SHIP` | Full SaaS. Let's go! | SaaS à fond. Let's go! | AI Studio · Build · Publish |
| **5** | `PROMPT` | Why build it at all? | Pourquoi coder, au fond? | Gemini Notebook |

> **EN :** *Prompt · Build · Ship*: three questions — answer at the end.
> **FR :** *Prompt · Build · Ship* : trois questions — réponse à la fin.

---

## Slide 7 — Way 1 · Façon 1 (`SHIP`)

### 1 · All-in on Google Cloud / Tout dans Google Cloud
*The codelab, finished* / *Le codelab, version terminée*

**Visual / Visuel :** `Google Cloud` · `Cloud Run` (`logo-cloud-run-text.png`, white pill / pastille blanche) · `YouTube` (`logo-youtube.png`)

---

## Slide 8 — The codelab · TL;DR / Le codelab en bref

*Paste a YouTube link. Gemini does the rest.* / *Collez un lien YouTube. Gemini s'occupe du reste.*

**UI Preview / Aperçu de l'interface (`amazing-gemini-app-….run.app`) :**
- **Title:** YouTube Summarizer
- **Input:** `youtube.com/watch?v=…`
- **Model:** `Gemini 4 Hydrogen`
- **Prompt:** `Additional prompt… e.g., "explain it to me like I am five years old"` → `[Summarize]`

| Key Point (EN) | Point clé (FR) |
|---|---|
| **~40 minutes** — At home, at your own pace | **≈ 40 minutes** — Chez vous, à votre rythme |
| **Python + Flask + a pinch of HTML** — All in Cloud Shell, nothing to install | **Python + Flask + un soupçon de HTML** — Tout dans Cloud Shell, rien à installer |
| **A live URL at the end** — On Cloud Run, ready to share with colleagues | **Une URL en ligne à la fin** — Sur Cloud Run, à partager avec vos collègues |

- **Codelab :** <https://codelabs.developers.google.com/devsite/codelabs/build-youtube-summarizer>
- **Visual / Visuel :** `YouTube` icon (`logo-youtube.png`) in app title · QR codes (English & French codelabs / codelabs en anglais et en français)
- ⚠️ **Three edits needed for the codelab to work / Trois ajustements requis pour que le codelab fonctionne** *(Google Slides highlights #3; `deck-site` & `README.md` show all 3)*:
  1. `app.py`: `PROJECT_ID = "REPLACE_WITH_YOUR_PROJECT_ID"` → your own Google Cloud project ID *(expected, easy to miss)*
  2. `app.py`: `location="us-central1"` → `location="global"` *(model API location, not your Cloud Run region)*
  3. `templates/index.html`: `gemini-2.0-flash-001` → `gemini-4-hydrogen` *(replaces retired Gemini 2.0 Flash)*

---

## Slide 9 — 1 · All-in on Google Cloud / Tout dans Google Cloud (`Ship@GDG` · `LIVE DEMO · DÉMO LIVE`)

*The codelab, finished* / *Le codelab, version terminée*

**Pipeline :** `YouTube (watch?v=…)` → `Cloud Run (Flask · Python)` → `Gemini (gemini-4-hydrogen)` → `Summary · Résumé (*.run.app)`

**Logos :** Stage 1 `YouTube` (`logo-youtube.png`) · Stage 2 `Cloud Run` (`logo-cloud-run-icon.png`)

| Section / Volet | English | Français |
|---|---|---|
| **THE PITCH / EN BREF** | Browser only. Cloud Shell Editor to code, Cloud Run to serve, Gemini watches the video for you. | Juste un navigateur. Cloud Shell Editor pour coder, Cloud Run pour héberger, et Gemini regarde la vidéo à votre place. |
| **GREAT FOR / IDÉAL POUR** | A shareable public URL, nothing to install, Google Cloud access control and security baked in. | Une URL publique à partager, rien à installer, les accès et la sécurité de Google Cloud inclus. |
| **THE CATCH / LE HIC** | Needs a project with billing. And remember to delete everything after the demo. | Il faut un projet avec la facturation activée. Et pensez à tout supprimer après la démo. |

```bash
gcloud run deploy --source .
```

### 🧭 Architecture *(not on the slide / hors diapositive)*

```mermaid
flowchart LR
  subgraph B["Browser · Navigateur"]
    F["Web form · Formulaire web<br/>YouTube link + prompt / lien YouTube + prompt"]
  end
  subgraph GC["Google Cloud"]
    CR["Cloud Run<br/>Flask · app.py · /summarize<br/>google-genai SDK"]
    AP["Agent Platform<br/>gemini-4-hydrogen<br/>location: global"]
    CB["Cloud Build<br/>buildpacks · no Dockerfile / sans Dockerfile"]
    CS["Cloud Shell Editor<br/>gcloud run deploy --source ."]
  end
  subgraph NET["Internet"]
    YT["YouTube<br/>video · vidéo"]
  end
  F -->|"1"| CR
  CR -->|"2"| AP
  AP -->|"3"| YT
  AP -->|"4"| CR
  CR -->|"5"| F
  CS -.->|"A"| CB
  CB -.->|"B"| CR
  class F,CR,AP,CB,CS,YT box;
  classDef box fill:#FFFFFF,stroke:#1E1E1E,stroke-width:1.5px,color:#1E1E1E;
  classDef off fill:#F8F9FA,stroke:#9AA0A6,stroke-dasharray:4 3,color:#9AA0A6;
  style GC fill:#E8F0FE,stroke:#1E1E1E,color:#1E1E1E
  style B fill:#F1F3F4,stroke:#1E1E1E,color:#1E1E1E
  style NET fill:#F1F3F4,stroke:#1E1E1E,color:#1E1E1E
```

| # | English | Français |
|---|---|---|
| **1** | The form posts the link and the prompt (`POST /summarize`). | Le formulaire envoie le lien et le prompt (`POST /summarize`). |
| **2** | Flask hands the link to Gemini as a video part. | Flask passe le lien à Gemini comme une vidéo. |
| **3** | Gemini fetches the video: it sees the frames and hears the audio. | Gemini va chercher la vidéo : il voit les images, il entend le son. |
| **4** | The summary comes back to Flask. | Le résumé revient à Flask. |
| **5** | Flask renders the summary in the page. | Flask affiche le résumé dans la page. |
| **A** | Deploy: one command from Cloud Shell. | Déploiement : une seule commande dans Cloud Shell. |
| **B** | Cloud Build builds the container, Cloud Run serves it. | Cloud Build bâtit le conteneur, Cloud Run le sert. |

---

## Slide 10 — The scorecard / Le pointage *(Way 1 of 5 / Façon 1 sur 5)*

*Filling it in as we go.* / *On remplit au fur et à mesure.*

Running scorecard: only row 1 is filled in; rows 2–5 are grayed out. The full table is on [slide 25](#slide-25--the-scorecard--le-pointage).
*Tableau de pointage progressif : seule la rangée 1 est remplie; les rangées 2 à 5 sont grisées. Le tableau complet est à la [diapositive 25](#slide-25--the-scorecard--le-pointage).*

---

## Slide 11 — Way 2 · Façon 2 (`BUILD`)

### 2 · Local + Gemini API / En local + API Gemini
*Code in Antigravity, model at Google* / *Code dans Antigravity, modèle chez Google*

**Visual / Visuel :** `Google Antigravity` (`logo-antigravity.png`) · `PY` · `Gemini API`

---

## Slide 12 — The prompt is the code / Le prompt, c'est le code (`Build@GDG`)

*What I asked the Antigravity agent (ways 2 and 3).* / *Ce que j'ai demandé à l'agent d'Antigravity (façons 2 et 3).*

### Prompt (EN)
```text
Build a local Python web app (FastAPI) that summarizes a video.

1. Two inputs: YouTube link (captions) OR MP4 file (whisper-v3-turbo-FLM on NPU, or faster-whisper).
2. Pick the model: Gemini 4 (Hydrogen, Neon, Argon or Carbon) OR Gemma 4 running locally through Lemonade.
3. Output: executive summary, key points, plus an optional "context" field.
4. A button to view the transcript sent to the model.
5. The API key is never hardcoded.
6. No speech: send keyframes to the model.

Before you code, show me your plan.
```

### Prompt (FR)
```text
Bâtis une app web locale en Python (FastAPI) qui résume une vidéo.

1. Deux entrées : lien YouTube (sous-titres) OU fichier MP4 (whisper-v3-turbo-FLM sur NPU, ou faster-whisper).
2. Modèle au choix : Gemini 4 (Hydrogen, Neon, Argon ou Carbon) OU Gemma 4 en local via Lemonade.
3. Sortie : sommaire exécutif, points clés, plus un champ « contexte » optionnel.
4. Un bouton pour voir la transcription envoyée au modèle.
5. La clé API ne figure jamais dans le code.
6. Sans paroles : envoie des images clés.

Avant de coder, montre-moi ton plan.
```

> 💡 **Tip:** read the agent's plan before you say yes. That's where "watch or read" and "cloud or local" get decided.
> 💡 **Astuce :** lisez le plan de l'agent avant de dire oui. C'est là que se décident « regarder ou lire » et « cloud ou local ».

---

## Slide 13 — 2 · Local + Gemini API / En local + API Gemini (`Build@GDG` · `Wi-Fi ON` · `LIVE DEMO · DÉMO LIVE`)

*Code in Antigravity, model at Google* / *Code dans Antigravity, modèle chez Google*

**Pipeline :** `YouTube · clip.mp4 (URL or file · URL ou fichier)` → `Transcription (CC → Whisper → images)` → `Gemini API (4 models · 4 modèles)` → `Summary · Résumé (Machine)`

**Logos :** Stage 1 `YouTube` (`logo-youtube.png`) · `Antigravity` (`logo-antigravity.png`)

| Section / Volet | English | Français |
|---|---|---|
| **THE PITCH / EN BREF** | Local code, model in the cloud. YouTube link or local file: the app turns it into a transcript for Gemini. | Code local, modèle dans le cloud. Lien YouTube ou fichier local : l'app en tire une transcription pour Gemini. |
| **GREAT FOR / IDÉAL POUR** | Iterating and debugging locally with Gemini's horsepower. Hydrogen, Neon, Argon or Carbon in one click (Neon, Argon, Carbon: paid key). | Itérer et déboguer en local avec la puissance de Gemini. Hydrogen, Neon, Argon ou Carbon d'un clic (Neon, Argon, Carbon : clé payante). |
| **THE CATCH / LE HIC** | The transcript goes to Google, and every request costs tokens. Gemini reads the text; the screen only if the video is silent. | La transcription part chez Google et chaque requête coûte des jetons. Gemini lit le texte; l'écran, seulement si la vidéo est muette. |

```bash
echo GEMINI_API_KEY=… > .env && python run.py
```

> *Gemini 4 models (in the app, "medium" thinking level by default) / Modèles Gemini 4 (dans l'app, niveau de réflexion « medium » par défaut) :* **Hydrogen** (`gemini-4-hydrogen`, fast · rapide), **Neon** (`gemini-4-neon`, near-Carbon at Hydrogen speed · quasi-Carbon à la vitesse Hydrogen), **Argon** (`gemini-4-argon`, deep reasoning · raisonnement), **Carbon** (`gemini-4-carbon`, frontier · frontière).

### 🧭 Architecture *(not on the slide / hors diapositive)*

```mermaid
flowchart LR
  subgraph LAP["Machine — Wi-Fi ON"]
    UI["Browser · Navigateur<br/>HTML + JS · localhost:8000"]
    MP4["clip.mp4<br/>local file · fichier local"]
    subgraph API["FastAPI + uvicorn · python run.py"]
      YS["youtube_service<br/>youtube-transcript-api · yt-dlp"]
      TS["transcription_service<br/>whisper-v3-turbo-FLM (NPU) · faster-whisper · PyAV + Pillow"]
      LS["llm_service<br/>structured prompt · prompt structuré<br/>google-genai"]
      ENV[".env → GEMINI_API_KEY"]
    end
  end
  subgraph NET["Internet"]
    YT["YouTube<br/>title · captions · audio<br/>titre · sous-titres · audio"]
  end
  subgraph G["Google"]
    GA["Gemini API<br/>Gemini 4 Hydrogen · Neon · Argon · Carbon"]
  end
  MP4 --> UI
  UI -->|"1"| YS
  YS -->|"2"| YT
  YS -->|"3"| TS
  TS -->|"4"| LS
  ENV -.-> LS
  LS -->|"5"| GA
  GA -->|"6"| LS
  LS -->|"7"| UI
  class UI,MP4,YS,TS,LS,ENV,YT,GA box;
  classDef box fill:#FFFFFF,stroke:#1E1E1E,stroke-width:1.5px,color:#1E1E1E;
  classDef off fill:#F8F9FA,stroke:#9AA0A6,stroke-dasharray:4 3,color:#9AA0A6;
  style LAP fill:#FCE8E6,stroke:#1E1E1E,color:#1E1E1E
  style API fill:#FFFFFF,stroke:#1E1E1E,color:#1E1E1E
  style NET fill:#F1F3F4,stroke:#1E1E1E,color:#1E1E1E
  style G fill:#F1F3F4,stroke:#1E1E1E,color:#1E1E1E
```

| # | English | Français |
|---|---|---|
| **1** | A YouTube link or a file goes to the app (`/api/summarize/stream`). | Un lien YouTube ou un fichier part vers l'app (`/api/summarize/stream`). |
| **2** | The app fetches the title and captions; failing that, the audio. | L'app récupère le titre et les sous-titres; sinon, l'audio. |
| **3** | No captions: Whisper transcribes (`whisper-v3-turbo-FLM` on NPU, or `faster-whisper` on CPU). No speech: 8 keyframes. | Sans sous-titres : Whisper transcrit (`whisper-v3-turbo-FLM` sur NPU, ou `faster-whisper` sur CPU). Sans paroles : 8 images clés. |
| **4** | The transcript goes into one structured prompt. | La transcription entre dans un prompt structuré. |
| **5** | Call to Gemini 4, with the key from the `.env` file. | Appel à Gemini 4, avec la clé du fichier `.env`. |
| **6** | The answer streams back. | La réponse revient en streaming. |
| **7** | The browser renders the summary as the words arrive. | Le navigateur affiche le résumé au fil des mots. |

---

## Slide 14 — The scorecard / Le pointage *(Way 2 of 5 / Façon 2 sur 5)*

Rows 1–2 filled in; rows 3–5 grayed out. / *Rangées 1 et 2 remplies; rangées 3 à 5 grisées.*

---

## Slide 15 — Way 3 · Façon 3 (`BUILD`)

### 3 · Fully local + Gemma 4 / Tout en local + Gemma 4
*The model runs on your machine* / *Le modèle roule sur votre machine*

**Visual / Visuel :** `Google Antigravity` (`logo-antigravity.png`) → `PY` → `Lemonade` → `Gemma 4` (`logo-gemma4.jpg`)

---

## Slide 16 — 3 · Fully local + Gemma 4 / Tout en local + Gemma 4 (`Build@GDG` · `100% local` · `LIVE DEMO · DÉMO LIVE`)

*The model runs on your machine* / *Le modèle roule sur votre machine*

**Pipeline :** `clip.mp4 (local file · fichier local)` → `whisper-v3-turbo-FLM (NPU · Lemonade)` → `Gemma 4 (Lemonade Server)` → `Summary · Résumé (on device · sur la machine)`

**Logos :** Stage 3 `Gemma 4` (`logo-gemma4.jpg`) · `Antigravity` (`logo-antigravity.png`)

| Section / Volet | English | Français |
|---|---|---|
| **THE PITCH / EN BREF** | Same app, Upload tab: `whisper-v3-turbo-FLM` (NPU) transcribes, Gemma 4 summarizes via Lemonade. Nothing leaves the machine. | Même app, onglet Upload : `whisper-v3-turbo-FLM` (NPU) transcrit l'audio, Gemma 4 résume via Lemonade. Rien ne sort de la machine. |
| **GREAT FOR / IDÉAL POUR** | Privacy, zero cost per request, and the demo that still works when the Wi-Fi dies. | La confidentialité, zéro coût par requête, et la démo qui marche quand le Wi-Fi lâche. |
| **THE CATCH / LE HIC** | You need the file, not a link. Gemma reads the transcript; the screen only if the video is silent. Slower: this is an AI Desktop (Ryzen AI 9 HX 470 processor). Plan for 16 GB RAM, ~10 GB disk. | Il faut le fichier, pas un lien. Gemma lit la transcription; l'écran, seulement si la vidéo est muette. Plus lent : ici, AI Desktop (processeur Ryzen AI 9 HX 470). Comptez 16 Go de RAM, ~10 Go de disque. |

```bash
lemonade-server serve  ·  pip install -r requirements.txt
```

> *Demo / Démo :* Wi-Fi stays on (the same machine streams the event); the proof that the model runs locally is the Lemonade Server log shown next to the app. / *Le Wi-Fi reste allumé (la machine diffuse aussi l'événement); la preuve que le modèle roule en local, ce sont les journaux de Lemonade Server affichés à côté de l'app.*
>
> *Repo implementation note / Note d'implémentation :* The app lists only loaded LLMs in **Lemonade Server** (`127.0.0.1:13305`, `/api/v1/health`) and auto-detects loaded Lemonade ASR (`whisper-v3-turbo-FLM` on NPU via `/api/v1/audio/transcriptions`, falling back seamlessly to `faster-whisper` on CPU). / *L'app ne liste que les LLM chargés dans **Lemonade Server** (`127.0.0.1:13305`, `/api/v1/health`) et détecte automatiquement l'ASR Lemonade chargé (`whisper-v3-turbo-FLM` sur NPU via `/api/v1/audio/transcriptions`, avec repli automatique sur `faster-whisper` CPU).*

### 🧭 Architecture *(not on the slide / hors diapositive)*

```mermaid
flowchart LR
  subgraph LAP["Machine — 100% local"]
    UI["Browser · Navigateur<br/>HTML + JS · localhost:8000"]
    MP4["clip.mp4<br/>local file · fichier local"]
    subgraph API["FastAPI + uvicorn"]
      TMP["temp file · fichier temporaire"]
      TS["transcription_service<br/>PyAV 16kHz WAV · faster-whisper fallback"]
      LS["llm_service<br/>prompt · httpx"]
    end
    subgraph LOC["Lemonade Server (loaded-only)"]
      LM["127.0.0.1:13305<br/>/health · /audio/transcriptions + /chat/completions"]
      GM["Local Models · Modèles locaux<br/>whisper-v3-turbo-FLM (NPU) · Gemma 4"]
    end
  end
  subgraph NET["Internet — not needed · non requis"]
    X["YouTube · Gemini API"]
  end
  MP4 --> UI
  UI -->|"1"| TMP
  TMP -->|"2"| TS
  TS -->|"3a"| LM
  TS -->|"3b"| LS
  LS -->|"4"| LM
  LM -->|"5"| GM
  GM -->|"6"| LS
  LS -->|"7"| UI
  LS -. "✕" .-x X
  class UI,MP4,TMP,TS,LS,LM,GM box;
  class X off;
  classDef box fill:#FFFFFF,stroke:#1E1E1E,stroke-width:1.5px,color:#1E1E1E;
  classDef off fill:#F8F9FA,stroke:#9AA0A6,stroke-dasharray:4 3,color:#9AA0A6;
  style LAP fill:#FEF7E0,stroke:#1E1E1E,color:#1E1E1E
  style API fill:#FFFFFF,stroke:#1E1E1E,color:#1E1E1E
  style LOC fill:#FFFFFF,stroke:#1E1E1E,color:#1E1E1E
  style NET fill:#F8F9FA,stroke:#9AA0A6,stroke-dasharray:4 3,color:#5F6368
```

| # | English | Français |
|---|---|---|
| **1** | The file goes to the app (`/api/summarize-upload/stream`). | Le fichier part vers l'app (`/api/summarize-upload/stream`). |
| **2** | It is saved for the duration of the job. | Il est sauvegardé le temps du traitement. |
| **3** | PyAV extracts a 16 kHz mono WAV; `whisper-v3-turbo-FLM` transcribes on NPU via Lemonade (`faster-whisper` CPU fallback; keyframes if silent), then the prompt. | PyAV extrait un WAV 16 kHz mono; `whisper-v3-turbo-FLM` transcrit sur NPU via Lemonade (repli CPU `faster-whisper`; images clés si muet), puis le prompt. |
| **4** | Local HTTP call to Lemonade Server. | Appel HTTP local à Lemonade Server. |
| **5** | The loaded model (Gemma 4) generates the summary. | Le modèle chargé (Gemma 4) génère le résumé. |
| **6** | The words stream back. | Les mots reviennent en streaming. |
| **7** | The browser renders the summary; the temp file is deleted. | Le navigateur affiche le résumé; le fichier temporaire est supprimé. |

---

## Slide 17 — The scorecard / Le pointage *(Way 3 of 5 / Façon 3 sur 5)*

Rows 1–3 filled in (the green cell: Wi-Fi needed = No); rows 4–5 grayed out. / *Rangées 1 à 3 remplies (la case verte : Wi-Fi requis = Non); rangées 4 et 5 grisées.*

---

## Slide 18 — Way 4 · Façon 4 (`PROMPT` `SHIP`)

### 4 · Full SaaS. Let's go! / SaaS à fond. Let's go!
*AI Studio Build: one prompt, one app, one URL* / *AI Studio Build : un prompt, une app, une URL*

**Visual / Visuel :** `Google AI Studio` (`logo-ai-studio.png`) · `Cloud Run`

---

## Slide 19 — One prompt, one app / Un prompt, une app (`Prompt@GDG`)

*What I asked AI Studio Build (way 4).* / *Ce que j'ai demandé à AI Studio Build (façon 4).*

- **Prompt (EN) :**
  > Build a web app that summarizes a YouTube video from a link, with a choice of style: short, detailed, or like I'm five.
- **Prompt (FR) :**
  > Bâtis une app web qui résume une vidéo YouTube à partir d'un lien, avec un choix de style : court, détaillé, ou comme si j'avais 5 ans.

> 💡 **Tip:** one sentence is enough to start. Refine by chatting, then hit *Publish*.
> 💡 **Astuce :** une phrase suffit pour démarrer. Le reste se règle en conversant, puis on clique sur *Publish*.

- **Visual / Visuel :** Generated app mock-up with `YouTube` link field (`logo-youtube.png`)

---

## Slide 20 — 4 · Full SaaS. Let's go! / SaaS à fond. Let's go! (`Prompt@GDG · Ship@GDG` · `LIVE DEMO · DÉMO LIVE`)

*AI Studio Build: one prompt, one app, one URL* / *AI Studio Build : un prompt, une app, une URL*

**Pipeline :** `Prompt (Build mode · mode Build)` → `AI Studio (generated code · code généré)` → `Gemini API (gemini-4-hydrogen)` → `Publish (Cloud Run)`

**Logos :** Stage 1 `YouTube` (`logo-youtube.png`) · Stage 2 `Google AI Studio` (`logo-ai-studio.png`) · Stage 4 `Cloud Run` (`logo-cloud-run-icon.png`)

| Section / Volet | English | Français |
|---|---|---|
| **THE PITCH / EN BREF** | Describe the app in one sentence in Build mode. AI Studio writes the code, you test it, you hit *Publish*. | On décrit l'app en une phrase dans le mode Build. AI Studio écrit le code, on teste, on clique sur *Publish*. |
| **GREAT FOR / IDÉAL POUR** | A prototype in minutes. *Starter Tier* publishes up to 2 apps on Cloud Run, no project or billing needed. | Un prototype en quelques minutes. Le *Starter Tier* permet de publier jusqu'à 2 apps sur Cloud Run, sans projet ni facturation. |
| **THE CATCH / LE HIC** | Less control over the architecture. For prod, grab the code or move to a standard deployment. | Moins de contrôle sur l'architecture. Pour la prod, récupérez le code ou passez au déploiement standard. |

**Flow / Flux :** `aistudio.google.com` → `Build` → `Publish`

### 🧭 Architecture *(not on the slide / hors diapositive)*

```mermaid
flowchart LR
  subgraph B["Browser · Navigateur"]
    ME["You · Vous<br/>one sentence · une phrase"]
    US["Users · Utilisateurs<br/>public URL · URL publique"]
  end
  subgraph G["Google"]
    AS["AI Studio · Build<br/>the agent writes the code<br/>l'agent écrit le code"]
    CR["Cloud Run<br/>generated app · app générée<br/>Starter Tier"]
    GA["Gemini API<br/>gemini-4-hydrogen"]
  end
  subgraph NET["Internet"]
    YT["YouTube<br/>video · vidéo"]
  end
  ME -->|"1"| AS
  AS -->|"2"| CR
  US -->|"3"| CR
  CR -->|"4"| GA
  GA -->|"5"| YT
  GA -->|"6"| CR
  CR -->|"7"| US
  class ME,US,AS,CR,GA,YT box;
  classDef box fill:#FFFFFF,stroke:#1E1E1E,stroke-width:1.5px,color:#1E1E1E;
  classDef off fill:#F8F9FA,stroke:#9AA0A6,stroke-dasharray:4 3,color:#9AA0A6;
  style G fill:#E6F4EA,stroke:#1E1E1E,color:#1E1E1E
  style B fill:#F1F3F4,stroke:#1E1E1E,color:#1E1E1E
  style NET fill:#F1F3F4,stroke:#1E1E1E,color:#1E1E1E
```

| # | English | Français |
|---|---|---|
| **1** | Describe the app in one sentence; refine by chatting. | On décrit l'app en une phrase; on ajuste en conversant. |
| **2** | Publish deploys the generated app to Cloud Run. | Publish déploie l'app générée sur Cloud Run. |
| **3** | A user opens the public URL and pastes a YouTube link. | Un utilisateur ouvre l'URL publique et colle un lien YouTube. |
| **4** | The app calls the Gemini API. | L'app appelle l'API Gemini. |
| **5** | Gemini fetches the video. | Gemini va chercher la vidéo. |
| **6** | The summary comes back to the app. | Le résumé revient à l'app. |
| **7** | The app shows it to the user. | L'app l'affiche à l'utilisateur. |

---

## Slide 21 — The scorecard / Le pointage *(Way 4 of 5 / Façon 4 sur 5)*

Rows 1–4 filled in; row 5 grayed out. / *Rangées 1 à 4 remplies; rangée 5 grisée.*

---

## Slide 22 — Way 5 · Façon 5 (`PROMPT`)

### 5 · Why build it at all? / Pourquoi coder, au fond?
*Gemini Notebook (formerly NotebookLM)* / *Gemini Notebook (anciennement NotebookLM)*

**Visual / Visuel :** `YouTube` (`logo-youtube.png`) → `Gemini Notebook` (`logo-gemini-notebook.png`) → `Audio Overview`

---

## Slide 23 — 5 · Why build it at all? / Pourquoi coder, au fond? (`Prompt@GDG` · `LIVE DEMO · DÉMO LIVE`)

*Gemini Notebook (formerly NotebookLM)* / *Gemini Notebook (anciennement NotebookLM)*

**Pipeline :** `YouTube (+ Source)` → `Gemini Notebook (notebook.google)` → `Summary · Résumé (cited · avec sources)` → `Audio Overview (podcast · balado)`

**Logos :** Stage 1 `YouTube` (`logo-youtube.png`) · `Gemini Notebook` banner (`logo-gemini-notebook.png`)

| Section / Volet | English | Français |
|---|---|---|
| **THE PITCH / EN BREF** | Paste the URL as a source. Summary, study guide, *Audio Overview*. Zero code, zero deploy, zero shame. | On colle l'URL comme source. Résumé, guide d'étude, *Audio Overview*. Zéro code, zéro déploiement, zéro honte. |
| **GREAT FOR / IDÉAL POUR** | Learning, studying, prepping for a meeting. Cited answers, and there's a free tier. | Apprendre, réviser, préparer une réunion. Des réponses avec citations, et une version gratuite. |
| **THE CATCH / LE HIC** | It leans mostly on the transcript. And it's a tool for you, not an app you ship. | Ça s'appuie surtout sur la transcription. Et c'est un outil pour vous, pas une app pour vos utilisateurs. |

**Flow / Flux :** `notebook.google` → `+ Source` → `YouTube`

### 🧭 Architecture *(not on the slide / hors diapositive)*

```mermaid
flowchart LR
  subgraph B["Browser · Navigateur"]
    ME["You · Vous<br/>notebook.google"]
  end
  subgraph NB["Gemini Notebook · SaaS Google"]
    SRC["Sources<br/>YouTube link · lien YouTube<br/>transcript · transcription"]
    GM["Gemini<br/>managed · géré<br/>grounded · ancré sur les sources"]
    SUM["Summary · Résumé<br/>cited · avec citations"]
    AO["Audio Overview<br/>podcast · balado"]
  end
  subgraph NET["Internet"]
    YT["YouTube<br/>video · vidéo"]
  end
  ME -->|"1"| SRC
  SRC -->|"2"| YT
  SRC -->|"3"| GM
  GM -->|"4"| SUM
  SUM -->|"5"| ME
  GM -.->|"6"| AO
  class ME,SRC,GM,SUM,AO,YT box;
  classDef box fill:#FFFFFF,stroke:#1E1E1E,stroke-width:1.5px,color:#1E1E1E;
  classDef off fill:#F8F9FA,stroke:#9AA0A6,stroke-dasharray:4 3,color:#9AA0A6;
  style NB fill:#F1F3F4,stroke:#1E1E1E,color:#1E1E1E
  style B fill:#FFFFFF,stroke:#1E1E1E,color:#1E1E1E
  style NET fill:#FFFFFF,stroke:#1E1E1E,color:#1E1E1E
```

| # | English | Français |
|---|---|---|
| **1** | Add the YouTube link as a source. | On ajoute le lien YouTube comme source. |
| **2** | Notebook ingests the video, mostly its transcript. | Notebook importe la vidéo, surtout sa transcription. |
| **3** | Ask for a summary; Gemini answers from the sources. | On demande un résumé; Gemini répond à partir des sources. |
| **4** | The summary cites its sources. | Le résumé cite ses sources. |
| **5** | Read it in the browser. Nothing to deploy. | On le lit dans le navigateur. Rien à déployer. |
| **6** | Optional: Audio Overview turns it into a two-host podcast. | En option : Audio Overview en fait un balado à deux voix. |

---

## Slide 24 — FIVE WAYS. WHICH ONE? / CINQ FAÇONS. LAQUELLE?

- **EN :** Side by side, then a verdict.
- **FR :** On les met côte à côte, puis on tranche.

---

## Slide 25 — The scorecard / Le pointage

*No single way wins everywhere.* / *Aucune option ne gagne sur toute la ligne.*

| # | Way / Approche | Runs on · Où ça roule | Wi-Fi needed · requis | Sees the video? · Voit la vidéo? | Who codes? · Qui code? | Cost · Coût | Best for · Idéal pour |
|---|---|---|---|---|---|---|---|
| **1** | Google Cloud | Cloud Run | Yes · Oui | Yes · Oui *(Depends on code · Selon le code)* | You · Vous | GCP billing · Facturation GCP | Shipping · Livrer |
| **2** | Antigravity + API | Machine + API | Yes · Oui | If silent · Si muet | The agent · L'agent | Pay per use · À l'usage | Iterating · Itérer |
| **3** | Antigravity + Gemma 4 | Machine | No · Non | If silent · Si muet | The agent · L'agent | Your RAM · Votre RAM | Privacy · Confidentialité |
| **4** | AI Studio | Cloud Run | Yes · Oui | Yes · Oui | AI Studio | Starter Tier\* | Prototyping · Prototyper |
| **5** | Gemini Notebook | SaaS Google | Yes · Oui | No · Non | Nobody · Personne | Free\* · Gratuit\* | Learning · Apprendre |

*\* Offers, prices, and limits may change. / \* Offres, prix et limites susceptibles de changer.*

---

## Slide 26 — So… build it or not? / Alors… on code ou pas?

*Three questions. Only move on when you have a reason.* / *Trois questions. On avance seulement avec une raison.*

### 1. `PROMPT.` *(Ways / Façons 5, 4)*
- **EN — Can the model do the job?**
  Validate in Notebook or AI Studio before writing a line. For you, just once? You're done.
  *→ Move on when others need it, or when it's recurring.*
- **FR — Le modèle fait-il la job?**
  Validez avec Notebook ou AI Studio avant d'écrire une ligne. Pour vous, une fois? C'est réglé.
  *→ Étape suivante si c'est pour d'autres ou à répéter.*

### 2. `BUILD.` *(Ways / Façons 2, 3)*
- **EN — What does it see, and where does it run?**
  The agent writes the code, you make the calls: watch or read, cloud or local, what data leaves.
  *→ Move on when someone else has to use it.*
- **FR — Que voit le modèle, et où roule-t-il?**
  L'agent écrit le code, vous prenez les décisions : regarder ou lire, cloud ou local, quelles données sortent.
  *→ Étape suivante si quelqu'un d'autre doit l'utiliser.*

### 3. `SHIP.` *(Ways / Façons 1, 4)*
- **EN — Where does it live, and who pays?**
  Cloud Run to share and scale to zero, AI Studio to publish fast, the local machine when nothing can leave.
  *→ And don't forget: keys out of Git, a budget alert, cleanup.*
- **FR — Où ça vit, et qui paie?**
  Cloud Run pour partager et réduire à zéro instance, AI Studio pour publier vite, la machine locale quand rien ne doit sortir.
  *→ Sans oublier : clé API hors de Git, alerte de budget, ménage.*

> **EN :** Today, only one way in five had us writing code ourselves. The job is shifting: less typing, more deciding.
> **FR :** Aujourd'hui, une seule façon sur cinq nous a fait écrire du code nous-mêmes. Le métier glisse : moins taper, plus décider.

---

## Slide 27 — Thank you! / Merci!

*Go summarize responsibly. And clean up your Cloud Run!*
*Résumez de façon responsable. Et faites le ménage dans votre Cloud Run.*

| Resource / Ressource | Link / Lien |
|---|---|
| **Codelab** | <https://codelabs.developers.google.com/devsite/codelabs/build-youtube-summarizer> |
| **Antigravity** | <https://antigravity.google> |
| **Gemma 4 · Lemonade** | <https://lemonade-server.ai/models.html> |
| **AI Studio** | <https://aistudio.google.com> |
| **Gemini Notebook** | <https://notebook.google> |
| **Code · GitHub** | <https://github.com/sveronneau/youtube-summarizer> |
| **LinkedIn** | <https://www.linkedin.com/in/stacyveronneau/> |
| **GDG Montréal** | <https://gdg.community.dev/gdg-montreal/> |

- **QR Codes (EN) :** Google Slides Slide 27 and `deck-site/` both display all three QR codes: **LinkedIn** (`deck-site/img/qr-linkedin.png`), **GitHub** (`deck-site/img/qr-github.png`), and **GDG Montréal** (`deck-site/img/qr-gdg-montreal.png`) alongside the resource links.
- **Codes QR (FR) :** La diapositive 27 de Google Slides et `deck-site/` affichent tous deux les trois codes QR : **LinkedIn** (`deck-site/img/qr-linkedin.png`), **GitHub** (`deck-site/img/qr-github.png`) et **GDG Montréal** (`deck-site/img/qr-gdg-montreal.png`) avec les liens ressources.

**Thanks for joining! / Merci d'avoir participé!**
*Stacy Véronneau — TELUS Digital · GDE (Cloud) · President & Org., GDG Montréal · Mentor GDG (Eastern Canada · Est du Canada)*
