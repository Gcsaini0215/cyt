import React from "react";
import Link from "next/link";
import { seasonFor } from "../../utils/seasonal";

/* A short, relatable note for this time of year (utils/seasonal.js).
   - Picked in the browser (IST month), so a cached page never shows last season's note.
   - ✕ hides it for the rest of that season on this device.
   variant: "card" (home page) | "slim" (directory, above the results) */
export default function SeasonalNote({ variant = "card" }) {
  const [season, setSeason] = React.useState(null);

  React.useEffect(() => {
    const s = seasonFor();
    try { if (localStorage.getItem(`cyt_season_hide_${s.key}`) === String(new Date().getFullYear())) return; } catch { /* storage blocked */ }
    setSeason(s);
  }, []);

  if (!season) return null;
  const hide = () => {
    try { localStorage.setItem(`cyt_season_hide_${season.key}`, String(new Date().getFullYear())); } catch { /* ignore */ }
    setSeason(null);
  };

  return (
    <aside className={`csn csn-${variant}${season.crisis ? " crisis" : ""}`} aria-label={season.eyebrow}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <span className="csn-ic"><i className={season.icon} aria-hidden="true" /></span>
      <div className="csn-body">
        <span className="csn-eye">{season.eyebrow}</span>
        <b className="csn-title">{season.title}</b>
        {variant === "card" && <p className="csn-text">{season.text}</p>}
        <div className="csn-acts">
          <Link href={season.href} className="csn-cta">{season.cta} <i className="feather-arrow-right" aria-hidden="true" /></Link>
          {season.crisis && <a href={`tel:${season.crisis.tel}`} className="csn-crisis"><i className="feather-phone" aria-hidden="true" /> {season.crisis.label}</a>}
        </div>
      </div>
      <button type="button" className="csn-x" onClick={hide} aria-label="Hide this note"><i className="feather-x" aria-hidden="true" /></button>
    </aside>
  );
}

const CSS = `
.csn { position: relative; display: flex; align-items: flex-start; gap: 14px; border-radius: 18px; background: linear-gradient(135deg, #fffaf0 0%, #f6faf7 100%); border: 1px solid #f0dfba; border-left: 4px solid #e3a83a; box-shadow: 0 18px 36px -28px rgba(20,83,45,.45); animation: csnIn .5s cubic-bezier(.2,.75,.25,1) both; }
@keyframes csnIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
.csn-card { padding: 20px 52px 20px 20px; }
.csn-slim { padding: 12px 46px 12px 14px; align-items: center; margin: 0 0 16px; }
.csn-ic { flex-shrink: 0; width: 44px; height: 44px; border-radius: 13px; display: inline-flex; align-items: center; justify-content: center; background: #1e7a4c; color: #fff; font-size: 19px; }
.csn-slim .csn-ic { width: 38px; height: 38px; font-size: 17px; border-radius: 11px; }
.csn-body { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.csn-eye { font-size: 11.5px; font-weight: 800; letter-spacing: .4px; text-transform: uppercase; color: #b7791f; }
.csn-title { font-size: 18px; font-weight: 800; color: #0b1712; line-height: 1.3; }
.csn-slim .csn-title { font-size: 15px; }
.csn-text { margin: 4px 0 0; padding: 0; font-size: 14.5px; color: #475569; line-height: 1.6; max-width: 760px; }
.csn-acts { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 16px; margin-top: 8px; }
.csn-slim .csn-acts { margin-top: 4px; }
.csn-cta { display: inline-flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 800; color: #1e7a4c !important; text-decoration: none !important; }
.csn-cta i { transition: transform .18s ease; }
.csn-cta:hover i { transform: translateX(3px); }
.csn-crisis { display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px; border-radius: 10px; background: #fff; border: 1.5px solid #e3a83a; color: #8a5a06 !important; font-size: 13px; font-weight: 800; text-decoration: none !important; }
.csn-x { position: absolute; top: 10px; right: 10px; width: 32px; height: 32px; border-radius: 9px; border: 1px solid #ecdcb8; background: rgba(255,255,255,.8); color: #64748b; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }
.csn-x::before { content: ""; position: absolute; inset: -6px; }
.csn-x:hover { color: #0b1712; }
.csn-slim .csn-x { top: 50%; transform: translateY(-50%); }
@media (max-width: 575px) {
  .csn-card { padding: 16px 44px 16px 14px; gap: 12px; }
  .csn-ic { width: 38px; height: 38px; font-size: 17px; border-radius: 11px; }
  .csn-title { font-size: 16px; }
  .csn-text { font-size: 14px; }
  .csn-slim .csn-title { font-size: 14px; }
}
@media (prefers-reduced-motion: reduce) { .csn { animation: none; } .csn-cta i { transition: none; } }
`;
