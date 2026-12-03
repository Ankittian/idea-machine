# Idea Machine

Enter a song or film topic, get 5 YouTube titles, a description and hashtags. Works with any OpenAI-compatible API or Anthropic.

## Setup
```
cp .env.example .env        # fill in API_KEY, PROVIDER, MODEL, BASE_URL
cd backend && pip install -r requirements.txt && uvicorn main:app --reload
cd frontend && npm install && npm run dev     # open http://localhost:5173
```

Presets for `BASE_URL` (PROVIDER=openai): Gemini `https://generativelanguage.googleapis.com/v1beta/openai` (MODEL=gemini-2.5-flash), Groq `https://api.groq.com/openai/v1`, OpenRouter `https://openrouter.ai/api/v1`, Ollama `http://localhost:11434/v1` (any API_KEY).
Films: add `TMDB_API_KEY` to `.env` (free at themoviedb.org/settings/api) for full poster coverage, recommendations and plot facts in the prompt; without it films use iTunes.
For Anthropic: `PROVIDER=anthropic`, `MODEL=claude-sonnet-5-5`, `BASE_URL=https://api.anthropic.com`.
