import json
import os
import re

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

import tmdb
from providers import make_provider

load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

app = FastAPI(title="Idea Machine")

SYSTEM = (
    "You are a YouTube growth expert for music and film content. "
    "Reply with ONLY a JSON object, no markdown fences, in this exact shape: "
    '{"titles": [5 strings, each under 70 chars], "description": "string", '
    '"hashtags": [10 to 15 strings, each starting with #]}. '
    "The description is 2-3 short paragraphs with a hook in the first line, "
    "and ends with a call to action. Titles must be varied in angle and honest, not misleading."
)


class Req(BaseModel):
    topic: str = Field(min_length=2, max_length=300)
    kind: str = Field(default="song", pattern="^(song|film)$")
    tone: str = Field(default="hype", pattern="^(hype|emotional|analytical)$")


def parse(text: str) -> dict:
    m = re.search(r"\{.*\}", text, re.S)
    if not m:
        raise ValueError("no JSON found")
    data = json.loads(m.group(0))
    tags = ["#" + str(t).lstrip("#").replace(" ", "") for t in data["hashtags"]]
    return {
        "titles": [str(t) for t in data["titles"]][:5],
        "description": str(data["description"]),
        "hashtags": tags[:15],
    }


@app.post("/api/generate")
async def generate(req: Req):
    key = os.getenv("API_KEY")
    if not key:
        raise HTTPException(500, "API_KEY is not set. Copy .env.example to .env and fill it in.")
    try:
        p = make_provider(
            os.getenv("PROVIDER", "openai"), key,
            os.getenv("MODEL", "gpt-4o-mini"), os.getenv("BASE_URL", ""),
        )
    except ValueError as e:
        raise HTTPException(500, str(e))
    angles = {
        "song": "lyrics meaning, live or cover versions, reaction, remix, hidden details, playlist vibes",
        "film": "ending explained, scene breakdown, review, trailer reaction, soundtrack, hidden details, cast",
    }[req.kind]
    user = f"Topic ({req.kind}): {req.topic}\nTone: {req.tone}\nGood angles for a {req.kind}: {angles}"
    if req.kind == "film" and tmdb.enabled():
        try:
            info = await tmdb.facts(req.topic)
        except Exception:
            info = ""  # facts are a bonus; never block generation on them
        if info:
            user += f"\nReference facts from TMDB (use only if it matches the topic): {info}"
    try:
        return parse(await p.complete(SYSTEM, user))
    except httpx.HTTPStatusError as e:
        raise HTTPException(502, f"Provider error {e.response.status_code}: {e.response.text[:300]}")
    except (ValueError, KeyError, TypeError):  # JSONDecodeError is a ValueError
        raise HTTPException(502, "Model returned an unexpected format. Try again.")


DEFAULT_TERM = {"song": "billboard hits", "film": "oscar best picture"}


async def _search(term: str, kind: str) -> list[dict]:
    # iTunes' movie-only search currently returns nothing, but media=all
    # includes films (kind == "feature-movie"), so search broadly and filter.
    params = {"term": term[:100], "limit": 50}
    if kind == "song":
        params.update(media="music", entity="song")
    else:
        params.update(media="all")
    try:
        async with httpx.AsyncClient(timeout=10) as c:
            r = await c.get("https://itunes.apple.com/search", params=params)
            r.raise_for_status()
            results = r.json().get("results", [])
    except Exception:
        return []
    out = []
    for it in results:
        if kind == "film" and it.get("kind") != "feature-movie":
            continue
        url = it.get("artworkUrl100")
        if not url:
            continue
        out.append({
            "id": it.get("collectionId") or it.get("trackId"),
            "img": url.replace("100x100bb", "600x600bb"),
            "name": it.get("trackName") or it.get("collectionName") or "",
            "artist": it.get("artistName", ""),
        })
    return out


@app.get("/api/artwork")
async def artwork(term: str = "billboard hits", kind: str = "song"):
    """Real cover art / posters from Apple's public iTunes Search API (no key)."""
    if kind not in DEFAULT_TERM:
        kind = "song"
    if kind == "film" and tmdb.enabled():
        try:
            covers = await tmdb.film_covers(term, trending=term == DEFAULT_TERM["film"])
            if covers:
                return covers
        except Exception:
            pass  # bad key or network: fall back to iTunes below
    found = await _search(term, kind)
    # Too few matches for a good carousel: top up with popular picks.
    if len(found) < 5:
        found += await _search(DEFAULT_TERM[kind], kind)
    out, seen = [], set()
    for it in found:
        if it["id"] in seen:
            continue
        seen.add(it["id"])
        out.append({k: it[k] for k in ("img", "name", "artist")})
        if len(out) == 7:
            break
    return out
