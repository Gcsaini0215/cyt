import React from "react";
import Head from "next/head";
import Link from "next/link";
import MyNavbar from "../../components/navbar";
import Footer from "../../components/footer";
import { apiUrl } from "../../utils/url";
import { profilePath } from "../../utils/therapist-slug";
import { properName } from "../../utils/related-therapists";

/* Public page a certificate's QR / code opens: is this CYT achievement real, who earned it, and when.
   2026-12-03 redesign: branded header band with a verified seal, the certificate as framed paper,
   a details panel, and download / share / profile actions. */
export async function getServerSideProps({ params }) {
  const code = String(params.code || "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 20);
  try {
    const r = await fetch(`${apiUrl}/achievements/verify/${encodeURIComponent(code)}`);
    const j = await r.json();
    if (r.ok && j?.status) { const { qr, ...data } = j.data; return { props: { code, data } }; }
  } catch (e) { /* treated as not found */ }
  return { props: { code, data: null } };
}

const day = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
const TIER = { bronze: "Bronze", silver: "Silver", gold: "Gold", platinum: "Platinum" };
const SITE = "https://www.chooseyourtherapist.in";

export default function VerifyAchievement({ code, data }) {
  const [copied, setCopied] = React.useState("");
  const name = data ? properName(data.therapist?.name) || "Therapist" : "";
  const first = name.replace(/^(dr|mr|ms|mrs)\.?\s+/i, "").split(" ")[0];
  const tier = data ? (TIER[data.tier] ? data.tier : "bronze") : "bronze";
  const title = data ? `${data.title} — ${name} | Choose Your Therapist` : "Certificate not found | Choose Your Therapist";
  const img = data ? `${SITE}/api/certificate/${data.code}.png` : null;
  const pageUrl = data ? `${SITE}/verify-achievement/${data.code}` : "";
  const profile = data ? profilePath(data.therapist) : "/view-all-therapist";
  const s = data?.stats || {};
  const facts = data ? [
    s.months > 0 && `${s.months} month${s.months === 1 ? "" : "s"} on Choose Your Therapist`,
    s.sessions > 0 && `${s.sessions.toLocaleString("en-IN")} session${s.sessions === 1 ? "" : "s"} completed`,
    s.goodReviews > 0 && `${s.goodReviews} positive review${s.goodReviews === 1 ? "" : "s"}`,
    s.avgRating > 0 && `${Number(s.avgRating).toFixed(1)}★ average rating`,
  ].filter(Boolean) : [];

  const copy = async (what, text) => {
    try { await navigator.clipboard.writeText(text); setCopied(what); setTimeout(() => setCopied(""), 1800); } catch { /* clipboard blocked */ }
  };

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="robots" content="noindex, follow" />
        {data && <meta name="description" content={`${name} earned the ${data.title} on Choose Your Therapist ${data.line}.`} />}
        {img && <meta key="og:image" property="og:image" content={img} />}
        {data && <meta property="og:title" content={`${name} — ${data.title}`} />}
      </Head>
      <MyNavbar />
      <main className="va">
        <style dangerouslySetInnerHTML={{ __html: VA_CSS }} />
        {data ? (
          <>
            {/* ── branded header band ── */}
            <section className={`va-hero ${tier}`}>
              <div className="va-w va-hero-in">
                <div className="va-seal" aria-hidden="true">
                  <svg viewBox="0 0 64 64" width="64" height="64">
                    <circle className="va-seal-ring" cx="32" cy="32" r="28" />
                    <path className="va-seal-tick" d="M20 33.5l8 8 16-17" />
                  </svg>
                </div>
                <div className="va-hero-t">
                  <div className="va-kick">
                    <span className="va-ok">Verified certificate</span>
                    <button type="button" className="va-code" onClick={() => copy("code", data.code)} title="Copy certificate code">
                      {data.code}<span>{copied === "code" ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                  <h1>{data.title}</h1>
                  <p className="va-who">Awarded to <Link href={profile}>{name}</Link>{data.therapist?.profile_type ? ` · ${data.therapist.profile_type}` : ""}{data.therapist?.state ? `, ${data.therapist.state}` : ""}</p>
                  <div className="va-meta">
                    <span className={`va-tier ${tier}`}><i aria-hidden="true">★</i>{TIER[tier]} achievement</span>
                    <span>Awarded {day(data.unlockedAt)}</span>
                    <span>Issued by Choose Your Therapist</span>
                  </div>
                </div>
              </div>
            </section>

            <div className="va-w va-body">
              {/* the certificate itself */}
              <figure className="va-paper">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img} alt={`${data.title} certificate for ${name}`} width="1754" height="1240" />
              </figure>

              {/* details + actions */}
              <aside className="va-side">
                <div className="va-card">
                  <h2>Certificate details</h2>
                  <dl>
                    <div><dt>Awarded to</dt><dd><Link href={profile}>{name}</Link></dd></div>
                    {data.therapist?.profile_type && <div><dt>Role</dt><dd>{data.therapist.profile_type}</dd></div>}
                    <div><dt>Achievement</dt><dd>{data.title}</dd></div>
                    <div><dt>Level</dt><dd><span className={`va-tier sm ${tier}`}><i aria-hidden="true">★</i>{TIER[tier]}</span></dd></div>
                    <div><dt>Awarded on</dt><dd>{day(data.unlockedAt)}</dd></div>
                    <div><dt>Certificate code</dt><dd className="mono">{data.code}</dd></div>
                  </dl>
                  <p className="va-why">Awarded {data.line}.</p>
                  {facts.length > 0 && (
                    <ul className="va-facts">{facts.map((f) => <li key={f}>{f}</li>)}</ul>
                  )}
                </div>

                <div className="va-acts">
                  <Link href={profile} className="va-btn">Book a session with {first}</Link>
                  <div className="va-row">
                    <a href={`/api/certificate/${data.code}.png?download=1`} className="va-sbtn" download>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0l-5-5m5 5l5-5M4 19h16" /></svg>Download
                    </a>
                    <a href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${name} — ${data.title} on Choose Your Therapist: ${pageUrl}`)}`} target="_blank" rel="noopener noreferrer" className="va-sbtn">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-3.8A8 8 0 1 1 8 19z" /></svg>WhatsApp
                    </a>
                    <button type="button" className="va-sbtn" onClick={() => copy("link", pageUrl)}>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>{copied === "link" ? "Copied" : "Copy link"}
                    </button>
                  </div>
                </div>

                <p className="va-note">
                  This page is the official record for certificate <b>{data.code}</b>. If a certificate&rsquo;s name, title or date doesn&rsquo;t match this page, it isn&rsquo;t genuine — <Link href="/contact-us">tell us</Link>.
                </p>
              </aside>
            </div>
          </>
        ) : (
          <section className="va-hero bronze">
            <div className="va-w va-no">
              <h1>Certificate not found</h1>
              <p>No Choose Your Therapist certificate has the code <b>{code || "—"}</b>. Check the code printed on the certificate (it looks like CYT-1A2B3C4D) and try again.</p>
              <Link href="/view-all-therapist" className="va-btn">Find a verified psychologist</Link>
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}

const VA_CSS = `
.va { background: #fff; font-family: inherit; padding-bottom: 56px; }
.va-w { max-width: 1180px; margin: 0 auto; padding: 0 32px; }

/* header band — tier colours: --t1 ring, --t2 light, --t3 text */
.va-hero { --t1: #c98b4b; --t2: #f3d1a6; --t3: #8a4f1c;
  position: relative; overflow: hidden; padding: 40px 0 92px;
  background: linear-gradient(120deg, #dcefe2 0%, #f3efd9 55%, #e2f1e6 100%); }
.va-hero.silver { --t1: #9aa6b2; --t2: #e8edf2; --t3: #46564c; }
.va-hero.gold { --t1: #e3a83a; --t2: #f8e3a6; --t3: #8a5a06; }
.va-hero.platinum { --t1: #2f8f5b; --t2: #cdeedb; --t3: #14532d; }
.va-hero::before { content: ""; position: absolute; width: 420px; height: 420px; right: -110px; top: -220px; border-radius: 50%; background: radial-gradient(circle, rgba(104,182,136,.45), rgba(104,182,136,0)); }
.va-hero::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 2px; background: linear-gradient(90deg, transparent, rgba(212,161,47,.5), transparent); }
.va-hero-in { position: relative; display: flex; align-items: flex-start; gap: 20px; animation: vaUp .6s cubic-bezier(.2,.7,.2,1) both; }
.va-seal { flex: 0 0 64px; height: 64px; border-radius: 50%; background: #16a34a; box-shadow: 0 10px 22px -10px rgba(22,101,52,.7), 0 0 0 6px rgba(255,255,255,.65); }
.va-seal svg { display: block; }
.va-seal-ring { fill: none; stroke: rgba(255,255,255,.35); stroke-width: 2; stroke-dasharray: 4 4; animation: vaSpin 18s linear infinite; transform-origin: 32px 32px; }
.va-seal-tick { fill: none; stroke: #fff; stroke-width: 4.5; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 40; stroke-dashoffset: 40; animation: vaTick .6s .35s ease-out forwards; }
.va-hero-t { min-width: 0; }
.va-kick { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.va-ok { font-size: 12px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: #15803d; }
.va-code { display: inline-flex; align-items: center; gap: 8px; padding: 3px 4px 3px 10px; border-radius: 999px; border: 1px solid #cfe0c6; background: rgba(255,255,255,.75); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12.5px; font-weight: 700; color: #0f2a1d; cursor: pointer; }
.va-code span { font-family: inherit; font-size: 11px; font-weight: 800; color: #fff; background: #14532d; border-radius: 999px; padding: 2px 8px; }
.va h1 { margin: 10px 0 6px; font-family: 'Playfair Display', Georgia, serif; font-size: clamp(30px, 4.2vw, 46px); font-weight: 800; color: #0f2a1d; letter-spacing: -.5px; line-height: 1.1; }
.va-who { margin: 0; font-size: 17px; color: #2f3d35; }
.va-who a { color: #0f3d24; font-weight: 800; text-decoration: none; border-bottom: 2px solid rgba(212,161,47,.55); }
.va-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; margin-top: 14px; font-size: 13.5px; color: #4b6b58; font-weight: 600; }
.va-tier { position: relative; overflow: hidden; display: inline-flex; align-items: center; gap: 7px; padding: 5px 13px 5px 6px; border-radius: 999px; font-weight: 800; color: var(--t3);
  background: linear-gradient(120deg, #fff, var(--t2)); border: 1px solid var(--t1); }
.va-tier i { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-size: 12px; color: #fff; background: conic-gradient(from 210deg, var(--t1), var(--t2), var(--t1)); }
.va-tier::after { content: ""; position: absolute; top: 0; bottom: 0; width: 40%; left: -60%; background: linear-gradient(100deg, transparent, rgba(255,255,255,.85), transparent); transform: skewX(-18deg); animation: vaSweep 4.5s 1s ease-in-out infinite; }
.va-tier.sm { padding: 2px 10px 2px 4px; font-size: 13px; }
.va-tier.sm i { width: 18px; height: 18px; font-size: 10px; }
.va-tier.sm::after { display: none; }
.va-side .va-tier { --t1: #c98b4b; --t2: #f3d1a6; --t3: #8a4f1c; }
.va-side .va-tier.silver { --t1: #9aa6b2; --t2: #e8edf2; --t3: #46564c; }
.va-side .va-tier.gold { --t1: #e3a83a; --t2: #f8e3a6; --t3: #8a5a06; }
.va-side .va-tier.platinum { --t1: #2f8f5b; --t2: #cdeedb; --t3: #14532d; }

/* body: certificate + side panel, pulled up over the band */
.va-body { position: relative; margin-top: -64px; display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 32px; align-items: start; }
.va-paper { margin: 0; padding: 10px; background: #fff; border-radius: 16px; border: 1px solid #e3ebe6;
  box-shadow: 0 30px 60px -34px rgba(15,61,36,.55), 0 2px 6px rgba(15,61,36,.06); animation: vaPaper .8s .1s cubic-bezier(.2,.7,.2,1) both; }
.va-paper img { display: block; width: 100%; height: auto; border-radius: 8px; }
.va-side { display: grid; gap: 14px; animation: vaUp .6s .25s cubic-bezier(.2,.7,.2,1) both; }
.va-card { background: #fff; border: 1px solid #e3ebe6; border-radius: 16px; padding: 20px; box-shadow: 0 18px 40px -30px rgba(15,61,36,.45); }
.va-card h2 { margin: 0 0 12px; font-size: 17px; font-weight: 800; color: #0f2a1d; }
.va-card dl { margin: 0; display: grid; }
.va-card dl > div { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-top: 1px solid #eef2f0; }
.va-card dl > div:first-child { border-top: 0; padding-top: 0; }
.va-card dt { font-size: 13px; color: #7a8a80; font-weight: 600; }
.va-card dd { margin: 0; font-size: 13.5px; color: #0f2a1d; font-weight: 700; text-align: right; }
.va-card dd a { color: #0f3d24; text-decoration: none; border-bottom: 1px solid #cfe6d8; }
.va-card dd.mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12.5px; }
.va-why { margin: 12px 0 0; padding-top: 12px; border-top: 1px solid #eef2f0; font-size: 13.5px; line-height: 1.6; color: #46564c; }
.va-facts { list-style: none; margin: 10px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.va-facts li { font-size: 12.5px; font-weight: 700; color: #14532d; background: #ecfdf3; border: 1px solid #bfe8cf; border-radius: 999px; padding: 3px 10px; }
.va-acts { display: grid; gap: 8px; }
.va-btn { display: inline-flex; align-items: center; justify-content: center; height: 48px; padding: 0 20px; border-radius: 12px; background: linear-gradient(135deg, #1e7a4c, #0f3d24); color: #fff !important; font-size: 15px; font-weight: 800; text-decoration: none !important; box-shadow: 0 10px 20px -10px rgba(15,61,36,.6); transition: transform .15s, box-shadow .15s; }
.va-btn:hover { transform: translateY(-1px); box-shadow: 0 14px 24px -12px rgba(15,61,36,.7); }
.va-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.va-sbtn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 42px; padding: 0 8px; border-radius: 10px; border: 1.5px solid #cfe6d8; background: #fff; color: #14532d !important; font-family: inherit; font-size: 13px; font-weight: 800; text-decoration: none !important; cursor: pointer; white-space: nowrap; transition: background .15s, border-color .15s; }
.va-sbtn:hover { background: #ecfdf3; border-color: #14532d; }
.va-sbtn svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.va-note { margin: 0; font-size: 12.5px; line-height: 1.6; color: #7a8a80; }
.va-note a { color: #14532d; font-weight: 700; }
.va-no { padding: 10px 32px 0; position: relative; }
.va-no p { max-width: 620px; color: #46564c; font-size: 15.5px; line-height: 1.6; margin: 0 0 18px; }

@keyframes vaUp { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes vaPaper { from { opacity: 0; transform: translateY(26px) rotate(-1.2deg) scale(.98); } to { opacity: 1; transform: none; } }
@keyframes vaTick { to { stroke-dashoffset: 0; } }
@keyframes vaSpin { to { transform: rotate(360deg); } }
@keyframes vaSweep { 0%, 70% { left: -60%; } 100% { left: 130%; } }

@media (max-width: 1023px) {
  .va-body { grid-template-columns: 1fr; margin-top: -56px; }
}
@media (max-width: 599px) {
  .va-w { padding: 0 14px; }
  .va-hero { padding: 26px 0 74px; }
  .va-hero-in { gap: 14px; }
  .va-seal { flex-basis: 48px; height: 48px; }
  .va-seal svg { width: 48px; height: 48px; }
  .va-who { font-size: 15.5px; }
  .va-meta { font-size: 12.5px; gap: 6px 12px; }
  .va-body { margin-top: -50px; gap: 18px; }
  .va-paper { padding: 6px; border-radius: 12px; }
  .va-no { padding: 0 14px; }
}
@media (prefers-reduced-motion: reduce) {
  .va-hero-in, .va-paper, .va-side { animation: none; }
  .va-seal-ring, .va-tier::after { animation: none; }
  .va-seal-tick { animation: none; stroke-dashoffset: 0; }
}
`;
