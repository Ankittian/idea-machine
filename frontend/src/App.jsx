import { useEffect, useRef, useState } from "react";
import { GlassPlayer } from "@/components/ui/glass-player";
import { BlurFade } from "@/components/ui/blur-fade";
import { BorderBeam } from "@/components/ui/border-beam";
import { LightRays } from "@/components/ui/light-rays";
import { Particles } from "@/components/ui/particles";
import { ShineBorder } from "@/components/ui/shine-border";
import { AnimatedShinyText } from "@/components/ui/animated-shiny-text";
import { ShimmerButton } from "@/components/ui/shimmer-button";

const ART = [
  "linear-gradient(135deg,#1b1b1b,#7a3b00 55%,#f0a030)",
  "linear-gradient(135deg,#0d1b3d,#3a6ea5 55%,#f7c873)",
  "linear-gradient(135deg,#3b0a0a,#b3261e 55%,#ffb347)",
  "linear-gradient(135deg,#111,#222 40%,#e8c200)",
  "linear-gradient(135deg,#2a1240,#7b3fa0 55%,#ff9e80)",
];

const DEFAULT_TERM = { song: "billboard hits", film: "oscar best picture" };

const KINDS = [
  { value: "song", label: "Song" },
  { value: "film", label: "Film" },
];
const TONES = [
  { value: "hype", label: "Hype" },
  { value: "emotional", label: "Emotional" },
  { value: "analytical", label: "Analytical" },
];

// Keep in sync with FORMATS in backend/main.py.
const FORMATS = {
  song: [
    { value: "auto", label: "Any format" },
    { value: "reaction", label: "Reaction" },
    { value: "review", label: "Review" },
    { value: "explained", label: "Meaning explained" },
    { value: "lyrics", label: "Lyric video" },
    { value: "cover", label: "Cover" },
    { value: "edit", label: "Edit / visualizer" },
    { value: "shorts", label: "YouTube Short" },
  ],
  film: [
    { value: "auto", label: "Any format" },
    { value: "review", label: "Review" },
    { value: "ending", label: "Ending explained" },
    { value: "reaction", label: "Reaction" },
    { value: "trailer", label: "Trailer breakdown" },
    { value: "recap", label: "Recap" },
    { value: "edit", label: "Fan edit" },
    { value: "shorts", label: "YouTube Short" },
  ],
};
const LANGUAGES = ["English", "Hinglish", "Hindi", "Spanish", "Portuguese", "French", "German", "Indonesian", "Japanese", "Korean"].map(
  (l) => ({ value: l, label: l }),
);

// Per-browser preferences. Storage can be unavailable (private mode), so never let it throw.
function loadPref(key, fallback) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}
function savePref(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

// Glass dropdown that replaces the native <select> (whose popup can't be themed).
function Dropdown({ label, value, onChange, options }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [place, setPlace] = useState({ up: false, maxH: 300 });
  const ref = useRef(null);
  const selected = options.findIndex((o) => o.value === value);

  // Open below the button, or above it when the page doesn't leave enough room underneath.
  const show = () => {
    const r = ref.current.getBoundingClientRect();
    const stage = document.querySelector(".stage")?.getBoundingClientRect().bottom ?? Infinity;
    const below = Math.min(window.innerHeight, stage) - r.bottom - 16;
    const above = r.top - 16;
    const needed = options.length * 40 + 16;
    const up = below < needed && above > below;
    setPlace({ up, maxH: Math.max(120, Math.min(300, up ? above : below)) });
    setActive(selected);
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const choose = (i) => {
    onChange(options[i].value);
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") return setOpen(false);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const d = e.key === "ArrowDown" ? 1 : -1;
      if (!open) return show();
      setActive((a) => (a + d + options.length) % options.length);
    }
    if ((e.key === "Enter" || e.key === " ") && open) {
      e.preventDefault();
      choose(active);
    }
  };

  return (
    <div className="dd" ref={ref} onKeyDown={onKeyDown}>
      <button
        type="button"
        className="dd-btn"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : show())}
      >
        {options[selected]?.label}
        <svg viewBox="0 0 12 8" width="12" height="8" aria-hidden="true" className={open ? "flip" : ""}>
          <path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <ul
          className={"dd-list" + (place.up ? " up" : "")}
          style={{ maxHeight: place.maxH }}
          role="listbox"
          aria-label={label}
        >
          {options.map((o, i) => (
            <li
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              className={(i === active ? "hot " : "") + (o.value === value ? "sel" : "")}
              onPointerEnter={() => setActive(i)}
              onClick={() => choose(i)}
            >
              {o.label}
              {o.value === value && <span aria-hidden="true">✓</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function useCopy() {
  const [flash, setFlash] = useState("");
  const copy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setFlash(key);
      setTimeout(() => setFlash(""), 1200);
    } catch {
      /* clipboard unavailable */
    }
  };
  return [flash, copy];
}

export default function App() {
  const [topic, setTopic] = useState("");
  const [kind, setKind] = useState("song");
  const [tone, setTone] = useState("hype");
  const [format, setFormat] = useState("auto");
  const [language, setLanguage] = useState(() => loadPref("im-language", "English"));
  const [style, setStyle] = useState(() => loadPref("im-style", ""));
  const [showStyle, setShowStyle] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [out, setOut] = useState(null);
  const [covers, setCovers] = useState([]);
  const [idx, setIdx] = useState(0);
  const [hover, setHover] = useState(false);
  const [flash, copy] = useCopy();
  const drag = useRef(null);

  const reqId = useRef(0);

  // Each type has its own formats, so reset when switching Song <-> Film.
  useEffect(() => setFormat("auto"), [kind]);
  // Language and channel style are per-person preferences: remember them in this browser.
  useEffect(() => savePref("im-language", language), [language]);
  useEffect(() => savePref("im-style", style), [style]);

  // Covers follow the Song/Film switch and the topic being typed (debounced).
  // With no topic yet, show popular picks for the chosen kind.
  useEffect(() => {
    const term = topic.trim() || DEFAULT_TERM[kind];
    const id = ++reqId.current;
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/artwork?term=${encodeURIComponent(term)}&kind=${kind}`);
        const data = await r.json();
        if (id === reqId.current && Array.isArray(data) && data.length) {
          setCovers(data);
          setIdx(0);
        }
      } catch {
        /* keep what we have */
      }
    }, topic.trim() ? 600 : 0);
    return () => clearTimeout(t);
  }, [topic, kind]);

  // One card per generated title, or the raw covers while idle.
  const count = out ? out.titles.length : Math.max(covers.length, 5);
  const items = Array.from({ length: count }, (_, i) => ({
    cover: covers.length ? covers[i % covers.length] : null,
    title: out ? out.titles[i] : null,
  }));
  const n = items.length;
  const go = (d) => setIdx((i) => (i + d + n) % n);

  // Idle autoplay. Once results exist, the glass player drives the motion.
  useEffect(() => {
    if (hover || out) return;
    const id = setInterval(() => go(1), 3200);
    return () => clearInterval(id);
  }, [hover, out, n]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [n]);

  async function run(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const r = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, kind, tone, format, language, style }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.detail || "Request failed");
      setOut(data);
      setIdx(0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const cur = items[idx] || {};
  const curTitle = out ? out.titles[idx] : "";

  return (
    <div className="stage">
      <div className="blob b1" />
      <div className="blob b2" />
      <div className="blob b3" />
      <LightRays color="rgba(255, 220, 150, 0.35)" count={7} blur={40} className="pointer-events-none" />
      <Particles className="absolute inset-0 pointer-events-none" quantity={60} color="#ffd9a0" size={0.6} staticity={40} ease={60} />
      <main>
        <header>
          <h1 className="logo">Idea Machine</h1>
          <p>
            <AnimatedShinyText className="!text-white/85">
              Song or film topic in. Titles, description and hashtags out.
            </AnimatedShinyText>
          </p>
        </header>

        <div
          className={"flow" + (kind === "film" ? " film" : "")}
          aria-label="Covers"
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
          onPointerDown={(e) => (drag.current = e.clientX)}
          onPointerUp={(e) => {
            if (drag.current != null && Math.abs(e.clientX - drag.current) > 40) go(e.clientX < drag.current ? 1 : -1);
            drag.current = null;
          }}
        >
          {items.map((it, i) => {
            let d = i - idx;
            if (d > n / 2) d -= n;
            if (d < -n / 2) d += n;
            const abs = Math.abs(d);
            return (
              <button
                key={i}
                className={"card" + (d === 0 ? " active" : "")}
                onClick={() => setIdx(i)}
                tabIndex={abs > 2 ? -1 : 0}
                aria-hidden={abs > 2}
                style={{
                  transform: `translateX(${d * 58}%) translateZ(${-abs * 110}px) rotateY(${-d * 22}deg) scale(${1 - abs * 0.05})`,
                  zIndex: 10 - abs,
                  opacity: abs > 2 ? 0 : 1 - abs * 0.2,
                  pointerEvents: abs > 2 ? "none" : "auto",
                }}
              >
                <div className="float" style={{ animationDelay: `${i * -0.8}s` }}>
                  <div className="art" style={{ background: ART[i % ART.length] }}>
                    {it.cover ? <img src={it.cover.img} alt="" draggable="false" /> : <span>{i + 1}</span>}
                  </div>
                  <div className="label">
                    <b>{it.title || it.cover?.name || "Your idea here"}</b>
                    {it.cover && <small>{it.cover.artist}</small>}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <form onSubmit={run} className="glass form relative">
          <ShineBorder shineColor={["#ffd28a", "#ff6a3d", "#fff3c4"]} borderWidth={1.5} duration={10} />
          <div className="form-row">
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. The Weeknd – Blinding Lights"
              aria-label="Song or film"
              required
            />
            <ShimmerButton
              type="submit"
              disabled={loading}
              className="go-shimmer disabled:opacity-60"
              background="rgba(60, 20, 5, 0.9)"
              shimmerColor="#ffd28a"
              borderRadius="18px"
            >
              {loading ? "Thinking…" : "Generate"}
            </ShimmerButton>
          </div>
          <div className="form-row opts">
            <Dropdown label="Type" value={kind} onChange={setKind} options={KINDS} />
            <Dropdown label="Format" value={format} onChange={setFormat} options={FORMATS[kind]} />
            <Dropdown label="Tone" value={tone} onChange={setTone} options={TONES} />
            <Dropdown label="Language" value={language} onChange={setLanguage} options={LANGUAGES} />
            <button
              type="button"
              className={"style-toggle" + (style.trim() ? " on" : "")}
              aria-expanded={showStyle}
              onClick={() => setShowStyle((s) => !s)}
            >
              {style.trim() ? "✓ Channel style" : "+ Channel style"}
            </button>
          </div>
          {showStyle && (
            <div className="style-box">
              <label htmlFor="style">
                Paste 3 to 5 of your best-performing titles, one per line. Titles are matched to your voice. Saved in this browser.
              </label>
              <textarea
                id="style"
                rows={4}
                maxLength={1500}
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                placeholder={"I Cried Watching This | First Time Reaction\nThis Song Hits Different At 3AM"}
              />
            </div>
          )}
        </form>

        {error && <p className="error">{error}</p>}

        {out && (
          <BlurFade key={out.titles.join("|")} duration={0.5} offset={12}>
            <div className="player-wrap">
              <div className="relative w-full max-w-sm rounded-[32px]">
                <GlassPlayer
                  title={curTitle}
                  artist={`${kind === "song" ? "Song" : "Film"} · ${tone} · ${idx + 1} of ${n}`}
                  artwork={
                    cur.cover ? <img src={cur.cover.img} alt="" /> : <div style={{ background: ART[idx % ART.length] }} />
                  }
                  duration={4}
                  defaultPlaying
                  showVolume={false}
                  onPrevious={() => go(-1)}
                  onNext={() => go(1)}
                />
                <BorderBeam size={120} duration={7} colorFrom="#ffd28a" colorTo="#ff6a3d" />
              </div>
              <div className="chips">
                <button onClick={() => copy("title", curTitle)}>{flash === "title" ? "Copied ✓" : "Copy title"}</button>
                <button onClick={() => copy("desc", out.description)}>{flash === "desc" ? "Copied ✓" : "Copy description"}</button>
                <button onClick={() => copy("tags", out.hashtags.join(" "))}>{flash === "tags" ? "Copied ✓" : "Copy hashtags"}</button>
              </div>
            </div>

            <section className="glass panel relative">
              <ShineBorder shineColor={["#ffd28a", "#ff6a3d"]} borderWidth={1} duration={14} />
              <h2>Titles, best first</h2>
              <ol className="titles">
                {out.titles.map((t, i) => {
                  const info = out.title_info?.[i] || {};
                  return (
                    <li key={i} className={i === idx ? "cur" : ""}>
                      <span className="score" title="Average of curiosity, clarity and keyword scores">{info.score ?? "–"}</span>
                      <div className="t-body">
                        <button type="button" className="t-text" onClick={() => setIdx(i)}>{t}</button>
                        {info.reason && <small>{info.reason}</small>}
                      </div>
                      <span className={"chars" + (info.chars > 70 ? " over" : "")}>{info.chars ?? t.length}/70</span>
                      <button type="button" className="mini-copy" onClick={() => copy("t" + i, t)} aria-label={`Copy title ${i + 1}`}>
                        {flash === "t" + i ? "✓" : "Copy"}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <div className="ctx">
                <span className={out.context?.facts ? "on" : ""}>{out.context?.facts ? "✓" : "–"} Topic facts</span>
                <span className={out.context?.youtube ? "on" : ""}>{out.context?.youtube ? "✓" : "–"} YouTube data</span>
                <span className={out.context?.style ? "on" : ""}>{out.context?.style ? "✓" : "–"} Your style</span>
                {out.keyword && <span className="on">Keyword: {out.keyword}</span>}
              </div>
              {out.warnings?.length > 0 && (
                <p className="warn">Couldn't fully meet: {out.warnings.join(" ")}</p>
              )}
            </section>

            {out.competition?.length > 0 && (
              <section className="glass panel relative">
                <h2>Already ranking on YouTube</h2>
                <ul className="comp">
                  {out.competition.map((v) => (
                    <li key={v.url}>
                      <a href={v.url} target="_blank" rel="noreferrer">{v.title}</a>
                      <small>{v.channel} · {Intl.NumberFormat("en", { notation: "compact" }).format(v.views)} views</small>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="glass panel relative">
              <ShineBorder shineColor={["#ffd28a", "#ff6a3d"]} borderWidth={1} duration={14} />
              <h2>Description</h2>
              <p className="desc">{out.description}</p>
            </section>
            <section className="glass panel relative">
              <ShineBorder shineColor={["#ffd28a", "#ff6a3d"]} borderWidth={1} duration={14} />
              <h2>Hashtags</h2>
              <p>{out.hashtags.join(" ")}</p>
            </section>
          </BlurFade>
        )}
      </main>
    </div>
  );
}
