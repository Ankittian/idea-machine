"""Optional TMDB (themoviedb.org) integration for film posters, recommendations and facts.

Set TMDB_API_KEY in .env. Both key styles work: the short v3 "API Key" and the long
v4 "API Read Access Token" (starts with "eyJ").
"""
import os

import httpx

BASE = "https://api.themoviedb.org/3"
IMG = "https://image.tmdb.org/t/p/w500"


def enabled() -> bool:
    return bool(os.getenv("TMDB_API_KEY", "").strip())


async def _get(path: str, **params) -> dict:
    key = os.getenv("TMDB_API_KEY", "").strip()
    headers = {}
    if key.startswith("eyJ"):
        headers["Authorization"] = f"Bearer {key}"
    else:
        params["api_key"] = key
    async with httpx.AsyncClient(timeout=10) as c:
        r = await c.get(BASE + path, headers=headers, params=params)
        r.raise_for_status()
        return r.json()


def _card(m: dict) -> dict | None:
    if not m.get("poster_path"):
        return None
    year = (m.get("release_date") or "")[:4]
    return {
        "id": m["id"],
        "img": IMG + m["poster_path"],
        "name": m.get("title", ""),
        "artist": year,
    }


async def _search_first(term: str) -> dict | None:
    results = (await _get("/search/movie", query=term[:100])).get("results", [])
    return results[0] if results else None


async def film_covers(term: str, trending: bool) -> list[dict]:
    """Posters for `term` (best match first, then TMDB recommendations).

    With `trending=True` (no topic typed yet) returns this week's trending films.
    """
    pool: list[dict] = []
    if not trending:
        hit = await _search_first(term)
        if hit:
            pool.append(hit)
            pool += (await _get(f"/movie/{hit['id']}/recommendations")).get("results", [])
            if len(pool) < 7:
                pool += (await _get(f"/movie/{hit['id']}/similar")).get("results", [])
    if len(pool) < 7:
        pool += (await _get("/trending/movie/week")).get("results", [])
    out, seen = [], set()
    for m in pool:
        card = _card(m)
        if not card or card["id"] in seen:
            continue
        seen.add(card["id"])
        out.append({k: card[k] for k in ("img", "name", "artist")})
        if len(out) == 7:
            break
    return out


async def facts(term: str) -> str:
    """Real film facts to ground the AI prompt, or '' if no match."""
    hit = await _search_first(term)
    if not hit:
        return ""
    m = await _get(f"/movie/{hit['id']}", append_to_response="credits,keywords")
    year = (m.get("release_date") or "")[:4]
    lines = [f'Film: "{m.get("title")}"' + (f" ({year})" if year else "")]
    if m.get("tagline"):
        lines.append(f'Tagline: {m["tagline"]}')
    genres = [g["name"] for g in m.get("genres", [])]
    if genres:
        lines.append("Genres: " + ", ".join(genres))
    crew = m.get("credits", {}).get("crew", [])
    directors = [p["name"] for p in crew if p.get("job") == "Director"]
    if directors:
        lines.append("Director: " + ", ".join(directors))
    cast = [p["name"] for p in m.get("credits", {}).get("cast", [])[:5]]
    if cast:
        lines.append("Top cast: " + ", ".join(cast))
    kws = [k["name"] for k in m.get("keywords", {}).get("keywords", [])[:10]]
    if kws:
        lines.append("Keywords: " + ", ".join(kws))
    overview = (m.get("overview") or "").strip()
    if overview:
        lines.append("Plot: " + overview[:600])
    return "\n".join(lines)
