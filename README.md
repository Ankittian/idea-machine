<div align="center">

# Idea Machine

**Type a song or film. Get YouTube titles, a description and hashtags.**

### [Live demo: idea-machine-one.vercel.app](https://idea-machine-one.vercel.app)

<img src="docs/hero-song.jpg" alt="Idea Machine home screen" width="860">

</div>

## Features

- 5 title options, a description and 10 to 15 hashtags, with copy buttons
- Real album covers for songs and movie posters for films, updating as you type
- Pick the video format (reaction, review, ending explained, Shorts...), tone and language, including Hinglish
- Paste your best past titles once and new titles match your channel's voice
- 10 candidates scored and ranked, length and keyword rules checked, top 5 shown with reasons
- Uses real song and film facts, plus what's already ranking on YouTube (optional key)
- Works with Gemini, OpenAI, Anthropic, Groq, OpenRouter or Ollama
- Optional TMDB key for full film posters, recommendations and plot facts
- Responsive layout

### Tell it what you're making

Pick the type, video format, tone and language, and paste a few of your best past titles so the new ones sound like your channel.

<div align="center">
<img src="docs/options.jpg" alt="Type, format, tone, language and channel style inputs" width="860">
</div>

### Ranked results, with reasons

Each title is scored and shown with its character count. The page also shows which context the model used, such as topic facts, YouTube data and your style.

<div align="center">
<img src="docs/results.jpg" alt="Ranked titles with scores, description and hashtags" width="640">
</div>

### Films and phones

| Film mode | Mobile |
| :---: | :---: |
| <img src="docs/film-mode.jpg" alt="Film mode with movie posters" width="520"> | <img src="docs/mobile.jpg" alt="Mobile layout" width="220"> |

## My Approach to the Problem:

**How I built it.** A FastAPI backend and a React + Vite frontend. The backend collects facts first (iTunes or TMDB for the topic, optionally the YouTube Data API for what already ranks), then asks the model for 10 scored title candidates. It ranks them locally, checks length and keyword rules, keeps the top 5 with variety, and retries once if validation fails. Providers are pluggable, so Gemini, OpenAI, Anthropic, Groq, OpenRouter and Ollama all work through the same adapter.

**Tools I used.** Claude Code for pair-building, Gemini as the default model, Tailwind v4 with Magic UI components for the glass look, Playwright with Edge for screenshots and layout checks, and Vercel for hosting.

**What I plan add next.**
- Thumbnail text ideas alongside the titles
- Save and compare past generations
- Use real click-through data from the channel to re-weight the title scores
- Streaming output so results appear as they are written

## Installation

Requires **Python 3.10+** and **Node 20.11+**.

```bash
# 1. Configure
cp .env.example .env          # Windows: copy .env.example .env
```

Edit `.env`:

```
PROVIDER=openai
API_KEY=your-key
MODEL=gemini-2.5-flash
BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
# TMDB_API_KEY=your-tmdb-key        (optional, for films)
# YOUTUBE_API_KEY=your-youtube-key  (optional, titles that stand out from what's ranking)
```

For Anthropic use `PROVIDER=anthropic` and `BASE_URL=https://api.anthropic.com`. Free keys: [Gemini](https://aistudio.google.com/apikey), [TMDB](https://www.themoviedb.org/settings/api), [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com).

```bash
# 2. Backend (terminal 1)
cd backend
pip install -r requirements.txt
uvicorn main:app --port 8000

# 3. Frontend (terminal 2)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Restart the backend after editing `.env`.

*This product uses the TMDB API but is not endorsed or certified by TMDB.*
