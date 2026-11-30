import React, { useEffect, useMemo, useState } from "react";
import { usePublicStats, sessionsText, ratingText, reviewsText } from "../../utils/public-stats";
import Link from "next/link";
import { useRouter } from "next/router";
import { apiUrl, imagePath } from "../../utils/url";
import Star from "@mui/icons-material/Star";
import VerifiedRounded from "@mui/icons-material/VerifiedRounded";
import { profilePath, bookPath } from "../../utils/therapist-slug";
import { thumb } from "../../utils/thumb";
import { getMinFee } from "../../utils/therapist-directory";
import { GBP_URL } from "../about/visit-centre";
import { RegistrationsBand } from "../about/registrations";

// quick concern picks under the search box -> the concern's own page (/therapy-for/<slug>),
// not the directory with ?concern= (parameter links are crawl noise)
const QUICK = [
  ["Anxiety", "anxiety"],
  ["Relationships", "relationships"],
  ["Stress", "stress"],
  ["Sleep", "/view-all-therapist?search=sleep"],
  ["Low mood", "depression"],
];

// phones: the photos behind the title slide one to the next (owner 2026-11-28: woman, man, couple)
// add more photos here (person on a clean, plain colour background, a different colour each) and they slide
// phones + iPads (portrait and landscape): the sheet design. Same media query as the CSS below.
const SHEET_MEDIA = "all"; // phones, iPads and (since 2026-11-28) desktop all use the photo banner
// the photos behind the title fade from one to the next with a slow zoom (the cards below already slide sideways)
// pos = crop on portrait screens, posL = crop on wide screens (iPad landscape), so the title never sits on a face
const PHONE_SLIDES = [
  { src: "/assets/img/hero-phone-2-hd.webp", set: "/assets/img/hero-phone-2-hd.webp 1600w, /assets/img/hero-phone-2-4k.webp 3200w", alt: "Young woman smiling on a phone call with a psychologist, standing out from a crowd — online therapy in India", pos: "center 100%", posL: "center 76%", posD: "center 68%", dz: true, zp: true, kick: "Feeling lost in the crowd?" },
  // fit: on iPad landscape he sits on the right at full height and the blue fills the rest; title bottom-left
  { src: "/assets/img/hero-call.webp", alt: "Psychologist calling out from a phone screen — talk to a verified psychologist on call or video", pos: "center 22%", posL: "right center", posD: "right center", kick: "Your psychologist is just a call away.", fit: true, bgc: "#5cb7ee" },
  // wide photo: on phones / iPad portrait it sits at the top in full and fades into its own colour, the title below
  { src: "/assets/img/hero-man.webp", alt: "Relaxed young man on a bean bag booking an online therapy session on his phone", pos: "center top", posL: "center 0%", posD: "center 8%", wtop: "11%", kick: "Therapist, right from your phone.", wide: true, bgc: "#fd7201" },
];
const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

// Phone photo slider: slides every few seconds, follows a finger swipe, and pauses when motion is reduced.
// <picture> with a phone-only source, so desktop and tablets never download these photos.
function PhoneSlides({ i, setI }) {
  const [still, setStill] = useState(false);
  const startX = React.useRef(null);
  useEffect(() => { if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setStill(true); }, []);
  useEffect(() => {
    if (still || PHONE_SLIDES.length < 2) return undefined;
    const mq = window.matchMedia(SHEET_MEDIA);
    const t = setInterval(() => { if (document.visibilityState === "visible" && mq.matches) setI((x) => (x + 1) % PHONE_SLIDES.length); }, 6000);
    return () => clearInterval(t);
  }, [still, i, setI]);
  const go = (n) => setI((n + PHONE_SLIDES.length) % PHONE_SLIDES.length);
  return (
    <div className="cyt-hph"
      onTouchStart={(e) => { startX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { if (startX.current == null) return; const dx = e.changedTouches[0].clientX - startX.current; startX.current = null; if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1)); }}>
      {PHONE_SLIDES.map((sl, k) => (
        <picture key={sl.src} className={`cyt-hph-s${k === i ? " on" : ""}${sl.fit ? " fit" : ""}${sl.wide ? " wide" : ""}${sl.dz ? " dz" : ""}${sl.zp ? " zp" : ""}`} style={{ "--op": sl.pos, "--opl": sl.posL, "--opd": sl.posD || sl.pos, "--wt": sl.wtop || "0px", "--bgc": sl.bgc || "transparent" }}>
          {/* set: a sharper file for big, zoomed screens (iPad landscape, desktop); phones keep the lighter one */}
          <source media={SHEET_MEDIA} srcSet={sl.set || sl.src} sizes={sl.set ? "(min-width: 1000px) 150vw, 120vw" : undefined} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={BLANK} alt={k === i ? sl.alt : ""} aria-hidden={k !== i} decoding="async" fetchpriority={k === 0 ? "high" : undefined} />
        </picture>
      ))}
      <span className="cyt-hph-shade" aria-hidden="true" />
      <span className={`cyt-hph-shade2${PHONE_SLIDES[i]?.dark ? " on" : ""}`} aria-hidden="true" />
      {PHONE_SLIDES.length > 1 && <span className="cyt-hph-dots" role="group" aria-label="Choose a banner photo">{PHONE_SLIDES.map((sl, k) => <button key={sl.src} type="button" className={k === i ? "on" : ""} aria-label={`Photo ${k + 1} of ${PHONE_SLIDES.length}`} aria-pressed={k === i} onClick={() => go(k)} />)}</span>}
    </div>
  );
}

// the banner turns through these: a colour and one encouraging word. They say nothing about the therapist shown.
// c: panel; soft, soft2: the arcs around it; ink: words and buttons on the sage base (kept dark enough to read)
// a touch deeper than before, so the hero doesn't look washed out on the sage background
const THEMES = [
  { id: "hope", word: "HOPE", c: "#72b04c", soft: "#acd283", soft2: "#c9dfb2", ink: "#2f6b38" },
  { id: "courage", word: "COURAGE", c: "#e3716b", soft: "#eba996", soft2: "#eecdbb", ink: "#b13a49" },
  { id: "calm", word: "CALM", c: "#5fa6d8", soft: "#a4cbe0", soft2: "#c8dcd6", ink: "#25618f" },
  { id: "strength", word: "STRENGTH", c: "#d08f46", soft: "#e2b878", soft2: "#e8d3a8", ink: "#935512" },
];
const TURN_MS = 5000;

// same event the "Chat with CYT" lead form listens for (components/global/booking-popup.js)
const OPEN_CHAT_EVENT = "cyt:open-chat";

// Shuffled the same way for everyone on the same day (India date): phone and desktop show the same
// therapists in the same order, and the order still changes every day so no one is always first.
function dayRandom() {
  let x = Number(new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10).replace(/-/g, "")) | 0;
  return () => { x = (x + 0x6d2b79f5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function shuffled(arr, rnd) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function langList(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map((l) => String(l).trim()).filter(Boolean);
  return String(raw).split(",").map((l) => l.trim()).filter(Boolean);
}

function expLabel(raw) {
  if (!raw) return "";
  const v = String(raw).trim();
  return /year|yr/i.test(v) ? v.replace(/years?/i, "yrs") : `${v} yrs`;
}

// no reviews yet -> "New", never a made-up 5.0
function rating(t) {
  const r = (t.reviews || []).filter((x) => typeof x.rating === "number");
  return r.length ? { avg: (r.reduce((a, x) => a + x.rating, 0) / r.length).toFixed(1), count: r.length } : null;
}

const photo = (t) => (t.user?.profile ? `${imagePath}/${t.user.profile}` : "");

// One link per card (the name, stretched over the whole card) + a "Book now" button.
// `copy` = the second copy in the looping phone strip: same look and taps, but no <a href> links,
// so crawlers don't see every therapist link twice (SEO "duplicate anchor text").
function TherapistCard({ t, onBroken, copy = false, spot = false }) {
  const router = useRouter();
  const r = rating(t);
  const name = t.user?.name || "Therapist";
  const langs = langList(t.language_spoken).slice(0, 2).join(", ");
  const fee = getMinFee(t.fees);
  const exp = expLabel(t.year_of_exp);
  return (
    <div className="cyt-tcard">
      <div className="cyt-tphoto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumb(photo(t), 384, 80)} srcSet={`${thumb(photo(t), 384, 80)} 1x, ${thumb(photo(t), 640, 80)} 2x`} alt={name} loading="lazy" decoding="async" onError={onBroken} />
      </div>
      <div className="cyt-tbody">
        {(() => {
          const inner = <>{spot && <span className="cyt-sr">View profile of </span>}<span>{name}</span><svg viewBox="0 0 24 24" width="17" height="17" fill="#1d9bf0" style={{ flexShrink: 0 }} aria-hidden="true"><path d="m23 12-2.44-2.79.34-3.69-3.61-.82-1.89-3.2L12 2.96 8.6 1.5 6.71 4.69 3.1 5.5l.34 3.7L1 12l2.44 2.79-.34 3.7 3.61.82L8.6 22.5l3.4-1.47 3.4 1.46 1.89-3.19 3.61-.82-.34-3.69L23 12zm-12.91 4.72-3.8-3.81 1.48-1.48 2.32 2.33 5.85-5.87 1.48 1.48-7.33 7.35z" /></svg></>;
          return copy
            ? <span className="cyt-tname cyt-stretch" role="link" tabIndex={-1} onClick={() => router.push(profilePath(t))}>{inner}</span>
            : <Link className="cyt-tname cyt-stretch" href={profilePath(t)}>{inner}</Link>;
        })()}
        <div className="cyt-trole">{t.profile_type || "Mental Health Professional"}</div>
        <div className="cyt-tmeta">
          <span className="cyt-trate">{r ? <><svg className="cyt-star" viewBox="0 0 24 24" width="15" height="15" fill="#e3a83a" aria-hidden="true"><path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" /></svg><span className="cyt-num">{r.avg}</span> ({r.count})</> : <span className="cyt-num cyt-tnew">New</span>}</span>
          {exp && <span>{exp}</span>}
          {langs && <span>{langs}</span>}
        </div>
        <div className="cyt-trow">
          {fee ? <span className="cyt-tfee"><small>Session from</small><span className="cyt-num">₹{fee.toLocaleString("en-IN")}</span></span> : <span />}
          {copy
            ? <span className="cyt-b" role="link" tabIndex={-1} onClick={(e) => { e.stopPropagation(); router.push(bookPath(t)); }}>Book now</span>
            : <Link className="cyt-b" href={bookPath(t)}><span aria-hidden="true">Book now</span><span className="cyt-sr">{spot ? `Book ${name} today` : `Book a session with ${name}`}</span></Link>}
        </div>
      </div>
    </div>
  );
}

// stats: { count, minFee } of the whole directory, worked out on the server
// Phones: a wide card in the sheet under the photo (photo left, details right). The same therapists as the
// banner's top picks. No <a> here: the cards in the swipe strip above already carry the links for crawlers,
// so these open the profile / booking page by tap or keyboard instead.
function PhoneCard({ t, onBroken, eager = false }) {
  const router = useRouter();
  const r = rating(t);
  const name = t.user?.name || "Therapist";
  const langs = langList(t.language_spoken).slice(0, 2).join(", ");
  const fee = getMinFee(t.fees);
  const open = (href) => (e) => { e.stopPropagation(); router.push(href); };
  const keys = (href) => (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); router.push(href); } };
  return (
    <div className="cyt-ps-card" role="link" tabIndex={0} aria-label={`View profile of ${name}`} onClick={open(profilePath(t))} onKeyDown={keys(profilePath(t))}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={thumb(photo(t), 256, 80)} alt="" width="84" height="104" loading={eager ? "eager" : "lazy"} decoding="async" onError={onBroken} />
      <span className="cyt-ps-t">
        <b>{name}<svg viewBox="0 0 24 24" width="14" height="14" fill="#1d9bf0" aria-hidden="true"><path d="m23 12-2.44-2.79.34-3.69-3.61-.82-1.89-3.2L12 2.96 8.6 1.5 6.71 4.69 3.1 5.5l.34 3.7L1 12l2.44 2.79-.34 3.7 3.61.82L8.6 22.5l3.4-1.47 3.4 1.46 1.89-3.19 3.61-.82-.34-3.69zm-12.91 4.72-3.8-3.81 1.48-1.48 2.32 2.33 5.85-5.87 1.48 1.48z" /></svg></b>
        <small>{t.profile_type || "Mental Health Professional"}</small>
        <small className="cyt-ps-meta">{r
          ? <><span className="cyt-ps-stars" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= Math.round(Number(r.avg)) ? "on" : ""}>★</i>)}</span> <b>{r.avg}</b> ({r.count})<span className="cyt-sr"> out of 5 stars</span></>
          : <span className="cyt-ps-new">New</span>}</small>
        {langs && <small className="cyt-ps-lang">{langs}</small>}
        <span className="cyt-ps-row">
          {fee ? <em>₹{fee.toLocaleString("en-IN")}</em> : <span />}
          <span className="cyt-ps-book" role="link" tabIndex={0} aria-label={`Book a session with ${name}`} onClick={open(bookPath(t))} onKeyDown={keys(bookPath(t))}>Book</span>
        </span>
      </span>
    </div>
  );
}

export default function Banner({ topTherapists = [], stats = null }) {
  const ps = usePublicStats();
  // Server order first (so server and browser HTML match), re-ordered after mount —
  // same top-rated pool, a new order each day (the same on every device that day).
  const [ranked, setRanked] = useState(topTherapists);
  useEffect(() => {
    // strongest first: photo + reviews, then photo only, then the rest — shuffled within each group
    const tier = (t) => (photo(t) ? 2 : 0) + (rating(t) ? 1 : 0);
    const rnd = dayRandom();
    const groups = [3, 2, 1, 0].map((k) => shuffled([...topTherapists].sort((a, b) => String(a._id).localeCompare(String(b._id))).filter((t) => tier(t) === k), rnd));
    setRanked(groups.flat());
  }, [topTherapists]);

  // a photo that won't load drops that person from the banner, rather than showing an empty card
  const [broken, setBroken] = useState([]);
  const dropPhoto = (t) => setBroken((b) => [...b, t._id]);

  const people = useMemo(() => ranked.filter((t) => photo(t) && !broken.includes(t._id)), [ranked, broken]);

  // phones: the sheet's card row moves on one card every few seconds (the daily order); a touch pauses it for a while
  const psRef = React.useRef(null);
  const psTouched = React.useRef(0);
  useEffect(() => {
    const el = psRef.current;
    if (!el || people.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const t = setInterval(() => {
      if (document.visibilityState !== "visible" || el.offsetParent === null || Date.now() - psTouched.current < 7000) return;
      const card = el.firstElementChild;
      if (!card) return;
      const step = card.getBoundingClientRect().width + 10;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
      el.scrollTo({ left: atEnd ? 0 : el.scrollLeft + step, behavior: "smooth" });
    }, 3200);
    return () => clearInterval(t);
  }, [people.length]);

  // fetched ahead, so a card that slides in already has its photo
  useEffect(() => { people.slice(0, 8).forEach((t) => { new Image().src = thumb(photo(t), 640, 85); }); }, [people]);

  const [turn, setTurn] = useState(0);
  const [phSlide, setPhSlideRaw] = useState(0); // phones/iPads: which photo is showing
  const [phMoved, setPhMoved] = useState(false);
  const [scrolled, setScrolled] = useState(false); // phones/iPads: the photo's line fades out once the page moves
  useEffect(() => {
    const on = () => setScrolled((was) => { const now = window.scrollY > 12; return was === now ? was : now; });
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const setPhSlide = React.useCallback((v) => { setPhMoved(true); setPhSlideRaw(v); }, []);
  const phCur = PHONE_SLIDES[phSlide] || {};
  const phPos = phCur.top ? " cyt-pos-top" : phMoved ? ` cyt-pos-bot${phCur.topL ? " cyt-pos-topl" : ""}` : "";
  const [paused, setPaused] = useState(false); // the pause button, or the visitor chose a dot
  const [resting, setResting] = useState(false); // pointer or keyboard focus on the cards
  const cur = THEMES[turn % THEMES.length];
  // the next person leads on each turn, and the following ones stand beside them
  const list = people.length ? [...people.slice(turn % people.length), ...people.slice(0, turn % people.length)] : [];
  // phones/tablets: the card row slides one card along on each turn. The cards are listed twice, so after the
  // last one it carries on into the copy and then quietly resets to the start (no rewind). It waits while the
  // visitor is swiping.
  const stripRef = React.useRef(null);
  const slideAt = React.useRef(0);
  const touchedAt = React.useRef(0);
  const base = people; // every banner therapist, same as the desktop card (it used to stop at 8)
  const stripList = base.length > 1 ? [...base, ...base] : base;
  useEffect(() => {
    const el = stripRef.current;
    if (!el || base.length < 2 || turn === 0) return undefined;
    if (Date.now() - touchedAt.current < 6000) return undefined;
    const cards = el.children;
    // carry on from wherever the visitor left it
    const left = el.scrollLeft;
    let i = 0;
    for (let k = 0; k < cards.length; k++) if (Math.abs(cards[k].offsetLeft - cards[0].offsetLeft - left) < cards[k].offsetWidth / 2) { i = k; break; }
    const next = i + 1;
    el.scrollTo({ left: cards[next].offsetLeft - cards[0].offsetLeft, behavior: "smooth" });
    slideAt.current = next;
    let reset;
    if (next >= base.length) {
      // now showing the copy of card 1 — jump back to the real one without anyone seeing
      reset = setTimeout(() => {
        const prev = el.style.scrollSnapType;
        el.style.scrollSnapType = "none";
        el.scrollLeft = cards[next - base.length].offsetLeft - cards[0].offsetLeft;
        el.style.scrollSnapType = prev;
      }, 900);
    }
    return () => clearTimeout(reset);
  }, [turn]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true); }, []);
  useEffect(() => {
    if (paused || resting || people.length < 2) return undefined;
    const t = setInterval(() => setTurn((n) => n + 1), TURN_MS);
    return () => clearInterval(t);
  }, [paused, resting, people.length]);

  // live Noida offer (admin → Coupons → "show on booking page"); nothing shows when none is running
  const [offer, setOffer] = useState(null);
  useEffect(() => {
    fetch(`${apiUrl}/noida-appointments/offers`)
      .then((r) => r.json())
      .then((d) => { if (d?.status && d.data?.length) setOffer(d.data[0]); })
      .catch(() => {});
  }, []);

  const [q, setQ] = useState("");
  // the search hint turns through the common concerns (Anxiety → Stress → …); it waits while the box is in use
  const [hint, setHint] = useState(0);
  const [hintOut, setHintOut] = useState(false);
  const [typing, setTyping] = useState(false);
  // phones/iPads: while the search box is in use the banner scrolls with the page. Otherwise the photo holds still,
  // and when the keyboard pushes the page up the white sheet slides over the box. It stays on a moment after the
  // box loses focus, so a tap on the search button still lands on it.
  const [searching, setSearching] = useState(false);
  const searchOff = React.useRef(null);
  useEffect(() => () => clearTimeout(searchOff.current), []);
  useEffect(() => {
    if (typing || q) return undefined;
    let swap;
    const t = setInterval(() => {
      setHintOut(true); // fade the word away…
      swap = setTimeout(() => { setHint((i) => (i + 1) % QUICK.length); setHintOut(false); }, 550); // …then bring the next one in
    }, 3200);
    return () => { clearInterval(t); clearTimeout(swap); setHintOut(false); };
  }, [typing, q]);

  return (
    <>
    <section className={`rbt-banner-area rbt-banner-1 variation-2 cyt-hero${scrolled ? " is-scrolled" : ""}${searching ? " is-searching" : ""}`} style={{ "--ink": cur.ink }}>
      {THEMES.map((c) => (
        <span key={c.id} className={`cyt-bgl${c === cur ? " on" : ""}`} style={{ "--c": c.c, "--soft": c.soft, "--soft2": c.soft2 }} aria-hidden="true" />
      ))}
      <span key={cur.id} className="cyt-word" style={{ "--c": cur.c, "--len": cur.word.length }} aria-hidden="true">
        <b>{cur.word}</b><i>{cur.word}</i>
      </span>
      <div className="cyt-hero-inner">
        <div className={`cyt-hero-copy${phPos}`}>
          <PhoneSlides i={phSlide} setI={setPhSlide} />
          {/* phones/iPads: a line above the title that matches the photo (space always kept, so the title never jumps) */}
          <p className="cyt-kick" aria-hidden="true"><span key={phSlide}>{PHONE_SLIDES[phSlide]?.kick || "\u00a0"}</span></p>
          <p className="cyt-eyebrow">
            <span className="cyt-live" aria-hidden="true" />
            {stats?.count
              ? <>{stats.count} verified psychologists{stats.minFee ? <> · sessions from ₹{stats.minFee.toLocaleString("en-IN")}</> : null}</>
              : <>Verified psychologists · online &amp; in-person</>}
          </p>

          <h1 className="title cyt-title">
            <span className="cyt-l1">Talk to a verified <span className="cyt-hl">psychologist</span></span><br /> online, anywhere in India.
          </h1>

          <p className="description">
            Private one-to-one sessions with verified psychologists — by video, call or in person at our Noida centre.
            Help with anxiety, stress, relationships, sleep and low mood, in Hindi, English and more.
          </p>

          <form className="cyt-hsearch" action="/view-all-therapist" method="get" role="search">
            <i className="feather-search" aria-hidden="true" />
            <label htmlFor="cyt-hq" className="cyt-sr">Search by concern, name or city</label>
            <input id="cyt-hq" name="search" type="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)}
              onFocus={() => { clearTimeout(searchOff.current); setTyping(true); setSearching(true); }}
              onBlur={() => { setTyping(false); searchOff.current = setTimeout(() => setSearching(false), 500); }} placeholder="" />
            {!q && (
              <span className="cyt-hint" aria-hidden="true">
                <span className={`cyt-hint-w${hintOut ? " out" : ""}`}>{QUICK[hint][0]}</span>, therapist name, city…
              </span>
            )}
            <button type="submit" aria-label="Find therapist"><span className="cyt-hs-txt">Find therapist</span><i className="feather-arrow-right cyt-hs-ico" aria-hidden="true" /></button>
          </form>

          <div className="cyt-hchips" aria-label="Popular concerns">
            {QUICK.map(([label, value]) => (
              <Link key={value} href={value.startsWith("/") ? value : `/therapy-for/${value}`} rel={value.includes("?") ? "nofollow" : undefined}>{label}<span className="cyt-sr"> therapy</span></Link>
            ))}
            <Link className="cyt-help" href="/view-all-therapist?help=1" rel="nofollow"><i className="feather-compass" aria-hidden="true" /> Help me choose</Link>
          </div>

          <div className="cyt-hero-ctas">
            <Link className="cyt-cta2" href={offer ? "/noida-appointment?offer=1" : "/noida-appointment"}
              title="Book a psychologist in Noida, Sector 51 — in-person, online or home visit">
              <i className="feather-map-pin" aria-hidden="true" /> <span className="cyt-cta2-txt">Book a Psychologist in Noida<small>In-person · Sector 51 · online too</small></span>
              <i className="feather-arrow-right cyt-cta2-go" aria-hidden="true" />
              {offer && <span className="cyt-cta2-badge">{offer.discount.replace(/ off$/i, "")} OFF</span>}
            </Link>
            <button type="button" className="cyt-wa" onClick={() => window.dispatchEvent(new Event(OPEN_CHAT_EVENT))}>
              <i className="feather-message-circle" aria-hidden="true" /> Prefer to talk first? <b>Get matched on WhatsApp</b>
            </button>
          </div>

          <ul className="cyt-trust" aria-label="Why people choose us">
            <li><a href={GBP_URL} target="_blank" rel="noreferrer"><Star sx={{ fontSize: 15, color: "#e3a83a" }} /> <span style={{ fontWeight: 700 }}>{ratingText(ps)}</span> on Google <span>({reviewsText(ps)} reviews)</span></a></li>
            <li><VerifiedRounded sx={{ fontSize: 15, color: "#1e7a4c" }} /> <span style={{ fontWeight: 700 }}>{sessionsText(ps)}</span> sessions</li>
            <li className="cyt-trust-x"><i className="feather-lock" /> 100% confidential</li>
          </ul>
        </div>

        <div className="cyt-hero-visual" onMouseEnter={() => setResting(true)} onMouseLeave={() => setResting(false)} onFocus={() => setResting(true)} onBlur={() => setResting(false)}>
          {list.length ? (
            <>
              {/* desktop: one card to the front; phones and tablets: a row to swipe */}
              <div className="cyt-stage" key={list[0]._id}>
                {list.slice(1, 3).map((t, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={t._id} className={`cyt-back b${i}`} src={thumb(photo(t), 640, 85)} alt={t.user?.name || "Psychologist"} onError={() => dropPhoto(t)} />
                ))}
                <div className="cyt-spot"><TherapistCard t={list[0]} spot onBroken={() => dropPhoto(list[0])} /></div>
              </div>
              <div className="cyt-strip" ref={stripRef} aria-label="Top-rated therapists"
                onTouchStart={() => { touchedAt.current = Date.now(); }} onPointerDown={() => { touchedAt.current = Date.now(); }}>
                {stripList.map((t, i) => <TherapistCard key={`${t._id}-${i}`} t={t} copy={i >= base.length} onBroken={() => dropPhoto(t)} />)}
              </div>
              <div className="cyt-dots" role="group" aria-label="Choose a slide">
                {THEMES.map((c, i) => (
                  <button key={c.id} type="button" className={c === cur ? "on" : ""} aria-label={c.word} aria-pressed={c === cur}
                    onClick={() => { setTurn(i); setPaused(true); }} />
                ))}
                <button type="button" className="cyt-cpause" aria-label={paused ? "Play" : "Pause"} onClick={() => setPaused((x) => !x)}>
                  <i className={paused ? "feather-play" : "feather-pause"} aria-hidden="true" />
                </button>
              </div>
            </>
          ) : (
            <div className="cyt-cover-skeleton" />
          )}
        </div>
      </div>

      {/* phones: white sheet that rises over the photo — top-rated therapists to swipe + quick concerns */}
      <div className="cyt-ps">
        <span className="cyt-ps-grab" aria-hidden="true" />
        <div className="cyt-ps-h"><b>Top-rated therapists</b><Link href="/view-all-therapist">See all{stats?.count ? ` ${stats.count}` : ""} →</Link></div>
        {people.length > 0 && (
          <div className="cyt-ps-strip" ref={psRef} aria-label="Top-rated therapists, swipe for more" onTouchStart={() => { psTouched.current = Date.now(); }} onPointerDown={() => { psTouched.current = Date.now(); }} onWheel={() => { psTouched.current = Date.now(); }}>
            {people.map((t, i) => <PhoneCard key={t._id} t={t} eager={i < 2} onBroken={() => dropPhoto(t)} />)}
          </div>
        )}
      </div>

      <style jsx global>{`
        /* sage on the left; the slide's colour fans out from the right in arcs (cyt-bgl) */
        .cyt-hero { position: relative; overflow: hidden; padding: 48px 0 52px; }
        .rbt-banner-1.cyt-hero { --ink: #2f6b38; background: #e2ece1; }
        @media (min-width: 768px) { .rbt-banner-1.cyt-hero { padding-bottom: 76px !important; } }
        @media (min-width: 768px) and (max-width: 1199px) { .rbt-banner-1.cyt-hero { padding-bottom: 60px !important; } }
        @media (max-width: 767px) { .rbt-banner-1.cyt-hero { padding-bottom: 44px !important; } }
        /* phones: no slide dots above the logo strip (the slides still change on their own) */
        @media (max-width: 767px) { .cyt-hero .cyt-dots { display: none !important; } }
        .cyt-bgl { position: absolute; inset: 0; z-index: 0; opacity: 0; transition: opacity .8s ease; pointer-events: none;
          background: linear-gradient(180deg, transparent 42%, var(--soft) 100%), radial-gradient(circle at 106% 50%, var(--c) 0 27vw, var(--soft) 27.1vw 38vw, var(--soft2) 38.1vw 50vw, transparent 50.1vw); }
        .cyt-bgl.on { opacity: 1; }
        @media (max-width: 1023px) {
          .cyt-bgl { background: linear-gradient(180deg, transparent 42%, var(--soft2) 100%), radial-gradient(circle at 108% 100%, var(--c) 0 42vw, var(--soft) 42.2vw 66vw, var(--soft2) 66.2vw 92vw, transparent 92.2vw); }
        }
        /* Desktop: the hero runs up behind the floating navbar. The zoom-safe over-pull +
           matching top padding live in navbar.js so every page's banner gets the same treatment. */

        .cyt-hero-inner { position: relative; z-index: 2; max-width: 1380px; margin: 0 auto; padding: 0 20px; display: flex; flex-direction: column; gap: 34px; align-items: center; }
        .cyt-hero-copy { width: 100%; max-width: 620px; }
        .cyt-sr { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }

        .cyt-eyebrow { display: inline-flex; align-items: center; gap: 8px; margin: 0 0 16px; padding: 7px 14px 7px 12px; border-radius: 999px; background: rgba(255,255,255,.85); border: 1px solid #dfeae3; box-shadow: 0 6px 16px -10px rgba(20,83,45,.35); font-size: 13px; font-weight: 700; color: #14532d; line-height: 1.3; }
        .cyt-live { width: 8px; height: 8px; border-radius: 50%; background: #22a35a; box-shadow: 0 0 0 3px rgba(34,163,90,.2); flex-shrink: 0; }

        .cyt-hero .cyt-title { color: #0b1712; font-size: clamp(2.8rem, 5vw, 4.6rem); line-height: 1.12; margin: 0 0 12px; letter-spacing: -.02em; font-weight: 800; }
        .cyt-hl { color: #1e7a4c; position: relative; white-space: nowrap; }
        /* hand-drawn gold swoosh under the key word */
        .cyt-hl::after { content: ""; position: absolute; left: -2%; right: -2%; bottom: -.1em; height: .3em; background: url("data:image/svg+xml,%3Csvg xmlns='http:%2F%2Fwww.w3.org%2F2000%2Fsvg' viewBox='0 0 300 24' preserveAspectRatio='none'%3E%3Cpath d='M4 17 C 60 7, 140 4, 296 11' fill='none' stroke='%23e0ab45' stroke-width='8' stroke-linecap='round'/%3E%3Cpath d='M30 21 C 110 14, 190 13, 270 17' fill='none' stroke='%23e0ab45' stroke-width='3' stroke-linecap='round' opacity='.55'/%3E%3C/svg%3E") no-repeat center / 100% 100%; z-index: -2; pointer-events: none;
          /* drawn in from the left, like a pen stroke */
          clip-path: inset(0 100% 0 0); animation: cytHlDraw .9s cubic-bezier(.65,0,.35,1) .35s forwards; }
        /* then a soft shine runs along the stroke every few seconds */
        .cyt-hl::before { content: ""; position: absolute; left: -2%; right: -2%; bottom: -.1em; height: .3em; z-index: -1; pointer-events: none;
          -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http:%2F%2Fwww.w3.org%2F2000%2Fsvg' viewBox='0 0 300 24' preserveAspectRatio='none'%3E%3Cpath d='M4 17 C 60 7, 140 4, 296 11' fill='none' stroke='%23e0ab45' stroke-width='8' stroke-linecap='round'/%3E%3Cpath d='M30 21 C 110 14, 190 13, 270 17' fill='none' stroke='%23e0ab45' stroke-width='3' stroke-linecap='round' opacity='.55'/%3E%3C/svg%3E") no-repeat center / 100% 100%; mask: url("data:image/svg+xml,%3Csvg xmlns='http:%2F%2Fwww.w3.org%2F2000%2Fsvg' viewBox='0 0 300 24' preserveAspectRatio='none'%3E%3Cpath d='M4 17 C 60 7, 140 4, 296 11' fill='none' stroke='%23e0ab45' stroke-width='8' stroke-linecap='round'/%3E%3Cpath d='M30 21 C 110 14, 190 13, 270 17' fill='none' stroke='%23e0ab45' stroke-width='3' stroke-linecap='round' opacity='.55'/%3E%3C/svg%3E") no-repeat center / 100% 100%;
          background: linear-gradient(100deg, transparent 40%, #fffdf3 50%, transparent 60%) no-repeat; background-size: 250% 100%; background-position: 160% 0;
          animation: cytHlShine 4.5s ease-in-out 1.5s infinite; }
        @keyframes cytHlDraw { to { clip-path: inset(0 0 0 0); } }
        @keyframes cytHlShine { 0% { background-position: 160% 0; } 35%, 100% { background-position: -60% 0; } }
        @media (prefers-reduced-motion: reduce) { .cyt-hl::after { animation: none; clip-path: none; } .cyt-hl::before { display: none; } }
        .cyt-hero .description { color: #475569; font-size: 17px; line-height: 1.6; max-width: 46ch; margin: 0 0 20px; }

        .cyt-hsearch { position: relative; display: flex; align-items: center; max-width: 580px; background: #fff; border: 1.5px solid #dbe5df; border-radius: 14px; padding: 5px; box-shadow: 0 16px 36px -22px rgba(20,83,45,.55); }
        .cyt-hsearch:focus-within { border-color: #1e7a4c; box-shadow: 0 0 0 3px #dcefe3, 0 16px 36px -22px rgba(20,83,45,.55); }
        .cyt-hsearch > i { position: absolute; left: 17px; font-size: 18px; color: #64748b; pointer-events: none; }
        .cyt-hsearch input { flex: 1; min-width: 0; height: 46px; border: none !important; outline: none; background: transparent; padding: 0 10px 0 42px; font-size: 15.5px; color: #0f172a; box-shadow: none !important; }
        .cyt-hsearch input::-webkit-search-cancel-button { display: none; }
        /* the turning search hint (drawn over the empty box so the word can fade) */
        .cyt-hsearch .cyt-hint { position: absolute; left: 47px; right: 190px; top: 50%; transform: translateY(-50%); font-size: 15.5px; color: #66756d; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; pointer-events: none; }
        .cyt-hint-w { display: inline-block; transition: opacity .55s ease, transform .55s ease, filter .55s ease; }
        .cyt-hint-w.out { opacity: 0; transform: translateY(5px); filter: blur(2px); }
        @media (prefers-reduced-motion: reduce) { .cyt-hint-w { transition: opacity .3s ease; } .cyt-hint-w.out { transform: none; filter: none; } }
        .cyt-hsearch button { flex-shrink: 0; height: 46px; padding: 0 22px; border: none; border-radius: 10px; background: #1e7a4c; color: #fff; font-size: 15px; font-weight: 800; cursor: pointer; box-shadow: 0 8px 18px -10px rgba(30,122,76,.8); }
        .cyt-hsearch button:hover { background: #186640; }
        .cyt-hs-ico, .cyt-cta2-go { display: none; }
        .cyt-cta2-txt small { display: none; }

        .cyt-hchips { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0 0; }
        /* phones: no concern pills under the search box — the search hint turns through them instead */
        @media (max-width: 767px) { .cyt-hero .cyt-hchips { display: none !important; } }
        .cyt-hchips a { display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 14px; border-radius: 999px; background: rgba(255,255,255,.8); border: 1px solid #dbe5df; color: #26463a !important; font-size: 13.5px; font-weight: 600; text-decoration: none !important; white-space: nowrap; transition: border-color .15s, background .15s; }
        .cyt-hchips a:hover { border-color: #1e7a4c; background: #fff; color: #1e7a4c !important; }
        .cyt-hchips a.cyt-help { background: #fffaf0; border-color: #ecd3a3; color: #7a5413 !important; font-weight: 700; }

        .cyt-hero-ctas { display: flex; flex-wrap: wrap; gap: 10px 18px; align-items: center; margin-top: 22px; }
        .cyt-cta2 { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 46px; padding: 0 20px; border-radius: 12px; border: 1.5px solid #1e7a4c; color: #14532d !important; background: rgba(255,255,255,.75); font-weight: 700; font-size: 15px; text-decoration: none !important; transition: background .2s, color .2s; }
        .cyt-cta2:hover { background: #1e7a4c; color: #fff !important; }
        /* phones: the Noida button moves to the bottom bar that slides up on scroll (MobileActionBar
           with noida) — it stays in the HTML here so the link and its text still count for search */
        @media (max-width: 767px) { .cyt-hero .cyt-cta2 { display: none !important; } }
        /* desktop: no Noida / WhatsApp lines under the search (owner, 2026-11-21) */
        @media (min-width: 1024px) { .cyt-hero .cyt-hero-ctas { display: none !important; } }
        .cyt-cta2-badge { position: absolute; top: -10px; right: -8px; padding: 3px 8px; border-radius: 999px; background: #c2410c; color: #fff; font-size: 10.5px; font-weight: 800; letter-spacing: .02em; line-height: 1.3; box-shadow: 0 4px 10px -2px rgba(194,65,12,.45); animation: cytBadgePop 2.4s ease-in-out infinite; }
        @keyframes cytBadgePop { 0%, 80%, 100% { transform: scale(1); } 88% { transform: scale(1.12); } }
        .cyt-wa { display: inline-flex; align-items: center; gap: 6px; background: none; border: none; padding: 6px 0; font-size: 14px; color: #475569; cursor: pointer; text-align: left; }
        .cyt-wa i { color: #1e7a4c; font-size: 16px; }
        .cyt-wa b { color: #1e7a4c; font-weight: 800; text-decoration: underline; text-decoration-color: #ecc77d; text-decoration-thickness: 2px; text-underline-offset: 3px; }
        .cyt-wa:hover b { color: #14532d; }

        .cyt-trust { list-style: none; margin: 18px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px 18px; font-size: 13px; color: #475569; }
        .cyt-trust li { display: inline-flex; align-items: center; gap: 5px; margin: 0; padding: 0; }
        .cyt-trust li::before { content: none; }
        .cyt-trust a { display: inline-flex; align-items: center; gap: 5px; color: inherit !important; text-decoration: none !important; }
        .cyt-trust a:hover { text-decoration: underline !important; }
        .cyt-trust b { color: #0b1712; } .cyt-trust span { color: #66756d; }
        .cyt-trust i { color: #1e7a4c; font-size: 14px; }
        .cyt-hero.cyt-hero .cyt-hl { color: var(--ink); transition: color .6s ease; }
        .cyt-hero.cyt-hero .cyt-hsearch button { background: var(--ink); color: #fff; transition: background .6s ease; }
        .cyt-hero.cyt-hero .cyt-hsearch button:hover { background: var(--ink); filter: brightness(.92); }
        .cyt-hero.cyt-hero .cyt-hchips a, .cyt-hero.cyt-hero .cyt-eyebrow { background: #fff; }

        /* the slide's word down the right edge */
        .cyt-word { display: none; }
        /* the dots, then the card that swings in */
        .cyt-dots { position: relative; z-index: 2; display: flex; align-items: center; gap: 2px; padding: 2px 6px; border-radius: 999px; background: rgba(255,255,255,.7); }
        .cyt-dots button { width: 24px; height: 28px; padding: 0; border: 0; background: none; cursor: pointer; display: grid; place-items: center; }
        .cyt-dots button:not(.cyt-cpause)::before { content: ""; width: 9px; height: 9px; border-radius: 9px; background: #b8c4bb; transition: width .25s ease, background .25s ease; }
        .cyt-dots button.on::before { width: 20px; background: var(--ink); }
        .cyt-dots .cyt-cpause { width: 28px; color: #33423a; font-size: 13px; }
        .cyt-stage { display: none; }
        .cyt-hero-visual { flex-direction: column; gap: 12px; }
        .cyt-hero-visual::before { display: none; }
        @keyframes cytWordIn { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: none; } }
        @keyframes cytSwing { from { opacity: 0; transform: translateY(26px) rotate(7deg) scale(.95); } to { opacity: 1; transform: none; } }
        @keyframes cytBackIn { from { opacity: 0; } to { opacity: 1; } }
        .cyt-strip { scroll-behavior: auto; }
        @media (min-width: 1024px) {
          .cyt-strip { display: none !important; }
          .cyt-stage { display: block; position: relative; width: 270px; height: 360px; }
          .cyt-spot { position: absolute; inset: 0; z-index: 2; animation: cytSwing .7s cubic-bezier(.22,1,.36,1) both; }
          /* desktop: the photo is the card, with the details and Book now on it */
          .cyt-spot .cyt-tcard { width: 100%; height: 100%; padding: 0; overflow: hidden; box-shadow: 0 30px 50px -24px rgba(20,40,30,.55); }
          .cyt-spot .cyt-tphoto { height: 100%; border-radius: 22px; }
          .cyt-spot .cyt-tbody { position: absolute; left: 0; right: 0; bottom: 0; padding: 48px 12px 10px; background: linear-gradient(180deg, transparent, rgba(5,20,12,.9) 52%); }
          .cyt-spot .cyt-tname { color: #fff !important; }
          .cyt-spot .cyt-trole, .cyt-spot .cyt-tmeta, .cyt-spot .cyt-trate .cyt-num, .cyt-spot .cyt-tfee small { color: rgba(255,255,255,.9); }
          .cyt-spot .cyt-tfee .cyt-num { color: #fff; }
          .cyt-spot .cyt-tmeta { margin-top: 5px; }
          .cyt-spot .cyt-trow { margin-top: 8px; padding-top: 0; border-top: 0; }
          .cyt-spot .cyt-trow .cyt-b { min-height: 40px; padding: 0 16px; background: #fff; color: var(--ink) !important; }
          .cyt-spot .cyt-tmeta > span:nth-child(3) { display: none; }
          /* measured from the bottom: the hero runs up behind the navbar, so its top isn't on screen */
          .cyt-word { position: absolute; bottom: 56px; height: 440px; right: 0; z-index: 1; display: flex; flex-direction: row-reverse; align-items: center; gap: 6px; pointer-events: none; animation: cytWordIn .7s ease both; }
          .cyt-word b, .cyt-word i { writing-mode: vertical-rl; transform: rotate(180deg); font-style: normal; font-weight: 800; line-height: 1; white-space: nowrap; }
          .cyt-word i { font-size: min(96px, calc(420px / (var(--len) * .76))); color: transparent; -webkit-text-stroke: 1.5px rgba(255,255,255,.62); }
          .cyt-word b { display: none; padding: 14px 5px; border-radius: 10px; background: rgba(255,255,255,.72); color: #22302a; font-size: 26px; letter-spacing: .02em; }
          .cyt-back { position: absolute; top: 40px; width: 180px; height: 250px; object-fit: cover; object-position: center 25%; border-radius: 20px; opacity: .9; animation: cytBackIn .6s ease both; box-shadow: 0 18px 34px -20px rgba(20,40,30,.5); }
          .cyt-back.b0 { left: -96px; transform: rotate(-8deg); }
          .cyt-back.b1 { right: -96px; transform: rotate(8deg); }
        }
        @media (min-width: 1300px) {
        }
        @media (min-width: 1300px) { .cyt-word b { display: block; } }
        @media (prefers-reduced-motion: reduce) { .cyt-bgl, .cyt-spot, .cyt-back, .cyt-strip, .cyt-word { animation: none !important; transition: none !important; } }

        .cyt-hero-visual { width: 100%; position: relative; display: flex; align-items: center; justify-content: center; }
        .cyt-hero-visual::before { content: ""; position: absolute; width: 420px; height: 420px; right: 0; top: -30px; border-radius: 50%; background: radial-gradient(circle, rgba(88,168,118,.26), transparent 66%); filter: blur(30px); z-index: 0; pointer-events: none; }
        .cyt-new { display: inline-block; font-size: 10.5px; font-weight: 800; letter-spacing: .02em; color: #7a5413; background: #fbf3e2; border-radius: 5px; padding: 2px 7px; }

        /* ── phone / tablet: swipeable card strip ── */
        .cyt-wall { display: none; }
        .cyt-strip { position: relative; z-index: 1; width: 100%; display: flex; gap: 14px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 4px 4px 22px; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
        .cyt-strip::-webkit-scrollbar { display: none; }
        .cyt-tcard { position: relative; flex: 0 0 min(70%, 262px); scroll-snap-align: start; padding: 8px; background: #fff; border-radius: 22px; box-shadow: 0 10px 22px -14px rgba(20,40,30,.4); }
        .cyt-tphoto { position: relative; height: 190px; border-radius: 16px; overflow: hidden; background: #e6efe9; }
        .cyt-tphoto img { width: 100%; height: 100%; object-fit: cover; object-position: center 22%; display: block; }
        .cyt-tbody { padding: 12px 8px 6px; }
        .cyt-tname { display: flex; align-items: center; gap: 5px; color: #0b1712 !important; font-size: 16px; font-weight: 800; line-height: 1.25; text-decoration: none !important; }
        .cyt-tname span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .cyt-trole { margin-top: 1px; color: #55665c; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .cyt-tmeta { display: flex; align-items: center; flex-wrap: nowrap; margin-top: 8px; color: #55665c; font-size: 13px; white-space: nowrap; overflow: hidden; }
        .cyt-tmeta > span + span::before { content: "·"; margin: 0 6px; color: #9fb3a6; }
        .cyt-trate { display: inline-flex; align-items: center; gap: 3px; }
        .cyt-trate .cyt-num { color: #0b1712; font-weight: 800; }
        .cyt-trow { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 10px; padding-top: 10px; border-top: 1px solid #eef2ee; }
        .cyt-tfee small { display: block; color: #66756d; font-size: 11.5px; line-height: 1.2; }
        .cyt-tfee .cyt-num { display: block; color: #0b1712; font-size: 18px; font-weight: 800; line-height: 1.2; }
        .cyt-trow .cyt-b { flex: none; min-height: 44px; display: inline-flex; align-items: center; padding: 0 20px; border-radius: 12px; background: var(--ink); color: #fff !important; font-size: 14.5px; font-weight: 800; text-decoration: none !important; transition: background .6s ease; }
        .cyt-cover-skeleton { width: 260px; height: 340px; border-radius: 22px; background: rgba(130,204,161,.18); }

        /* ── every width: copy as a column so the trust line sits right under the headline ── */
        .cyt-hero-copy { display: flex; flex-direction: column; align-items: flex-start; }
        .cyt-hero-copy > * { order: 3; }
        .cyt-hero-copy > .cyt-eyebrow { order: 0; }
        .cyt-hero-copy > .cyt-title { order: 1; }
        .cyt-hero-copy > .cyt-trust { order: 2; margin: 0 0 14px; }
        .cyt-hsearch, .cyt-hchips, .cyt-hero-ctas { width: 100%; box-sizing: border-box; }
        /* chips: one row, swipe / scroll for the rest */
        .cyt-hchips { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; }
        .cyt-hchips::-webkit-scrollbar { display: none; }
        /* Noida booking: a soft white card with a gold accent — stands out without a block of green */
        .cyt-hero .cyt-cta2 { justify-content: flex-start; gap: 12px; min-height: 58px; padding: 9px 16px 9px 10px; font-size: 15px; text-align: left; color: #0b1712 !important; background: #fff; border: 1px solid #e6d7b8; border-left: 4px solid #e3a83a; box-shadow: 0 10px 24px -16px rgba(122,84,19,.55); }
        .cyt-hero .cyt-cta2:hover { background: #fffcf5; color: #0b1712 !important; }
        .cyt-cta2 > i.feather-map-pin { flex-shrink: 0; width: 36px; height: 36px; border-radius: 10px; background: #fbf3e2; display: inline-flex; align-items: center; justify-content: center; font-size: 17px; color: #b07a1c; }
        .cyt-cta2-txt { display: flex; flex-direction: column; line-height: 1.25; font-weight: 800; color: #14532d; }
        .cyt-hero .cyt-cta2-txt small { display: block; font-size: 12px; font-weight: 600; color: #64748b; }
        .cyt-hero .cyt-cta2-go { display: inline; margin-left: 14px; font-size: 18px; color: #1e7a4c; }
        .cyt-cta2-badge { top: -9px; right: 12px; }

        /* ── phone + iPad portrait: one column, Noida card full width ── */
        @media (max-width: 1023px) {
          .cyt-hero .description { display: none; }
          /* phones have the Call / Get matched bar */
          .cyt-wa { display: none !important; }
          .cyt-hero .cyt-cta2 { flex: 1 1 100%; }
          .cyt-hero .cyt-cta2-go { margin-left: auto; }
          .cyt-trust-x { display: none !important; }
        }
        @media (max-width: 600px) {
          .cyt-hero { padding: 10px 0 12px !important; }
          .cyt-hero-inner { gap: 14px; padding: 0 16px; }
          /* the card row runs to the right edge of the screen (no empty strip of banner on the right) */
          .cyt-strip { width: calc(100% + 16px); margin-right: -16px; padding-right: 16px; scroll-padding-left: 4px; }
          .cyt-hchips { width: calc(100% + 32px); }
          .cyt-eyebrow { font-size: 11.5px; padding: 5px 11px 5px 9px; margin-bottom: 8px; }
          .cyt-hero .cyt-title { font-size: clamp(2.05rem, 7.8vw, 2.6rem); line-height: 1.1; margin-bottom: 8px; }
          .cyt-hsearch { border-radius: 12px; }
          .cyt-hsearch input { height: 44px; font-size: 15px; padding-left: 38px; }
          .cyt-hsearch .cyt-hint { left: 43px; right: 62px; font-size: 15px; }
          .cyt-hsearch > i { left: 15px; }
          /* icon-only search button so the placeholder isn't cut off */
          .cyt-hsearch button { height: 44px; width: 44px; padding: 0; font-size: 20px; display: inline-flex; align-items: center; justify-content: center; }
          .cyt-hs-txt { display: none; }
          .cyt-hs-ico { display: inline; }
          /* one swipeable row of chips instead of three wrapped ones */
          .cyt-hchips { flex-wrap: nowrap; overflow-x: auto; margin: 12px -16px 0; padding: 0 16px 2px; scrollbar-width: none; }
          .cyt-hchips::-webkit-scrollbar { display: none; }
          .cyt-hchips a { height: 32px; font-size: 13px; padding: 0 12px; }
          .cyt-hero-ctas { margin-top: 14px; gap: 6px; }
          .cyt-trust { gap: 6px 14px; font-size: 12.5px; }
          .cyt-tphoto { height: 170px; }
        }
        @media (min-width: 601px) and (max-width: 1023px) {
          .cyt-hero { padding: 22px 0 24px !important; }
          .cyt-hero-inner { gap: 22px; padding: 0 40px; align-items: stretch; box-sizing: border-box; }
          /* iPad portrait: copy uses the full width (no empty space beside the headline),
             starting at the same 40px gutter as the sections below */
          .cyt-hero-copy { max-width: none; }
          .cyt-eyebrow { margin-bottom: 12px; }
          .cyt-hero .cyt-hero-copy .cyt-title { font-size: clamp(3.8rem, 6.5vw, 6.4rem); line-height: 1.08; margin-bottom: 14px; }
          .cyt-trust { font-size: 14.5px; gap: 8px 22px; }
          .cyt-hero-copy > .cyt-trust { margin-bottom: 18px; }
          .cyt-hsearch { max-width: none; }
          .cyt-hsearch input { height: 50px; font-size: 16px; }
          .cyt-hsearch .cyt-hint { font-size: 16px; }
          .cyt-hsearch button { height: 50px; padding: 0 26px; }
          /* one swipeable row of chips, like on phones */
          .cyt-hchips { flex-wrap: nowrap; overflow-x: auto; margin: 14px -40px 0; padding: 0 40px 2px; width: calc(100% + 80px); scrollbar-width: none; }
          .cyt-hchips::-webkit-scrollbar { display: none; }
          .cyt-hchips a { height: 38px; font-size: 14.5px; padding: 0 16px; }
          .cyt-hero-ctas { margin-top: 18px; }
          .cyt-cta2 { min-height: 64px; font-size: 16.5px; padding: 10px 18px 10px 12px; }
          .cyt-cta2 > i.feather-map-pin { width: 42px; height: 42px; font-size: 19px; }
          .cyt-cta2-txt small { font-size: 13px; }
          .cyt-tcard { flex-basis: 262px; }
        }

        /* ── desktop + iPad landscape: two-column scrolling card wall ── */
        @media (min-width: 1024px) {
          .cyt-strip, .cyt-hero-visual > .cyt-cover-skeleton { display: none; }
          .cyt-wall { display: grid; }
          .cyt-hero-inner { flex-direction: row; align-items: center; gap: 26px; padding: 0 clamp(56px, 6vw, 96px); box-sizing: border-box; }
          .cyt-hero-copy { flex: 0 0 52%; max-width: none; }
          .cyt-hero-visual { flex: 1; min-width: 0; justify-content: flex-end; }
          .cyt-hero-visual::before { top: -6px; width: 400px; height: 400px; }
          .cyt-hero .description { margin-bottom: 18px; }
          .cyt-hchips { margin-top: 12px; -webkit-mask-image: linear-gradient(90deg, #000 92%, transparent); mask-image: linear-gradient(90deg, #000 92%, transparent); }
          .cyt-hero-ctas { margin-top: 18px; gap: 12px 20px; }
        }
        /* iPad landscape / small desktop: trim the headline so it fits beside the wall */
        @media (min-width: 1024px) and (max-width: 1299px) {
          .cyt-hero .cyt-hero-copy .cyt-title { font-size: clamp(3.2rem, 3.3vw, 4rem); }
          .cyt-hero-inner { padding: 0 clamp(40px, 4.5vw, 56px); }
          .cyt-hero-copy { flex-basis: 50%; }
          .cyt-hero .cyt-wall { height: 520px; gap: 12px; }
          .cyt-hero .cyt-wall-track { gap: 12px; }
          .cyt-hero .cyt-ph { height: 250px; }
        }
        @media (min-width: 1440px) { .cyt-hero .cyt-wall { max-width: 620px; } }
        @media (min-width: 1300px) {
          /* line the copy up with the logo and the sections below (they use ~40px gutters) */
          .cyt-hero-inner { gap: 30px; padding: 0 40px; }
          .cyt-hero-copy { flex: 0 0 54%; }
          .cyt-hero-visual::before { top: -10px; width: 470px; height: 470px; }
        }

        .cyt-wall {
          position: relative; z-index: 1; width: 100%; max-width: 540px; height: 580px;
          grid-template-columns: 1fr 1fr; gap: 16px; overflow: hidden;
          -webkit-mask-image: linear-gradient(180deg, transparent 0, #000 16%, #000 84%, transparent 100%);
          mask-image: linear-gradient(180deg, transparent 0, #000 16%, #000 84%, transparent 100%);
          animation: cytCoverIn 0.75s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @keyframes cytCoverIn { from { opacity: 0; transform: translateY(26px); } to { opacity: 1; transform: translateY(0); } }
        .cyt-wall-col { min-width: 0; }
        .cyt-wall-track { display: flex; flex-direction: column; gap: 16px; padding: 12px 0; }
        .cyt-wall.is-moving .cyt-wall-col.up .cyt-wall-track { animation: cytWallUp linear infinite; }
        .cyt-wall.is-moving .cyt-wall-col.down .cyt-wall-track { animation: cytWallDown linear infinite; }
        .cyt-wall.is-moving:hover .cyt-wall-track,
        .cyt-wall.is-moving:focus-within .cyt-wall-track { animation-play-state: paused; }
        /* the list is doubled, so moving by half its height (plus half a gap) loops seamlessly */
        @keyframes cytWallUp { from { transform: translateY(0); } to { transform: translateY(calc(-50% - 8px)); } }
        @keyframes cytWallDown { from { transform: translateY(calc(-50% - 8px)); } to { transform: translateY(0); } }
        .cyt-wall:not(.is-moving) { overflow-y: auto; -webkit-mask-image: none; mask-image: none; }

        /* desktop wall: photo card */
        .cyt-ph { position: relative; display: block; flex-shrink: 0; height: 290px; border-radius: 22px; overflow: hidden; background: linear-gradient(150deg, #c3e8d2, #82cca1); text-decoration: none !important; box-shadow: 0 18px 36px -16px rgba(18,66,42,.38), 0 3px 8px rgba(18,66,42,.06); transition: transform .25s ease, box-shadow .25s ease; }
        .cyt-stretch::after { content: ""; position: absolute; inset: 0; z-index: 1; }
        .cyt-trow .cyt-b { position: relative; z-index: 2; }
        .cyt-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
        .cyt-ph { cursor: pointer; }
        .cyt-ph-name a { color: inherit !important; text-decoration: none !important; }
        .cyt-ph:hover, .cyt-ph:focus-within { transform: translateY(-4px); box-shadow: 0 26px 44px -18px rgba(18,66,42,.45); }
        .cyt-ph:has(a:focus-visible) { outline: 3px solid #ecc77d; outline-offset: 2px; }
        .cyt-ph-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 22%; transition: transform .5s ease; }
        .cyt-ph:hover .cyt-ph-img { transform: scale(1.04); }
        .cyt-ph-init { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 34px; font-weight: 800; color: #1e7a4c; }
        .cyt-ph-fee { position: absolute; top: 12px; left: 12px; font-size: 11px; font-weight: 800; background: rgba(255,255,255,.94); color: #14532d; padding: 3px 10px; border-radius: 999px; }
        /* a short shade, only behind the text — the face above stays clear */
        .cyt-ph-info { position: absolute; left: 0; right: 0; bottom: 0; display: flex; flex-direction: column; gap: 2px; padding: 34px 14px 13px; color: #fff; background: linear-gradient(180deg, rgba(8,32,20,0) 0%, rgba(8,32,20,.7) 45%, rgba(8,32,20,.88) 100%); }
        .cyt-ph-name { display: flex; align-items: center; gap: 5px; font-weight: 800; font-size: 15.5px; line-height: 1.25; white-space: nowrap; overflow: hidden; }
        .cyt-ph-role { font-size: 12px; color: rgba(255,255,255,.85); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .cyt-ph-meta { display: flex; align-items: center; gap: 4px; margin-top: 3px; font-size: 12px; color: rgba(255,255,255,.85); white-space: nowrap; }
        .cyt-ph-meta .cyt-ph-avg { color: #fff; font-weight: 800; }
        .cyt-ph-new { font-weight: 800; color: #14532d; background: #ecc77d; border-radius: 5px; padding: 1px 6px; font-size: 10.5px; }
        .cyt-ph-dot { width: 3px; height: 3px; border-radius: 50%; background: rgba(255,255,255,.6); margin: 0 4px; }

        /* ===== phones: photo on top with the title, then a white sheet (owner 2026-11-28, sample 5) ===== */
        /* home page wrapper (pages/index.js): no sideways scroll; clip (not hidden) so the phone photo can hold still while the sheet slides over it */
        .cyt-home-wrap { overflow-x: hidden; overflow-x: clip; }
        .cyt-ps, .cyt-hph, .cyt-kick { display: none; }
        @media all {
          .rbt-banner-1.cyt-hero { margin-top: 0 !important; padding: 0 0 18px !important; background: #fff !important; overflow: clip !important; } /* the blue logo strip follows right after */
          .cyt-hero .cyt-bgl, .cyt-hero .cyt-word, .cyt-hero .cyt-hero-visual { display: none !important; }
          .cyt-hero .cyt-hero-inner { display: contents !important; padding: 0 !important; margin: 0 !important; max-width: none !important; width: 100% !important; }
          /* shutter: the photo holds still while the white sheet slides up over it */
          .cyt-hero .cyt-hero-copy { position: sticky; top: 0; z-index: 0; display: flex !important; flex-direction: column; justify-content: flex-end; min-height: max(400px, calc(100svh - 244px)); margin: 0 !important; padding: 0 20px 48px !important; max-width: none !important; width: 100% !important; box-sizing: border-box; text-align: left !important;
            background: #f7cf5e; overflow: hidden; }
          .cyt-hero .cyt-hero-copy > :not(.cyt-title):not(.cyt-eyebrow):not(.cyt-hph):not(.cyt-kick):not(.cyt-hsearch):not(.cyt-hchips):not(.description):not(.cyt-trust) { display: none !important; }
          .cyt-hero .cyt-hero-copy > .cyt-trust { display: none !important; }
          .cyt-hero .cyt-hero-copy > .cyt-kick { display: block !important; order: 0; position: relative; z-index: 1; margin: 0 0 10px !important; line-height: 1; }
          /* the line that matches the photo: a white pill, readable on any photo colour */
          .cyt-kick span { display: inline-flex; align-items: center; gap: 8px; padding: .5em 1em; border-radius: 999px; background: #fff; color: #10301d;
            font-weight: 800; font-size: clamp(13.5px, 3.7vw, 20px); letter-spacing: -.005em; box-shadow: 0 10px 24px -10px rgba(0,0,0,.55); }
          .cyt-kick span::before { content: ""; width: .55em; height: .55em; border-radius: 50%; background: #ffd23f; box-shadow: 0 0 0 3px rgba(255,210,63,.35); flex: none; }
          .cyt-kick span { animation: cytKick .9s ease both; }
          /* a photo whose subject is in the middle: title at the top; the title fades into its new place on a change */
          .cyt-hero .cyt-hero-copy.cyt-pos-top { justify-content: flex-start !important; padding-top: 22px !important; }
          .cyt-pos-top > .cyt-title, .cyt-pos-top > .cyt-eyebrow, .cyt-pos-top > .cyt-kick { animation: cytPosA .8s ease both; }
          .cyt-pos-bot > .cyt-title, .cyt-pos-bot > .cyt-eyebrow, .cyt-pos-bot > .cyt-kick { animation: cytPosB .8s ease both; }
          @keyframes cytPosA { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: none; } }
          @keyframes cytPosB { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
          @keyframes cytKick { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
          .cyt-hero .cyt-hero-copy > .cyt-hph { display: block !important; position: absolute; inset: 0; z-index: 0; overflow: hidden; touch-action: pan-y; }
          .cyt-hph-s { position: absolute; inset: 0; opacity: 0; transition: opacity 1.4s ease; }
          .cyt-hph-s.on { opacity: 1; }
          .cyt-hph-s img { width: 100%; height: 100%; object-fit: cover; object-position: var(--op); display: block; transform: scale(1.01); transition: transform 7s ease-out; will-change: transform; }
          .cyt-hph-s.on img { transform: scale(1.07); }
          .cyt-hph-s.wide { background: var(--bgc); }
          .cyt-hph-s.wide img { height: auto; position: absolute; top: var(--wt, 0px); left: 0; transform-origin: center top;
            -webkit-mask-image: linear-gradient(180deg, #000 72%, transparent 100%); mask-image: linear-gradient(180deg, #000 72%, transparent 100%); }
          .cyt-hph-shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(8,28,17,0) 0%, rgba(8,28,17,0) 45%, rgba(8,28,17,.8) 100%); pointer-events: none; }
          .cyt-hph-shade2 { position: absolute; inset: 0; opacity: 0; transition: opacity 1.4s ease; pointer-events: none;
            background: linear-gradient(180deg, rgba(8,28,17,0) 30%, rgba(8,28,17,.45) 58%, rgba(8,28,17,.82) 82%, rgba(8,28,17,.9) 100%); }
          .cyt-hph-shade2.on { opacity: 1; }
          .cyt-hph-dots { position: absolute; left: 18px; top: 16px; display: flex; gap: 5px; visibility: hidden; }
          .cyt-hph-dots button { width: 6px; height: 6px; padding: 0; border: 0; border-radius: 99px; background: rgba(255,255,255,.55); transition: width .3s, background .3s; cursor: pointer; }
          .cyt-hph-dots button.on { width: 18px; background: #fff; }
          .cyt-hero .cyt-title, .cyt-hero .cyt-eyebrow { position: relative; z-index: 1; }
          .cyt-hero .cyt-title { order: 1; margin: 0 !important; color: #fff !important; -webkit-text-fill-color: #fff !important; font-size: clamp(19px, 6.2vw, 28px) !important; line-height: 1.16 !important; letter-spacing: -.02em; text-shadow: 0 3px 14px rgba(0,0,0,.35); }
          .cyt-hero .cyt-title .cyt-l1 { white-space: nowrap; }
          .cyt-hero .cyt-title .cyt-hl { position: relative; display: inline-block; padding: 0 .16em .02em; margin: 0 -.02em; border-radius: .16em;
            color: #10301d !important; -webkit-text-fill-color: #10301d !important; background: #ffd23f !important; text-shadow: none !important;
            box-shadow: 0 6px 18px -6px rgba(255,190,30,.7); transform: rotate(-1.5deg); }
          .cyt-hero .cyt-title .cyt-hl::before, .cyt-hero .cyt-title .cyt-hl::after { display: none !important; }
          .cyt-hero .cyt-title .cyt-hl::first-letter { text-transform: uppercase; }
          .cyt-hero .cyt-eyebrow { order: 2; margin: 8px 0 0 !important; padding: 0 !important; background: none !important; border: 0 !important; box-shadow: none !important; color: #fff !important; font-size: 12.5px !important; text-shadow: 0 2px 8px rgba(0,0,0,.35); }
          .cyt-ps { display: block; position: relative; z-index: 2; margin-top: -28px; padding: 10px 0 0; background: #fff; border-radius: 28px 28px 0 0; box-shadow: 0 -16px 30px -24px rgba(0,0,0,.55); }
          .cyt-ps-grab { display: block; width: 40px; height: 5px; border-radius: 99px; background: #d7e0da; margin: 0 auto 10px; }
          .cyt-ps-h { display: flex; justify-content: space-between; align-items: baseline; padding: 0 16px 10px; }
          .cyt-ps-h b { font-size: 16px; font-weight: 800; color: #0f2a1d; }
          .cyt-ps-h a { font-size: 12.5px; font-weight: 700; color: #1e7a4c; text-decoration: none; }
          .cyt-ps-strip { display: flex; gap: 10px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding: 0 16px; padding: 0 16px 10px; scrollbar-width: none; overscroll-behavior-x: contain; -webkit-overflow-scrolling: touch; }
          .cyt-ps-strip::-webkit-scrollbar { display: none; }
          .cyt-ps-card { flex: none; scroll-snap-align: start; width: 292px; max-width: 86vw; display: flex; gap: 12px; padding: 12px; border-radius: 20px; border: 1px solid #e3ebe5; background: #fbfdfc; cursor: pointer; box-sizing: border-box; }
          .cyt-ps-card:nth-child(6n+1) { background: #e8f6ed; border-color: #cfe9d8; }
          .cyt-ps-card:nth-child(6n+2) { background: #e7f2fc; border-color: #cde2f6; }
          .cyt-ps-card:nth-child(6n+3) { background: #fff0e2; border-color: #f7dcc2; }
          .cyt-ps-card:nth-child(6n+4) { background: #fdecf2; border-color: #f4d3df; }
          .cyt-ps-card:nth-child(6n+5) { background: #fff7d9; border-color: #f2e6b0; }
          .cyt-ps-card:nth-child(6n+6) { background: #f0ecfb; border-color: #ddd5f4; }
          .cyt-ps-card img { width: 92px; height: 120px; border-radius: 14px; object-fit: cover; flex: none; background: #eef3ef; }
          .cyt-ps-t { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; color: #0f2a1d; }
          .cyt-ps-t b { display: flex; align-items: center; gap: 4px; font-size: 15px; font-weight: 800; white-space: nowrap; overflow: hidden; }
          .cyt-ps-t small { font-size: 12px; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .cyt-ps-t small.cyt-ps-meta { display: flex; align-items: center; gap: 4px; white-space: nowrap; overflow: visible; }
          .cyt-ps-stars { display: inline-flex; gap: 1px; flex: none; }
          .cyt-ps-stars i { font-style: normal; color: #d7dfda; font-size: 12.5px; line-height: 1; }
          .cyt-ps-stars i.on { color: #e3a83a; }
          .cyt-ps-meta b { color: #0f2a1d; font-weight: 800; }
          .cyt-ps-new { font-weight: 800; color: #14532d; background: #ecc77d; border-radius: 5px; padding: 0 6px; font-size: 10.5px; }
          .cyt-ps-row { display: flex; justify-content: space-between; align-items: center; margin-top: auto; gap: 6px; }
          .cyt-ps-row em { font-style: normal; font-weight: 800; font-size: 14px; color: #0f2a1d; }
          .cyt-ps-book { height: 32px; padding: 0 14px; border-radius: 10px; background: #14532d; color: #fff; font-weight: 800; font-size: 12.5px; display: inline-flex; align-items: center; }
          .cyt-ps-card:focus-visible, .cyt-ps-book:focus-visible { outline: 3px solid #e0ab45; outline-offset: 2px; }
        }

        /* phones: the girl's photo zoomed from the bottom, so her face sits higher above the title */
        @media (max-width: 767px) {
          .cyt-hph-s.zp img { position: absolute; left: -9%; right: auto; top: auto; bottom: 0; width: 118%; height: 118%; max-width: none; transform-origin: center bottom; }
        }
        /* phones + iPads: the same banner as desktop (search + concern chips under the title), sized for touch */
        @media (max-width: 767px), (max-width: 1199px) and (any-pointer: coarse) {
          .cyt-hero .cyt-hero-copy > .cyt-kick { transition: opacity .25s ease; }
          .cyt-hero.is-scrolled .cyt-hero-copy > .cyt-kick { opacity: 0; animation: none !important; }
          /* search box in use: the banner scrolls with the page, so the sheet below cannot slide over the box */
          .cyt-hero.is-searching .cyt-hero-copy { position: relative; }
          .cyt-hero .cyt-hero-copy > .cyt-hsearch { order: 3; display: flex !important; position: relative; z-index: 1; width: 100%; max-width: none; margin: 14px 0 0 !important; box-sizing: border-box; border-color: transparent; box-shadow: 0 14px 30px -14px rgba(0,0,0,.6); }
          /* one row of chips to swipe; it runs to both screen edges */
          .cyt-hero .cyt-hero-copy > .cyt-hchips { order: 4; display: flex !important; flex-wrap: nowrap; overflow-x: auto; position: relative; z-index: 1; width: calc(100% + 40px); max-width: none; margin: 10px -20px 0 !important; padding: 0 20px 2px; box-sizing: border-box; scrollbar-width: none; -webkit-mask-image: none; mask-image: none; }
          .cyt-hero .cyt-hero-copy > .cyt-hchips::-webkit-scrollbar { display: none; }
          .cyt-hero .cyt-hchips a { flex: none; }
          .cyt-hero .cyt-hchips .cyt-help { display: none !important; }
          .cyt-hero.cyt-hero .cyt-hsearch button { background: #14532d !important; filter: none !important; }
          /* the description needs room: iPads show it (below), phones keep the photo clear */
          .cyt-hero .cyt-hero-copy > .description { display: none !important; }
          /* the text block is taller now, so the shade starts higher (the title stays readable on any photo) */
          .cyt-hph-shade { background: linear-gradient(180deg, rgba(8,28,17,0) 0%, rgba(8,28,17,0) 34%, rgba(8,28,17,.7) 62%, rgba(8,28,17,.9) 100%); }
        }
        /* phones: the photo sits higher, so faces stay clear of the taller text block */
        @media (max-width: 767px) {
          .cyt-hero .cyt-hero-copy { padding-bottom: 44px !important; }
          .cyt-hph-s.zp img { bottom: 96px; -webkit-mask-image: linear-gradient(180deg, #000 58%, transparent 96%); mask-image: linear-gradient(180deg, #000 58%, transparent 96%); }
          .cyt-hph-s.zp { background: #0d2417; }
        }
        /* ===== desktop: wide photo banner + search, chips and what we offer on the left; the sheet with cards below ===== */
        @media (min-width: 768px) and (any-pointer: fine), (min-width: 1200px) {
          .cyt-hero .cyt-hero-copy { min-height: 0 !important; height: clamp(540px, calc(100vh - 240px), 680px); justify-content: center !important; padding: 0 64px 44px !important; }
          .cyt-hero .cyt-hero-copy.cyt-pos-top, .cyt-hero .cyt-hero-copy.cyt-pos-topl { justify-content: center !important; padding-top: 0 !important; }
          .cyt-hph-shade { background: linear-gradient(90deg, rgba(8,28,17,.68) 0%, rgba(8,28,17,.45) 34%, rgba(8,28,17,0) 60%), linear-gradient(180deg, rgba(8,28,17,0) 72%, rgba(8,28,17,.28) 100%); }
          /* slide dots: bottom-right of the photo, and they can be clicked */
          .cyt-hph-dots { visibility: visible; left: auto; top: auto; right: 64px; bottom: 62px; gap: 7px; z-index: 2; padding: 7px 10px; border-radius: 99px; background: rgba(8,28,17,.35); }
          .cyt-hph-dots button { width: 8px; height: 8px; } .cyt-hph-dots button.on { width: 24px; }
          .cyt-hph-dots button:hover { background: #fff; }
          .cyt-hph-dots button:focus-visible { outline: 2px solid #ffd23f; outline-offset: 3px; }
          .cyt-hph-s img { object-position: var(--opd); }
          .cyt-hph-s.dz img { position: absolute; left: 0; top: 0; width: 140%; height: 140%; max-width: none; transform-origin: left top; }
          /* big monitors: a little less zoom, so her whole face (hair to chin) is in the photo, clear of the sheet */
          @media (min-width: 1700px) { .cyt-hph-s.dz img { width: 114%; height: 114%; object-position: center 61%; } }
          .cyt-hph-s.fit { background: var(--bgc); }
          .cyt-hph-s.fit img { position: absolute; right: 4%; left: auto; width: auto; max-width: none; height: 100%; transform-origin: right center;
            -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 20%); mask-image: linear-gradient(90deg, transparent 0, #000 20%); }
          .cyt-hph-s.wide img { top: 0; height: 100%; object-fit: cover; -webkit-mask-image: none; mask-image: none; }
          .cyt-hero .cyt-hero-copy > .cyt-kick { margin: 0 0 14px !important; }
          .cyt-kick span { font-size: 17px; }
          .cyt-hero .cyt-title { font-size: clamp(40px, 3.6vw, 60px) !important; max-width: 900px; }
          .cyt-hero .cyt-eyebrow { font-size: 16px !important; margin-top: 14px !important; }
          .cyt-hero .cyt-hero-copy > .cyt-hsearch { order: 3; display: flex !important; position: relative; z-index: 1; width: min(640px, 50vw); margin: 24px 0 0 !important; }
          .cyt-hero .cyt-hero-copy > .cyt-hchips { order: 4; display: flex !important; flex-wrap: wrap; align-self: flex-start; max-width: 640px; position: relative; z-index: 1; margin: 14px 0 0 !important; }
          .cyt-hero .cyt-hchips .cyt-help { display: none !important; }
          /* the search button stays the site green (the old banner's changing theme colours no longer apply) */
          .cyt-hero.cyt-hero .cyt-hsearch button { background: #14532d !important; filter: none !important; }
          .cyt-hero.cyt-hero .cyt-hsearch button:hover { background: #0f3d24 !important; }
          .cyt-hero .cyt-hero-copy > .description { order: 5; display: block !important; position: relative; z-index: 1; max-width: 600px; margin: 16px 0 0 !important;
            color: rgba(255,255,255,.93) !important; font-size: 16px !important; line-height: 1.6 !important; text-shadow: 0 2px 8px rgba(0,0,0,.35); }
          /* proof under the description: Google rating, sessions, confidential */
          .cyt-hero .cyt-hero-copy > .cyt-trust { order: 6; display: flex !important; align-self: flex-start; position: relative; z-index: 1; margin: 16px 0 0 !important; gap: 8px 10px; font-size: 13.5px; color: #fff; }
          .cyt-hero .cyt-trust li { padding: 6px 12px; border-radius: 99px; background: rgba(8,28,17,.42); border: 1px solid rgba(255,255,255,.22); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
          .cyt-hero .cyt-trust li, .cyt-hero .cyt-trust li a, .cyt-hero .cyt-trust span, .cyt-hero .cyt-trust b { color: #fff !important; }
          /* short laptop screens: the proof line takes the description's place, so the banner is not crowded */
          @media (max-height: 859px) { .cyt-hero .cyt-hero-copy > .description { display: none !important; } }
          .cyt-hero .cyt-trust i { color: #9be3b9; }
          .cyt-hero .cyt-trust li:nth-child(2) svg { color: #9be3b9; }
          .cyt-ps { margin-top: -40px; border-radius: 40px 40px 0 0; padding-top: 16px; }
          .cyt-ps-h { padding: 0 64px 14px; }
          .cyt-ps-h b { font-size: 22px; }
          .cyt-ps-h a { font-size: 15px; }
          .cyt-ps-strip { gap: 16px; padding: 0 64px 12px; scroll-padding: 0 64px; }
          .cyt-ps-card { width: 330px; max-width: none; padding: 12px; gap: 14px; }
          .cyt-ps-card img { width: 104px; height: 132px; }
          .cyt-ps-t b { font-size: 17px; }
          .cyt-ps-t small { font-size: 13.5px; }
        }
        /* iPads: the same sheet design, sized up */
        @media (min-width: 768px) and (max-width: 1199px) and (any-pointer: coarse) {
          .cyt-hero .cyt-hero-copy { min-height: max(560px, calc(100svh - 296px)) !important; padding: 0 40px 70px !important; }
          .cyt-hero .cyt-title { font-size: clamp(34px, 5vw, 50px) !important; }
          .cyt-hero .cyt-eyebrow { font-size: 16px !important; margin-top: 12px !important; }
          .cyt-hph-dots { left: 40px; top: 24px; }
          .cyt-ps { margin-top: -36px; border-radius: 36px 36px 0 0; padding-top: 14px; }
          .cyt-ps-h { padding: 0 32px 14px; }
          .cyt-ps-h b { font-size: 20px; }
          .cyt-ps-h a { font-size: 14px; }
          .cyt-ps-strip { gap: 14px; padding: 0 32px 6px; scroll-padding: 0 32px; }
          .cyt-ps-card { width: 340px; max-width: none; padding: 12px; gap: 14px; }
          .cyt-ps-card img { width: 104px; height: 132px; }
          .cyt-ps-t b { font-size: 17px; }
          .cyt-ps-t small { font-size: 13.5px; }
        }
        @media (min-width: 768px) and (max-width: 1199px) and (any-pointer: coarse) {
          .cyt-hero .cyt-hero-copy.cyt-pos-top { padding-top: 36px !important; }
        }
        /* iPads: search, chips and the description under the title, like desktop */
        @media (min-width: 768px) and (max-width: 1199px) and (any-pointer: coarse) {
          .cyt-hero .cyt-hero-copy > .cyt-hsearch { width: min(640px, 100%); margin-top: 22px !important; }
          .cyt-hero .cyt-hero-copy > .cyt-hchips { width: calc(100% + 80px); margin: 14px -40px 0 !important; padding: 0 40px 2px; }
          .cyt-hero .cyt-hero-copy > .description { order: 5; display: block !important; position: relative; z-index: 1; max-width: 600px; margin: 14px 0 0 !important;
            color: rgba(255,255,255,.93) !important; font-size: 16px !important; line-height: 1.55 !important; text-shadow: 0 2px 8px rgba(0,0,0,.35); }
        }
        /* iPad portrait: the photo sits higher, so the face stays above the taller text block */
        @media (min-width: 768px) and (max-width: 1199px) and (any-pointer: coarse) and (orientation: portrait) {
          .cyt-hph-s.zp { background: #0d2417; }
          .cyt-hph-s.zp img { position: absolute; left: 0; top: auto; bottom: 150px; width: 100%; height: 100%; max-width: none; transform-origin: center bottom;
            -webkit-mask-image: linear-gradient(180deg, #000 52%, transparent 94%); mask-image: linear-gradient(180deg, #000 52%, transparent 94%); }
        }
        /* iPad landscape: the desktop layout - words on the left, the person on the right */
        @media (min-width: 1000px) and (max-width: 1199px) and (any-pointer: coarse) and (orientation: landscape) {
          .cyt-hero .cyt-hero-copy, .cyt-hero .cyt-hero-copy.cyt-pos-top, .cyt-hero .cyt-hero-copy.cyt-pos-topl { justify-content: flex-end !important; padding: 0 40px 60px !important; }
          .cyt-hph-shade { background: linear-gradient(90deg, rgba(8,28,17,.74) 0%, rgba(8,28,17,.5) 40%, rgba(8,28,17,0) 66%), linear-gradient(180deg, rgba(8,28,17,0) 72%, rgba(8,28,17,.3) 100%); }
          .cyt-hph-s.dz img { position: absolute; left: 0; top: 0; width: 154%; height: 100%; max-width: none; object-position: center 66%; transform-origin: left top; }
          .cyt-hero .cyt-title, .cyt-hero .cyt-hero-copy.cyt-pos-topl > .cyt-title { font-size: 38px !important; max-width: 560px; }
          .cyt-hero .cyt-hero-copy > .cyt-hsearch { width: 540px; }
          .cyt-hero .cyt-hero-copy > .cyt-hchips { flex-wrap: wrap; overflow: visible; width: auto; max-width: 560px; align-self: flex-start; margin: 14px 0 0 !important; padding: 0; }
          .cyt-hero .cyt-hero-copy > .description { max-width: 540px; font-size: 15px !important; line-height: 1.5 !important; }
        }
        /* iPad landscape: wide crops so the title stays clear of faces */
        @media (min-width: 1000px) and (max-width: 1199px) and (any-pointer: coarse) {
          .cyt-hph-s img { object-position: var(--opl); }
          /* "fit" photo: the person on the right at full height, its own blue filling the rest; title stays bottom-left */
          .cyt-hph-s.fit { background: var(--bgc); }
          .cyt-hph-s.fit img { position: absolute; right: 0; left: auto; width: auto; height: 100%; transform-origin: right center;
            -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 22%); mask-image: linear-gradient(90deg, transparent 0, #000 22%); }
          .cyt-hero .cyt-hero-copy.cyt-pos-top { justify-content: flex-end !important; padding-top: 0 !important; }
          .cyt-hph-s.wide img { top: 0; height: 100%; object-fit: cover; -webkit-mask-image: none; mask-image: none; }
          .cyt-hero .cyt-hero-copy.cyt-pos-topl { justify-content: flex-start !important; padding-top: 34px !important; }
          .cyt-hero .cyt-hero-copy.cyt-pos-topl > .cyt-title { font-size: 40px !important; }
          .cyt-hph-dots { left: auto; right: 32px; }
          .cyt-hero .cyt-title { max-width: 680px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .cyt-cta2-badge, .cyt-wall, .cyt-wall-track, .cyt-ph, .cyt-ph-img, .cyt-hph-s, .cyt-hph-s img, .cyt-hph-shade2, .cyt-kick span, .cyt-pos-top > *, .cyt-pos-bot > * { animation: none !important; transition: none !important; }
          .cyt-hph-s.on img { transform: none !important; }
        }
      `}</style>
    </section>
    <RegistrationsBand />
    </>
  );
}
