import { usePublicStats, sessionsText, ratingText } from "../../utils/public-stats";

/**
 * Our Story — "Born During a Crisis. Built for India." A milestone timeline
 * plus a stat row. Restored from the "Soft Organic" About design (removed in
 * 980c287b). The stats are live (same source as the home page), so the About
 * page never shows different numbers from the rest of the site.
 *
 * Timeline: each stop's text sits under (desktop) or beside (phone) its node,
 * straight on the background (no card boxes).
 * The line is solid green through the stops reached so far and dashed after
 * "now". `state`: "done" = tick node, "now" = gold pulsing node + "Today"
 * chip, "next" = globe node. The registered office is in Haridwar.
 */
const milestones = [
  { year: "2020", title: "Haridwar", desc: "Founded during the pandemic", state: "done" },
  { year: "2021", title: "Govt. Registered", desc: "MCA & MSME · Registered office, Haridwar", state: "done" },
  { year: "Now", title: "Noida & Delhi", desc: "In-person therapy hubs", state: "now" },
  { year: "Global", title: "Worldwide", desc: "Online support for everyone", state: "next" },
];

const Tick = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

const Globe = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
  </svg>
);

const styles = `
  .os-section {
    position: relative;
    overflow: hidden;
    background: #f5f7ef;
    padding: clamp(48px, 7vw, 84px) 0;
  }
  .os-section::before {
    content: "";
    position: absolute;
    width: 460px; height: 460px;
    border-radius: 50%;
    background: #e7f0e1;
    right: -180px; top: 60px;
    pointer-events: none;
  }
  .os-section .container { position: relative; z-index: 1; }

  .os-tag {
    display: inline-block;
    font-size: 11px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase;
    color: #35603f;
    background: #e2efdc;
    border: 1px solid #cfe0c6;
    padding: 5px 14px;
    border-radius: 999px;
    margin-bottom: 12px;
  }
  .os-h2 {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: clamp(23px, 3vw, 34px);
    font-weight: 600;
    color: #1f3320;
    line-height: 1.22;
    letter-spacing: -0.01em;
    margin: 0 0 12px;
  }
  .os-h2 .accent { font-style: italic; color: #3c7a4a; }
  .os-lead { font-size: 14.5px; color: #5a6a52; line-height: 1.75; margin: 0; }

  .os-head { max-width: 640px; margin-bottom: clamp(30px, 4.5vw, 44px); }
  .os-head .os-lead + .os-lead { margin-top: 12px; }

  /* ── Timeline ── */
  .os-tl {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    margin: 0 0 clamp(30px, 4.5vw, 44px);
    padding: 0;
    list-style: none;
  }
  .os-st { position: relative; padding: 0 9px; display: flex; flex-direction: column; align-items: center; }

  /* connector from this node to the next one */
  .os-st:not(:last-child)::after {
    content: "";
    position: absolute;
    top: 17px;
    left: calc(50% + 24px);
    right: calc(-50% + 24px);
    height: 3px;
    border-radius: 3px;
    background: #3c7a4a;
  }
  .os-st.now:not(:last-child)::after {
    height: 0;
    background: none;
    border-top: 3px dashed #b9cfae;
    border-radius: 0;
  }

  .os-node {
    position: relative;
    z-index: 1;
    width: 36px; height: 36px;
    flex-shrink: 0;
    border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    margin-bottom: 16px;
  }
  .os-st.done .os-node { background: #3c7a4a; color: #fff; box-shadow: 0 0 0 5px #f5f7ef; }
  .os-st.now .os-node {
    background: #fff;
    border: 3px solid #e3a83a;
    box-shadow: 0 0 0 5px #f5f7ef;
  }
  .os-st.now .os-node::before {
    content: "";
    width: 14px; height: 14px; border-radius: 50%;
    background: #e3a83a;
  }
  .os-st.now .os-node::after {
    content: "";
    position: absolute; inset: -3px;
    border-radius: 50%;
    border: 3px solid #e3a83a;
    animation: os-pulse 2.2s ease-out infinite;
  }
  @keyframes os-pulse {
    0% { transform: scale(1); opacity: .55; }
    100% { transform: scale(1.75); opacity: 0; }
  }
  .os-st.next .os-node {
    background: #fff;
    color: #3c7a4a;
    border: 2px dashed #9fbf92;
    box-shadow: 0 0 0 5px #f5f7ef;
  }

  /* text sits straight on the section background — no card boxes */
  .os-card {
    width: 100%;
    text-align: center;
    padding: 0 4px;
  }

  .os-year {
    display: inline-flex; align-items: center; gap: 6px;
    font-size: 11.5px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase;
    color: #35603f;
    background: #e8f1e2;
    padding: 4px 11px;
    border-radius: 999px;
    margin-bottom: 9px;
  }
  .os-st.now .os-year { background: #3c7a4a; color: #fff; }
  .os-today {
    font-size: 10px; font-weight: 800; letter-spacing: 0.06em;
    color: #8a5a0b; background: #fbecc8;
    padding: 2px 7px; border-radius: 999px;
  }
  .os-ttl {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 17px; font-weight: 700; color: #1f3320;
    line-height: 1.25;
    margin: 0 0 5px;
  }
  .os-st.now .os-ttl { color: #2f6a3d; }
  .os-desc { font-size: 12.5px; color: #66765e; margin: 0; line-height: 1.5; }

  /* ── Stats ── */
  .os-statbox {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    border: 1px solid #dde8d3;
    border-radius: 16px;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.55);
  }
  .os-s { padding: 20px 12px; text-align: center; border-right: 1px solid #dde8d3; }
  .os-s:last-child { border-right: 0; }
  .os-sv {
    font-family: Georgia, 'Times New Roman', serif;
    font-weight: 700; font-size: 1.7rem; color: #3c7a4a; line-height: 1;
  }
  .os-sl {
    font-size: 10px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 0.1em; color: #8a9a80; margin-top: 4px;
  }

  /* Phone: vertical timeline — line on the left, cards on the right */
  @media (max-width: 767px) {
    .os-tl { grid-template-columns: 1fr; }
    .os-st {
      flex-direction: row;
      align-items: flex-start;
      gap: 14px;
      padding: 0 0 22px;
    }
    .os-st:last-child { padding-bottom: 0; }
    .os-st:not(:last-child)::after {
      top: 42px; bottom: 6px;
      left: 16.5px; right: auto;
      width: 3px; height: auto;
    }
    .os-st.now:not(:last-child)::after {
      width: 0; height: auto;
      border-top: 0;
      border-left: 3px dashed #b9cfae;
    }
    .os-node { margin: 4px 0 0; }
    .os-card { text-align: left; padding: 6px 0 4px; }
    .os-year { margin-bottom: 6px; }
    .os-ttl { font-size: 16px; margin-bottom: 3px; }

    .os-statbox { grid-template-columns: repeat(2, 1fr); }
    .os-s:nth-child(2) { border-right: 0; }
    .os-s:nth-child(1), .os-s:nth-child(2) { border-bottom: 1px solid #dde8d3; }
  }

  /* iPad portrait: four cards are too tight in a row */
  @media (min-width: 768px) and (max-width: 991px) {
    .os-st { padding: 0 6px; }
    .os-ttl { font-size: 15.5px; }
    .os-desc { font-size: 12px; }
  }

  @media (prefers-reduced-motion: reduce) {
    .os-st.now .os-node::after { animation: none; opacity: 0; }
  }
`;

export default function OurStory({ expertCount = 0 }) {
  const live = usePublicStats();
  const stats = [
    { value: sessionsText(live), label: "Sessions" },
    { value: expertCount ? `${expertCount}` : "50+", label: "Experts" },
    { value: `${ratingText(live)}★`, label: "Google Rating" },
    { value: "4+", label: "Cities" },
  ];

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: styles }} />
      <section className="os-section" aria-labelledby="our-story-title">
        <div className="container">
          <div className="os-head">
            <span className="os-tag">Our Story</span>
            <h2 id="our-story-title" className="os-h2">
              Born During a Crisis. <span className="accent">Built for India.</span>
            </h2>
            <p className="os-lead">
              Choose Your Therapist started in 2020 during the pandemic — a response to the surge in mental health struggles when support systems were collapsing.
            </p>
            <p className="os-lead">
              By 2021 we registered under MCA &amp; MSME and expanded from Haridwar to Delhi NCR, adding online therapy to reach anyone, anywhere.
            </p>
          </div>

          <ol className="os-tl">
            {milestones.map((m) => (
              <li key={m.year} className={`os-st ${m.state}`} aria-current={m.state === "now" ? "step" : undefined}>
                <div className="os-node" aria-hidden="true">
                  {m.state === "done" && <Tick />}
                  {m.state === "next" && <Globe />}
                </div>
                <div className="os-card">
                  <span className="os-year">
                    {m.year}
                    {m.state === "now" && <span className="os-today">Today</span>}
                  </span>
                  <h3 className="os-ttl">{m.title}</h3>
                  <p className="os-desc">{m.desc}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="os-statbox">
            {stats.map((s) => (
              <div key={s.label} className="os-s">
                <div className="os-sv">{s.value}</div>
                <div className="os-sl">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
