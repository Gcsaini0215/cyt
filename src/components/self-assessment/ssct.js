import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { SSCT_ATTITUDES, SSCT_AREAS, SSCT_SCALE, SSCT_HI_ORDER, SSCT_MIN_ANSWERED, ssctCalc, ssctRiskItems } from "./tests";

/* Sacks Sentence Completion Test (SSCT), as its manual describes it:
   - SsctForm: the client finishes 60 sentences in their own words (English or Hindi), first thing that comes
     to mind, skipping any they can't do and coming back later. Progress stays on this device.
   - SsctRating: the psychologist reads the four responses of each of the 15 attitudes together, writes an
     interpretative summary and rates the degree of disturbance 2 / 1 / 0 / X, then the general summary.
   - SsctResult / SsctAttitudes: the report — per area and per attitude, from those ratings (ssctCalc). */

const stem = (test, lang, i) => (lang === "hi" ? test.questionsHi[i] : test.questions[i]);
const RATING_TONE = { 2: "sev", 1: "mild", 0: "none", X: "unk" };
export const GENERAL_FIELDS = [
  ["interrelations", "Interrelationships among the attitudes", "How the attitudes connect — e.g. close tie to mother and an inadequate father figure behind timidity toward women."],
  ["mode", "Mode of response", "Does the person respond mainly to impulses from within, or to stimuli from the environment?"],
  ["emotional", "Emotional adjustment", "Are emotional reactions impulsive, or well controlled under stress?"],
  ["maturity", "Maturity", "Mature consideration of responsibilities and others' needs, or immature and egocentric?"],
  ["reality", "Reality level", "Is the thinking realistic, or autistic and fantastic?"],
  ["conflicts", "Manner in which conflicts are expressed", "e.g. need for recognition, withdrawal, hostility, somatic complaints."],
];

// ── client: finish the 60 sentences ──────────────────────────────────────────────────────────────
export function SsctForm({ test, storeKey, therapist, onSubmit, onBack }) {
  const [lang, setLang] = useState("");
  const [texts, setTexts] = useState(() => Array(60).fill(""));
  const [started, setStarted] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(null); // { risk: [] }
  const refs = useRef({});
  const key = `ssct:${storeKey || "draft"}`;

  // progress stays on this device until it's sent
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(key) || "null");
      if (s && Array.isArray(s.texts) && s.texts.length === 60) { setTexts(s.texts); if (s.lang) setLang(s.lang); if (s.started) setStarted(s.started); }
    } catch (e) { /* nothing saved */ }
  }, [key]);
  useEffect(() => {
    if (!lang) return;
    try { localStorage.setItem(key, JSON.stringify({ texts, lang, started })); } catch (e) { /* storage full or off */ }
  }, [texts, lang, started, key]);

  const order = lang === "hi" ? SSCT_HI_ORDER.map((n) => n - 1) : texts.map((_, i) => i);
  const filled = texts.filter((t) => t.trim()).length;
  const left = 60 - filled;

  const begin = (l) => { setLang(l); if (!started) setStarted(new Date().toISOString()); window.scrollTo({ top: 0 }); };
  const set = (i, v) => setTexts((a) => { const b = a.slice(); b[i] = v.slice(0, 400); return b; });
  const nextEmpty = () => {
    const i = order.find((k) => !texts[k].trim());
    if (i == null) return;
    const el = refs.current[i];
    if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => el.focus({ preventScroll: true }), 350); }
  };
  const onKey = (e, pos) => {
    if (e.key !== "Enter" || e.shiftKey) return;
    e.preventDefault();
    const nxt = order[pos + 1];
    if (nxt != null && refs.current[nxt]) refs.current[nxt].focus();
  };

  const send = async () => {
    setErr("");
    if (filled < SSCT_MIN_ANSWERED) { setErr(`Please finish at least ${SSCT_MIN_ANSWERED} sentences — ${filled} done so far.`); nextEmpty(); return; }
    if (left > 0 && !window.confirm(`${left} sentence${left > 1 ? "s are" : " is"} still empty. Your psychologist will see ${left > 1 ? "them" : "it"} as "no response". Submit anyway?`)) { nextEmpty(); return; }
    setBusy(true);
    const ok = await onSubmit({ texts: texts.map((t) => t.trim()), lang, startedAt: started, finishedAt: new Date().toISOString() });
    setBusy(false);
    if (!ok) { setErr("Couldn't submit — please check your connection and try again. Your sentences are saved on this device."); return; }
    try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
    setDone({ risk: ssctRiskItems(texts) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (done) {
    return (
      <section className="ssf">
        <style dangerouslySetInnerHTML={{ __html: SSF_CSS }} />
        <div className="ssf-card">
          <span className="ssf-kick">{test.full}</span>
          <h2>Submitted ✓</h2>
          <p>Thank you. Your sentences have gone to {therapist || "your psychologist"}, who will read them and go through them with you in your session. Your report will appear in My check-ins after that.</p>
          {done.risk.length > 0 && (
            <div className="ssf-alert" role="alert">
              <b>You don&apos;t have to handle this alone</b>
              <span>If you are having thoughts of harming yourself, please talk to someone now — call Tele-MANAS on <a href="tel:14416">14416</a> or <a href="tel:18008914416">1800-89-14416</a> (free, 24×7), or go to your nearest hospital.</span>
            </div>
          )}
          <Link href="/client/check-ins" className="ssf-btn">Go to My check-ins</Link>
        </div>
      </section>
    );
  }

  if (!lang) {
    return (
      <section className="ssf">
        <style dangerouslySetInnerHTML={{ __html: SSF_CSS }} />
        <div className="ssf-card">
          <span className="ssf-kick">{test.short} · {test.time}</span>
          <h2>{test.full}</h2>
          <p>{test.intro}</p>
          <p className="ssf-hi" lang="hi">{test.introHi}</p>
          <ul className="ssf-tips">
            <li>There are no right or wrong answers — one word or a few words are both fine.</li>
            <li>Don&apos;t stop to think of a &quot;sensible&quot; answer; write what comes first.</li>
            <li>Your sentences are saved on this device as you type, so you can finish later.</li>
            <li>Only {therapist || "your psychologist"} reads them.</li>
          </ul>
          <b className="ssf-pick">Choose the language you&apos;d like to write in</b>
          <div className="ssf-langs">
            <button type="button" onClick={() => begin("en")}><b>English</b><span>Start in English</span></button>
            <button type="button" onClick={() => begin("hi")} lang="hi"><b>हिंदी</b><span>हिंदी में शुरू करें</span></button>
          </div>
          {onBack && <button type="button" className="ssf-back" onClick={onBack}>← Back</button>}
        </div>
      </section>
    );
  }

  return (
    <section className="ssf" lang={lang === "hi" ? "hi" : "en"}>
      <style dangerouslySetInnerHTML={{ __html: SSF_CSS }} />
      <div className="ssf-top">
        <div className="ssf-prog"><i style={{ width: `${(filled / 60) * 100}%` }} /></div>
        <div className="ssf-top-row">
          <b>{filled} / 60 done</b>
          {left > 0 && <button type="button" onClick={nextEmpty}>Next empty ↓</button>}
          <button type="button" className="ssf-lang" onClick={() => setLang(lang === "hi" ? "en" : "hi")}>{lang === "hi" ? "English" : "हिंदी"}</button>
        </div>
      </div>
      <p className="ssf-ins">{lang === "hi" ? test.introHi : test.intro}</p>
      <ol className="ssf-list">
        {order.map((i, pos) => (
          <li key={i} className={texts[i].trim() ? "ok" : ""}>
            <label htmlFor={`ss-${i}`}><span className="ssf-n">{pos + 1}.</span> {stem(test, lang, i)} …</label>
            <textarea id={`ss-${i}`} ref={(el) => { refs.current[i] = el; }} rows={1} value={texts[i]} maxLength={400}
              onChange={(e) => set(i, e.target.value)} onKeyDown={(e) => onKey(e, pos)} placeholder={lang === "hi" ? "वाक्य पूरा करें" : "Finish the sentence"} />
          </li>
        ))}
      </ol>
      <div className="ssf-end">
        {err && <p className="ssf-err" role="alert">{err}</p>}
        <button type="button" className="ssf-btn" onClick={send} disabled={busy}>{busy ? "Submitting…" : `Submit to ${therapist || "your psychologist"}`}</button>
        <span>{left > 0 ? `${left} still empty — you can come back to them first.` : "All 60 done."}</span>
      </div>
    </section>
  );
}

// ── psychologist: rate each attitude, then the general summary ──────────────────────────────────────
export function SsctRating({ test, texts, lang, value, onChange }) {
  const v = value || {};
  const ratings = v.ratings || {}, summaries = v.summaries || {}, general = v.general || {};
  const calc = useMemo(() => ssctCalc(ratings), [ratings]);
  const put = (part, k, x) => onChange({ ...v, [part]: { ...(v[part] || {}), [k]: x } });
  const missing = SSCT_ATTITUDES.filter((a) => ratings[a.key] == null || ratings[a.key] === "").length;

  return (
    <div className="ssr">
      <style dangerouslySetInnerHTML={{ __html: SSR_CSS }} />
      <p className="ssr-how">Read the four responses of each attitude together, write a short interpretative summary and rate the degree of disturbance — the manual&apos;s scale: <b>2</b> severely disturbed (appears to need therapeutic aid), <b>1</b> mildly disturbed (conflicts, but can handle them without aid), <b>0</b> no significant disturbance, <b>X</b> unknown / insufficient evidence.</p>
      {SSCT_AREAS.map((ar) => (
        <div key={ar.key} className="ssr-area">
          <h3>{ar.label}</h3>
          {SSCT_ATTITUDES.filter((a) => a.area === ar.key).map((a) => (
            <div key={a.key} className={`ssr-att ${ratings[a.key] != null && ratings[a.key] !== "" ? `t-${RATING_TONE[ratings[a.key]]}` : ""}`}>
              <div className="ssr-att-h"><b>{a.n}. {a.label}</b><span>Items {a.items.join(", ")}</span></div>
              <ol className="ssr-items">
                {a.items.map((n) => (
                  <li key={n}><span className="ssr-n">{n}.</span> {stem(test, lang, n - 1)} <em>{texts?.[n - 1] ? texts[n - 1] : "(no response)"}</em>
                    {lang === "hi" && <small>{test.questions[n - 1]}</small>}
                  </li>
                ))}
              </ol>
              <div className="ssr-rate" role="radiogroup" aria-label={`Rating for ${a.label}`}>
                {SSCT_SCALE.map((s) => (
                  <button key={s.value} type="button" role="radio" aria-checked={ratings[a.key] === s.value} title={s.text}
                    className={`r-${RATING_TONE[s.value]}${ratings[a.key] === s.value ? " on" : ""}`} onClick={() => put("ratings", a.key, s.value)}>
                    <b>{s.value}</b><span>{s.label}</span>
                  </button>
                ))}
              </div>
              <textarea rows={2} maxLength={600} value={summaries[a.key] || ""} onChange={(e) => put("summaries", a.key, e.target.value)}
                placeholder="Interpretative summary — e.g. Sees mother's faults but accepts them and tolerates their differences." />
            </div>
          ))}
        </div>
      ))}
      <div className="ssr-area">
        <h3>General summary</h3>
        <div className="ssr-auto">
          <b>1. Principal areas of conflict and disturbance</b>
          <span>{missing ? `Rate all 15 attitudes to see this (${missing} left).` : calc.severe.length ? calc.severe.join(", ") : "None rated 2."}{!missing && calc.mild.length ? ` · Mild: ${calc.mild.join(", ")}` : ""}</span>
        </div>
        {GENERAL_FIELDS.map(([k, label, hint], idx) => (
          <label key={k} className="ssr-gen">{idx === 0 ? "2. " : idx === 1 ? "3. Personality structure — (a) " : `(${"abcde"[idx - 1]}) `}{label}
            <textarea rows={2} maxLength={1000} value={general[k] || ""} onChange={(e) => put("general", k, e.target.value)} placeholder={hint} />
          </label>
        ))}
      </div>
    </div>
  );
}

// ── report: the result from the ratings ──────────────────────────────────────────────────────────────
export function SsctResult({ ssct, risk = [] }) {
  const calc = ssctCalc(ssct?.ratings || {});
  if (!calc.complete) {
    return <div className="ssx"><style dangerouslySetInnerHTML={{ __html: SSX_CSS }} /><p className="ssx-wait">Waiting for the psychologist&apos;s rating of the 15 attitudes.</p>
      {risk.length > 0 && <p className="ssx-flag">Possible self-harm content in item{risk.length > 1 ? "s" : ""} {risk.join(", ")} — a suicide risk assessment is indicated.</p>}</div>;
  }
  return (
    <div className="ssx">
      <style dangerouslySetInnerHTML={{ __html: SSX_CSS }} />
      <table className="ssx-tab">
        <thead><tr><th>Area</th><th className="num">Severe (2)</th><th className="num">Mild (1)</th><th className="num">None (0)</th><th className="num">Unknown (X)</th><th className="num">Disturbance points</th></tr></thead>
        <tbody>
          {calc.areas.map((a) => (
            <tr key={a.key} className={a.severe ? "out" : ""}>
              <td className="t">{a.label} <small>({a.attitudes} attitudes)</small></td>
              <td className="num">{a.severe}</td><td className="num">{a.mild}</td><td className="num">{a.none}</td><td className="num">{a.unknown}</td>
              <td className="num v">{a.max ? `${a.points} / ${a.max}` : "—"}</td>
            </tr>
          ))}
          <tr className="tot"><td className="t">All 15 attitudes</td><td className="num">{calc.counts.severe}</td><td className="num">{calc.counts.mild}</td><td className="num">{calc.counts.none}</td><td className="num">{calc.counts.unknown}</td><td className="num v">{calc.max ? `${calc.points} / ${calc.max}` : "—"}</td></tr>
        </tbody>
      </table>
      <p className="ssx-small">Disturbance points add the ratings (2 + 1) out of 2 for each rated attitude; X is left out. The manual rates areas rather than adding them up, so read these with the attitudes below.</p>
      <div className="ssx-key">
        <div className="sev"><small>Principal areas of conflict (rated 2)</small><b>{calc.severe.length ? calc.severe.join(" · ") : "None"}</b></div>
        <div className="mild"><small>Mild disturbance (rated 1)</small><b>{calc.mild.length ? calc.mild.join(" · ") : "None"}</b></div>
      </div>
      {risk.length > 0 && <p className="ssx-flag">Possible self-harm content in item{risk.length > 1 ? "s" : ""} {risk.join(", ")} — a suicide risk assessment is indicated.</p>}
    </div>
  );
}

export function SsctAttitudes({ test, texts, lang, ssct }) {
  const r = ssct?.ratings || {}, s = ssct?.summaries || {}, g = ssct?.general || {};
  const calc = ssctCalc(r);
  const label = (v) => SSCT_SCALE.find((x) => x.value === v)?.label || "Not rated";
  return (
    <div className="ssx">
      <style dangerouslySetInnerHTML={{ __html: SSX_CSS }} />
      {SSCT_AREAS.map((ar) => (
        <div key={ar.key} className="ssx-area">
          <h3>{ar.label}</h3>
          {SSCT_ATTITUDES.filter((a) => a.area === ar.key).map((a) => (
            <div key={a.key} className="ssx-att">
              <div className="ssx-att-h"><b>{a.n}. {a.label}</b><span className={`ssx-r t-${RATING_TONE[r[a.key]] || "unk"}`}>Rating: {r[a.key] ?? "—"} · {label(r[a.key])}</span></div>
              <ol>
                {a.items.map((n) => <li key={n}><span>{n}.</span> {stem(test, lang, n - 1)} <em>{texts?.[n - 1] || "(no response)"}</em></li>)}
              </ol>
              {s[a.key] && <p className="ssx-sum"><b>Interpretative summary:</b> {s[a.key]}</p>}
            </div>
          ))}
        </div>
      ))}
      {(calc.complete || Object.values(g).some(Boolean)) && (
        <div className="ssx-area ssx-gen">
          <h3>General summary</h3>
          <dl>
            <div><dt>1. Principal areas of conflict and disturbance</dt><dd>{calc.severe.length ? calc.severe.join(", ") : "None rated 2"}{calc.mild.length ? `; mild: ${calc.mild.join(", ")}` : ""}</dd></div>
            {GENERAL_FIELDS.map(([k, l], idx) => g[k] ? <div key={k}><dt>{idx === 0 ? "2. " : idx === 1 ? "3. Personality structure — (a) " : `(${"abcde"[idx - 1]}) `}{l}</dt><dd>{g[k]}</dd></div> : null)}
          </dl>
        </div>
      )}
    </div>
  );
}

const SSF_CSS = `
.ssf { max-width: 760px; padding-bottom: 30px; }
.ssf-card { background: #fff; border: 1px solid #e4ece7; border-radius: 20px; padding: 22px; display: flex; flex-direction: column; gap: 10px; }
.ssf-kick { font-size: 12px; font-weight: 800; letter-spacing: .4px; color: #7c3aed; text-transform: uppercase; }
.ssf-card h2 { margin: 0; font-size: 22px; font-weight: 800; color: #0b1712; font-family: inherit; }
.ssf-card p { margin: 0; font-size: 14.5px; line-height: 1.6; color: #334155; }
.ssf-hi { color: #4b5a52 !important; }
.ssf-tips { margin: 4px 0 0; padding-left: 18px; font-size: 13.5px; color: #475569; line-height: 1.6; }
.ssf-pick { margin-top: 6px; font-size: 14px; color: #0b1712; }
.ssf-langs { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.ssf-langs button { text-align: left; border: 1.5px solid #dfe7e2; background: #fbfdfc; border-radius: 14px; padding: 14px; cursor: pointer; font-family: inherit; display: flex; flex-direction: column; gap: 2px; }
.ssf-langs button:hover { border-color: #14532d; background: #f3faf5; }
.ssf-langs b { font-size: 18px; color: #14532d; } .ssf-langs span { font-size: 12.5px; color: #64748b; }
.ssf-back { align-self: flex-start; border: 0; background: none; color: #14532d; font-weight: 800; cursor: pointer; padding: 4px 0; font-family: inherit; }
.ssf-top { position: sticky; top: 64px; z-index: 5; background: rgba(246,248,247,.96); backdrop-filter: blur(6px); padding: 10px 0 8px; margin-bottom: 6px; }
.ssf-prog { height: 6px; border-radius: 6px; background: #e3eae6; overflow: hidden; } .ssf-prog i { display: block; height: 100%; background: linear-gradient(90deg, #1c9c43, #14532d); border-radius: 6px; transition: width .3s; }
.ssf-top-row { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
.ssf-top-row b { font-size: 13.5px; color: #0b1712; margin-right: auto; }
.ssf-top-row button { height: 32px; padding: 0 12px; border-radius: 999px; border: 1px solid #cfe3d6; background: #fff; color: #14532d; font-weight: 800; font-size: 12.5px; cursor: pointer; font-family: inherit; }
.ssf-ins { margin: 0 0 10px; font-size: 13.5px; color: #4b5a52; line-height: 1.55; }
.ssf-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.ssf-list li { background: #fff; border: 1px solid #e4ece7; border-radius: 14px; padding: 10px 12px; transition: border-color .2s; }
.ssf-list li.ok { border-color: #bfe0cb; }
.ssf-list label { display: block; font-size: 14.5px; font-weight: 700; color: #0b1712; margin-bottom: 6px; line-height: 1.45; }
.ssf-n { color: #64748b; font-weight: 800; }
.ssf-list textarea { width: 100%; min-height: 42px; resize: vertical; border: 1.5px solid #e3eae6; border-radius: 10px; padding: 9px 11px; font: inherit; font-size: 15px; color: #0b1712; background: #fbfdfc; field-sizing: content; }
.ssf-list textarea:focus { outline: none; border-color: #1c9c43; background: #fff; }
.ssf-end { margin-top: 14px; display: flex; flex-direction: column; gap: 8px; align-items: flex-start; }
.ssf-end span { font-size: 12.5px; color: #64748b; }
.ssf-btn { display: inline-flex; align-items: center; justify-content: center; height: 48px; padding: 0 22px; border-radius: 12px; border: 0; background: #14532d; color: #fff !important; font-weight: 800; font-size: 15px; cursor: pointer; font-family: inherit; text-decoration: none !important; }
.ssf-btn:disabled { opacity: .6; }
.ssf-err { margin: 0; font-size: 13.5px; color: #b91c1c; font-weight: 700; }
.ssf-alert { background: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 4px; font-size: 13.5px; color: #7f1d1d; }
.ssf-alert a { color: #b91c1c !important; font-weight: 800; }
@media (max-width: 560px) { .ssf-card { padding: 16px; border-radius: 16px; } .ssf-langs { grid-template-columns: 1fr; } .ssf-top { top: 56px; } .ssf-btn { width: 100%; } }
`;

const SSR_CSS = `
.ssr .ssr-how { margin: 0 0 12px; font-size: 13px; color: #475569; line-height: 1.6; background: #f5f3ff; border: 1px solid #e4dcfb; border-radius: 12px; padding: 10px 12px; }
.ssr-area { margin-bottom: 16px; }
.ssr-area h3 { margin: 0 0 8px; font-size: 15px; font-weight: 800; color: #14532d; text-transform: uppercase; letter-spacing: .4px; font-family: inherit; }
.ssr-att { border: 1px solid #e3eae6; border-left: 4px solid #cbd5d0; border-radius: 12px; padding: 12px; margin-bottom: 10px; background: #fff; }
.ssr-att.t-sev { border-left-color: #dc2626; } .ssr-att.t-mild { border-left-color: #eab308; } .ssr-att.t-none { border-left-color: #16a34a; } .ssr-att.t-unk { border-left-color: #94a3b8; }
.ssr-att-h { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; } .ssr-att-h b { font-size: 14.5px; color: #0b1712; } .ssr-att-h span { font-size: 12px; color: #64748b; }
.ssr-items { list-style: none; margin: 8px 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.ssr .ssr-items li { font-size: 13.5px; color: #334155; line-height: 1.5; }
.ssr-items em { font-style: normal; font-weight: 700; color: #6d28d9; } .ssr-items small { display: block; font-size: 11.5px; color: #94a3b8; }
.ssr-n { color: #94a3b8; font-weight: 800; }
.ssr-rate { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; margin: 6px 0 8px; }
.ssr-rate button { border: 1.5px solid #e3eae6; background: #fff; border-radius: 10px; padding: 6px 4px; cursor: pointer; font-family: inherit; display: flex; flex-direction: column; align-items: center; gap: 1px; }
.ssr-rate b { font-size: 16px; color: #0b1712; } .ssr-rate span { font-size: 11px; color: #64748b; text-align: center; line-height: 1.2; }
.ssr-rate .r-sev.on { border-color: #dc2626; background: #fef2f2; } .ssr-rate .r-mild.on { border-color: #ca8a04; background: #fefce8; }
.ssr-rate .r-none.on { border-color: #16a34a; background: #f0fdf4; } .ssr-rate .r-unk.on { border-color: #64748b; background: #f1f5f9; }
.ssr-att textarea, .ssr-gen textarea { width: 100%; border: 1.5px solid #e3eae6; border-radius: 10px; padding: 8px 10px; font: inherit; font-size: 13.5px; resize: vertical; }
.ssr-auto { background: #f3faf5; border: 1px solid #d9eadf; border-radius: 10px; padding: 10px; display: flex; flex-direction: column; gap: 2px; margin-bottom: 8px; font-size: 13.5px; }
.ssr-gen { display: block; font-size: 13px; font-weight: 800; color: #173c2a; margin-bottom: 8px; } .ssr-gen textarea { margin-top: 4px; font-weight: 400; }
@media (max-width: 560px) { .ssr-rate span { font-size: 10px; } }
`;

const SSX_CSS = `
.ssx .ssx-wait { margin: 0; font-size: 14px; color: #475569; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 10px; padding: 12px; }
.ssx-tab { width: 100%; border-collapse: collapse; font-size: 13px; }
.ssx-tab th { text-align: left; font-size: 11.5px; color: #475569; background: #f1f5f4; padding: 7px 8px; border-bottom: 1px solid #dfe7e2; }
.ssx-tab td { padding: 7px 8px; border-bottom: 1px solid #eef2f0; } .ssx-tab .num { text-align: center; } .ssx-tab .v { font-weight: 800; }
.ssx-tab td small { color: #64748b; } .ssx-tab tr.out td.t { color: #b91c1c; font-weight: 700; } .ssx-tab tr.tot td { font-weight: 800; background: #fafcfb; }
.ssx .ssx-small { margin: 6px 0 0; font-size: 11.5px; color: #64748b; }
.ssx-key { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px; }
.ssx-key > div { border-radius: 10px; padding: 9px 11px; display: flex; flex-direction: column; gap: 2px; }
.ssx-key .sev { background: #fef2f2; border: 1px solid #fecaca; } .ssx-key .mild { background: #fefce8; border: 1px solid #fde68a; }
.ssx-key small { font-size: 11px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: .3px; } .ssx-key b { font-size: 13px; color: #0b1712; }
.ssx .ssx-flag { margin: 10px 0 0; font-size: 13px; font-weight: 800; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 8px 10px; }
.ssx-area { margin-bottom: 12px; } .ssx-area h3 { break-after: avoid; page-break-after: avoid; margin: 0 0 6px; font-size: 13px; font-weight: 800; color: #14532d; text-transform: uppercase; letter-spacing: .4px; font-family: inherit; }
.ssx-att { border: 1px solid #e8eeea; border-radius: 10px; padding: 9px 11px; margin-bottom: 8px; break-inside: avoid; }
.ssx-att-h { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; } .ssx-att-h b { font-size: 13.5px; color: #0b1712; }
.ssx-r { font-size: 12px; font-weight: 800; border-radius: 999px; padding: 2px 9px; }
.ssx-r.t-sev { background: #fee2e2; color: #991b1b; } .ssx-r.t-mild { background: #fef9c3; color: #854d0e; } .ssx-r.t-none { background: #dcfce7; color: #166534; } .ssx-r.t-unk { background: #f1f5f9; color: #475569; }
.ssx .ssx-att ol { list-style: none; margin: 6px 0 0; padding: 0; font-size: 12.5px; color: #334155; line-height: 1.5; }
.ssx-att ol span { color: #94a3b8; font-weight: 800; } .ssx-att em { font-style: italic; font-weight: 700; color: #0b1712; }
.ssx .ssx-sum { margin: 6px 0 0; font-size: 12.5px; color: #334155; }
.ssx-gen dl { margin: 0; } .ssx-gen dt { font-size: 12.5px; font-weight: 800; color: #173c2a; margin-top: 6px; } .ssx-gen dd { margin: 2px 0 0; font-size: 13px; color: #334155; }
@media (max-width: 560px) { .ssx-key { grid-template-columns: 1fr; } .ssx-tab { font-size: 12px; } .ssx-tab th, .ssx-tab td { padding: 6px 4px; } }
`;
