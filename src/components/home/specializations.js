import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CONCERN_PAGES, concernPath, availableToday } from "../../utils/concerns";
import { imagePath } from "../../utils/url";
import { thumb, thumbSet } from "../../utils/thumb";

// Home "Explore Specializations": the main concerns as photo cards (each opens its
// /therapy-for/<slug> page), a "Help me choose" card, and the rest as chips. Counts, fees,
// faces and "available today" come from the real directory (stats from getStaticProps).
const MORE = ["stress", "anger", "self-esteem", "grief", "adhd"];
// quick "how does it feel?" chips on the help card — each opens the matching concern page
const FEELINGS = [["Worried", "anxiety"], ["Low", "depression"], ["Stressed", "stress"]];

export default function Specializations({ stats: data = null }) {
  const stats = data?.bySlug || null;
  // "available today" depends on the clock — worked out after mount so server and browser HTML match
  const [now, setNow] = useState(null);
  useEffect(() => { setNow(Date.now()); }, []);

  const featured = CONCERN_PAGES.filter((c) => c.featured);
  const more = MORE.map((s) => CONCERN_PAGES.find((c) => c.slug === s)).filter(Boolean);
  const popular = useMemo(() => {
    if (!stats) return new Set();
    return new Set([...featured].sort((a, b) => (stats[b.slug]?.count || 0) - (stats[a.slug]?.count || 0)).slice(0, 3).map((c) => c.slug));
  }, [stats]);
  const today = (slug) => availableToday(stats?.[slug]?.ids, data?.week, now);

  return (
    <section className="sp-sec" aria-labelledby="sp-h">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="container">
        <div className="sp-head">
          <div>
            <p className="sp-eyebrow">Therapy by concern</p>
            <h2 id="sp-h" className="sp-title">What would you like <span>help with?</span></h2>
            <p className="sp-sub">Pick what's on your mind — meet verified psychologists who specialise in it, with fees shown upfront.</p>
          </div>
          <Link href="/view-all-therapist?help=1" className="sp-help-link" rel="nofollow">
            <i className="feather-compass" aria-hidden="true" /> Not sure? Help me choose
          </Link>
        </div>

        <div className="sp-grid">
          {featured.map((c) => {
            const s = stats?.[c.slug];
            const n = today(c.slug);
            return (
              <div key={c.slug} className="sp-card">
                <div className="sp-img">
                  <img src={`/images/concerns/${c.img}.webp`} alt={`${c.label} therapy`} width="560" height="340" loading="lazy" decoding="async" />
                  {popular.has(c.slug) && <span className="sp-pop">Popular</span>}
                  {s?.count > 0 && <span className="sp-count"><i className="feather-users" aria-hidden="true" /> {s.count} therapists</span>}
                </div>
                <div className="sp-body">
                  {/* cardLabel: a shorter title for the narrow phone cards, so every title stays on one line (the link text itself stays the full label) */}
                  <h3><Link href={concernPath(c)} className="sp-stretch" data-short={c.cardLabel || undefined}>{c.label}</Link></h3>
                  <p>{c.short}</p>
                  <div className="sp-meta">
                    {s?.faces?.length > 0 && (
                      <span className="sp-faces" aria-hidden="true">
                        {s.faces.map((f) => (
                          <img key={f.profile} src={thumb(`${imagePath}/${f.profile}`, 64)} srcSet={thumbSet(`${imagePath}/${f.profile}`, 64, 128)} alt={f.name || "Psychologist"} width="26" height="26" loading="lazy" />
                        ))}
                      </span>
                    )}
                    {s?.minFee && <span className="sp-fee">from ₹{s.minFee.toLocaleString("en-IN")}</span>}
                  </div>
                  <div className="sp-foot">
                    {n > 0 ? <span className="sp-today"><i aria-hidden="true" /> {n} available today</span> : <span />}
                    <span className="sp-cta">See therapists <i className="feather-arrow-right" aria-hidden="true" /></span>
                  </div>
                </div>
              </div>
            );
          })}

          <div className="sp-card sp-helpcard">
            <span className="sp-hc-glow" aria-hidden="true" />
            <span className="sp-hc-rings" aria-hidden="true"><i /><i /><i /></span>
            <span className="sp-hc-tag"><i className="feather-compass" aria-hidden="true" /> 60-second match</span>
            <h3>Not sure what you're <em>feeling?</em></h3>
            <p>Answer 3 quick questions — free, no sign-up.</p>
            <div className="sp-hc-feel" aria-label="Or start from a feeling">
              {FEELINGS.map(([label, slug]) => {
                const c = CONCERN_PAGES.find((x) => x.slug === slug);
                return c ? <Link key={slug} href={concernPath(c)}>{label}</Link> : null;
              })}
              <Link href="/view-all-therapist?help=1" rel="nofollow">Can't say</Link>
            </div>
            <Link href="/view-all-therapist?help=1" rel="nofollow" className="sp-help-btn sp-stretch">Get help choosing <i className="feather-arrow-right" aria-hidden="true" /></Link>
          </div>
        </div>

        <div className="sp-more" aria-label="More concerns">
          <span>Also:</span>
          {more.map((c) => (
            <Link key={c.slug} href={concernPath(c)}>
              {c.label}{stats?.[c.slug]?.count ? <small>{stats[c.slug].count}</small> : null}
            </Link>
          ))}
          <Link href="/view-all-therapist?services=Teen%20Counselling" rel="nofollow">Teen counselling</Link>
          <Link href="/view-all-therapist" className="sp-all">All therapists <i className="feather-arrow-right" aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  );
}

const CSS = `
.sp-sec { background: linear-gradient(180deg, #fff 0%, #fbf8f0 100%); padding: 72px 0 64px; }
.sp-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px 32px; flex-wrap: wrap; margin-bottom: 28px; }
.sp-head > div { min-width: 0; flex: 1 1 520px; }
.sp-eyebrow { display: inline-flex; align-items: center; gap: 10px; margin: 0 0 12px; padding: 0; font-size: 12px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; color: #94600c; }
.sp-eyebrow::before { content: ""; width: 26px; height: 2px; background: #e3a83a; }
.sp-title { font-size: clamp(1.95rem, 3.6vw, 2.9rem); font-weight: 800; color: #0b1712; margin: 0 0 10px; line-height: 1.12; letter-spacing: -.02em; }
.sp-title span { color: #1e7a4c; }
.sp-sub { color: #4b5b53; font-size: 16px; line-height: 1.6; margin: 0; padding: 0; max-width: 62ch; }
.sp-help-link { display: inline-flex; align-items: center; gap: 7px; height: 44px; padding: 0 18px; border-radius: 999px; background: #fff; border: 1.5px solid #ecd3a3; color: #7a5413 !important; font-size: 14px; font-weight: 800; text-decoration: none !important; white-space: nowrap; transition: background .2s ease; }
.sp-help-link:hover { background: #fbf0d9; }

.sp-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; }
.sp-card { position: relative; cursor: pointer; display: flex; flex-direction: column; background: #fff; border: 1px solid #e6eee9; border-radius: 18px; overflow: hidden; text-decoration: none !important; box-shadow: 0 2px 10px rgba(20,83,45,.05); transition: transform .22s ease, box-shadow .22s ease, border-color .22s ease; }
.sp-card:hover { transform: translateY(-4px); box-shadow: 0 16px 34px -14px rgba(20,83,45,.28); border-color: #cfe3d6; }
.sp-card:has(.sp-stretch:focus-visible) { outline: 3px solid #1e7a4c; outline-offset: 2px; }
.sp-stretch { color: inherit !important; text-decoration: none !important; }
.sp-stretch::after { content: ""; position: absolute; inset: 0; z-index: 1; }
.sp-helpcard .sp-stretch { color: #fff !important; }
.sp-img { position: relative; height: 140px; overflow: hidden; background: #e8f3ec; }
.sp-img img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .5s ease; }
.sp-card:hover .sp-img img { transform: scale(1.05); }
.sp-img::after { content: ""; position: absolute; inset: 0; background: linear-gradient(to top, rgba(7,26,17,.45), transparent 55%); }
.sp-pop { position: absolute; top: 10px; left: 10px; z-index: 1; font-size: 10.5px; font-weight: 800; color: #14532d; background: rgba(236,199,125,.96); padding: 3px 9px; border-radius: 999px; }
.sp-count { position: absolute; bottom: 9px; left: 10px; z-index: 1; display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 999px; background: rgba(7,26,17,.55); backdrop-filter: blur(4px); font-size: 11.5px; font-weight: 800; color: #fff; }
.sp-body { flex: 1; display: flex; flex-direction: column; gap: 6px; padding: 13px 15px 14px; }
.sp-body h3 { font-size: 16px; font-weight: 800; color: #0b1712; margin: 0; }
.sp-card:hover .sp-body h3 { color: #1e7a4c; }
.sp-body p { font-size: 13px; color: #64748b; line-height: 1.5; margin: 0; padding: 0; }
.sp-meta { display: flex; align-items: center; gap: 8px; min-height: 26px; margin-top: 2px; }
.sp-faces { display: inline-flex; }
.sp-faces img { width: 26px; height: 26px; border-radius: 50%; object-fit: cover; border: 2px solid #fff; margin-left: -8px; background: #e8f3ec; }
.sp-faces img:first-child { margin-left: 0; }
.sp-fee { font-size: 12.5px; font-weight: 700; color: #14532d; }
.sp-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 6px; }
.sp-today { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 700; color: #1e7a4c; }
.sp-today i { width: 7px; height: 7px; border-radius: 50%; background: #22a35a; box-shadow: 0 0 0 3px rgba(34,163,90,.18); }
.sp-cta { display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; font-weight: 800; color: #1e7a4c; white-space: nowrap; }
.sp-cta i { transition: transform .2s; }
.sp-card:hover .sp-cta i { transform: translateX(3px); }

.sp-helpcard { contain: size; isolation: isolate; background: #f8d97f; border: 1px solid #ecc35c; padding: 16px 16px 15px; justify-content: flex-start; gap: 8px; color: #0b3f26; box-shadow: 0 18px 36px -22px rgba(161,112,16,.5); }
.sp-helpcard:hover { border-color: #c98f1c; box-shadow: 0 22px 40px -18px rgba(20,83,45,.5); }
.sp-hc-glow { position: absolute; z-index: -1; width: 220px; height: 220px; right: -90px; top: -100px; border-radius: 50%; background: radial-gradient(circle, rgba(255,255,255,.55), rgba(255,255,255,0) 65%); pointer-events: none; }
.sp-hc-rings { position: absolute; z-index: -1; right: -46px; bottom: -46px; width: 150px; height: 150px; pointer-events: none; }
.sp-hc-rings i { position: absolute; inset: 0; border-radius: 50%; border: 1px solid rgba(161,112,16,.22); animation: sp-breathe 6s ease-in-out infinite; }
.sp-hc-rings i:nth-child(2) { inset: 22px; animation-delay: -2s; border-color: rgba(161,112,16,.26); }
.sp-hc-rings i:nth-child(3) { inset: 44px; animation-delay: -4s; background: rgba(255,255,255,.25); }
@keyframes sp-breathe { 0%, 100% { transform: scale(.94); opacity: .7; } 50% { transform: scale(1.04); opacity: 1; } }
.sp-hc-tag { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; background: rgba(255,255,255,.7); border: 1px solid rgba(20,83,45,.18); color: #14532d; font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
.sp-helpcard h3 { font-size: 18px; line-height: 1.2; font-weight: 800; color: #0b3f26; margin: 2px 0 0; letter-spacing: -.01em; }
.sp-helpcard h3 em { font-style: normal; color: #14532d; text-decoration: underline; text-decoration-color: rgba(20,83,45,.35); text-underline-offset: 4px; }
.sp-card.sp-helpcard:hover .sp-body h3, .sp-card.sp-helpcard:hover h3 { color: #0b3f26; }
.sp-helpcard p { font-size: 13px; color: #4a3a12; line-height: 1.5; margin: 0; padding: 0; }
.sp-hc-feel { position: relative; z-index: 2; display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px; }
.sp-hc-feel a { display: inline-flex; align-items: center; height: 28px; padding: 0 10px; border-radius: 999px; background: rgba(255,255,255,.75); border: 1px solid rgba(20,83,45,.16); color: #14532d !important; font-size: 12.5px; font-weight: 700; text-decoration: none !important; transition: background .2s ease, border-color .2s ease, color .2s ease; }
.sp-hc-feel a:hover { background: #14532d; color: #fff !important; border-color: #14532d; }
.sp-help-btn { align-self: stretch; justify-content: center; display: inline-flex; align-items: center; gap: 6px; margin-top: auto; height: 40px; flex-shrink: 0; padding: 0 16px; border-radius: 12px; background: #14532d; color: #fff; font-size: 14px; font-weight: 800; box-shadow: 0 8px 18px -10px rgba(20,83,45,.8); }
.sp-helpcard:hover .sp-help-btn i { transform: translateX(3px); }
.sp-help-btn i { transition: transform .2s; }


.sp-more { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 22px; }
.sp-more > span { font-size: 13px; font-weight: 700; color: #64748b; margin-right: 2px; }
.sp-more a { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 14px; border-radius: 999px; border: 1px solid #dbe5df; background: #fff; color: #26463a !important; font-size: 13.5px; font-weight: 600; text-decoration: none !important; white-space: nowrap; }
.sp-more a small { font-size: 11px; font-weight: 800; color: #1e7a4c; background: #eef6f1; border-radius: 999px; padding: 1px 7px; }
.sp-more a:hover { border-color: #1e7a4c; color: #1e7a4c !important; }
.sp-more a.sp-all { border: none; color: #1e7a4c !important; font-weight: 800; }

@media (max-width: 1100px) { .sp-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
/* phones: two across, with each card cut down to its photo, name and fee so the grid stays short */
@media (max-width: 767px) {
  .sp-sec { padding: 48px 0 40px; }
  .sp-head { margin-bottom: 18px; }
  .sp-head > div { flex-basis: 100%; }
  .sp-title { font-size: 24px; line-height: 1.25; margin: 0 0 8px; }
  .sp-sub { font-size: 15px; }
  .sp-count { font-size: 10.5px; padding: 2px 8px; bottom: 7px; left: 7px; }
  .sp-help-link { display: none; }
  .sp-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .sp-card:hover { transform: none; }
  .sp-img { height: 104px; }
  .sp-body { gap: 3px; padding: 9px 10px 10px; }
  .sp-body h3 { font-size: 14.5px; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sp-body h3 a[data-short] { font-size: 0; }
  .sp-body h3 a[data-short]::before { content: attr(data-short); font-size: 14.5px; }
  .sp-body > p, .sp-faces, .sp-today, .sp-cta { display: none; }
  .sp-meta { min-height: 0; margin-top: 0; }
  .sp-foot:not(:has(> :not(.sp-today, .sp-cta, span:empty))) { display: none; }
  .sp-helpcard { padding: 12px 11px; gap: 7px; }
  .sp-helpcard > p, .sp-hc-feel { display: none; }
  .sp-hc-tag { font-size: 9.5px; padding: 3px 8px; letter-spacing: .06em; }
  .sp-helpcard h3 { margin: 0; font-size: 15.5px; }
  .sp-hc-rings { width: 110px; height: 110px; right: -40px; bottom: -40px; }
  .sp-help-btn { height: auto; min-height: 42px; margin-top: auto; padding: 6px 8px; font-size: 13px; text-align: center; line-height: 1.2; }
  .sp-more { flex-wrap: nowrap; overflow-x: auto; margin: 16px -16px 0; padding: 0 16px 2px; scrollbar-width: none; }
  .sp-more::-webkit-scrollbar { display: none; }
}
@media (max-width: 340px) { .sp-body h3, .sp-body h3 a[data-short]::before { font-size: 13px; } }
@media (prefers-reduced-motion: reduce) { .sp-card, .sp-img img, .sp-cta i { transition: none; } .sp-hc-rings i { animation: none; } }
`;
