import React from "react";
import { imagePath } from "../../utils/url";

/**
 * Leadership notes — a short personal message per person, shown side by side
 * (stacked on phones) so nobody has to find a slider to read the second one.
 * No card boxes: each note sits straight on the white section, the two
 * columns split by a thin line. Sits right under Our Story. To add someone,
 * append to NOTES; `focus` is the object-position that keeps their face in
 * the round photo.
 */
const NOTES = [
  {
    id: "deepak-kumar",
    kicker: "A Note From Our Founder",
    name: "Mr. Deepak Kumar",
    role: "Founder & Director, Choose Your Therapist LLP",
    // Same photo as his therapist directory card.
    img: `${imagePath}/2bbed01e-4c05-4d99-aa6a-7c1f2053cfa5_profile-picture.jpg`,
    focus: "50% 18%",
    note:
      "When I started Choose Your Therapist in 2020, mental health support in India was hard to find, harder to trust, and hardest to afford. I built this platform because reaching out for help should never be the hardest part of healing. Every therapist on our network is personally verified, every session is confidential, and every person who comes to us is met with care — not judgment.",
  },
  {
    id: "shubham-kumar",
    kicker: "A Note From Our Founding Member",
    name: "Mr. Shubham Kumar",
    role: "Associate Psychologist & Founding Member",
    img: "/images/team/shubham-kumar.jpg",
    focus: "55% 20%",
    note:
      "As a psychologist, I see every day how much courage it takes to book that first session. As a founding member, I make sure nothing gets in the way once you do — the right therapist match, sessions that start on time, clear communication, and a team that follows up and genuinely listens. Behind every booking on CYT are people who treat your trust as a responsibility, not a transaction.",
  },
];

const styles = `
  .dn-section {
    background: #fff;
    padding: clamp(52px, 8vw, 88px) 0;
  }
  .dn-wrap {
    max-width: 1120px;
    margin: 0 auto;
    padding: 0 clamp(20px, 5vw, 48px);
  }
  .dn-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: clamp(36px, 6vw, 72px);
    position: relative;
  }
  .dn-grid::before {
    content: "";
    position: absolute;
    top: 6px; bottom: 6px; left: 50%;
    width: 1px;
    background: #e6ede0;
  }

  .dn-item { display: flex; flex-direction: column; scroll-margin-top: 90px; }

  .dn-kicker {
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: #3c7a4a;
    margin: 0 0 18px;
    display: inline-flex;
    align-items: center;
    gap: 12px;
  }
  .dn-kicker::before { content: ""; width: 28px; height: 2px; background: #e3a83a; display: inline-block; flex-shrink: 0; }

  /* the theme styles every <blockquote> as a bordered, padded box — undo it */
  .dn-section .dn-quote {
    position: relative;
    margin: 0 0 24px;
    padding: 0 0 0 30px;
    border: 0;
    border-radius: 0;
    background: none;
    box-shadow: none;
    flex: 1;
  }
  .dn-section .dn-quote::before {
    content: "\\201C";
    position: absolute;
    left: -2px; top: -16px;
    width: auto; height: auto;
    z-index: 0;
    transform: none;   /* theme flips + greys every blockquote::before */
    filter: none;
    background: none;
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 58px;
    line-height: 1;
    color: #e3a83a;
  }
  /* Same type as the About The Platform columns, so the page reads in one font. */
  .dn-note {
    font-size: 15px;
    line-height: 1.85;
    color: #2b3d2a;
    margin: 0;
  }

  .dn-sign { display: flex; align-items: center; gap: 14px; padding-left: 30px; }
  .dn-photo {
    width: 64px; height: 64px;
    flex-shrink: 0;
    border-radius: 50%;
    object-fit: cover;
    border: 3px solid #fff;
    box-shadow: 0 0 0 2px #e3a83a, 0 10px 22px -12px rgba(15, 61, 36, 0.45);
    background: #eef3ea;
  }
  .dn-sign-name {
    font-family: Georgia, 'Times New Roman', serif;
    font-weight: 700; font-size: 17px; color: #0f3d24;
    line-height: 1.25;
  }
  .dn-sign-role { font-size: 12.5px; color: #6b7a63; margin-top: 3px; line-height: 1.45; }

  /* Phone + iPad portrait: one note under the other, divider goes across */
  @media (max-width: 860px) {
    .dn-grid { grid-template-columns: 1fr; gap: 0; }
    .dn-grid::before { display: none; }
    .dn-item + .dn-item { border-top: 1px solid #e6ede0; margin-top: 36px; padding-top: 36px; }
  }
  @media (max-width: 480px) {
    .dn-kicker { font-size: 11px; letter-spacing: 0.1em; gap: 10px; }
    .dn-kicker::before { width: 20px; }
    .dn-sign { padding-left: 0; }
    .dn-section .dn-quote { padding: 22px 0 0; }
    .dn-section .dn-quote::before { left: -2px; top: -12px; font-size: 52px; }
    .dn-note { font-size: 14.5px; }
    .dn-photo { width: 56px; height: 56px; }
  }
`;

export default function DirectorNote() {
  return (
    <>
      {/* dangerouslySetInnerHTML, not a string child: React escapes quotes
          in <style> text children but browsers don't un-escape them, so a
          string child hydration-mismatches. */}
      <style dangerouslySetInnerHTML={{ __html: styles }} />

      <section className="dn-section" aria-label="Notes from our leadership">
        <div className="dn-wrap">
          <div className="dn-grid">
            {NOTES.map((p) => (
              <article key={p.id} id={p.id} className="dn-item">
                <h2 className="dn-kicker">{p.kicker}</h2>
                <blockquote className="dn-quote">
                  <p className="dn-note">{p.note}</p>
                </blockquote>
                <div className="dn-sign">
                  <img
                    className="dn-photo"
                    src={p.img}
                    alt={`${p.name}, ${p.role}`}
                    style={{ objectPosition: p.focus }}
                    width="64"
                    height="64"
                    loading="lazy"
                  />
                  <div>
                    <div className="dn-sign-name">{p.name}</div>
                    <div className="dn-sign-role">{p.role}</div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
