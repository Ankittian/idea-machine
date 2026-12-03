<div align="center">

# Idea Machine

**Type a song or film. Get YouTube titles, a description and hashtags, ready to paste.**

Works with Gemini, OpenAI, Anthropic, Groq, OpenRouter or a local Ollama model.

<img src="docs/hero-song.jpg" alt="Idea Machine home screen with a coverflow of album covers and the input bar" width="860">

</div>

## What it does

You give it a topic like `The Weeknd - Blinding Lights` or `Interstellar`. It returns:

- **5 title options** that each take a different angle
- **A description** with a hook in the first line and a call to action at the end
- **10 to 15 hashtags**

Every result has copy buttons, so there is nothing to retype.

| Film mode | Results |
| :---: | :---: |
| <img src="docs/film-mode.jpg" alt="Film mode with movie posters" width="420"> | <img src="docs/results.jpg" alt="Generated titles, description and hashtags" width="420"> |

## Features

- **Real covers and posters.** The coverflow shows real album art for songs and movie posters for films.
- **It follows what you type.** Switch between Song and Film, or start typing a topic, and the carousel updates to matching covers after a short pause.
- **Three tones.** Hype, Emotional or Analytical.
- **Prompts tuned for each medium.** Songs get angles like lyrics meaning, live versions and remixes. Films get ending explained, scene breakdown and trailer reaction.
- **Any AI provider.** One small adapter layer covers OpenAI-compatible APIs and Anthropic.
- **Your API key stays on the server.** The browser never sees it.
- **Film facts from TMDB (optional).** With a TMDB key, the model also gets the matched film's year and plot, so titles are about the real film.
- **Works on phones.** The layout adapts to small screens.

<div align="center">
<img src="docs/mobile.jpg" alt="Mobile layout" width="260">
</div>

## Quick start

You need **Python 3.10+** and **Node 20.11+**.

```bash
# 1. Configure
cp .env.example .env          # on Windows: copy .env.example .env
# open .env and fill in PROVIDER, API_KEY, MODEL, BASE_URL (see below)

# 2. Start the backend (terminal 1)
cd backend
pip install -r requirements.txt
uvicorn main:app --port 8000

# 3. Start the frontend (terminal 2)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The Vite dev server proxies `/api` to the backend on port 8000.

> The backend reads `.env` only at startup. Restart it after changing the file.

## Configuration

All settings live in `.env` at the project root.

| Variable | Required | What it does |
| --- | :---: | --- |
| `PROVIDER` | yes | `openai` for any OpenAI-compatible API, or `anthropic` |
| `API_KEY` | yes | Your key for that provider |
| `MODEL` | yes | Model name, for example `gemini-2.5-flash` |
| `BASE_URL` | yes | API base URL (see the presets below) |
| `TMDB_API_KEY` | no | Better film posters, film recommendations and plot facts |

### Provider presets

| Provider | `PROVIDER` | `BASE_URL` | Example `MODEL` |
| --- | --- | --- | --- |
| Gemini | `openai` | `https://generativelanguage.googleapis.com/v1beta/openai` | `gemini-2.5-flash` |
| OpenAI | `openai` | `https://api.openai.com/v1` | `gpt-4o-mini` |
| Anthropic | `anthropic` | `https://api.anthropic.com` | `claude-sonnet-5-5` |
| Groq | `openai` | `https://api.groq.com/openai/v1` | any Groq model |
| OpenRouter | `openai` | `https://openrouter.ai/api/v1` | any OpenRouter model |
| Ollama (local) | `openai` | `http://localhost:11434/v1` | any pulled model, `API_KEY` can be anything |

Get a free Gemini key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey).

### Film data

| | Without `TMDB_API_KEY` | With `TMDB_API_KEY` |
| --- | --- | --- |
| Posters | iTunes search, partial catalogue | Full TMDB catalogue |
| Carousel on a typed film | Matches, topped up with popular films | The film first, then TMDB recommendations |
| Empty search box | Oscar Best Picture winners | This week's trending films |
| Facts given to the model | None | Year and plot of the matched film |

Get a free TMDB key at [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api). Both the short API key and the long read access token work. If the key is wrong or TMDB is down, the app quietly falls back to iTunes.

## How it works

```
Browser (React + Vite)
   |  POST /api/generate        topic, kind, tone
   |  GET  /api/artwork         term, kind
   v
FastAPI backend
   |-- providers.py   OpenAI-compatible and Anthropic adapters
   |-- tmdb.py        film posters, recommendations, facts (optional)
   |-- iTunes Search  album covers and fallback film posters (no key)
```

**`POST /api/generate`** builds a prompt from the topic, medium and tone, asks the model for strict JSON, and returns `{ titles, description, hashtags }`.

**`GET /api/artwork?term=...&kind=song|film`** returns up to 7 `{ img, name, artist }` items for the carousel.

### Adding another provider

Subclass `Provider` in `backend/providers.py`, implement `complete(system, user)`, and register it in `make_provider`.

## Project structure

```
backend/
  main.py          API routes and prompt
  providers.py     AI provider adapters
  tmdb.py          TMDB client (optional)
frontend/
  src/App.jsx      the whole UI
  src/components/ui/   Magic UI components and the glass player
docs/              README screenshots
```

## Tech stack

- **Backend:** FastAPI, httpx
- **Frontend:** React 18, Vite, Tailwind CSS v4, TypeScript for the component files
- **UI effects:** [Magic UI](https://magicui.design) (light rays, particles, shine border, shimmer button, border beam, blur fade, shiny text)
- **Player:** a glass music player adapted from a [21st.dev](https://21st.dev) component by deepraj21, with a rewritten glass surface

## Things to know

- **Cover images are hotlinked** from Apple's and TMDB's image servers, so the carousel needs internet access.
- **Cover matching is a search, not a guarantee.** A song title can match a remix or a different artist's version.
- **If you host this publicly,** anyone who finds it can spend your API credits. Set a spending cap with your provider, or add authentication or rate limiting first.

## Credits

Album art is from the [iTunes Search API](https://performance-partners.apple.com/search-api). Film data and posters are from TMDB.

*This product uses the TMDB API but is not endorsed or certified by TMDB.*
