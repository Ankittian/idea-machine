"""Extra context for the prompt: song/film metadata (iTunes) and what's ranking on YouTube.

Everything here is best effort: any failure returns empty data and generation goes on.
"""
import html
import os
import re
from collections import Counter

import httpx

ITUNES = "https://itunes.apple.com/search"
YT = "https://www.googleapis.com/youtube/v3"


async def _itunes(term: str, **params) -> list[dict]:
    async with httpx.AsyncClient(timeout=8) as c:
        r = await c.get(ITUNES, params={"term": term[:100], **params})
        r.raise_for_status()
        return r.json().get("results", [])


_COPY_WORDS = re.compile(r"remix|cover|karaoke|tribute|instrumental|8d|slowed|sped up|lofi|lo-fi|version", re.I)


def _norm(s: str) -> str:
    return re.sub(r"[^\w ]+", " ", s.lower()).strip()


def _title_in(s: dict, t: str) -> bool:
    name = _norm(re.sub(r"\(.*?\)|\[.*?\]", "", s.get("trackName", "")))
    return bool(name) and name in t


def _artist_in(s: dict, t: str) -> bool:
    # "The Weeknd & ROSALÍA" -> match if any credited artist is named in the topic.
    parts = re.split(r"\s*(?:&|,| feat\.? | ft\.? | x )\s*", s.get("artistName", ""), flags=re.I)
    return any(_norm(p) and _norm(p) in t for p in parts)


def _is_copy(s: dict) -> bool:
    return bool(_COPY_WORDS.search(s.get("trackName", "") + " " + s.get("collectionName", "")))


async def song_facts(topic: str) -> str:
    """'Song: X by Y, from album Z (2019), genre R&B/Soul' for a confident iTunes match.

    iTunes ranks covers and remixes above originals and often omits the original,
    so only answer when the match is unambiguous. Wrong facts are worse than none.
    """
    # Small limits make iTunes return nothing, so fetch a batch.
    results = await _itunes(topic, media="music", entity="song", limit=25)
    t = _norm(topic)
    originals = [r for r in results if not _is_copy(r)]
    exact = [r for r in originals if _title_in(r, t)]
    named = [r for r in exact if _artist_in(r, t)]
    if named:
        s = min(named, key=lambda r: r.get("releaseDate") or "9999")  # earliest = original
    elif exact and len({r.get("artistName") for r in exact}) == 1:
        s = exact[0]
    else:
        artist = next((r for r in originals if _artist_in(r, t)), None)
        if artist:  # artist named but this song isn't on iTunes: artist-level facts only
            g = artist.get("primaryGenreName")
            return f"Artist: {artist['artistName']}" + (f", genre {g}" if g else "") + "."
        return ""
    year = (s.get("releaseDate") or "")[:4]
    parts = [f'Song: "{s.get("trackName")}" by {s.get("artistName")}']
    if s.get("collectionName"):
        parts.append(f'from the album "{s["collectionName"]}"' + (f" ({year})" if year else ""))
    elif year:
        parts.append(f"released {year}")
    if s.get("primaryGenreName"):
        parts.append(f'genre {s["primaryGenreName"]}')
    return ", ".join(parts) + "."


async def film_facts_itunes(topic: str) -> str:
    """Film facts from iTunes, used when no TMDB key is set."""
    results = await _itunes(topic, media="all", limit=25)
    film = next((r for r in results if r.get("kind") == "feature-movie"), None)
    if not film:
        return ""
    year = (film.get("releaseDate") or "")[:4]
    out = f'Film: "{film.get("trackName")}"' + (f" ({year})" if year else "")
    if film.get("artistName"):
        out += f', directed by {film["artistName"]}'
    if film.get("primaryGenreName"):
        out += f', genre {film["primaryGenreName"]}'
    plot = (film.get("longDescription") or film.get("shortDescription") or "").strip()
    if plot:
        out += f". Plot: {plot[:500]}"
    return out


def youtube_enabled() -> bool:
    return bool(os.getenv("YOUTUBE_API_KEY", "").strip())


async def youtube_competition(topic: str) -> dict:
    """Top-ranking videos for the topic and the tags they share.

    Costs 101 quota units per call (search = 100, videos = 1). The free quota is
    10,000 units a day, so roughly 100 generations a day.
    """
    key = os.getenv("YOUTUBE_API_KEY", "").strip()
    async with httpx.AsyncClient(timeout=8) as c:
        r = await c.get(f"{YT}/search", params={
            "part": "snippet", "type": "video", "maxResults": 10,
            "q": topic[:100], "key": key,
        })
        r.raise_for_status()
        items = r.json().get("items", [])
        ids = [i["id"]["videoId"] for i in items if i.get("id", {}).get("videoId")]
        if not ids:
            return {"videos": [], "tags": []}
        r = await c.get(f"{YT}/videos", params={
            "part": "snippet,statistics", "id": ",".join(ids), "key": key,
        })
        r.raise_for_status()
        details = r.json().get("items", [])

    videos, tags = [], Counter()
    for v in details:
        sn = v.get("snippet", {})
        videos.append({
            "title": html.unescape(sn.get("title", "")),
            "channel": sn.get("channelTitle", ""),
            "views": int(v.get("statistics", {}).get("viewCount", 0) or 0),
            "url": f"https://www.youtube.com/watch?v={v.get('id')}",
        })
        for t in sn.get("tags", []) or []:
            tags[t.strip().lower()] += 1
    common = [t for t, n in tags.most_common(20) if n >= 2][:15]
    return {"videos": videos, "tags": common}
