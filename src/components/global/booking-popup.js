import React, { useState, useEffect } from "react";
import ConsultationForm from "../home/consultation-form";
import PhoneField from "./phone-field";
import { postFormUrlEncoded } from "../../utils/actions";
import { SubmitConsultationUrl } from "../../utils/url";
import { DEFAULT_COUNTRY, phoneError, fullPhone } from "../../utils/phone";
import { usePublicStats, sessionsText, ratingText } from "../../utils/public-stats";

// Lead form ("Get matched") — the site's main lead source.
//
// 2026-12-03 redesign (owner): on phones it used to open as a sheet covering ~85% of the screen after 12 s.
// Now:
//   · phones: the automatic open shows a small TEASER card at the bottom; the full sheet opens when it's
//     tapped, or straight away on a strong "I'm leaving" signal (a fast flick back up after reading).
//     The full sheet is ~60% of the screen: a photo, a few tap-chips, name + WhatsApp number, one-line consent.
//   · desktop: a two-column card (photo left, form right) — on the timer, at ~30% scroll or when the mouse
//     heads for the tab bar.
//   · closing it (teaser or form) keeps it from opening by itself for 3 days; it never opens by itself on
//     the booking pages; once someone has sent their details it never opens by itself again.
// Anything on the site can open the full form on demand: window.dispatchEvent(new Event(OPEN_CHAT_EVENT)).
// forTherapist keeps the older, fuller form (therapists asking for help joining).
export const OPEN_CHAT_EVENT = "cyt:open-chat";
const SENT_KEY = "cyt_lead_sent";
const SHOWN_KEY = "cyt_lead_shown";        // sessionStorage: already shown this visit
const DISMISSED_KEY = "cyt_lead_dismissed"; // localStorage: closed — wait 3 days before opening by itself
const QUIET_MS = 3 * 864e5;
// HD photos of a woman and a man that slide by themselves (owner, 2026-12-03); each visit starts on a random one.
// pos: where the face sits, for the short photo strip (phone), the tall side panel (desktop) and the teaser thumb
const PHOTOS = [
  { src: "/assets/img/hero/noida-online-session-1920.webp", thumbSrc: "/assets/img/hero/noida-online-session-900.webp", alt: "A young man smiling during an online session with his psychologist at home",
    strip: "30% 38%", side: "28% 40%", thumb: "30% 35%" },
  { src: "/assets/img/hero/noida-client-talk-1920.webp", thumbSrc: "/assets/img/hero/noida-client-talk-900.webp", alt: "A young woman talking openly with her psychologist",
    strip: "30% 26%", side: "30% 40%", thumb: "29% 24%" },
];
const PHOTO_KEY = "cyt_lead_photo"; // sessionStorage: keep the same photo for the teaser and the form in one visit
const pickPhoto = () => {
  const saved = Number(store(() => sessionStorage.getItem(PHOTO_KEY)));
  const i = saved === 0 || saved === 1 ? saved : Math.floor(Math.random() * PHOTOS.length);
  store(() => sessionStorage.setItem(PHOTO_KEY, String(i)));
  return PHOTOS[i];
};

const store = (fn) => { try { return fn(); } catch { return null; } };
const mayAutoOpen = () => store(() => {
  if (/^\/(book|therapist-checkout|payment)/.test(window.location.pathname)) return false;
  if (localStorage.getItem(SENT_KEY) || sessionStorage.getItem(SHOWN_KEY)) return false;
  const d = Number(localStorage.getItem(DISMISSED_KEY) || 0);
  return !(d && Date.now() - d < QUIET_MS);
}) !== false;

const CHIPS = ["Anxiety", "Stress", "Relationships", "Low mood", "Sexual wellness", "Body image", "Sleep", "Anger", "Something else"];

/* ── the short form: what's going on (optional chips) + name + WhatsApp number ── */
function QuickLead({ sourceTag, onDone }) {
  const [picked, setPicked] = useState([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState(DEFAULT_COUNTRY);
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);

  const toggle = (c) => setPicked((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c].slice(-3)));

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (name.trim().length < 2) return setErr("Please enter your name.");
    const bad = phoneError(code, phone);
    if (bad) return setErr(bad);
    if (!consent) return setErr("Please tick the box so our team can message you.");
    setSending(true);
    try {
      const r = await postFormUrlEncoded(SubmitConsultationUrl, {
        name: name.trim(),
        phone: fullPhone(code, phone),
        email: "",
        subject: "Free Consultation Request",
        concern: `Concern: ${picked.length ? picked.join(", ") : "Not shared"}`,
        source: sourceTag || (typeof window !== "undefined" ? `Popup · ${window.location.pathname}` : ""),
      });
      if (r?.status) {
        store(() => localStorage.setItem(SENT_KEY, String(Date.now())));
        setSent(true);
        if (typeof window !== "undefined") { window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: "lead_submit", form: "popup" }); }
        if (onDone) onDone();
      } else setErr(r?.message || "Couldn't send. Please try again.");
    } catch {
      setErr("Couldn't send — please check your connection and try again.");
    }
    setSending(false);
  };

  if (sent) {
    return (
      <div className="lq-done" role="status">
        <span className="lq-done-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
        <b>Thank you, {name.trim().split(" ")[0]}!</b>
        <p>Our team will message you on WhatsApp shortly to understand what you need and suggest the right psychologist.</p>
      </div>
    );
  }

  return (
    <form className="lq" onSubmit={submit} noValidate>
      <p className="lq-lbl">What&rsquo;s on your mind? <small>optional</small></p>
      <div className="lq-chips">
        {CHIPS.map((c) => (
          <button key={c} type="button" className={picked.includes(c) ? "on" : ""} aria-pressed={picked.includes(c)} onClick={() => toggle(c)}>{c}</button>
        ))}
      </div>
      <div className="lq-fields">
        <input className="lq-in" type="text" autoComplete="name" placeholder="Your name" aria-label="Your name" value={name} onChange={(e) => setName(e.target.value)} />
        <PhoneField code={code} onCode={setCode} value={phone} onChange={setPhone} className="lq-phone" inputClassName="lq-in" required />
      </div>
      <label className="lq-consent">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>I agree to be contacted on WhatsApp. <a href="/privacy-policy" target="_blank" rel="noopener">Privacy</a></span>
      </label>
      {err && <p className="lq-err" role="alert">{err}</p>}
      <button type="submit" className="lq-go" disabled={sending}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C6.5 3 2 6.9 2 11.6c0 2.6 1.4 4.9 3.6 6.5-.2 1.1-.7 2.5-1.8 3.6 0 0 2.9-.2 5-1.6 1 .3 2.1.4 3.2.4 5.5 0 10-3.9 10-8.6S17.5 3 12 3Z" /></svg>
        {sending ? "Sending…" : "Get matched on WhatsApp"}
      </button>
    </form>
  );
}

/* auto-sliding photos: crossfade every 4.5 s with a slow zoom, dots, swipe on touch; still for reduced motion */
function PhotoSlider({ start = 0, where = "strip", children }) {
  const [i, setI] = React.useState(start);
  const [paused, setPaused] = React.useState(false);
  const touch = React.useRef(null);
  React.useEffect(() => {
    if (paused || PHOTOS.length < 2) return undefined;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % PHOTOS.length), 4500);
    return () => clearInterval(t);
  }, [paused]);
  const go = (n) => setI((n + PHOTOS.length) % PHOTOS.length);
  return (
    <div className={`lq-slides ${where}`}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; setPaused(true); }}
      onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - (touch.current ?? 0); if (Math.abs(dx) > 35) go(i + (dx < 0 ? 1 : -1)); setPaused(false); }}>
      {PHOTOS.map((p, n) => (
        <img key={p.src} src={p.src} alt={n === i ? p.alt : ""} aria-hidden={n === i ? undefined : "true"} className={n === i ? "on" : ""}
          style={{ objectPosition: where === "side" ? p.side : p.strip }} decoding="async" />
      ))}
      {children}
      <div className="lq-dots" role="tablist" aria-label="Photos">
        {PHOTOS.map((p, n) => (
          <button key={p.src} type="button" role="tab" aria-selected={n === i} aria-label={`Photo ${n + 1}`} className={n === i ? "on" : ""} onClick={() => go(n)} />
        ))}
      </div>
    </div>
  );
}

function Trust() {
  const s = usePublicStats();
  return (
    <p className="lq-trust">
      <span>★ {ratingText(s)} on Google</span><i aria-hidden="true">·</i><span>{sessionsText(s)} sessions</span><i aria-hidden="true">·</i><span>Free, no spam</span>
    </p>
  );
}

// title / note: page-specific copy ("Looking for a psychologist in Bangalore?")
const BookingPopup = ({ delay = 12000, scrollAt = 0.3, forTherapist = false, showHeading = true, showLocation = true, showSource = true, onClose, title = "Talk to someone who gets it", note = "Tell us a little — our team will match you with the right verified psychologist on WhatsApp.", sourceTag = "" }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [teaser, setTeaser] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [lift, setLift] = useState(0); // room for a page's own bottom bar (therapist profile)
  const [photo] = useState(() => (typeof window === "undefined" ? PHOTOS[0] : pickPhoto()));
  const startIdx = Math.max(0, PHOTOS.indexOf(photo));

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    const openNow = () => { setTeaser(false); setIsOpen(true); };
    window.addEventListener(OPEN_CHAT_EVENT, openNow);

    let done = !mayAutoOpen();
    const fire = (strong = false) => {
      if (done) return;
      done = true;
      store(() => sessionStorage.setItem(SHOWN_KEY, "1"));
      if (window.innerWidth < 768 && !strong) setTeaser(true); // phones: a small card, not the whole screen
      else setIsOpen(true);
    };
    let lastY = window.scrollY, lastT = Date.now(), deepest = 0;
    const onScroll = () => {
      const y = window.scrollY, t = Date.now();
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && y / max >= scrollAt) fire();
      deepest = Math.max(deepest, y);
      const up = lastY - y, dt = Math.max(1, t - lastT);
      if (window.innerWidth < 768 && deepest > 500 && up > 0 && up / dt > 1.8) fire(true); // fast flick up = leaving
      lastY = y; lastT = t;
    };
    const onLeave = (e) => { if (!e.relatedTarget && e.clientY <= 0) fire(true); };
    const timer = setTimeout(() => fire(), delay);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseout", onLeave);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", check);
      window.removeEventListener(OPEN_CHAT_EVENT, openNow);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseout", onLeave);
    };
  }, [delay, scrollAt]);

  // keep the teaser above a page's own bottom bar (therapist profiles pin a Book bar)
  useEffect(() => {
    if (!teaser) return undefined;
    // stack above the site's cookie / location consent bars too (they sit at the bottom for new visitors)
    const read = () => {
      const bars = ["cyt-cookie-consent-bar", "cyt-location-consent-bar"]
        .map((id) => document.getElementById(id)?.offsetHeight || 0)
        .reduce((a, b) => a + b, 0);
      setLift((document.body.classList.contains("ph-has-sticky-cta") ? 92 : 0) + (bars ? bars + 8 : 0));
    };
    read();
    const iv = setInterval(read, 800);
    return () => clearInterval(iv);
  }, [teaser]);

  const dismiss = () => { store(() => localStorage.setItem(DISMISSED_KEY, String(Date.now()))); };
  const handleClose = () => {
    setIsOpen(false);
    setTeaser(false);
    dismiss();
    if (onClose) onClose();
  };

  if (!isOpen && !teaser) return null;

  const form = forTherapist ? (
    <ConsultationForm showHeading={showHeading} showLocation={showLocation} showSource={showSource} variant="whatsapp" forTherapist
      sourceTag={sourceTag || (typeof window !== "undefined" ? `Popup · ${window.location.pathname}` : "")} />
  ) : (
    <QuickLead sourceTag={sourceTag || (typeof window !== "undefined" ? `Popup · ${window.location.pathname}` : "")} />
  );

  const copy = (
    <div className="lq-copy">
      <h2 className="lq-title" id="lq-title">{title}</h2>
      <p className="lq-note">{note}</p>
    </div>
  );

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: LQ_CSS }} />

      {/* phones: the small teaser the timer opens */}
      {teaser && !isOpen && (
        <div className="lq-teaser" style={{ bottom: `calc(${12 + lift}px + env(safe-area-inset-bottom, 0px))` }} role="dialog" aria-label="Get matched with a psychologist">
          <button type="button" className="lq-teaser-go" onClick={() => { setTeaser(false); setIsOpen(true); }}>
            <img src={photo.thumbSrc} alt="" width="48" height="48" style={{ objectPosition: photo.thumb }} />
            <span><b>Not sure who to choose?</b><small>Get matched free on WhatsApp</small></span>
            <i aria-hidden="true">→</i>
          </button>
          <button type="button" className="lq-teaser-x" onClick={handleClose} aria-label="Close">✕</button>
        </div>
      )}

      {isOpen && (isMobile ? (
        <div className="lq-sheet-wrap" role="dialog" aria-modal="true" aria-labelledby="lq-title">
          <div className="lq-shade" onClick={handleClose} />
          <div className="lq-sheet">
            <div className="lq-photo">
              <PhotoSlider start={startIdx} where="strip">
                <span className="lq-live"><i aria-hidden="true" />Our team usually replies within minutes</span>
              </PhotoSlider>
              <button type="button" className="lq-x" onClick={handleClose} aria-label="Close">✕</button>
            </div>
            <div className="lq-body">
              {copy}
              {form}
              {!forTherapist && <Trust />}
            </div>
          </div>
        </div>
      ) : (
        <div className="lq-modal-wrap" onClick={handleClose} role="dialog" aria-modal="true" aria-labelledby="lq-title">
          <div className="lq-modal" onClick={(e) => e.stopPropagation()}>
            <div className="lq-side">
              <PhotoSlider start={startIdx} where="side">
                <div className="lq-side-t">
                  <b>Reaching out is the first step.</b>
                  <span>Private, online or in person — with a psychologist who fits you.</span>
                </div>
              </PhotoSlider>
            </div>
            <div className="lq-main">
              <button type="button" className="lq-x dark" onClick={handleClose} aria-label="Close">✕</button>
              <span className="lq-live green"><i aria-hidden="true" />Our team usually replies within minutes</span>
              {copy}
              {form}
              {!forTherapist && <Trust />}
            </div>
          </div>
        </div>
      ))}
    </>
  );
};

const LQ_CSS = `
@keyframes lq-up { from { transform: translateY(100%); } to { transform: none; } }
@keyframes lq-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes lq-pop { from { opacity: 0; transform: translateY(14px) scale(.97); } to { opacity: 1; transform: none; } }
@keyframes lq-peek { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; } }

/* ── teaser (phones) ── */
.lq-teaser { position: fixed; left: 12px; right: 12px; z-index: 99995; display: flex; align-items: center; gap: 6px; padding: 8px 8px 8px 8px;
  background: #fff; border: 1px solid #e3ebe6; border-radius: 18px; box-shadow: 0 16px 36px -14px rgba(15,61,36,.5), 0 2px 6px rgba(15,61,36,.08);
  animation: lq-peek .4s cubic-bezier(.2,.8,.2,1); font-family: inherit; }
.lq-teaser-go { flex: 1; min-width: 0; display: flex; align-items: center; gap: 11px; background: none; border: 0; padding: 0; text-align: left; cursor: pointer; font-family: inherit; }
.lq-teaser-go img { width: 48px; height: 48px; border-radius: 13px; object-fit: cover; object-position: 30% 35%; flex-shrink: 0; }
.lq-teaser-go span { flex: 1; min-width: 0; line-height: 1.25; }
.lq-teaser-go b { display: block; font-size: 14.5px; font-weight: 800; color: #0f2a1d; }
.lq-teaser-go small { display: block; font-size: 12.5px; color: #4b6b58; font-weight: 600; margin-top: 2px; }
.lq-teaser-go i { flex-shrink: 0; width: 36px; height: 36px; border-radius: 11px; display: grid; place-items: center; font-style: normal; font-weight: 800; color: #fff; background: linear-gradient(135deg, #1e7a4c, #0f3d24); }
.lq-teaser-x { flex-shrink: 0; width: 30px; height: 30px; border: 0; border-radius: 50%; background: #f1f5f2; color: #5f6f66; font-size: 12px; cursor: pointer; }

/* ── phone sheet ── */
.lq-sheet-wrap { position: fixed; inset: 0; z-index: 100000; display: flex; align-items: flex-end; font-family: inherit; }
.lq-shade { position: absolute; inset: 0; background: rgba(10,25,16,.5); backdrop-filter: blur(3px); animation: lq-fade .25s ease; }
.lq-sheet { position: relative; width: 100%; max-height: 92vh; overflow-y: auto; background: #fff; border-radius: 22px 22px 0 0; animation: lq-up .34s cubic-bezier(.2,.8,.2,1); }
.lq-photo { position: relative; height: 112px; overflow: hidden; border-radius: 22px 22px 0 0; }
/* auto-sliding photos */
.lq-slides { position: absolute; inset: 0; overflow: hidden; touch-action: pan-y; }
.lq-slides img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; opacity: 0; transform: scale(1.06); transition: opacity .9s ease, transform 5.5s ease-out; }
.lq-slides img.on { opacity: 1; transform: scale(1); }
.lq-slides.strip::after { content: ""; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, rgba(10,30,18,0) 55%, rgba(10,30,18,.42) 100%); }
.lq-slides.side::after { content: ""; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, rgba(10,30,18,0) 52%, rgba(10,30,18,.72) 100%); }
.lq-dots { position: absolute; z-index: 2; display: flex; gap: 5px; }
.lq-slides.strip .lq-dots { right: 12px; bottom: 11px; }
.lq-slides.side .lq-dots { left: 22px; top: 20px; }
.lq-dots button { width: 7px; height: 7px; padding: 0; border: 0; border-radius: 999px; background: rgba(255,255,255,.6); cursor: pointer; transition: width .3s, background .3s; }
.lq-dots button.on { width: 20px; background: #fff; }
.lq-live { display: inline-flex; align-items: center; gap: 7px; font-size: 11.5px; font-weight: 700; }
.lq-live i { width: 7px; height: 7px; border-radius: 50%; background: #4ade80; box-shadow: 0 0 0 3px rgba(74,222,128,.3); animation: lq-blink 2s ease-in-out infinite; }
@keyframes lq-blink { 50% { box-shadow: 0 0 0 6px rgba(74,222,128,0); } }
.lq-photo .lq-live { position: absolute; left: 14px; bottom: 10px; z-index: 2; color: #fff; text-shadow: 0 1px 6px rgba(0,0,0,.35); }
.lq-x { position: absolute; top: 10px; right: 10px; z-index: 2; width: 32px; height: 32px; border-radius: 50%; border: 0; background: rgba(255,255,255,.9); color: #0f2a1d; font-size: 13px; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,.15); }
.lq-body { padding: 14px 18px calc(16px + env(safe-area-inset-bottom, 0px)); }

/* ── desktop / tablet card ── */
.lq-modal-wrap { position: fixed; inset: 0; z-index: 100000; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(10,25,16,.5); backdrop-filter: blur(4px); animation: lq-fade .25s ease; font-family: inherit; }
.lq-modal { width: 100%; max-width: 800px; max-height: 92vh; display: grid; grid-template-columns: 330px minmax(0, 1fr); background: #fff; border-radius: 24px; overflow: hidden; box-shadow: 0 40px 80px -30px rgba(0,0,0,.45); animation: lq-pop .32s cubic-bezier(.2,.8,.2,1); }
.lq-side { position: relative; min-height: 100%; }
.lq-side-t { position: absolute; left: 22px; right: 22px; bottom: 22px; z-index: 2; color: #fff; text-shadow: 0 1px 8px rgba(0,0,0,.25); }
.lq-side-t b { display: block; font-family: 'Playfair Display', Georgia, serif; font-size: 22px; line-height: 1.2; margin-bottom: 6px; }
.lq-side-t span { font-size: 13px; color: rgba(255,255,255,.82); line-height: 1.5; }
.lq-main { position: relative; padding: 28px 28px 22px; overflow-y: auto; }
.lq-x.dark { background: #f1f5f2; box-shadow: none; top: 14px; right: 14px; }
.lq-live.green { color: #15803d; margin-bottom: 8px; }

/* ── shared copy + form ── */
.lq-title { margin: 0 0 4px; font-family: 'Playfair Display', Georgia, serif; font-size: 22px; font-weight: 800; color: #0f2a1d; line-height: 1.2; letter-spacing: -.2px; }
.lq-note { margin: 0 0 12px; font-size: 13.5px; line-height: 1.5; color: #4b6b58; }
.lq-lbl { margin: 0 0 7px; font-size: 12px; font-weight: 800; letter-spacing: .04em; color: #0f2a1d; }
.lq-lbl small { font-weight: 600; color: #8f9c94; letter-spacing: 0; }
/* one line of chips that scrolls sideways (fades at the edge so it's clear there are more) */
.lq-chips { display: flex; flex-wrap: nowrap; gap: 6px; margin: 0 -18px 12px; padding: 2px 18px 4px; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch;
  -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 14px, #000 calc(100% - 28px), transparent 100%); mask-image: linear-gradient(90deg, transparent 0, #000 14px, #000 calc(100% - 28px), transparent 100%); }
.lq-chips::-webkit-scrollbar { display: none; }
.lq-main .lq-chips { margin-left: -28px; margin-right: -28px; padding-left: 28px; padding-right: 28px; }
.lq-chips button { flex: 0 0 auto; white-space: nowrap; border: 1.5px solid #dfe9d6; background: #fff; color: #2f3d35; border-radius: 999px; padding: 6px 12px; font-family: inherit; font-size: 13px; font-weight: 700; cursor: pointer; transition: background .15s, border-color .15s, color .15s, transform .1s; }
.lq-chips button:active { transform: scale(.96); }
.lq-chips button.on { background: #0f3d24; border-color: #0f3d24; color: #fff; }
.lq-fields { display: grid; gap: 8px; }
.lq-in { width: 100%; height: 46px; border: 1.5px solid #dfe7e2; border-radius: 12px; background: #f7faf8; padding: 0 14px; font-family: inherit; font-size: 15px; color: #0f1d15; outline: none; box-sizing: border-box; transition: border-color .15s, background .15s, box-shadow .15s; }
.lq-in:focus { border-color: #1e7a4c; background: #fff; box-shadow: 0 0 0 3px rgba(30,122,76,.12); }
.lq-phone { display: flex; gap: 8px; }
.lq-phone .pf-code { flex: 0 0 92px; height: 46px; border: 1.5px solid #dfe7e2; border-radius: 12px; background: #f7faf8; padding: 0 8px; font-family: inherit; font-size: 14px; color: #0f1d15; }
.lq-phone .lq-in { flex: 1; min-width: 0; }
.lq-consent { display: flex; align-items: center; gap: 9px; margin: 10px 0 0; font-size: 12.5px; color: #46564c; cursor: pointer; }
/* the site theme hides native checkboxes — bring this one back */
.lq-consent input[type="checkbox"] { -webkit-appearance: checkbox !important; appearance: auto !important; display: inline-block !important; position: static !important; opacity: 1 !important; visibility: visible !important; width: 18px !important; height: 18px !important; min-width: 18px; accent-color: #1e7a4c; flex-shrink: 0; margin: 0 !important; }
.lq-consent a { color: #1e7a4c; font-weight: 700; }
.lq-err { margin: 10px 0 0; font-size: 13px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; padding: 8px 11px; }
.lq-go { width: 100%; height: 48px; margin-top: 10px; border: 0; border-radius: 13px; display: flex; align-items: center; justify-content: center; gap: 9px; background: linear-gradient(135deg, #1e7a4c, #0f3d24); color: #fff; font-family: inherit; font-size: 15.5px; font-weight: 800; cursor: pointer; box-shadow: 0 12px 22px -12px rgba(15,61,36,.7); transition: transform .15s, box-shadow .15s; }
.lq-go svg { width: 19px; height: 19px; fill: #fff; }
.lq-go:hover { transform: translateY(-1px); box-shadow: 0 16px 26px -14px rgba(15,61,36,.75); }
.lq-go:disabled { opacity: .7; cursor: default; transform: none; }
.lq-trust { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 4px 8px; margin: 10px 0 0; font-size: 12px; font-weight: 600; color: #5f6f66; }
.lq-trust i { font-style: normal; color: #c8d2cb; }
.lq-trust span:first-child { color: #8a5a06; }
.lq-done { text-align: center; padding: 10px 4px 6px; }
.lq-done-ic { width: 56px; height: 56px; border-radius: 50%; margin: 0 auto 12px; display: grid; place-items: center; background: #e3f6ea; }
.lq-done-ic svg { width: 28px; height: 28px; fill: none; stroke: #15803d; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 30; stroke-dashoffset: 30; animation: lq-tick .5s .1s ease-out forwards; }
@keyframes lq-tick { to { stroke-dashoffset: 0; } }
.lq-done b { display: block; font-size: 18px; font-weight: 800; color: #0f2a1d; margin-bottom: 6px; }
.lq-done p { margin: 0; font-size: 14px; line-height: 1.6; color: #46564c; }

@media (max-width: 900px) and (min-width: 768px) { .lq-modal { grid-template-columns: 260px minmax(0, 1fr); } }
@media (max-width: 767px) { .lq-title { font-size: 20px; } .lq-note { font-size: 13px; } .lq-in, .lq-phone .pf-code { height: 44px; } }
@media (max-width: 380px) { .lq-title { font-size: 19px; } .lq-chips button { padding: 5px 10px; font-size: 12.5px; } }
@media (prefers-reduced-motion: reduce) { .lq-slides img { transition: none; transform: none; } .lq-teaser, .lq-sheet, .lq-modal, .lq-shade, .lq-modal-wrap { animation: none; } .lq-live i { animation: none; } }
`;

export default BookingPopup;
