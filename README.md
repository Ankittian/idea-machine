<div align="center">

# Idea Machine

**Type a song or film. Get YouTube titles, a description and hashtags.**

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

| Film mode | Results |
| :---: | :---: |
| <img src="docs/film-mode.jpg" alt="Film mode with movie posters" width="420"> | <img src="docs/results.jpg" alt="Generated titles, description and hashtags" width="420"> |

<div align="center">
<img src="docs/mobile.jpg" alt="Mobile layout" width="260">
</div>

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
