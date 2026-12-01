import React, { useEffect, useState } from "react";
import { postFormUrlEncoded } from "../../utils/actions";
import { SubmitConsultationUrl } from "../../utils/url";
import PhoneField from "./phone-field";
import { DEFAULT_COUNTRY, phoneError, fullPhone, displayPhone } from "../../utils/phone";

// Inline "get matched" form that sits inside a page (not only in a popup): name + phone +
// optional concern, consent, and WhatsApp / call as one-tap alternatives. Every lead carries
// where it came from (source = `${tag} · ${path}`) so the admin shows which page converts.
//
//   <LeadCard tag="City · Bangalore" title="Not sure who to pick in Bangalore?" concern="Anxiety" />
export const WHATSAPP_NUMBER = "918077757951";
export const PHONE = "+918077757951";
export const waLink = (text) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

const CONCERNS = ["Anxiety", "Stress / burnout", "Low mood", "Relationship", "Anger", "Child / teen", "Something else"];

const STEPS = [
  ["phone-call", "Share your number", "Takes 20 seconds"],
  ["message-circle", "We call or WhatsApp", "Within 30 minutes"],
  ["user-check", "Get matched", "With the right psychologist"],
];

// team hours 9 AM – 9 PM IST, worked out in the browser only (no server/client mismatch)
function useTeamOnline() {
  const [online, setOnline] = useState(null);
  useEffect(() => {
    const check = () => {
      const now = new Date();
      const ist = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60000);
      const h = ist.getHours();
      setOnline(h >= 9 && h < 21);
    };
    check();
    const t = setInterval(check, 60000);
    return () => clearInterval(t);
  }, []);
  return online;
}

export default function LeadCard({
  tag = "Lead card",
  title = "Not sure who to pick? We'll help you choose",
  sub = "Leave your number — our team will call or WhatsApp you within 30 minutes (9 AM – 9 PM) and suggest the right psychologist.",
  concern = "",
  waText = "Hi, I'd like help finding the right psychologist.",
  dark = false,
  full = false, // home page: edge to edge, no card frame, lined up with the page width
}) {
  const [name, setName] = useState("");
  const [code, setCode] = useState(DEFAULT_COUNTRY);
  const [phone, setPhone] = useState("");
  const phoneId = React.useId();
  const nameId = React.useId();
  const [topic, setTopic] = useState(concern);
  const [agree, setAgree] = useState(false);
  const [state, setState] = useState("idle"); // idle | sending | done | error
  const [error, setError] = useState("");
  const online = useTeamOnline();

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (name.trim().length < 2) { setError("Please enter your name."); return; }
    const badPhone = phoneError(code, phone);
    if (badPhone) { setError(badPhone); return; }
    if (!agree) { setError(full ? "Please tick the box to agree to a call or WhatsApp from our team." : "Please allow us to contact you."); return; }
    setState("sending");
    try {
      const path = typeof window !== "undefined" ? window.location.pathname : "";
      const res = await postFormUrlEncoded(SubmitConsultationUrl, {
        name: name.trim(),
        phone: fullPhone(code, phone),
        subject: "Callback request",
        concern: topic || "Not specified",
        source: `${tag} · ${path}`,
      });
      if (res?.status === false) throw new Error(res?.message || "fail");
      try { localStorage.setItem("cyt_lead_sent", String(Date.now())); } catch {}
      setState("done");
    } catch (err) {
      setState("error");
      setError("Couldn't send — please try again, or WhatsApp us.");
    }
  };

  if (full) {
    // "Airy & minimal" (home, 2026-11-29): big calm heading on the left; on the right just name + mobile on
    // underline fields, an informed-consent tick the visitor has to choose themselves, and one button
    const q = title.indexOf("?");
    const [t1, t2] = q > 0 ? [title.slice(0, q + 1), title.slice(q + 1).trim()] : [title, ""];
    return (
      <section className="lca" aria-labelledby={`${nameId}-h`}>
        <style dangerouslySetInnerHTML={{ __html: AIRY_CSS }} />
        <div className="container lca-in">
          {/* Photo: AI-generated for this section (ElevenLabs, gpt-image-2.5), then upscaled 4x */}
          <figure className="lca-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/img/talk-to-us.webp" srcSet="/assets/img/talk-to-us-800.webp 1000w, /assets/img/talk-to-us.webp 2400w"
              sizes="(max-width: 575px) 100vw, (max-width: 1023px) 40vw, 36vw" alt="A young man relaxing on a sofa at home, smiling with his eyes closed" loading="lazy" width="2400" height="1350" />
            <figcaption className="lca-badge"><i className="feather-phone-call" aria-hidden="true" /><span><b>Free call</b> within 30 minutes</span></figcaption>
          </figure>
          <div className="lca-copy">
            <p className="lca-eb">Free help · no charge</p>
            <h2 id={`${nameId}-h`}><span className="lca-t1">{t1}</span>{t2 ? <><br className="lca-br" /> <span className="lca-t2">{t2.replace(/\.?$/, ".")}</span></> : null}</h2>
            <p className="lca-sub">A free call within 30 minutes to help you choose the right psychologist. A real person from our team, 9 AM – 9 PM.</p>
            <ul className="lca-trust">
              <li>Verified psychologists</li><li><span className="lca-long">100% </span>confidential</li><li>No obligation</li>
            </ul>
          </div>
          <div className="lca-side">
            {state === "done" ? (
              <div className="lca-done" aria-live="polite">
                <span className="lca-tick" aria-hidden="true"><i className="feather-check" /></span>
                <b>Thank you, {name.trim().split(" ")[0]}!</b>
                <p>We&apos;ll reach you on <strong>{displayPhone(code, phone)}</strong>{online === false ? " after 9 AM" : " soon"}. Want to talk right now?</p>
                <div className="lca-alt">
                  <a className="lca-wa" href={waLink(waText)} target="_blank" rel="noreferrer"><i className="feather-message-circle" aria-hidden="true" /> WhatsApp us</a>
                  <a className="lca-call" href={`tel:${PHONE}`}><i className="feather-phone" aria-hidden="true" /> Call</a>
                </div>
              </div>
            ) : (
              <form className="lca-form" onSubmit={submit} noValidate>
                {online && <span className="lca-status on"><i aria-hidden="true" />Team online now</span>}
                <div className="lca-field">
                  <label htmlFor={nameId}>Your name</label>
                  <input id={nameId} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Priya" />
                </div>
                <div className="lca-field lca-phone">
                  <label htmlFor={phoneId}>Mobile number</label>
                  <PhoneField id={phoneId} code={code} onCode={setCode} value={phone} onChange={setPhone} />
                </div>
                <label className="lca-agree">
                  <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                  <span>
                    I agree that Choose Your Therapist may call or WhatsApp me on this number about my request. I understand this is a
                    free call to help me choose a psychologist — not therapy and not an emergency service. See <a href="/privacy-policy">how we use your data</a>.
                  </span>
                </label>
                {error && <p className="lca-err" role="alert"><i className="feather-info" aria-hidden="true" /> {error}</p>}
                <button type="submit" className="lca-btn" disabled={state === "sending"}>
                  {state === "sending" ? <><span className="lc-spin" aria-hidden="true" /> Sending…</> : <>Call me back <i className="feather-arrow-right" aria-hidden="true" /></>}
                </button>
                <p className="lca-or">Rather type? <a href={waLink(waText)} target="_blank" rel="noreferrer">WhatsApp us</a> · In crisis? Call Tele-MANAS <a href="tel:14416">14416</a></p>
              </form>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={`lc${dark ? " dark" : ""}${full ? " full" : ""}`} aria-label="Get help choosing a psychologist">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="lc-copy">
        <span className="lc-eyebrow"><i className="feather-headphones" aria-hidden="true" /> Free help · no charge</span>
        <h2>{title}</h2>
        <p>{sub}</p>
        <ol className="lc-steps">
          {STEPS.map(([ic, t, s], i) => (
            <li key={t}>
              <span className="lc-step-ic" aria-hidden="true"><i className={`feather-${ic}`} /><em>{i + 1}</em></span>
              <span><b>{t}</b><small>{s}</small></span>
            </li>
          ))}
        </ol>
        <div className="lc-trust">
          <span><i className="feather-shield" aria-hidden="true" /> Verified psychologists</span>
          <span><i className="feather-lock" aria-hidden="true" /> 100% confidential</span>
          <span><i className="feather-check-circle" aria-hidden="true" /> No obligation</span>
        </div>
      </div>

      <div className="lc-side">
        {state === "done" ? (
          <div className="lc-done" aria-live="polite">
            <span className="lc-tick" aria-hidden="true"><i className="feather-check" /></span>
            <b>Thank you, {name.trim().split(" ")[0]}!</b>
            <p>We'll reach you on <strong>{displayPhone(code, phone)}</strong>{online === false ? " after 9 AM" : " soon"}. Want to talk right now?</p>
            <div className="lc-alt">
              <a className="lc-wa" href={waLink(waText)} target="_blank" rel="noreferrer"><i className="feather-message-circle" aria-hidden="true" /> WhatsApp us</a>
              <a className="lc-call" href={`tel:${PHONE}`}><i className="feather-phone" aria-hidden="true" /> Call</a>
            </div>
          </div>
        ) : (
          <form className="lc-form" onSubmit={submit} noValidate>
            <div className="lc-head">
              <b>Get a free callback</b>
              {online !== null && (
                <span className={`lc-status${online ? " on" : ""}`}>
                  <i aria-hidden="true" />{online ? "Team online now" : "Back at 9 AM"}
                </span>
              )}
            </div>
            <div className="lc-row">
              <div className="lc-field">
                <label htmlFor={nameId}>Your name</label>
                <div className="lc-in">
                  <i className="feather-user" aria-hidden="true" />
                  <input id={nameId} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="e.g. Priya" />
                </div>
              </div>
              <div className="lc-field lc-phone">
                <label htmlFor={phoneId}>Mobile number</label>
                <PhoneField id={phoneId} code={code} onCode={setCode} value={phone} onChange={setPhone} />
              </div>
            </div>
            <p className="lc-q">What would you like help with? <span>(optional)</span></p>
            <div className="lc-topics" role="group" aria-label="What would you like help with? (optional)">
              {CONCERNS.map((c) => (
                <button key={c} type="button" aria-pressed={topic === c} className={topic === c ? "on" : ""} onClick={() => setTopic(topic === c ? "" : c)}>{c}</button>
              ))}
            </div>
            <label className="lc-agree">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
              <span>I agree to be contacted by Choose Your Therapist about my request. See <a href="/privacy-policy">how we use your data</a>.</span>
            </label>
            {error && <p className="lc-err" role="alert"><i className="feather-info" aria-hidden="true" /> {error}</p>}
            <button type="submit" className="lc-btn" disabled={state === "sending"}>
              {state === "sending" ? <><span className="lc-spin" aria-hidden="true" /> Sending…</> : <>Call me back <i className="feather-arrow-right" aria-hidden="true" /></>}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

const CSS = `
@keyframes lcPulse { 0% { box-shadow:0 0 0 0 rgba(34,197,94,.55); } 70% { box-shadow:0 0 0 7px rgba(34,197,94,0); } 100% { box-shadow:0 0 0 0 rgba(34,197,94,0); } }
@keyframes lcSpin { to { transform:rotate(360deg); } }
.lc { position:relative; display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.08fr); margin:0; border-radius:26px; overflow:hidden; background:#fff;
  border:1px solid #e1ebe4; box-shadow:0 30px 70px -40px rgba(11,52,30,.45), 0 2px 8px rgba(11,52,30,.05); }
.lc-copy { position:relative; isolation:isolate; overflow:hidden; padding:40px 40px 36px; color:#0b1712; background:linear-gradient(160deg,#fffaf0 0%,#fbf0d9 55%,#f6e4bd 100%); border-right:1px solid #f0dfba; display:flex; flex-direction:column; }
.lc-copy::before { content:""; position:absolute; z-index:-1; width:320px; height:320px; right:-130px; top:-140px; border-radius:50%; background:radial-gradient(circle, rgba(227,168,58,.32), rgba(227,168,58,0) 70%); }
.lc-copy::after { content:""; position:absolute; z-index:-1; width:240px; height:240px; left:-110px; bottom:-120px; border-radius:50%; border:36px solid rgba(168,110,14,.07); }
.lc-eyebrow { align-self:flex-start; display:inline-flex; align-items:center; gap:7px; padding:6px 12px; border-radius:999px; background:#fff; border:1px solid #efd9a8; box-shadow:0 4px 12px -8px rgba(168,110,14,.6);
  color:#94600c; font-size:12px; font-weight:800; letter-spacing:.4px; text-transform:uppercase; margin-bottom:16px; }
.lc h2 { font-size:clamp(24px, 2.6vw, 32px); font-weight:800; color:#14532d; margin:0 0 10px; line-height:1.2; letter-spacing:-.3px; }
.lc-copy > p { font-size:15.5px; color:#5b4a2a; line-height:1.65; margin:0 0 24px; padding:0; max-width:460px; }
.lc-steps { list-style:none; margin:0 0 24px; padding:0; display:flex; flex-direction:column; gap:14px; counter-reset:none; }
.lc-steps li { margin:0; padding:0; display:flex; align-items:center; gap:14px; }
.lc-steps li::before { content:none; }
.lc-step-ic { position:relative; flex:none; width:44px; height:44px; border-radius:14px; background:#fff; border:1px solid #efd9a8; box-shadow:0 6px 14px -10px rgba(168,110,14,.7); display:flex; align-items:center; justify-content:center; font-size:18px; color:#1e7a4c; }
.lc-step-ic em { position:absolute; top:-6px; right:-6px; width:20px; height:20px; border-radius:50%; background:#e3a83a; color:#3b2604; font-style:normal; font-size:11px; font-weight:900; display:flex; align-items:center; justify-content:center; box-shadow:0 0 0 2px #fdf6e7; }
.lc-steps b { display:block; font-size:15px; font-weight:800; color:#14532d; line-height:1.3; }
.lc-steps small { display:block; font-size:13px; color:#7a6640; line-height:1.4; }
.lc-trust { margin-top:auto; padding-top:18px; border-top:1px dashed #e6cf9c; display:flex; flex-wrap:wrap; gap:8px 18px; }
.lc-trust span { display:inline-flex; align-items:center; gap:6px; font-size:13px; font-weight:700; color:#14532d; }
.lc-trust i { color:#94600c; }

.lc-side { padding:34px 36px; display:flex; flex-direction:column; justify-content:center; background:#fff; }
.lc-form { margin:0; }
.lc-head { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-bottom:18px; }
.lc-head b { font-size:19px; font-weight:800; color:#0b1712; }
.lc-status { display:inline-flex; align-items:center; gap:7px; padding:5px 11px; border-radius:999px; background:#f3f4f2; color:#5b6660; font-size:12.5px; font-weight:700; white-space:nowrap; }
.lc-status i { width:8px; height:8px; border-radius:50%; background:#a3aca7; }
.lc-status.on { background:#e7f6ec; color:#14532d; }
.lc-status.on i { background:#22c55e; animation:lcPulse 1.8s infinite; }
.lc-row { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.lc-field { display:flex; flex-direction:column; gap:6px; min-width:0; }
.lc-field > label { margin:0; font-size:12px; font-weight:800; letter-spacing:.3px; text-transform:uppercase; color:#5b6b63; }
.lc-in { position:relative; }
.lc-in i { position:absolute; left:14px; top:50%; transform:translateY(-50%); color:#7c8b83; font-size:16px; pointer-events:none; }
.lc-side input:not([type=checkbox]) { height:50px; border-radius:13px; border:1.5px solid #dbe5df; padding:0 14px; font-size:15.5px; color:#0b1712; background:#f8faf9; outline:none; width:100%; box-shadow:none; transition:border-color .2s, box-shadow .2s, background .2s; }
.lc-in input { padding-left:40px !important; }
.lc-side input:not([type=checkbox]):focus { border-color:#1e7a4c; background:#fff; box-shadow:0 0 0 4px #dcefe3; }
.lc-q { margin:18px 0 8px; padding:0; font-size:13.5px; font-weight:700; color:#26463a; }
.lc-q span { font-weight:500; color:#7c8b83; }
.lc-topics { display:flex; flex-wrap:wrap; gap:8px; margin:0 0 16px; }
.lc-topics button { height:36px; padding:0 14px; border-radius:999px; border:1.5px solid #dbe5df; background:#fff; color:#334155; font-size:13.5px; font-weight:600; cursor:pointer; white-space:nowrap; transition:all .15s ease; }
.lc-topics button:hover { border-color:#1e7a4c; color:#14532d; }
.lc-topics button.on { background:#1e7a4c; border-color:#1e7a4c; color:#fff; }
.lc-agree { position:relative; overflow:hidden; display:flex; gap:10px; align-items:flex-start; font-size:12.5px; color:#64748b; line-height:1.5; margin:0 0 14px; cursor:pointer; }
/* the theme hides native checkboxes (position:absolute, full width) for its own styling — that
   made this one 390px wide and pushed the page sideways on phones. Use a plain native checkbox. */
.lc-agree input[type=checkbox] { position:static !important; opacity:1 !important; visibility:visible !important; display:inline-block !important; -webkit-appearance:checkbox !important; appearance:checkbox !important; width:17px !important; height:17px !important; min-width:17px; margin:1px 0 0 !important; padding:0 !important; accent-color:#1e7a4c; flex-shrink:0; cursor:pointer; }
.lc-agree a { color:#1e7a4c; font-weight:700; }
.lc-err { display:flex; align-items:center; gap:7px; color:#b91c1c; background:#fef2f2; border:1px solid #fecaca; border-radius:10px; font-size:13px; font-weight:600; margin:0 0 12px; padding:8px 12px; }
.lc-btn { width:100%; height:54px; border:none; border-radius:14px; background:linear-gradient(135deg,#22895a,#1e7a4c 55%,#14532d); color:#fff; font-size:16px; font-weight:800; cursor:pointer;
  display:inline-flex; align-items:center; justify-content:center; gap:9px; box-shadow:0 12px 24px -14px rgba(20,83,45,.8); transition:transform .15s ease, box-shadow .2s ease, background .2s; }
.lc-btn:hover:not(:disabled) { transform:translateY(-1px); box-shadow:0 16px 28px -14px rgba(20,83,45,.9); }
.lc-btn:disabled { opacity:.75; cursor:wait; }
.lc-spin { width:16px; height:16px; border-radius:50%; border:2px solid rgba(255,255,255,.45); border-top-color:#fff; animation:lcSpin .8s linear infinite; }
.lc-alt { display:grid; grid-template-columns:1fr 1fr; gap:10px; width:100%; }
.lc-wa, .lc-call { display:inline-flex; align-items:center; justify-content:center; gap:7px; height:48px; padding:0 14px; border-radius:13px; font-size:14.5px; font-weight:800; text-decoration:none !important; transition:background .2s, border-color .2s; }
.lc-wa { background:#25d366; color:#fff !important; }
.lc-wa:hover { background:#1fb855; }
.lc-call { border:1.5px solid #cfdcd4; color:#14532d !important; background:#fff; }
.lc-call:hover { border-color:#1e7a4c; background:#f4faf6; }
.lc-btn:focus-visible, .lc-wa:focus-visible, .lc-call:focus-visible, .lc-topics button:focus-visible { outline:2px solid #e3a83a; outline-offset:2px; }
.lc-done { text-align:center; display:flex; flex-direction:column; align-items:center; gap:8px; padding:12px 0; }
.lc-done b { font-size:22px; color:#14532d; }
.lc-done p { margin:0 0 10px; padding:0; color:#475569; font-size:15px; line-height:1.6; max-width:360px; }
.lc-done strong { color:#0b1712; }
.lc-tick { width:64px; height:64px; border-radius:50%; background:#e7f6ec; color:#1e7a4c; display:flex; align-items:center; justify-content:center; font-size:28px; box-shadow:0 0 0 8px #f3faf5; margin-bottom:6px; }
.lc.dark { border-color:#14532d; }

/* full width (home): a band across the page, not a card — content lines up with .container */
.lc.full { --g:20px; border-radius:0; border:0; box-shadow:none; border-top:1px solid #f0dfba; border-bottom:1px solid #e6ece8; grid-template-columns:minmax(0,1fr) minmax(0,1fr); }
.lc.full .lc-copy { padding:56px 48px 52px var(--g); border-right:0; }
.lc.full .lc-side { padding:56px var(--g) 52px 56px; background:linear-gradient(180deg,#fff,#f7fbf8); }
.lc.full .lc-copy > p { max-width:520px; }
.lc.full h2 { font-size:clamp(26px, 2.8vw, 36px); }
@media (min-width:601px) and (max-width:1023px) { .lc.full { --g:40px; } }
@media (min-width:1024px) { .lc.full { --g:max(clamp(40px, 4.5vw, 56px), calc((100% - 1380px) / 2 + 40px)); } }
@media (min-width:1300px) { .lc.full { --g:max(40px, calc((100% - 1380px) / 2 + 40px)); } }

/* iPad / small laptop: copy on top (steps in a row), form below */
@media (max-width:1023px) {
  .lc { grid-template-columns:minmax(0,1fr); border-radius:22px; }
  .lc-copy { padding:32px 32px 26px; border-right:0; border-bottom:1px solid #f0dfba; }
  .lc-copy > p { max-width:none; margin-bottom:20px; }
  .lc-steps { flex-direction:row; gap:12px; margin-bottom:20px; }
  .lc-steps li { flex:1; min-width:0; flex-direction:column; align-items:flex-start; gap:10px; padding:14px; border-radius:16px; background:rgba(255,255,255,.65); border:1px solid #f0dfba; }
  .lc-trust { margin-top:0; }
  .lc-side { padding:28px 32px 30px; }
}
/* phones */
@media (max-width:767px) {
  .lc { border-radius:20px; }
  .lc-copy { padding:24px 18px 20px; }
  .lc-eyebrow { font-size:11px; padding:5px 10px; margin-bottom:12px; }
  .lc h2 { font-size:24px; }
  .lc-copy > p { font-size:14.5px; margin-bottom:16px; }
  .lc-steps { gap:8px; margin-bottom:16px; }
  .lc-steps li { padding:11px 9px; gap:8px; border-radius:14px; }
  .lc-step-ic { width:36px; height:36px; border-radius:11px; font-size:15px; }
  .lc-step-ic em { width:17px; height:17px; font-size:10px; top:-5px; right:-5px; }
  .lc-steps b { font-size:12.5px; }
  .lc-steps small { font-size:11px; }
  .lc-trust { gap:6px 14px; padding-top:14px; }
  .lc-trust span { font-size:12px; }
  .lc-side { padding:22px 18px 22px; }
  .lc-head { margin-bottom:14px; }
  .lc-head b { font-size:17px; }
  .lc-row { grid-template-columns:1fr; gap:12px; }
  .lc-side input:not([type=checkbox]) { font-size:16px; } /* 16px stops iPhone zooming in */
  .lc-q { margin-top:16px; }
  /* one swipeable line of chips so the form stays short */
  .lc-topics { flex-wrap:nowrap; overflow-x:auto; margin:0 -18px 14px; padding:0 18px 2px; scrollbar-width:none; -webkit-overflow-scrolling:touch; }
  .lc-topics::-webkit-scrollbar { display:none; }
  .lc-topics button { flex:none; }
}
@media (max-width:360px) {
  .lc-steps small { display:none; }
}
@media (prefers-reduced-motion: reduce) { .lc-status.on i, .lc-spin { animation:none; } .lc-btn, .lc-topics button { transition:none; } }

@media (max-width:1023px) {
  .lc.full { grid-template-columns:minmax(0,1fr); border-radius:0; }
  .lc.full .lc-copy { padding:40px var(--g) 28px; border-bottom:1px solid #f0dfba; }
  .lc.full .lc-side { padding:28px var(--g) 36px; }
}
@media (max-width:767px) { .lc.full { border-radius:0; } .lc.full .lc-copy { padding:32px var(--g) 22px; } .lc.full .lc-side { padding:24px var(--g) 30px; } }
`;

const AIRY_CSS = `
.lca { position: relative; padding: 84px 0 80px; background: linear-gradient(180deg, #f1f7f3 0%, #fbf7ef 100%); border-top: 1px solid #e3ece5; }
/* desktop: the photo on the left; heading, then the form, on the right */
.lca-in { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); grid-template-areas: "photo copy" "photo form"; gap: 0 64px; align-items: start; }
.lca-copy { grid-area: copy; margin-bottom: 30px; }
.lca-side { grid-area: form; }
.lca-photo { grid-area: photo; position: relative; margin: 0; align-self: stretch; min-height: 420px; border-radius: 28px; overflow: hidden; background: #e7efe9;
  box-shadow: 0 30px 60px -36px rgba(20,60,40,.55); }
.lca-photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 40% 35%; display: block; }
.lca-photo::after { content: ""; position: absolute; inset: auto 0 0; height: 40%; background: linear-gradient(180deg, rgba(11,23,18,0) 0%, rgba(11,23,18,.45) 100%); pointer-events: none; }
.lca-badge { position: absolute; left: 18px; bottom: 18px; z-index: 1; display: inline-flex; align-items: center; gap: 10px; padding: 10px 16px 10px 10px; border-radius: 999px; background: #fff;
  color: #3f5249; font-size: 14px; line-height: 1.2; box-shadow: 0 12px 28px -14px rgba(0,0,0,.45); }
.lca-badge i { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; background: #e7f6ec; color: #1e7a4c; font-size: 15px; }
.lca-badge b { color: #14532d; }
.lca-eb { display: inline-flex; align-items: center; gap: 10px; margin: 0 0 16px; padding: 0; font-size: 12px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; color: #8a5a0b; }
.lca-eb::before { content: ""; width: 26px; height: 2px; background: #e3a83a; }
.lca h2 { margin: 0 0 16px; font-size: clamp(34px, 3.4vw, 50px); font-weight: 800; line-height: 1.06; letter-spacing: -.03em; color: #0b1712; }
.lca h2 .lca-t1 { color: #0b1712; }
.lca-sub { margin: 0 0 18px; padding: 0; max-width: 48ch; font-size: 17px; line-height: 1.6; color: #3f5249; }
.lca-trust { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px 20px; }
.lca-trust li { margin: 0; padding: 0; font-size: 13.5px; font-weight: 700; color: #3f5249; }
.lca-trust li::before { content: "✓"; margin-right: 6px; color: #1e7a4c; font-weight: 900; }

.lca-form { display: grid; gap: 22px; margin: 0; }
.lca-status { justify-self: start; display: inline-flex; align-items: center; gap: 7px; padding: 5px 11px; border-radius: 999px; background: #eef1ef; color: #5b6660; font-size: 12.5px; font-weight: 700; }
.lca-status i { width: 8px; height: 8px; border-radius: 50%; background: #a3aca7; }
.lca-status.on { background: #e7f6ec; color: #14532d; }
.lca-status.on i { background: #22c55e; animation: lcPulse 1.8s infinite; }
.lca-field { display: grid; gap: 2px; min-width: 0; }
.lca-field > label { margin: 0; font-size: 12px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: #5b6b63; }
/* underline-only fields; the theme styles every input, so the reset is explicit */
.lca-field input:not([type=checkbox]) { height: 52px !important; width: 100%; margin: 0 !important; padding: 0 2px !important; border: 0 !important; border-bottom: 2px solid #cbd8d0 !important; border-radius: 0 !important;
  background: transparent !important; box-shadow: none !important; outline: none; font-size: 21px !important; font-weight: 600; color: #0b1712; transition: border-color .2s ease; }
.lca-field input::placeholder { color: #a8b5ad; font-weight: 500; }
.lca-field input:not([type=checkbox]):focus { border-bottom-color: #1e7a4c !important; }
.lca-phone .pf .pf-shown { width: 86px; border-right: 0; justify-content: flex-start; padding-left: 2px; font-size: 17px; color: #14532d; }
.lca-phone .pf select.pf-code { width: 86px !important; }
.lca-phone .pf input.pf-num { padding-left: 92px !important; }
.lca-agree { position: relative; display: flex; gap: 12px; align-items: flex-start; margin: 0; padding: 14px 16px; border-radius: 16px; background: rgba(255,255,255,.7); border: 1.5px solid #dfe8e2; cursor: pointer;
  font-size: 13px; line-height: 1.55; color: #475569; transition: border-color .2s ease, background .2s ease; }
.lca-agree:has(input:checked) { border-color: #1e7a4c; background: #f3faf5; }
.lca-agree input[type=checkbox] { position: static !important; opacity: 1 !important; visibility: visible !important; display: inline-block !important; -webkit-appearance: checkbox !important; appearance: checkbox !important;
  width: 20px !important; height: 20px !important; min-width: 20px; margin: 1px 0 0 !important; padding: 0 !important; accent-color: #1e7a4c; flex-shrink: 0; cursor: pointer; }
.lca-agree a { color: #1e7a4c; font-weight: 700; }
.lca-err { display: flex; align-items: center; gap: 7px; margin: -8px 0 0; padding: 8px 12px; border-radius: 10px; background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; font-size: 13px; font-weight: 600; }
.lca-btn { height: 58px; border: 0; border-radius: 16px; background: #14532d; color: #fff; font-size: 16.5px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 10px;
  box-shadow: 0 16px 30px -18px rgba(20,83,45,.9); transition: transform .15s ease, background .2s ease; }
.lca-btn:hover:not(:disabled) { background: #0f3d24; transform: translateY(-1px); }
.lca-btn:hover:not(:disabled) i { transform: translateX(4px); }
.lca-btn i { transition: transform .2s ease; }
.lca-btn:active:not(:disabled) { transform: scale(.98); }
.lca-btn:disabled { opacity: .75; cursor: wait; }
.lca-btn:focus-visible, .lca-wa:focus-visible, .lca-call:focus-visible { outline: 2px solid #e3a83a; outline-offset: 2px; }
.lca-or { margin: -6px 0 0; padding: 0; font-size: 13px; color: #64748b; text-align: center; }
.lca-or a { color: #1e7a4c; font-weight: 800; }
.lca-done { display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; padding: 20px 0; animation: lcaPop .45s cubic-bezier(.2,.7,.2,1) both; }
@keyframes lcaPop { from { opacity: 0; transform: scale(.96); } to { opacity: 1; transform: none; } }
.lca-tick { width: 68px; height: 68px; border-radius: 50%; background: #e7f6ec; color: #1e7a4c; display: grid; place-items: center; font-size: 30px; box-shadow: 0 0 0 8px #f3faf5; margin-bottom: 6px; }
.lca-done b { font-size: 24px; color: #14532d; }
.lca-done p { margin: 0 0 10px; padding: 0; max-width: 380px; color: #475569; font-size: 15px; line-height: 1.6; }
.lca-alt { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; width: 100%; max-width: 380px; }
.lca-wa, .lca-call { display: inline-flex; align-items: center; justify-content: center; gap: 7px; height: 48px; border-radius: 13px; font-size: 14.5px; font-weight: 800; text-decoration: none !important; }
.lca-wa { background: #25d366; color: #fff !important; } .lca-call { border: 1.5px solid #cfdcd4; color: #14532d !important; background: #fff; }
.lca h2 span.lca-t2 { color: #1e7a4c; }
/* iPad portrait: heading on one line across the top, form below (iPad landscape = desktop left / right) */
@media (min-width: 576px) and (max-width: 1023px) {
  .lca { padding: 60px 0 56px; }
  /* photo beside the heading, the form across the full width below */
  .lca-in { grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr); grid-template-areas: "photo copy" "form form"; gap: 30px 32px; align-items: center; }
  .lca-copy { margin-bottom: 0; }
  .lca-photo { align-self: stretch; min-height: 300px; border-radius: 24px; }
  .lca-badge { left: 12px; bottom: 12px; padding: 8px 14px 8px 8px; font-size: 13px; white-space: nowrap; }
  .lca-badge i { width: 30px; height: 30px; font-size: 13px; }
  .lca h2 { font-size: clamp(32px, 4.6vw, 44px); margin-bottom: 12px; }
  .lca-sub { font-size: 16px; }
  .lca-trust { gap: 6px 16px; }
}
/* iPad landscape / small laptops: desktop left-right, a little tighter */
@media (min-width: 1024px) and (max-width: 1199px) {
  .lca-in { gap: 0 40px; }
  .lca h2 { font-size: clamp(34px, 3.8vw, 44px); }
}
@media (max-width: 575px) {
  .lca { padding: 44px 0 40px; }
  /* photo across the top, then the heading, then the form */
  .lca-in { grid-template-columns: minmax(0, 1fr); grid-template-areas: "photo" "copy" "form"; gap: 0; }
  .lca-photo { min-height: 0; aspect-ratio: 4 / 3; margin-bottom: 24px; border-radius: 22px; }
  .lca-photo img { object-position: 42% 38%; }
  .lca-badge { left: 12px; bottom: 12px; padding: 8px 14px 8px 8px; font-size: 13px; }
  .lca-badge i { width: 30px; height: 30px; font-size: 13px; }
  .lca-copy { margin-bottom: 24px; }
  /* phone: "Not sure where to start?" on line one, "Talk to us." on line two */
  .lca h2 { font-size: min(34px, calc((100vw - 34px) / 12.4)); }
  .lca h2 .lca-t1 { white-space: nowrap; }
  .lca-trust { flex-wrap: nowrap; gap: 0 10px; }
  .lca-trust li { font-size: min(13px, calc((100vw - 32px) / 28.5)); white-space: nowrap; }
  .lca-trust li::before { margin-right: 4px; }
  .lca-long { display: none; }
  .lca-sub { font-size: 15.5px; }
  .lca-form { gap: 18px; }
  .lca-field input:not([type=checkbox]) { font-size: 19px !important; }
}
@media (prefers-reduced-motion: reduce) { .lca-btn, .lca-btn i, .lca-agree { transition: none; } .lca-done, .lca-status.on i { animation: none; } }
`;
