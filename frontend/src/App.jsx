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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [out, setOut] = useState(null);
  const [covers, setCovers] = useState([]);
  const [idx, setIdx] = useState(0);
  const [hover, setHover] = useState(false);
  const [flash, copy] = useCopy();
  const drag = useRef(null);

  const reqId = useRef(0);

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
        body: JSON.stringify({ topic, kind, tone }),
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
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. The Weeknd – Blinding Lights"
            required
          />
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="song">Song</option>
            <option value="film">Film</option>
          </select>
          <select value={tone} onChange={(e) => setTone(e.target.value)}>
            <option value="hype">Hype</option>
            <option value="emotional">Emotional</option>
            <option value="analytical">Analytical</option>
          </select>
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
