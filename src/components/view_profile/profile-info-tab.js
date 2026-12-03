import React, { useEffect } from "react";
import Link from "next/link";
import VideocamRoundedIcon from "@mui/icons-material/VideocamRounded";
import CallRoundedIcon from "@mui/icons-material/CallRounded";
import PlaceRoundedIcon from "@mui/icons-material/PlaceRounded";
import { bookPath } from "../../utils/therapist-slug";
import { groupConcerns, approachLines } from "../../utils/concern-lines";

/* Profile body (2026-12-03 redesign): one scrolling page instead of Overview / Fees / Availability tabs —
   About · Qualifications & verification · Helps with + approaches · Fees (phones/iPad only: desktop has
   them in the booking panel) · Weekly hours · What to expect in a first session. */
import { cleanName } from "../../utils/related-therapists";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const sinceOf = (d) => { const t = new Date(d || ""); return isNaN(t) ? "" : `${MONTHS[t.getMonth()]} ${t.getFullYear()}`; };

const FORMAT = {
  video: { label: "Video call", Icon: VideocamRoundedIcon },
  audio: { label: "Voice call", Icon: CallRoundedIcon },
  "in-person": { label: "In-person", Icon: PlaceRoundedIcon },
};
const formatOf = (type) => {
  const k = String(type || "").toLowerCase();
  return FORMAT[k] || { label: k ? k.charAt(0).toUpperCase() + k.slice(1) : "Session", Icon: VideocamRoundedIcon };
};
const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
// "01:00pm" → "1:00 PM"
const prettyTime = (t) => String(t || "").trim().replace(/^0(\d)/, "$1").replace(/\s*(am|pm)$/i, (m, p) => ` ${p.toUpperCase()}`);
// "Grief And Loss" → "Grief and Loss"
const tidy = (s) => s.replace(/\s+/g, " ").replace(/ (And|Or|Of|With|For|To|In) /g, (m, w) => ` ${w.toLowerCase()} `);
const splitList = (s) => [...new Set(String(s || "").split(",").map((x) => tidy(x.trim())).filter(Boolean))];

// therapy methods vs. the concerns a therapist helps with
const APPROACH_RE = /therap(y|ies)|\b(CBT|DBT|ACT|SFBT|IPT|EMDR|REBT|NLP|MBCT)\b|mindfulness|psychoanaly|hypno/i;

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const CONCERN_PREVIEW = 8; // 4 full rows of 2 in the profile column
const APPROACH_PREVIEW = 6;

// Bullet lines with the keyword in bold. Every line stays in the HTML (search engines read it);
// lines past `preview` are only hidden with CSS until "more" is tapped.
function LineList({ groups, preview, open, gold = false }) {
  let n = 0;
  return (
    <div className={`pit-lines${open ? " open" : ""}${gold ? " gold" : ""}`}>
      {groups.map((g) => {
        const startsHidden = n >= preview;
        return (
          <div key={g.group} className={`pit-lg${startsHidden ? " pit-x" : ""}`}>
            {g.label && <h3>{g.label}</h3>}
            <ul>
              {g.items.map(({ keyword, line: [before, kw, after] }) => (
                <li key={keyword} className={n++ >= preview ? "pit-x" : undefined}>
                  {before && <span className="pit-ctx">{before}</span>}<span className="pit-kw">{kw}</span>{after && <span className="pit-ctx">{after}</span>}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

// "05:30pm" -> 1050 (minutes after midnight)
const mins = (t) => {
  const m = String(t || "").trim().toLowerCase().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!m) return 0;
  let h = Number(m[1]);
  if (m[3]) h = (h % 12) + (m[3] === "pm" ? 12 : 0); // 12-hour ("05:30pm"); otherwise already 24-hour ("17:30")
  return h * 60 + Number(m[2] || 0);
};
// "5–7 PM", "11 AM–1 PM", "9:30–10 PM"
const clock = (m) => { const h = Math.floor(m / 60) % 24, mm = m % 60; return { n: `${h % 12 || 12}${mm ? `:${String(mm).padStart(2, "0")}` : ""}`, ap: h < 12 ? "AM" : "PM" }; };
const rangeText = (o, c) => { const a = clock(mins(o)), b = clock(mins(c)); return a.ap === b.ap ? `${a.n}–${b.n} ${b.ap}` : `${a.n} ${a.ap}–${b.n} ${b.ap}`; };
const tickLabel = (m) => { const h = Math.floor(m / 60) % 24; return `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`; };
const dur = (n) => { const h = Math.floor(n / 60), m = n % 60; return h ? `${h} hr${h > 1 ? "s" : ""}${m ? ` ${m} min` : ""}` : `${m} min`; };
// the window the bars are drawn in, the hour ticks under them, and a plain summary ("Mostly evenings")
function hoursOf(week) {
  const ranges = week.flatMap((d) => d.times.map((t) => [mins(t.open), mins(t.close)])).filter(([o, c]) => c > o);
  if (!ranges.length) return { start: 0, end: 1, span: 1, ticks: [] };
  let start = Math.floor(Math.min(...ranges.map((r) => r[0])) / 60) * 60;
  let end = Math.ceil(Math.max(...ranges.map((r) => r[1])) / 60) * 60;
  if (end - start < 360) { const pad = (360 - (end - start)) / 2; start = Math.max(0, start - Math.ceil(pad / 60) * 60); end = Math.min(1440, start + 360); }
  const span = end - start;
  const step = span > 720 ? 240 : span > 480 ? 180 : 120;
  const ticks = [];
  for (let m = start; m <= end; m += step) ticks.push(m);
  const part = { morning: 0, afternoon: 0, evening: 0 };
  ranges.forEach(([o, c]) => {
    for (let m = o; m < c; m += 15) part[m < 720 ? "morning" : m < 1020 ? "afternoon" : "evening"] += 15;
  });
  const total = part.morning + part.afternoon + part.evening;
  const top = Object.entries(part).sort((x, y) => y[1] - x[1])[0];
  const label = top[1] / total >= 0.6 ? `Mostly ${top[0] === "morning" ? "mornings" : top[0] === "afternoon" ? "afternoons" : "evenings"}` : "Mornings to evenings";
  const perDay = week.map((d) => d.times.reduce((n, t) => n + Math.max(0, mins(t.close) - mins(t.open)), 0));
  const longest = Math.max(...perDay);
  return { start, end, span, ticks, part: label, longest: longest ? dur(longest) : "" };
}

const modesHasInPerson = (t) => /in-person|in person|offline/i.test(String(t?.session_formats || ""));

export default function ProfileInfoTab({ pageData }) {
  // fees are worked out right away (same rule as getValidServices) so the server HTML has them — not "Loading fees…"
  const services = React.useMemo(() => (pageData.fees || [])
    .filter((svc) => svc.formats?.some((f) => f.fee !== null))
    .map((svc) => ({ _id: svc._id, name: svc.name, formats: svc.formats.filter((f) => f.fee !== null) })), [pageData.fees]);
  const [allConcerns, setAllConcerns] = React.useState(false);
  const [allApproaches, setAllApproaches] = React.useState(false);
  const [bioOpen, setBioOpen] = React.useState(false);
  const [svcIdx, setSvcIdx] = React.useState(0);
  const [today, setToday] = React.useState("");


  // set after mount so the server and browser render the same HTML
  useEffect(() => { setToday(new Date().toLocaleDateString("en-US", { weekday: "long", timeZone: "Asia/Kolkata" })); }, []);

  const bio = String(pageData.user?.bio || "").replace(/<[^>]*>/g, "").trim();
  // "Read more": desktop after ~8 lines, phones after ~4
  const longDesk = bio.length > 700;
  const longPhone = bio.length > 230;
  const expertise = splitList(pageData.experties);
  const approaches = expertise.filter((s) => APPROACH_RE.test(s));
  const concerns = expertise.filter((s) => !APPROACH_RE.test(s));
  const name = cleanName(pageData) || "This therapist";
  const firstName = name.replace(/^(dr|mr|ms|mrs)\.?\s+/i, "").split(" ")[0];
  const licence = String(pageData.license_number || pageData.rci_number || "").trim();
  const since = sinceOf(pageData.createdAt);
  const badges = Array.isArray(pageData.achievements) ? pageData.achievements : [];
  const approved = pageData.verification_status === "approved";
  const exp = String(pageData.year_of_exp || "").trim();
  const bookHref = bookPath(pageData);
  const allFees = (services || []).flatMap((v) => v.formats.map((x) => Number(x.fee) || 0)).filter((n) => n > 0);
  const minFee = allFees.length ? Math.min(...allFees) : null;
  // all seven days in order; a day the therapist has not set is "Closed"
  const byDay = Object.fromEntries((pageData.availabilities || []).map((d) => [String(d.day || "").trim().toLowerCase(), (d.times || []).filter((t) => t && t.open && t.close)]));
  const week = DAYS.map((day) => ({ day, times: byDay[day.toLowerCase()] || [] }));
  const openDays = week.filter((d) => d.times.length);
  const hours = hoursOf(week);

  return (
    <div className="pit">
      <style dangerouslySetInnerHTML={{ __html: PIT_CSS }} />
      <div className="pit-w">
        <div className="pit-stack">
            {bio && (
              <section className="pit-card">
                <h2 className="pit-h">About</h2>
                <p className={`pit-bio therapist-bio${!bioOpen && longDesk ? " clamp" : ""}${!bioOpen && longPhone ? " clamp-m" : ""}`}>{bio}</p>
                {(longDesk || longPhone) && (
                  <button type="button" className={`pit-more${longDesk ? "" : " pit-m-only"}`} onClick={() => setBioOpen((v) => !v)}>{bioOpen ? "Show less" : "Read more"}</button>
                )}
              </section>
            )}

            {/* qualifications & verification — only what this therapist has filled in */}
            <section className="pit-card pit-cred" aria-labelledby="pit-cred-h">
              <h2 className="pit-h" id="pit-cred-h">{approved ? "Qualifications & verification" : "Qualifications & experience"}</h2>
              <ul className="pit-cl">
                {pageData.qualification && (
                  <li className="wide"><span className="pit-ci" aria-hidden="true"><i className="feather-award" /></span><div><small>Qualification</small><b>{pageData.qualification}</b></div></li>
                )}
                {licence && (
                  <li><span className="pit-ci" aria-hidden="true"><i className="feather-file-text" /></span><div><small>Registration / licence no.</small><b>{licence}</b></div></li>
                )}
                {exp && exp !== "0" && (
                  <li><span className="pit-ci" aria-hidden="true"><i className="feather-briefcase" /></span><div><small>Experience</small><b>{/year/i.test(exp) ? exp : `${exp} years`}</b></div></li>
                )}
                {pageData.profile_code && (
                  <li><span className="pit-ci" aria-hidden="true"><i className="feather-hash" /></span><div><small>CYT ID</small><b>{pageData.profile_code}</b></div></li>
                )}
                {/* only say "documents checked" when CYT has actually approved them (verification_status) */}
                {approved ? (
                  <li><span className="pit-ci ok" aria-hidden="true"><i className="feather-check-circle" /></span><div><small>Verified by Choose Your Therapist</small><b>Qualifications and identity documents checked{since ? ` · on CYT since ${since}` : ""}</b></div></li>
                ) : since ? (
                  <li><span className="pit-ci" aria-hidden="true"><i className="feather-calendar" /></span><div><small>On CYT since</small><b>{since}</b></div></li>
                ) : null}
              </ul>
              {/* CYT achievements as branded awards — each links to its public certificate */}
              {badges.length > 0 && (
                <div className={`pit-awards${badges.length > 1 ? " multi" : ""}`} aria-label="Achievements on Choose Your Therapist">
                  {badges.map((b) => (
                    <a key={b.key} href={`/verify-achievement/${b.code}`} className={`pit-award ${b.tier || "bronze"}`} title="Verified CYT achievement — see the certificate">
                      <span className="pit-medal" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="24" height="24"><path d="M12 2.6l2.75 5.57 6.15.9-4.45 4.33 1.05 6.12L12 16.63 6.5 19.52l1.05-6.12L3.1 9.07l6.15-.9z" /></svg>
                      </span>
                      <span className="pit-aw-t">
                        <small>CYT Achievement · {String(b.tier || "bronze").replace(/^./, (c) => c.toUpperCase())}</small>
                        <b>{b.title}</b>
                        <em>{b.unlockedAt ? `Awarded ${sinceOf(b.unlockedAt)} · ` : ""}{b.code}</em>
                      </span>
                      <span className="pit-aw-go">View certificate <span aria-hidden="true">→</span></span>
                    </a>
                  ))}
                </div>
              )}
            </section>

            {expertise.length > 0 && (
              <section className="pit-card pastel">
                {concerns.length > 0 && (
                  <>
                    <div className="pit-hrow"><h2 className="pit-h">{firstName ? `${firstName} helps with` : "Helps with"}</h2><span className="pit-count" aria-label={`${concerns.length} areas`}>{concerns.length}</span></div>
                    <LineList groups={groupConcerns(concerns)} preview={CONCERN_PREVIEW} open={allConcerns} />
                    {concerns.length > CONCERN_PREVIEW && (
                      <button type="button" className="pit-more" onClick={() => setAllConcerns((v) => !v)}>
                        {allConcerns ? "Show less" : `+ ${concerns.length - CONCERN_PREVIEW} more`}
                      </button>
                    )}
                  </>
                )}
                {approaches.length > 0 && (
                  <>
                    <div className={`pit-hrow${concerns.length ? " gap" : ""}`}><h2 className="pit-h">Therapy approaches</h2><span className="pit-count" aria-label={`${approaches.length} approaches`}>{approaches.length}</span></div>
                    <LineList groups={approachLines(approaches)} preview={APPROACH_PREVIEW} open={allApproaches} gold />
                    {approaches.length > APPROACH_PREVIEW && (
                      <button type="button" className="pit-more" onClick={() => setAllApproaches((v) => !v)}>
                        {allApproaches ? "Show less" : `+ ${approaches.length - APPROACH_PREVIEW} more`}
                      </button>
                    )}
                  </>
                )}
              </section>
            )}

            {/* fees — phones/iPad (desktop shows them in the booking panel; still in the HTML for search) */}
            <section className="pit-card pastel pit-narrow" id="fees">
              <div className="pit-hrow"><h2 className="pit-h">Session fees</h2>{minFee != null && <span className="pit-from">Starts at {inr(minFee)}</span>}</div>
              {services && services.length > 0 ? (
                <>
                {/* one service at a time behind tabs (all of them stay in the HTML) */}
                {services.length > 1 && (
                  <div className="pit-svctabs" role="tablist" aria-label="Services">
                    {services.map((svc, i) => (
                      <button key={svc._id || svc.name} type="button" role="tab" aria-selected={svcIdx === i} className={svcIdx === i ? "on" : ""} onClick={() => setSvcIdx(i)}>{svc.name}</button>
                    ))}
                  </div>
                )}
                <div className={`pit-svcgrid${services.length > 1 ? " two tabbed" : ""}`}>
                  {services.map((svc, i) => (
                    <div key={svc._id || svc.name} className={`pit-svc${svcIdx === i ? " on" : ""}`}>
                      <h3>{svc.name}</h3>
                      <ul className="pit-rows">
                        {svc.formats.map((f) => {
                          const { label, Icon } = formatOf(f.type);
                          return (
                            <li key={f._id || f.type}>
                              {/* opens the booking page with this service + format already picked */}
                              <Link href={`${bookHref}?svc=${encodeURIComponent(svc.name)}&fmt=${encodeURIComponent(f.type)}`} className="pit-row-a">
                                <span className="pit-ic" aria-hidden="true"><Icon /></span>
                                <span className="pit-lbl">{label}</span>
                                <span className="pit-fee">{inr(f.fee)}<small> / session</small></span>
                                <span className="pit-go" aria-hidden="true">Book ›</span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
                </>
              ) : (
                <p className="pit-empty">{services ? "Fee details will be shared during booking." : "Loading fees…"}</p>
              )}
            </section>

            {/* weekly hours as a timeline: one bar per day across the therapist's working window */}
            <section className="pit-card pit-hours" id="availability" aria-labelledby="pit-hours-h">
              <div className="pit-hh">
                <h2 className="pit-h" id="pit-hours-h">Weekly hours</h2>
                <span className="pit-tz">Times in IST</span>
              </div>
              {openDays.length > 0 ? (
                <>
                  <div className="pit-hsum">
                    <span className="on">{openDays.length === 7 ? "Open all 7 days" : `Open ${openDays.length} day${openDays.length === 1 ? "" : "s"} a week`}</span>
                    {hours.part && <span>{hours.part}</span>}
                    {hours.longest && <span>Up to {hours.longest} a day</span>}
                  </div>
                  <ul className="pit-tl">
                    {week.map((d) => (
                      <li key={d.day} className={`${today === d.day ? "today" : ""}${d.times.length ? "" : " closed"}`}>
                        <span className="pit-tl-d"><span className="pit-dl">{d.day}</span><span className="pit-ds">{d.day.slice(0, 3)}</span>{today === d.day && <em>Today</em>}</span>
                        <span className="pit-tl-bar" aria-hidden="true">
                          {d.times.map((t, j) => {
                            const o = Math.max(mins(t.open), hours.start), c = Math.min(mins(t.close), hours.end);
                            return c > o ? <i key={j} style={{ left: `${((o - hours.start) / hours.span) * 100}%`, width: `${((c - o) / hours.span) * 100}%` }} /> : null;
                          })}
                        </span>
                        <span className="pit-tl-t">
                          {d.times.length ? d.times.map((t) => rangeText(t.open, t.close)).join(" · ") : "Closed"}
                        </span>
                      </li>
                    ))}
                    <li className="pit-tl-axis" aria-hidden="true">
                      <span className="pit-tl-d" />
                      <span className="pit-tl-bar">
                        {hours.ticks.map((m) => <b key={m} style={{ left: `${((m - hours.start) / hours.span) * 100}%` }}>{tickLabel(m)}</b>)}
                      </span>
                      <span className="pit-tl-t" />
                    </li>
                  </ul>
                  <Link href={bookHref} className="pit-cta pit-narrow-i">See open slots &amp; book</Link>
                </>
              ) : (
                <p className="pit-empty">Please send {firstName} a quick question to confirm current availability.</p>
              )}
            </section>

            {/* what a first session looks like — for people who have never been to therapy */}
            <section className="pit-card pit-first" aria-labelledby="pit-first-h">
              <h2 className="pit-h" id="pit-first-h">Your first session with {firstName}</h2>
              <ol className="pit-steps">
                <li><span>1</span><div><b>Pick a time</b><p>Choose a free slot and the format — video, voice call{modesHasInPerson(pageData) ? " or in person" : ""}.</p></div></li>
                <li><span>2</span><div><b>Confirm &amp; pay online</b><p>You get a confirmation by email; online sessions get a meeting link in My Sessions.</p></div></li>
                <li><span>3</span><div><b>Just talk</b><p>{firstName} gets to know you and what brings you here. Go at your own pace — everything stays confidential.</p></div></li>
              </ol>
            </section>
          </div>
      </div>
    </div>
  );
}

const PIT_CSS = `
.pit { background: #fff; padding: 6px 0 8px; font-family: inherit; }
.pit-w { max-width: 1180px; margin: 0 auto; padding: 0 32px; }
.pit-tabbar { display: flex; gap: 28px; overflow-x: auto; border-bottom: 1px solid #e4ece7; margin-bottom: 18px; scrollbar-width: none; }
.pit-tabbar::-webkit-scrollbar { display: none; }
.pit-tab { background: none; border: 0; border-bottom: 2.5px solid transparent; padding: 12px 2px; margin-bottom: -1px; cursor: pointer; white-space: nowrap;
  font-family: inherit; font-size: 15px; font-weight: 700; color: #5f6f66; transition: color .15s, border-color .15s; }
.pit-tab:hover { color: #0f3d24; }
.pit-tab.on { color: #0f3d24; border-bottom-color: #14532d; }
.pit-stack { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; } /* minmax: a wide child (the fee tabs) scrolls instead of widening every card */
.pit-card { background: #fff; border: 1px solid #e4ece7; border-radius: 16px; padding: 24px 26px; box-shadow: 0 1px 3px rgba(15,61,36,.05); }
.pit-h { font-family: inherit; font-size: 18px; font-weight: 800; color: #0f2a1d; margin: 0 0 12px; letter-spacing: -.1px; display: flex; align-items: baseline; gap: 10px; }
.pit-hrow { display: flex; align-items: center; gap: 10px; margin: 0 0 12px; }
.pit-hrow .pit-h { margin: 0; }
.pit-hrow.gap { margin-top: 22px; padding-top: 20px; border-top: 1px dashed #e3d29c; }
.pit-h.gap { margin-top: 22px; padding-top: 20px; border-top: 1px solid #eef2f0; }
/* "helps with" + "therapy approaches": soft mint fading to warm gold (green and gold bullets) */
.pit-card.pastel { background: linear-gradient(165deg, #f2faf3 0%, #fbf8e8 48%, #fbf1d3 100%); border-color: #eadfae; box-shadow: 0 4px 14px -6px rgba(176,134,30,.25); }
.pit-card.pastel .pit-h.gap { border-top: 1px dashed #e3d29c; }
.pit-card.pastel .pit-lg h3 { color: #4b6b58; }
.pit-card.pastel .pit-lg li { color: #3f5247; }
.pit-card.pastel .pit-count { background: #fffdf5; box-shadow: inset 0 0 0 1px #e6d59f; }
.pit-h small { font-size: 12.5px; font-weight: 600; color: #8f9c94; }
.pit-bio { font-size: 16px; line-height: 1.75; color: #2f3d35; margin: 0; white-space: pre-line; text-align: left; }
@media (min-width: 600px) { .pit-bio.clamp { display: -webkit-box; -webkit-line-clamp: 8; -webkit-box-orient: vertical; overflow: hidden; } }
.pit-more { margin-top: 10px; background: none; border: 0; padding: 0; color: #14532d; font-family: inherit; font-size: 14px; font-weight: 800; cursor: pointer; }
.pit-more:hover { text-decoration: underline; }
.pit-count { font-size: 12px; font-weight: 800; color: #14532d; background: #ecfdf3; border-radius: 999px; padding: 1px 8px; }
.pit-lines { display: grid; gap: 14px; }
.pit-lg h3 { font-family: inherit; font-size: 12px; font-weight: 800; letter-spacing: .5px; text-transform: uppercase; color: #5f6f66; margin: 0 0 6px; }
.pit-lg ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 24px; }
.pit-lg li { position: relative; margin: 0; padding: 5px 0 5px 16px; font-size: 14.5px; line-height: 1.5; color: #46564c; }
.pit-lg li::before { content: ""; position: absolute; left: 2px; top: 13px; width: 6px; height: 6px; border-radius: 50%; background: #22a35a; }
.pit-lg li .pit-kw { color: #0f2a1d; font-weight: 800; }
.pit-lines:not(.open) .pit-x { display: none; }
.pit-lines.gold li::before { background: #e3a83a; }
.pit-from { font-size: 12.5px; font-weight: 800; color: #7a5a10; background: #fdf3d4; border: 1px solid #ecd49a; border-radius: 999px; padding: 3px 10px; }
.pit-svcgrid { display: grid; gap: 18px; margin-top: 16px; }
.pit-svcgrid.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.pit-rows { background: #fff; }
.pit-rows li { padding: 0 !important; }
.pit-row-a { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; padding: 12px 14px; color: inherit !important; text-decoration: none !important; transition: background .15s; }
.pit-row-a:hover { background: #f6fbf8; }
.pit-go { flex-shrink: 0; font-size: 12.5px; font-weight: 800; color: #14532d; border: 1px solid #cfe6d8; border-radius: 999px; padding: 3px 10px; transition: background .15s, color .15s; }
.pit-row-a:hover .pit-go { background: #14532d; color: #fff; border-color: #14532d; }
.pit-week { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 14px; }
.pit-wd { width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; font-size: 12px; font-weight: 800; background: #eef1ef; color: #8f9c94; }
.pit-wd.on { background: #14532d; color: #fff; box-shadow: 0 3px 8px -3px rgba(22,101,52,.5); }
.pit-wd.now { box-shadow: 0 0 0 2px #fff, 0 0 0 4px #e3a83a; }
.pit-wk-sum { margin-left: 6px; font-size: 13.5px; font-weight: 700; color: #4b6b58; }
.pit-days { background: #fff; }
.pit-days li.today { background: #fffaeb !important; box-shadow: inset 4px 0 0 #e3a83a; }
.pit-days li.closed .pit-day { color: #8f9c94; font-weight: 600; }
.pit-days li.today .pit-day em { background: #e3a83a; color: #3b2a05; }
.pit-svc h3 { font-family: inherit; font-size: 15px; font-weight: 800; color: #0f2a1d; margin: 0 0 8px; }
.pit-rows, .pit-days { list-style: none; margin: 0; padding: 0; border: 1px solid #e4ece7; border-radius: 12px; overflow: hidden; }
.pit-rows li { display: flex; align-items: center; gap: 12px; padding: 12px 16px; margin: 0; border-top: 1px solid #eef2f0; }
.pit-rows li:first-child, .pit-days li:first-child { border-top: 0; }
.pit-ic { flex: 0 0 34px; height: 34px; border-radius: 10px; background: #ecfdf3; color: #14532d; display: grid; place-items: center; }
.pit-ic svg { font-size: 19px; }
.pit-lbl { flex: 1; font-size: 15px; font-weight: 600; color: #1f2d25; }
.pit-fee { font-size: 16px; font-weight: 800; color: #0f2a1d; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pit-fee small { font-size: 12.5px; font-weight: 600; color: #8f9c94; }
.pit-days li { display: flex; align-items: center; gap: 12px; padding: 12px 16px; margin: 0; border-top: 1px solid #eef2f0; }
.pit-day { flex: 0 0 150px; font-size: 15px; font-weight: 700; color: #0f2a1d; display: flex; align-items: center; gap: 8px; }
.pit-day em { font-style: normal; font-size: 11px; font-weight: 800; color: #fff; background: #16a34a; border-radius: 999px; padding: 2px 8px; }
.pit-times { flex: 1; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; }
.pit-time { white-space: nowrap; font-size: 13.5px; font-weight: 600; color: #14532d; background: #ecfdf3; border: 1px solid #c6ecd5; border-radius: 8px; padding: 4px 10px; font-variant-numeric: tabular-nums; }
.pit-off { font-size: 13.5px; color: #8f9c94; }
.pit-cta { display: inline-flex; align-items: center; justify-content: center; margin-top: 16px; height: 44px; padding: 0 22px; border-radius: 10px; background: #0f3d24; color: #fff !important; font-size: 14.5px; font-weight: 800; text-decoration: none !important; transition: background .15s; }
.pit-cta:hover { background: #14532d; }
.pit-empty { margin: 0; font-size: 14.5px; color: #5f6f66; }

/* ── 2026-12-03 redesign ── */
.pit { padding-top: 0; }
.pit-bio.clamp-m { }
.pit-m-only { display: none; }
/* fees + "see slots" button: desktop has them in the booking panel */
@media (min-width: 1024px) { .pit-narrow, .pit-narrow-i { display: none !important; } }
/* qualifications & verification */
.pit-cl { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 22px; }
.pit-cl li { display: flex; align-items: flex-start; gap: 11px; min-width: 0; }
.pit-ci { flex: 0 0 34px; height: 34px; border-radius: 10px; background: #f3f7f4; border: 1px solid #e4ece7; display: grid; place-items: center; font-size: 15px; font-weight: 800; color: #4b6b58; }
.pit-ci.ok { background: #e3f6ea; border-color: #bfe8cf; color: #15803d; }
.pit-cl small { display: block; font-size: 12px; font-weight: 700; color: #7a8a80; text-transform: uppercase; letter-spacing: .04em; }
.pit-cl b { display: block; font-size: 14.5px; font-weight: 700; color: #0f2a1d; line-height: 1.45; overflow-wrap: anywhere; }
.pit-cl li:has(.ok) { grid-column: 1 / -1; }
.pit-badges { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; padding-top: 14px; border-top: 1px solid #eef2f0; }
.pit-badge { display: inline-flex; align-items: center; gap: 6px; padding: 6px 13px; border-radius: 999px; font-size: 13.5px; font-weight: 800; text-decoration: none !important; border: 1px solid; }
.pit-badge i { font-style: normal; font-size: 14px; }
.pit-badge.bronze { background: #fbf1e6; border-color: #e7c7a4; color: #8a4f1c !important; }
.pit-badge.silver { background: #f3f5f7; border-color: #d3d9df; color: #46564c !important; }
.pit-badge.gold { background: #fdf6e3; border-color: #ecd18f; color: #8a5a06 !important; }
.pit-badge.platinum { background: #e9f7ee; border-color: #a9dcbb; color: #14532d !important; }
/* fee service tabs */
.pit-svctabs { min-width: 0; display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; margin: 14px 0 4px; padding: 3px; background: rgba(255,255,255,.7); border: 1px solid #e6dcb8; border-radius: 12px; }
.pit-svctabs::-webkit-scrollbar { display: none; }
.pit-svctabs button { flex: 1 0 auto; border: 0; background: none; border-radius: 9px; padding: 8px 12px; font-family: inherit; font-size: 13px; font-weight: 800; color: #4b6b58; cursor: pointer; white-space: nowrap; transition: background .2s, color .2s; }
.pit-svctabs button.on { background: #0f3d24; color: #fff; box-shadow: 0 4px 10px -6px rgba(15,61,36,.6); }
.pit-svcgrid.tabbed { grid-template-columns: 1fr !important; margin-top: 10px; }
.pit-svcgrid.tabbed .pit-svc { display: none; }
.pit-svcgrid.tabbed .pit-svc.on { display: block; animation: pitFade .25s ease; }
.pit-svcgrid.tabbed .pit-svc h3 { display: none; }
@keyframes pitFade { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }

/* weekly hours timeline */
.pit-hh { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.pit-hh .pit-h { margin-bottom: 10px; }
.pit-tz { font-size: 12px; font-weight: 700; color: #7a8a80; background: #f3f7f4; border: 1px solid #e4ece7; border-radius: 999px; padding: 3px 10px; white-space: nowrap; }
.pit-hsum { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 16px; }
.pit-hsum span { font-size: 13px; font-weight: 700; color: #4b6b58; background: #f6faf7; border: 1px solid #e4ece7; border-radius: 999px; padding: 4px 12px; }
.pit-hsum span.on { color: #14532d; background: #e3f6ea; border-color: #bfe8cf; }
.pit-hsum span.on::before { content: ""; display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: #22c55e; margin-right: 7px; vertical-align: 1px; }
.pit-tl { list-style: none; margin: 0; padding: 0; }
.pit-ds { display: none; }
.pit-tl li { display: grid; grid-template-columns: 124px minmax(0, 1fr) 150px; align-items: center; gap: 14px; padding: 7px 10px; margin: 0 -10px; border-radius: 10px; }
.pit-tl li.today { background: #fffaeb; box-shadow: inset 3px 0 0 #e3a83a; }
.pit-tl-d { font-size: 14px; font-weight: 800; color: #0f2a1d; display: flex; align-items: center; gap: 7px; white-space: nowrap; }
.pit-tl-d em { font-style: normal; font-size: 10.5px; font-weight: 800; color: #3b2a05; background: #ecc77d; border-radius: 999px; padding: 1px 7px; }
.pit-tl-bar { position: relative; height: 12px; border-radius: 999px; background: #eef3ef; }
.pit-tl-bar i { position: absolute; top: 0; bottom: 0; border-radius: 999px; background: linear-gradient(90deg, #1e7a4c, #14532d); min-width: 6px; }
li.today .pit-tl-bar i { background: linear-gradient(90deg, #e3a83a, #ecc77d, #e3a83a); background-size: 200% 100%; animation: pitShine 3.2s ease-in-out infinite; }
@keyframes pitShine { 0%, 100% { background-position: 0% 0; } 50% { background-position: 100% 0; } }
@media (prefers-reduced-motion: reduce) { li.today .pit-tl-bar i { animation: none; } }
.pit-tl-t { font-size: 13px; font-weight: 600; color: #2f3d35; font-variant-numeric: tabular-nums; text-align: right; }
li.closed .pit-tl-d { color: #8f9c94; font-weight: 700; }
li.closed .pit-tl-t { color: #8f9c94; }
li.closed .pit-tl-bar { background: repeating-linear-gradient(45deg, #f1f4f2 0 6px, #f8faf9 6px 12px); }
.pit-tl li.pit-tl-axis { padding-top: 2px; padding-bottom: 0; }
.pit-tl-axis .pit-tl-bar { background: none; height: 16px; }
.pit-tl-axis b { position: absolute; top: 0; transform: translateX(-50%); font-size: 11px; font-weight: 700; color: #8f9c94; white-space: nowrap; }
.pit-tl-axis b:first-child { transform: none; }
.pit-tl-axis b:last-child { transform: translateX(-100%); }

/* CYT achievement awards */
.pit-awards { display: grid; gap: 10px; margin-top: 18px; padding-top: 16px; border-top: 1px solid #eef2f0; }
.pit-award { --t1: #c98b4b; --t2: #f3d1a6; --t3: #8a4f1c; --bg: #fdf7ef;
  position: relative; overflow: hidden; display: flex; align-items: center; gap: 14px; padding: 12px 16px 12px 12px; border-radius: 14px;
  background: linear-gradient(120deg, var(--bg) 0%, #fff 60%); border: 1px solid color-mix(in srgb, var(--t1) 45%, #fff);
  text-decoration: none !important; transition: transform .2s, box-shadow .2s; }
.pit-award.silver { --t1: #9aa6b2; --t2: #e8edf2; --t3: #46564c; --bg: #f5f7f9; }
.pit-award.gold { --t1: #e3a83a; --t2: #f8e3a6; --t3: #8a5a06; --bg: #fdf8e8; }
.pit-award.platinum { --t1: #2f8f5b; --t2: #cdeedb; --t3: #14532d; --bg: #eef8f2; }
.pit-award:hover { transform: translateY(-2px); box-shadow: 0 14px 26px -18px color-mix(in srgb, var(--t3) 70%, transparent); }
/* a light sweep across the award now and then */
.pit-award::after { content: ""; position: absolute; top: 0; bottom: 0; width: 40%; left: -60%; background: linear-gradient(100deg, transparent, rgba(255,255,255,.75), transparent); transform: skewX(-18deg); animation: pitSweep 5.5s ease-in-out infinite; pointer-events: none; }
@keyframes pitSweep { 0%, 70% { left: -60%; } 100% { left: 130%; } }
.pit-medal { flex: 0 0 52px; height: 52px; border-radius: 50%; display: grid; place-items: center;
  background: conic-gradient(from 210deg, var(--t1), var(--t2), var(--t1), var(--t2), var(--t1)); box-shadow: 0 6px 14px -8px var(--t3), inset 0 0 0 2px rgba(255,255,255,.6); position: relative; }
.pit-medal::before { content: ""; position: absolute; inset: 5px; border-radius: 50%; background: #fff; box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--t1) 60%, #fff); }
.pit-medal svg { position: relative; fill: var(--t1); filter: drop-shadow(0 1px 0 rgba(255,255,255,.8)); }
.pit-aw-t { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.25; }
.pit-aw-t small { font-size: 10.5px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: var(--t3); }
.pit-aw-t b { font-family: 'Playfair Display', Georgia, serif; font-size: 17px; font-weight: 800; color: #0f2a1d; margin: 2px 0 1px; }
.pit-aw-t em { font-style: normal; font-size: 12px; color: #7a8a80; font-variant-numeric: tabular-nums; }
.pit-aw-go { flex-shrink: 0; font-size: 12.5px; font-weight: 800; color: var(--t3); border: 1px solid color-mix(in srgb, var(--t1) 50%, #fff); background: #fff; border-radius: 999px; padding: 6px 12px; white-space: nowrap; transition: background .15s, color .15s; }
.pit-award:hover .pit-aw-go { background: var(--t3); color: #fff; }
@media (max-width: 599px) {
  /* phone: medal + text on one row, the certificate button full width under them */
  .pit-award { display: grid; grid-template-columns: 52px minmax(0, 1fr); gap: 10px 12px; padding: 12px; }
  .pit-aw-go { grid-column: 1 / -1; text-align: center; }
}
/* several awards: two per row, compact (the whole card links to the certificate) */
@media (min-width: 600px) {
  .pit-awards.multi { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .pit-awards.multi .pit-award { padding: 10px 12px 10px 10px; gap: 11px; }
  .pit-awards.multi .pit-medal { flex-basis: 44px; height: 44px; }
  .pit-awards.multi .pit-medal svg { width: 20px; height: 20px; }
  .pit-awards.multi .pit-aw-t b { font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .pit-awards.multi .pit-aw-t small { font-size: 9.5px; }
  .pit-awards.multi .pit-aw-t em { font-size: 11px; }
  .pit-awards.multi .pit-aw-go { font-size: 0; padding: 0; width: 30px; height: 30px; display: grid; place-items: center; }
  .pit-awards.multi .pit-aw-go span { font-size: 15px; }
}
@media (prefers-reduced-motion: reduce) { .pit-award::after { animation: none; display: none; } }

/* first session steps */
.pit-steps { list-style: none; margin: 4px 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; position: relative; }
.pit-steps li { display: flex; gap: 12px; align-items: flex-start; position: relative; }
.pit-steps li > span { flex: 0 0 32px; height: 32px; border-radius: 50%; background: #0f3d24; color: #fff; display: grid; place-items: center; font-size: 14px; font-weight: 800; box-shadow: 0 0 0 4px #e3f3e8; }
.pit-steps b { display: block; font-size: 15px; font-weight: 800; color: #0f2a1d; margin: 4px 0 3px; }
.pit-steps p { margin: 0; font-size: 13.5px; line-height: 1.55; color: #5b6b62; }
.pit-first { background: linear-gradient(160deg, #f7fbf8 0%, #fff 70%); }
@media (max-width: 1023px) {
  .pit-steps { grid-template-columns: 1fr; gap: 14px; }
  .pit-steps li:not(:last-child)::after { content: ""; position: absolute; left: 15px; top: 38px; bottom: -12px; width: 2px; background: #d7eadc; }
}
@media (max-width: 599px) {
  /* About: about 4 lines on a phone */
  .pit-bio.clamp-m { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
  .pit-m-only { display: inline-block; }
  /* short facts two per row; long ones (qualification, verified) full width */
  .pit-cl { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 12px; }
  .pit-cl li.wide, .pit-cl li:has(.ok) { grid-column: 1 / -1; }
  .pit-cl li { gap: 9px; }
  .pit-ci { flex-basis: 30px; height: 30px; font-size: 13px; border-radius: 9px; }
  .pit-cl small { font-size: 10.5px; }
  .pit-cl b { font-size: 13.5px; }
  /* "helps with" as chips: just the keyword, no sentence */
  .pit-lg ul { display: flex; flex-wrap: wrap; gap: 7px; }
  .pit-lg li { padding: 6px 12px; border-radius: 999px; background: rgba(255,255,255,.85); border: 1px solid #dfe9d6; white-space: nowrap; font-size: 13.5px; }
  .pit-lines.gold .pit-lg li { border-color: #ecdcae; }
  .pit-lg li::before { display: none; }
  .pit-lg li .pit-ctx { display: none; }
  .pit-lg li .pit-kw { display: inline-block; font-weight: 700; }
  .pit-lg li .pit-kw::first-letter { text-transform: uppercase; }
  .pit-steps b { font-size: 14.5px; }
  /* weekly hours on a phone: day + times on one line, the bar under them */
  .pit-tl li { grid-template-columns: 1fr auto; gap: 6px 10px; padding: 9px 10px; }
  .pit-tl-bar { grid-column: 1 / -1; grid-row: 2; height: 9px; }
  .pit-tl-t { font-size: 12.5px; }
  .pit-dl { display: none; }
  .pit-ds { display: inline; }
  .pit-tl li.pit-tl-axis { grid-template-columns: 1fr; padding-top: 0; }
  .pit-tl-axis .pit-tl-d, .pit-tl-axis .pit-tl-t { display: none; }
  .pit-tl-axis .pit-tl-bar { grid-row: 1; }
}
@media (max-width: 1023px) { .pit-lg ul { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 380px) { .pit-lg li { font-size: 13px !important; } .pit-lg li .pit-kw { font-weight: 700; } }
@media (max-width: 599px) {
  .pit-w { padding: 0 14px; }
  .pit-tabbar { gap: 22px; margin-bottom: 14px; }
  .pit-tab { font-size: 14.5px; }
  .pit-stack { gap: 12px; }
  .pit-card { padding: 18px 16px; border-radius: 14px; }
  .pit-h { font-size: 17px; }
  .pit-bio { font-size: 15px; line-height: 1.7; }
  .pit-lg ul { grid-template-columns: 1fr; }
  /* one line each on a phone; a very narrow screen trims the end rather than wrapping */
  .pit-lg li { font-size: 14px; padding: 4px 0 4px 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .pit-lg li::before { top: 12px; }
  .pit-rows li, .pit-days li { padding: 11px 12px; }
  .pit-svcgrid.two { grid-template-columns: 1fr; }
  .pit-row-a { padding: 11px 12px; gap: 10px; }
  .pit-go { font-size: 0; border: 0; padding: 0 2px; }
  .pit-go::after { content: "›"; font-size: 22px; font-weight: 700; color: #14532d; line-height: 1; }
  .pit-row-a:hover .pit-go { background: none; }
  .pit-week { gap: 5px; }
  .pit-wd { width: 38px; height: 38px; font-size: 11px; }
  .pit-wk-sum { flex-basis: 100%; margin: 4px 0 0; font-size: 13px; }
  .pit-days li { align-items: flex-start; }
  .pit-day { flex-basis: 96px; font-size: 14px; flex-wrap: wrap; gap: 4px; padding-top: 3px; }
  .pit-time { font-size: 12.5px; padding: 3px 8px; }
  .pit-cta { width: 100%; }
}
`;
