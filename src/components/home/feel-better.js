import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { createPortal } from "react-dom";
import { availableToday } from "../../utils/concerns";
import { imagePath } from "../../utils/url";
import { thumb, thumbSet } from "../../utils/thumb";
import { profilePath, bookPath } from "../../utils/therapist-slug";

// Home "How are you feeling right now?" — swipe feeling cards (2026-11-29).
// Pick a feeling -> two quick self-help tools + one real psychologist who works with it.
// The tools themselves (components/wellness/quick-tools.js) load only when one opens.
const load = (name) => dynamic(() => import("../wellness/quick-tools").then((m) => m[name]), { ssr: false, loading: () => <p className="fb-loading">Loading…</p> });
const TOOLS = {
  breathing: load("BreathingTool"),
  grounding: load("GroundingTool"),
  sos: load("SosTool"),
  sounds: load("SoundsTool"),
};
const toolCss = () => import("../wellness/quick-tools").then((m) => m.QT_CSS);

// each feeling has its own soft colour (the card + its answer) and always two quick tools, so the answer
// below keeps one height whichever feeling is picked
const FEELINGS = [
  {
    id: "anxious", emoji: "😰", label: "Anxious", concern: "anxiety", c: "#dbe8fb", cd: "#a9c6f0", ink: "#1e3a8a", soft: "#eef4fd",
    tools: [
      { href: "/breathe?p=box", kind: "breathing", title: "1-minute box breathing", desc: "Slow your breath, slow your heart.", time: "1 min" },
      { id: "grounding", title: "5-4-3-2-1 grounding", desc: "Come back to the present when thoughts race.", time: "2 min" },
    ],
  },
  {
    id: "low", emoji: "😔", label: "Low", concern: "depression", c: "#e6dcf8", cd: "#c7b5ef", ink: "#4c1d95", soft: "#f3eefc",
    tools: [
      { href: "/wellness-toolkit?tool=gratitude", title: "Gratitude jar", desc: "Write one small good thing from today.", time: "1 min" },
      { id: "sounds", title: "Soft sounds to rest", desc: "Gentle rain or waves while you take it slow.", time: "Any time" },
    ],
  },
  {
    id: "stressed", emoji: "😫", label: "Stressed", concern: "work-stress-burnout", c: "#fbdcc2", cd: "#f1b88a", ink: "#9a3412", soft: "#fdf0e4",
    tools: [
      { href: "/breathe?p=box", kind: "breathing", title: "Box breathing", desc: "A reset between meetings.", time: "1 min" },
      { id: "sounds", title: "Calming sounds", desc: "Rain, waves or wind to focus or unwind.", time: "Any time" },
    ],
  },
  {
    id: "angry", emoji: "😤", label: "Angry", concern: "anger", c: "#f9d3dd", cd: "#eea7bb", ink: "#9f1239", soft: "#fdeef2",
    tools: [
      { href: "/breathe?p=478", kind: "breathing", title: "4-7-8 calm-down breath", desc: "Cool down before you react.", time: "1 min" },
      { id: "grounding", title: "Pause & ground", desc: "Step out of the heat of the moment.", time: "2 min" },
    ],
  },
  {
    id: "sleep", emoji: "😴", label: "Can't sleep", concern: "stress", c: "#d9dcf7", cd: "#b3b9ee", ink: "#3730a3", soft: "#eef0fc",
    tools: [
      { id: "sounds", title: "Sleep sounds", desc: "Soft rain or brown noise, with a sleep timer.", time: "Any time" },
      { href: "/breathe?p=478", kind: "breathing", title: "4-7-8 breathing", desc: "A classic to wind down in bed.", time: "3 min" },
    ],
  },
  {
    id: "hurt", emoji: "💔", label: "Hurt by someone", concern: "relationships", c: "#f8d6d1", cd: "#eeb0a6", ink: "#9b2c2c", soft: "#fcefed",
    tools: [
      { href: "/wellness-toolkit?tool=couple", title: "Say it calmly", desc: "Turn hurt into an \"I feel…\" sentence.", time: "3 min" },
      { href: "/breathe?p=478", kind: "breathing", title: "Settle before you reply", desc: "One slow breath so pain doesn't do the talking.", time: "1 min" },
    ],
  },
];

// what we say back first — a kind, human line for each feeling
const KIND = {
  anxious: ["It's okay to feel this way.", "Anxiety is your body trying to keep you safe. Let's help it slow down."],
  low: ["Some days are heavy.", "You don't have to feel better all at once — one small step is enough for today."],
  stressed: ["You're carrying a lot.", "Take one minute of space for yourself before the next thing."],
  angry: ["Your anger makes sense.", "It usually means something matters to you. Let's cool the heat first."],
  sleep: ["Lying awake is exhausting.", "Let's help your mind and body wind down for the night."],
  hurt: ["Being hurt stays with you.", "Your feelings deserve to be heard — by you first, and by someone who listens."],
};

const LABELS = { anxiety: "anxiety", depression: "low mood", "work-stress-burnout": "work stress", anger: "anger", stress: "stress & sleep", relationships: "relationships" };

function Modal({ tool, concern, count, onClose }) {
  const [css, setCss] = useState("");
  useEffect(() => { toolCss().then(setCss); }, []);
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    const prev = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; document.documentElement.style.overflow = prevHtml; window.removeEventListener("keydown", onKey); };
  }, [onClose]);
  const Tool = TOOLS[tool.id];
  // rendered on <body>: the section is its own layer, so a pop-up inside it slid under later sections and the phone bar
  return createPortal(
    <div className="fb-modal-wrap" role="dialog" aria-modal="true" aria-labelledby="fb-modal-h">
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="fb-overlay" onClick={onClose} />
      <div className="fb-modal">
        <div className="fb-modal-head">
          <h3 id="fb-modal-h">{tool.title}</h3>
          <button type="button" className="fb-x" onClick={onClose} aria-label="Close"><i className="feather-x" /></button>
        </div>
        <div className="fb-modal-body"><Tool {...(tool.props || {})} /></div>
        {concern && (
          <div className="fb-modal-foot">
            <span>Feeling like this often?</span>
            <Link href={`/therapy-for/${concern}`} onClick={onClose}>
              Talk to {count ? `one of ${count} psychologists` : "a psychologist"} for {LABELS[concern] || concern} <i className="feather-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

const TICK = "M12 1.5l2.4 1.8 3-.2 1 2.8 2.6 1.6-.7 2.9 1.2 2.7-2.3 1.9-.3 3-2.9.6-1.6 2.6-2.8-1-2.6 1.4-2-2.3-3-.3-.6-2.9-2.6-1.6 1-2.8L1.5 12l1.8-2.4-.2-3 2.8-1 1.6-2.6 2.9.7z";
const STARS = "M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z";

// one real psychologist per feeling: the first with a photo from that concern's list (already sorted: CYT top
// picks first, then the most reviewed), skipping anyone already shown for an earlier feeling so each feeling
// shows a different face
function pickPros(stats, people) {
  const used = new Set(); const out = {};
  for (const x of FEELINGS) {
    const ids = (stats?.[x.concern]?.ids || []).filter((i) => people[i]?.user?.profile);
    const i = ids.find((k) => !used.has(k)) ?? ids[0];
    if (i !== undefined) { used.add(i); out[x.id] = people[i]; }
  }
  return out;
}

function ProCard({ t }) {
  const r = (t.reviews || []).filter((x) => x?.rating);
  const avg = r.length ? r.reduce((a, x) => a + Number(x.rating), 0) / r.length : 0;
  const fee = t.fees?.[0]?.formats?.[0]?.fee;
  const name = t.user?.name || "Psychologist";
  const src = `${imagePath}/${t.user.profile}`;
  return (
    <div className="fb-pro">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={thumb(src, 128)} srcSet={thumbSet(src, 128, 256)} alt={name} width="60" height="60" loading="lazy" decoding="async" />
      <div className="fb-pro-t">
        <Link href={profilePath(t)} className="fb-pro-name"><span>{name}</span><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d={TICK} fill="#1d9bf0" /><path d="M8 12.2l2.6 2.6L16.2 9" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg></Link>
        <small><b>{t.profile_type || "Psychologist"}</b>{avg ? <> · <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d={STARS} fill="#e3a83a" /></svg> {avg.toFixed(1)} ({r.length})</> : <> · <em>New</em></>}{fee ? <> · from ₹{Number(fee).toLocaleString("en-IN")}</> : null}</small>
      </div>
      <div className="fb-pro-btns">
        <Link href={profilePath(t)} className="fb-btn fb-btn-line">View profile<span className="fb-sr"> of {name}</span></Link>
        <Link href={bookPath(t)} className="fb-btn fb-btn-book">Book<span className="fb-sr"> with {name}</span></Link>
      </div>
    </div>
  );
}

// stats: concernStats(...).bySlug from pages/index.js (counts / fees / sorted ids per concern)
// week: concernStats(...).week — weekly openings, for "available today"; people: the same list the ids point into
export default function FeelBetter({ stats = null, week = null, people = [] }) {
  const [feel, setFeel] = useState("anxious");
  // the clock only after mount, so server and browser HTML match
  const [now, setNow] = useState(null);
  useEffect(() => { setNow(Date.now()); }, []);
  const [open, setOpen] = useState(null); // { tool, concern }
  const f = FEELINGS.find((x) => x.id === feel);
  const s = stats?.[f.concern];
  const today = availableToday(s?.ids, week, now);
  const pros = useMemo(() => pickPros(stats, people), [stats, people]);
  const pro = pros[f.id] || null;
  const [kindT, kindS] = KIND[f.id];

  const railRef = useRef(null);
  const detailRef = useRef(null);
  const pick = (id, el) => {
    if (id === feel) return;
    setFeel(id);
    // keep the tapped card fully in view in the rail, then show the answer if it's below the screen
    const rail = railRef.current;
    if (rail && el && rail.scrollWidth > rail.clientWidth + 4) {
      const left = el.offsetLeft - (rail.clientWidth - el.offsetWidth) / 2;
      rail.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
    }
    requestAnimationFrame(() => {
      const d = detailRef.current;
      if (!d) return;
      const r = d.getBoundingClientRect();
      if (r.top > window.innerHeight - 140) window.scrollBy({ top: r.top - window.innerHeight * 0.35, behavior: "smooth" });
    });
  };
  const nudge = (dir) => { const rail = railRef.current; if (rail) rail.scrollBy({ left: dir * rail.clientWidth * 0.8, behavior: "smooth" }); };

  return (
    <section className="fb-sec" aria-labelledby="fb-h">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="container">
        <div className="fb-head">
          <div>
            <p className="fb-eyebrow">Free · no sign-up · private</p>
            <h2 id="fb-h" className="fb-title">How are you <span>feeling</span> right now?</h2>
            <p className="fb-sub">Whatever it is, it's okay to feel it. Tap the one closest to you — we'll share a small step that helps right now, and people who can help for longer.</p>
          </div>
          <div className="fb-arrows">
            <button type="button" onClick={() => nudge(-1)} aria-label="Scroll feelings left"><i className="feather-chevron-left" aria-hidden="true" /></button>
            <button type="button" onClick={() => nudge(1)} aria-label="Scroll feelings right"><i className="feather-chevron-right" aria-hidden="true" /></button>
          </div>
        </div>

        <div className="fb-rail" ref={railRef} role="tablist" aria-label="How are you feeling">
          {FEELINGS.map((x) => {
            const on = x.id === feel;
            return (
              <button key={x.id} type="button" role="tab" aria-selected={on} aria-controls="fb-answer" className={`fb-card${on ? " on" : ""}`}
                style={{ "--c": x.c, "--cd": x.cd, "--ink": x.ink }} onClick={(e) => pick(x.id, e.currentTarget)}>
                <span className="fb-em" aria-hidden="true">{x.emoji}</span>
                <b>{x.label}</b>
                <small>{KIND[x.id][1]}</small>
                <span className="fb-go">{on ? <>Showing below <i className="feather-arrow-down" aria-hidden="true" /></> : <>Tap to see what helps <i className="feather-arrow-right" aria-hidden="true" /></>}</span>
              </button>
            );
          })}
        </div>
        <div className="fb-dots" aria-hidden="true">{FEELINGS.map((x) => <i key={x.id} className={x.id === feel ? "on" : ""} />)}</div>

        <div className="fb-detail" id="fb-answer" ref={detailRef} role="tabpanel" aria-live="polite" key={f.id} style={{ "--ink": f.ink, "--soft": f.soft }}>
          <p className="fb-kind"><b>{kindT}</b> {kindS}</p>
          <div className="fb-col">
            <p className="fb-lbl">Try this now · {f.label}</p>
            <div className="fb-steps">
              {f.tools.map((t) => {
                const breath = t.id === "breathing" || t.kind === "breathing";
                const inner = (
                  <>
                    <span className={`fb-ic${breath ? " fb-ic-breath" : ""}`} aria-hidden="true">{breath ? null : <i className={`feather-${t.id === "grounding" ? "anchor" : t.id === "sounds" ? "headphones" : "edit-3"}`} />}</span>
                    <span className="fb-st"><b>{t.title}</b><small>{t.desc}</small></span>
                    <span className="fb-time">{t.time}</span>
                    <i className="feather-arrow-right fb-arr" aria-hidden="true" />
                  </>
                );
                return t.href
                  ? <Link key={t.title} href={t.href} className="fb-step">{inner}</Link>
                  : <button key={t.title} type="button" className="fb-step" onClick={() => setOpen({ tool: t, concern: f.concern })}>{inner}</button>;
              })}
            </div>
          </div>
          <div className="fb-col">
            <p className="fb-lbl">Talk to someone who understands</p>
            {/* one box the same height as the two tools: the psychologist on top, "see all" at the bottom */}
            <div className="fb-pro-box">
              {pro ? <ProCard t={pro} /> : null}
              <p className="fb-all">
                <Link href={`/therapy-for/${f.concern}`}>See all {s?.count ? `${s.count} psychologists` : "psychologists"} for {LABELS[f.concern]} <i className="feather-arrow-right" aria-hidden="true" /></Link>
                <small>{today > 0 ? <><i className="fb-dot" />{today} free today</> : "Online & in person"}{s?.minFee ? <> · from ₹{s.minFee.toLocaleString("en-IN")}</> : null}</small>
              </p>
            </div>
          </div>
        </div>

        <p className="fb-sos">
          <span className="fb-orb" aria-hidden="true"><i /><b>🫁</b></span>
          <span><b>Panic attack right now?</b> <button type="button" onClick={() => setOpen({ tool: { id: "sos", title: "30-second SOS" }, concern: "anxiety" })}>Try a 30-second reset</button> or call <a href="tel:18008914416">Tele-MANAS 1800-89-14416</a> (free, 24×7).</span>
        </p>
        <p className="fb-more"><Link href="/breathe">9 guided breathing exercises <i className="feather-arrow-right" aria-hidden="true" /></Link> · More free tools — mood tracker, gratitude jar, calming sounds: <Link href="/wellness-toolkit">Wellness Toolkit <i className="feather-arrow-right" aria-hidden="true" /></Link></p>
      </div>

      {open && <Modal tool={open.tool} concern={open.concern} count={stats?.[open.concern]?.count} onClose={() => setOpen(null)} />}
    </section>
  );
}

const CSS = `
/* Swipe feeling cards (2026-11-29): six pastel feeling cards — all six in a row on desktop, a swipe rail on
   iPad/phone. The picked card gets a ring; its two quick tools + one real psychologist show below. */
.fb-sec { position: relative; padding: 72px 0 60px; background: linear-gradient(180deg, #f1f7f3 0%, #fbf7ef 100%); border-top: 1px solid #e3ece5; }
.fb-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px 28px; margin-bottom: 22px; }
.fb-eyebrow { display: inline-flex; align-items: center; gap: 10px; margin: 0 0 12px; padding: 0; font-size: 12px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; color: #8a5a0b; }
.fb-eyebrow::before { content: ""; width: 26px; height: 2px; background: #e3a83a; }
.fb-title { font-size: clamp(1.95rem, 3.6vw, 2.9rem); font-weight: 800; color: #0b1712; margin: 0 0 10px; line-height: 1.12; letter-spacing: -.02em; }
.fb-title span { color: #1e7a4c; }
.fb-sub { color: #4b5d53; font-size: 16px; line-height: 1.6; margin: 0; padding: 0; max-width: 60ch; }
.fb-arrows { display: none; gap: 10px; flex: none; }
.fb-arrows button { width: 42px; height: 42px; border-radius: 50%; border: 1px solid #d6e2da; background: #fff; color: #14532d; font-size: 18px; display: grid; place-items: center; cursor: pointer; transition: background .2s ease, color .2s ease, transform .15s ease; }
.fb-arrows button:hover { background: #14532d; color: #fff; border-color: #14532d; }
.fb-arrows button:active { transform: scale(.92); }

.fb-rail { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; padding: 4px 2px 6px; }
.fb-card { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; min-width: 0; padding: 16px 16px 14px; border-radius: 22px; background: var(--c); border: 1px solid var(--cd); color: #0b1712; font: inherit; text-align: left; cursor: pointer;
  transition: transform .25s cubic-bezier(.2,.7,.2,1), box-shadow .25s ease; -webkit-tap-highlight-color: transparent; }
.fb-card:hover { transform: translateY(-3px); box-shadow: 0 18px 30px -22px rgba(15,23,42,.5); }
.fb-card:active { transform: scale(.98); }
.fb-card.on { box-shadow: 0 0 0 3px var(--ink), 0 18px 30px -22px rgba(15,23,42,.5); }
.fb-card:focus-visible { outline: 3px solid #e3a83a; outline-offset: 3px; }
.fb-em { font-size: 36px; line-height: 1; transition: transform .3s ease; }
.fb-card.on .fb-em, .fb-card:hover .fb-em { transform: scale(1.1) rotate(-4deg); }
.fb-card b { font-size: 18px; font-weight: 800; line-height: 1.2; letter-spacing: -.01em; }
.fb-card small { font-size: 13px; line-height: 1.45; color: #3c4a43; }
.fb-go { margin-top: auto; padding-top: 4px; display: inline-flex; align-items: center; gap: 5px; font-size: 13px; font-weight: 800; color: var(--ink); }
.fb-dots { display: none; justify-content: center; gap: 6px; margin: 8px 0 0; }
.fb-dots i { width: 6px; height: 6px; border-radius: 999px; background: #c9d6cd; transition: width .3s ease, background .3s ease; }
.fb-dots i.on { width: 20px; background: #1e7a4c; }

.fb-detail { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0 22px; align-items: stretch; margin-top: 24px; animation: fbIn .4s cubic-bezier(.2,.7,.2,1) both; }
@keyframes fbIn { from { opacity: 0; transform: translate3d(0, 8px, 0); } to { opacity: 1; transform: none; } }
.fb-lbl { margin: 0 0 10px; padding: 0; font-size: 12px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: #5f6f66; }
.fb-kind { grid-column: 1 / -1; margin: 0 0 16px; padding: 0; font-size: 15px; line-height: 1.5; color: #3c4a43; }
.fb-col { display: flex; flex-direction: column; min-width: 0; }
.fb-kind b { color: #0b1712; }
.fb-steps { flex: 1; display: grid; grid-auto-rows: 1fr; gap: 10px; }
.fb-step { position: relative; overflow: hidden; display: flex; align-items: center; gap: 12px; width: 100%; padding: 12px 14px; border-radius: 16px; border: 1px solid #e3ebe5; background: #fff; text-align: left; font: inherit; cursor: pointer; color: #0b1712 !important; text-decoration: none !important;
  transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease; }
.fb-step::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--ink); transform: scaleY(0); transition: transform .25s ease; }
@media (hover: hover) { .fb-step:hover { transform: translateY(-2px); box-shadow: 0 12px 24px -18px rgba(15,23,42,.5); border-color: #d3ddd6; } .fb-step:hover::before { transform: scaleY(1); } .fb-step:hover .fb-arr { transform: translateX(3px); } }
.fb-step:active { transform: scale(.98); }
.fb-step:focus-visible { outline: 3px solid #1e7a4c; outline-offset: 2px; }
.fb-ic { position: relative; width: 42px; height: 42px; border-radius: 13px; flex: none; display: grid; place-items: center; background: var(--soft); color: var(--ink); font-size: 19px; }
.fb-ic-breath::after { content: ""; position: absolute; inset: 9px; border-radius: 50%; border: 2px solid var(--ink); animation: fbBreathe 4s ease-in-out infinite; }
.fb-st { flex: 1; min-width: 0; display: grid; gap: 2px; }
.fb-st b { font-size: 15px; font-weight: 800; }
.fb-st small { font-size: 12.5px; color: #5b6b63; line-height: 1.4; }
.fb-time { flex: none; font-size: 10.5px; font-weight: 800; letter-spacing: .3px; text-transform: uppercase; color: #8a5a0b; background: #fbefd3; border-radius: 999px; padding: 4px 9px; white-space: nowrap; }
.fb-arr { flex: none; color: var(--ink); font-size: 17px; transition: transform .2s ease; }

.fb-pro-box { flex: 1; display: flex; flex-direction: column; justify-content: space-between; border-radius: 16px; background: #fff; border: 1px solid #e3ebe5; overflow: hidden; }
.fb-pro { flex: 1; display: grid; grid-template-columns: 60px minmax(0, 1fr) auto; gap: 4px 14px; align-items: center; padding: 12px 14px; }
.fb-pro img { width: 60px; height: 60px; border-radius: 16px; object-fit: cover; object-position: center 22%; display: block; background: #eef3ef; }
.fb-pro-t { min-width: 0; display: grid; gap: 2px; }
.fb-pro-name { display: flex; align-items: center; gap: 5px; font-size: 16px; font-weight: 800; color: #0b1712 !important; text-decoration: none !important; min-width: 0; }
.fb-pro-name span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fb-pro-name svg { flex: none; }
.fb-pro-t small { display: block; font-size: 12.5px; line-height: 1.45; color: #55665c; }
.fb-pro-t small b { color: #14532d; }
.fb-pro-t small svg { vertical-align: -1px; }
.fb-pro-t small em { font-style: normal; font-weight: 800; color: #8a5a0b; }
.fb-pro-btns { display: flex; gap: 8px; }
.fb-btn { display: inline-flex; align-items: center; justify-content: center; height: 38px; padding: 0 14px; border-radius: 11px; font-size: 13.5px; font-weight: 800; text-decoration: none !important; white-space: nowrap; transition: background .2s ease, transform .15s ease; }
.fb-btn:active { transform: scale(.96); }
.fb-btn-book { background: #14532d; color: #fff !important; } .fb-btn-book:hover { background: #0f3d24; }
.fb-btn-book::after { content: "→"; margin-left: 6px; transition: transform .2s ease; } .fb-btn-book:hover::after { transform: translateX(3px); }
.fb-btn-line { background: #fff; color: #14532d !important; border: 1.5px solid #14532d; } .fb-btn-line:hover { background: #eef6f1; }
.fb-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.fb-all { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 12px; margin: 0; padding: 11px 14px; border-top: 1px solid #eef2ef; background: #fafcfb; }
.fb-all a { color: #1e7a4c !important; font-weight: 800; font-size: 14px; text-decoration: none !important; }
.fb-all a i { transition: transform .2s ease; display: inline-block; } .fb-all a:hover i { transform: translateX(3px); }
.fb-all small { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: #55665c; }
.fb-dot { width: 7px; height: 7px; border-radius: 50%; background: #22c55e; animation: fbPulse 1.8s infinite; }
@keyframes fbPulse { 0% { box-shadow: 0 0 0 0 rgba(34,197,94,.55); } 70% { box-shadow: 0 0 0 7px rgba(34,197,94,0); } 100% { box-shadow: 0 0 0 0 rgba(34,197,94,0); } }

.fb-sos { display: flex; align-items: center; gap: 12px; margin: 22px 0 0; padding: 12px 16px; border-radius: 16px; background: #fff7ed; border: 1px solid #fed7aa; font-size: 13.5px; color: #4b5b53; line-height: 1.55; }
.fb-sos b { color: #7c2d12; }
.fb-sos button { border: 0; background: none; padding: 0; font: inherit; font-weight: 800; color: #c2410c; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.fb-sos a { color: #7c2d12 !important; font-weight: 800; white-space: nowrap; }
.fb-orb { position: relative; flex: none; width: 40px; height: 40px; display: grid; place-items: center; }
.fb-orb i { position: absolute; inset: 0; border-radius: 50%; background: radial-gradient(circle, rgba(234,88,12,.28), rgba(234,88,12,.05) 70%); animation: fbBreathe 6s ease-in-out infinite; }
.fb-orb b { position: relative; width: 28px; height: 28px; border-radius: 50%; background: #fff; display: grid; place-items: center; font-size: 15px; }
@keyframes fbBreathe { 0%, 100% { transform: scale(.75); opacity: .6; } 50% { transform: scale(1); opacity: 1; } }
.fb-more { margin: 14px 0 0; padding: 0; font-size: 13.5px; color: #5b6b63; }
.fb-more a { color: #1e7a4c; font-weight: 800; text-decoration: none; white-space: nowrap; }

.fb-modal-wrap { position: fixed; inset: 0; z-index: 2147483100; display: flex; align-items: center; justify-content: center; padding: 16px; }
.fb-overlay { position: absolute; inset: 0; background: rgba(7,26,17,.55); }
.fb-modal { position: relative; width: 100%; max-width: 460px; max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px); overflow-y: auto; overscroll-behavior: contain; background: #fff; border-radius: 20px; box-shadow: 0 30px 60px -20px rgba(0,0,0,.45); }
.fb-modal-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 18px; border-bottom: 1px solid #eef2f0; }
.fb-modal-head h3 { font-size: 17px; font-weight: 800; color: #0b1712; margin: 0; }
.fb-x { width: 34px; height: 34px; border-radius: 10px; border: none; background: #f1f5f3; color: #475569; display: flex; align-items: center; justify-content: center; cursor: pointer; }
.fb-modal-body { padding: 18px 20px 22px; }
.fb-modal-foot { display: flex; flex-direction: column; gap: 2px; padding: 12px 20px 16px; border-top: 1px solid #eef2f0; background: #f8faf9; font-size: 13px; color: #64748b; }
.fb-modal-foot a { color: #1e7a4c; font-weight: 800; font-size: 14px; text-decoration: none; }
.fb-loading { text-align: center; color: #94a3b8; padding: 30px 0; margin: 0; }

/* iPad + phone (and small laptops): the cards become a swipe rail with the next card peeking in */
@media (max-width: 1199px) {
  .fb-rail { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding: 0 16px; gap: 12px; margin: 0 -16px; padding: 4px 16px 8px; scrollbar-width: none; overscroll-behavior-x: contain; }
  .fb-rail::-webkit-scrollbar { display: none; }
  .fb-card { flex: 0 0 232px; scroll-snap-align: start; }
  .fb-dots { display: flex; }
}
@media (min-width: 768px) and (max-width: 1199px) and (hover: hover) and (pointer: fine) { .fb-arrows { display: flex; } }
@media (max-width: 1023px) and (min-width: 768px) { .fb-detail { gap: 18px; } .fb-pro { grid-template-columns: 56px minmax(0, 1fr); } .fb-pro img { width: 56px; height: 56px; } .fb-pro-btns { grid-column: 1 / -1; } .fb-pro-btns .fb-btn { flex: 1; } }
@media (max-width: 767px) {
  .fb-sec { padding: 48px 0 44px; }
  .fb-head { margin-bottom: 16px; }
  .fb-title { font-size: 26px; line-height: 1.22; margin-bottom: 8px; }
  .fb-sub { font-size: 15px; }
  .fb-card { flex-basis: 74%; padding: 14px; }
  .fb-detail { grid-template-columns: minmax(0, 1fr); gap: 0; margin-top: 18px; }
  .fb-kind { margin-bottom: 12px; font-size: 14.5px; }
  .fb-col + .fb-col { margin-top: 20px; }
  .fb-time { display: none; }
  .fb-pro { grid-template-columns: 56px minmax(0, 1fr); padding: 12px; }
  .fb-pro img { width: 56px; height: 56px; border-radius: 14px; }
  .fb-pro-btns { grid-column: 1 / -1; margin-top: 6px; }
  .fb-pro-btns .fb-btn { flex: 1; height: 40px; }
  .fb-sos { align-items: flex-start; font-size: 13px; }
}
@media (prefers-reduced-motion: reduce) {
  .fb-card, .fb-step, .fb-em, .fb-arr, .fb-btn, .fb-dots i { transition: none; }
  .fb-detail, .fb-orb i, .fb-dot, .fb-ic-breath::after { animation: none; }
}
`;
