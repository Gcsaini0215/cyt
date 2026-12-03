import { usePublicStats, sessionsText, ratingText } from "../../utils/public-stats";

/**
 * Our Story — "Born During a Crisis. Built for India." Journey line of
 * milestones plus a stat row. Restored from the "Soft Organic" About design
 * (removed in 980c287b). The stats are live (same source as the home page),
 * so the About page never shows different numbers from the rest of the site.
 */
const milestones = [
  { year: "2020", city: "Haridwar", desc: "Founded during the pandemic" },
  { year: "2021", city: "Dehradun", desc: "Registered under MCA & MSME" },
  { year: "Now", city: "Noida & Delhi", desc: "In-Person Therapy Hubs", active: true },
  { year: "Global", city: "Worldwide", desc: "Online Support for Everyone" },
];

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

  .os-head { max-width: 640px; margin-bottom: clamp(26px, 4vw, 38px); }
  .os-head .os-lead + .os-lead { margin-top: 12px; }

  .os-journey {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    position: relative;
    margin: 0 0 clamp(26px, 4vw, 36px);
    padding: 0;
    list-style: none;
  }
  .os-journey::before {
    content: "";
    position: absolute;
    top: 9px; left: 12%; right: 12%;
    height: 2px;
    background: #cfe0c6;
  }
  .os-j { text-align: center; padding: 0 10px; }
  .os-jdot {
    width: 20px; height: 20px;
    border-radius: 50%;
    background: #fff;
    border: 3px solid #3c7a4a;
    margin: 0 auto 12px;
    position: relative;
    z-index: 1;
  }
  .os-j.active .os-jdot { background: #3c7a4a; }
  .os-jy {
    display: block;
    font-family: Georgia, 'Times New Roman', serif;
    font-weight: 700;
    font-size: 0.95rem;
    color: #3c7a4a;
    margin-bottom: 2px;
  }
  .os-jc { font-size: 14px; font-weight: 800; color: #1f3320; margin: 0 0 3px; }
  .os-jd { font-size: 11.5px; color: #7d8c74; margin: 0; line-height: 1.45; }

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

  @media (max-width: 767px) {
    .os-journey { grid-template-columns: 1fr; gap: 20px; }
    .os-journey::before { display: none; }
    .os-statbox { grid-template-columns: repeat(2, 1fr); }
    .os-s:nth-child(2) { border-right: 0; }
    .os-s:nth-child(1), .os-s:nth-child(2) { border-bottom: 1px solid #dde8d3; }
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

          <ol className="os-journey">
            {milestones.map((m) => (
              <li key={m.city} className={`os-j${m.active ? " active" : ""}`}>
                <div className="os-jdot" aria-hidden="true" />
                <span className="os-jy">{m.year}</span>
                <div className="os-jc">{m.city}</div>
                <p className="os-jd">{m.desc}</p>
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
