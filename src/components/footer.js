import React, { useEffect, useState } from "react";
const logo1 = "/logo.png";
import ImageTag from "../utils/image-tag";
import Link from "next/link";

// Footer layout (2026-12-01): the brand and contact details on one side, the link groups beside them in balanced
// columns. Phones: each group is a row that opens on tap (the first one starts open), so the footer is a screen or
// two long instead of seven. Every link is always in the HTML, open or closed.
const GROUPS = [
  { title: "Get Started", links: [
    ["Find a Psychologist", "/view-all-therapist"],
    ["Request a Call Back", "/start"],
    ["Psychologist Near Me", "/psychologist-near-me"],
    ["Clinical Psychologist", "/clinical-psychologist"],
    ["Child Psychologist", "/child-psychologist"],
    ["Free Consultation", "/therapy-booking"],
    ["Diwali Offer: Book 1, Get 1 Free 🪔", "/festival-therapy"],
    ["Therapy Services", "/service-page"],
  ] },
  { title: "Self-Help Tools", links: [
    ["Self-Assessment", "/self-assessment"],
    ["Wellness Toolkit", "/wellness-toolkit"],
  ] },
  { title: "Learn", links: [
    ["Blog", "/blogs"],
    ["FAQs", "/faqs"],
    ["Psychologist vs Psychiatrist", "/psychologist-vs-psychiatrist-vs-counsellor"],
    ["Online vs In-Person Therapy", "/online-vs-in-person-therapy"],
    ["Ask a Psychologist", "/ask-a-psychologist"],
    ["Emergency Help", "/emergency-support"],
  ] },
  { title: "Programs", links: [
    ["Student Mentorship", "/mentorship-for-students"],
    ["Apply for Internship", "/internship-registration"],
    ["Internship Curriculum", "/internship-modules"],
    ["Pro Bono Program", "/probono-therapist"],
  ] },
  { title: "Cities We Serve", cities: true, links: [
    ["Noida", "/noida-appointment"],
    ["Mumbai", "/psychologist-in/mumbai"],
    ["Bangalore", "/psychologist-in/bangalore"],
    ["Pune", "/psychologist-in/pune"],
    ["Hyderabad", "/psychologist-in/hyderabad"],
    ["Chennai", "/psychologist-in/chennai"],
    ["Kolkata", "/psychologist-in/kolkata"],
    ["Ahmedabad", "/psychologist-in/ahmedabad"],
    ["Jaipur", "/psychologist-in/jaipur"],
    ["Lucknow", "/psychologist-in/lucknow"],
    ["Chandigarh", "/psychologist-in/chandigarh"],
    ["Delhi", "/psychologist-in/delhi"],
    ["Haridwar", "/psychologist-in/uttarakhand"],
    ["Dehradun", "/psychologist-in/uttarakhand"],
    ["Rishikesh", "/psychologist-in/uttarakhand"],
    ["Haldwani", "/psychologist-in/uttarakhand"],
    ["Help Choosing a Therapist", "/psychologist-in-noida-delhi", "wide"],
  ] },
  { title: "Corporate", links: [
    ["About Us", "/about-us"],
    ["Careers", "/careers"],
    ["Corporate Wellness", "/for-business"],
    ["Get in Touch", "/contact-us"],
  ] },
  { title: "Member Portals", links: [
    ["Client Login", "/login"],
    ["Client Sign Up", "/register"],
    ["Therapist Join Us", "/therapist-registration"],
    ["Collaboration for Noida", "/collaborate-noida"],
    ["Trainee Login", "/supervision-login"],
  ] },
  { title: "International Clients", links: [
    ["Request an Appointment", "/appointment"],
    ["Book an Online Session", "/therapy-booking"],
    ["Browse Our Therapists", "/view-all-therapist"],
    ["Emergency Support", "/emergency-support"],
  ] },
];

const PHONE_MQ = "(max-width: 767px)";

export default function Footer() {
  const currentYear = new Date().getFullYear();
  // phones: which groups are open. Before the page is interactive the CSS shows the first group open on its own.
  const [open, setOpen] = useState([0]);
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(PHONE_MQ);
    const on = () => setPhone(mq.matches);
    on();
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  const toggle = (i) => setOpen((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i]));

  return (
    <footer className="rbt-footer footer-style-1 cyt-footer-academic">
      <style dangerouslySetInnerHTML={{ __html: `
        html, body { background-color: #0f1a13 !important; }
        .cyt-footer-academic { background: #0f1a13; border-top: 3px solid #e3a83a; overscroll-behavior-y: none; }
        .cyt-footer-academic ul { list-style: none; margin: 0; padding: 0; }
        .cyt-footer-academic li { margin: 0; padding: 0; }

        /* brand on the left, link groups in balanced columns on the right */
        .cyt-footer-academic .ft-main { display: grid; grid-template-columns: 290px minmax(0, 1fr); gap: 36px 56px; padding-top: 56px; padding-bottom: 28px; align-items: start; }
        .cyt-footer-academic .footer-logo-chip { display: inline-block; background: #fff; border-radius: 10px; padding: 10px 14px; line-height: 0; }
        .cyt-footer-academic .footer-logo-chip img { max-width: 100%; width: 180px; height: auto; }
        .cyt-footer-academic .ft-tagline { margin: 14px 0 0; padding: 0; color: rgba(255,255,255,.68); font-size: 15px; line-height: 1.6; max-width: 30ch; }
        .cyt-footer-academic .ft-contact { display: grid; gap: 12px; margin-top: 22px; }
        .cyt-footer-academic .ft-contact li { display: flex; align-items: flex-start; gap: 12px; color: #fff; font-size: 14px; line-height: 1.45; }
        .cyt-footer-academic .ft-contact i { flex: none; width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; background: rgba(255,255,255,.08); color: #7fd8a5; font-size: 14px; }
        .cyt-footer-academic .ft-contact a, .cyt-footer-academic .ft-contact span { color: #fff !important; padding-top: 6px; min-width: 0; overflow-wrap: anywhere; }
        .cyt-footer-academic .ft-contact a:hover { color: #e3a83a !important; }
        .cyt-footer-academic .ft-wa { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 44px; margin-top: 20px; padding: 0 18px; border-radius: 12px; background: #1e7a4c; color: #fff !important; font-size: 14.5px; font-weight: 800; text-decoration: none !important; transition: background .18s ease, transform .18s ease; }
        .cyt-footer-academic .ft-wa:hover { background: #24915b; transform: translateY(-1px); }
        .cyt-footer-academic .ft-call { display: none; }

        .cyt-footer-academic .ft-groups { column-count: 4; column-gap: 36px; }
        .cyt-footer-academic .ft-g { break-inside: avoid; -webkit-column-break-inside: avoid; page-break-inside: avoid; padding-bottom: 28px; }
        .cyt-footer-academic .ft-title { margin: 0 0 14px; padding: 0 0 6px; display: inline-block; color: #7fd8a5 !important; font-size: 14px; line-height: 1.3; font-weight: 800 !important; letter-spacing: .2px; border-bottom: 2px solid #e3a83a; }
        .cyt-footer-academic .ft-g-btn { all: unset; display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; box-sizing: border-box; cursor: pointer; }
        .cyt-footer-academic .ft-link { display: grid; gap: 10px; }
        .cyt-footer-academic .ft-link a { color: rgba(255,255,255,.76) !important; font-size: 14px; line-height: 1.35; text-decoration: none !important; transition: color .15s ease; }
        .cyt-footer-academic .ft-link a:hover { color: #e3a83a !important; }
        .cyt-footer-academic .ft-cities { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 14px; }
        .cyt-footer-academic .ft-cities .wide { grid-column: 1 / -1; margin-top: 4px; }
        .cyt-footer-academic .ft-cities .wide a { color: #7fd8a5 !important; font-weight: 700; }

        .cyt-footer-academic .disclaimer-bar { background: #0a1310 !important; border-top: 1px solid rgba(255,255,255,.08) !important; border-bottom: 1px solid rgba(255,255,255,.08); padding: 30px 0 26px !important; }
        .cyt-footer-academic .disclaimer-bar .fw-bold { color: #7fd8a5 !important; }
        .cyt-footer-academic .legal-block { text-align: left; }
        .cyt-footer-academic .legal-block .ft-legal-h { color: #7fd8a5 !important; font-size: 13px; line-height: 1.4; margin: 0 0 8px; font-weight: 800; letter-spacing: .3px; }
        .cyt-footer-academic .legal-block p { color: rgba(255,255,255,.55) !important; font-size: 12px; line-height: 1.7; letter-spacing: .2px; text-align: left; }
        .cyt-footer-academic .legal-block p + p { margin-top: 8px; }

        .cyt-footer-academic .ft-bottom { display: flex; align-items: center; justify-content: space-between; gap: 12px 28px; flex-wrap: wrap; padding-top: 20px; padding-bottom: 22px; }
        .cyt-footer-academic .ft-bottom p { margin: 0; padding: 0; color: rgba(255,255,255,.6) !important; font-size: 14px !important; font-weight: 500 !important; }
        .cyt-footer-academic .ft-bottom p a { color: #fff !important; font-weight: 700 !important; }
        .cyt-footer-academic .ft-legal-links { display: flex; flex-wrap: wrap; gap: 8px 22px; }
        .cyt-footer-academic .ft-legal-links a { color: #fff !important; font-size: 14px !important; font-weight: 600 !important; text-decoration: none !important; }
        .cyt-footer-academic .ft-bottom a:hover { color: #e3a83a !important; }

        /* iPad landscape / small laptops: three columns of links */
        @media (min-width: 1024px) and (max-width: 1199px) {
          .cyt-footer-academic .ft-main { grid-template-columns: 276px minmax(0, 1fr); gap: 32px 32px; padding-top: 44px; }
          .cyt-footer-academic .ft-contact li { font-size: 13.5px; gap: 10px; }
          .cyt-footer-academic .ft-groups { column-count: 3; column-gap: 28px; }
        }
        /* iPad portrait: the brand and contact details across the top, three columns of links below */
        @media (min-width: 768px) and (max-width: 1023px) {
          .cyt-footer-academic .ft-main { grid-template-columns: minmax(0, 1fr); gap: 28px; padding-top: 40px; padding-bottom: 12px; }
          .cyt-footer-academic .ft-brand { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); gap: 8px 36px; align-items: start; padding-bottom: 26px; border-bottom: 1px solid rgba(255,255,255,.1); }
          .cyt-footer-academic .ft-brand-id { grid-column: 1; }
          .cyt-footer-academic .ft-contact { grid-column: 2; grid-row: 1 / span 2; margin-top: 0; }
          .cyt-footer-academic .ft-wa { grid-column: 1; justify-self: start; margin-top: 12px; }
          .cyt-footer-academic .ft-groups { column-count: 3; column-gap: 28px; }
          .cyt-footer-academic .ft-g { padding-bottom: 24px; }
        }
        /* phones: brand, two contact buttons, then one row per group that opens on tap */
        @media (max-width: 767px) {
          .cyt-footer-academic .ft-main { grid-template-columns: minmax(0, 1fr); gap: 22px; padding-top: 32px; padding-bottom: 8px; }
          .cyt-footer-academic .footer-logo-chip img { width: 160px; }
          .cyt-footer-academic .ft-tagline { max-width: none; margin-top: 12px; }
          .cyt-footer-academic .ft-brand { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 10px; }
          .cyt-footer-academic .ft-brand-id, .cyt-footer-academic .ft-contact { grid-column: 1 / -1; }
          .cyt-footer-academic .ft-contact { order: 3; margin-top: 16px; gap: 10px; }
          .cyt-footer-academic .ft-contact .ft-c-phone { display: none; }
          .cyt-footer-academic .ft-call, .cyt-footer-academic .ft-wa { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 46px; margin-top: 18px; padding: 0 10px; border-radius: 12px; font-size: 14.5px; font-weight: 800; text-decoration: none !important; }
          .cyt-footer-academic .ft-call { background: #fff; color: #14532d !important; }
          .cyt-footer-academic .ft-groups { column-count: 1; border-top: 1px solid rgba(255,255,255,.12); }
          .cyt-footer-academic .ft-g { padding: 0; border-bottom: 1px solid rgba(255,255,255,.12); }
          .cyt-footer-academic .ft-title { position: relative; display: flex; align-items: center; width: 100%; min-height: 52px; margin: 0; padding: 0 28px 0 0; border-bottom: 0; font-size: 15px; color: #fff !important; box-sizing: border-box; }
          .cyt-footer-academic .ft-title::after { content: ""; position: absolute; right: 6px; top: 50%; width: 8px; height: 8px; margin-top: -7px; border-right: 2px solid rgba(255,255,255,.6); border-bottom: 2px solid rgba(255,255,255,.6); transform: rotate(45deg); transition: transform .2s ease; pointer-events: none; }
          .cyt-footer-academic .ft-g-btn { min-height: 52px; margin-right: -28px; padding-right: 28px; }
          .cyt-footer-academic .ft-g.open .ft-title, .cyt-footer-academic .ft-g.open .ft-g-btn { color: #7fd8a5 !important; }
          .cyt-footer-academic .ft-g.open .ft-title::after { transform: rotate(-135deg); margin-top: -2px; }
          .cyt-footer-academic .ft-g-btn:focus-visible { outline: 2px solid #e3a83a; outline-offset: -2px; border-radius: 6px; }
          .cyt-footer-academic .ft-link { display: none; gap: 0; padding: 0 0 12px; }
          .cyt-footer-academic .ft-g.open .ft-link { display: grid; }
          .cyt-footer-academic .ft-link a { display: block; padding: 9px 0; font-size: 14.5px; }
          .cyt-footer-academic .ft-cities { gap: 0 14px; }
          .cyt-footer-academic .disclaimer-bar { padding: 24px 0 20px !important; margin-top: 20px; }
          .cyt-footer-academic .legal-block p { font-size: 11px; line-height: 1.6; }
          .cyt-footer-academic .ft-bottom { flex-direction: column; align-items: flex-start; gap: 12px; padding-top: 18px; padding-bottom: 22px; }
          .cyt-footer-academic .ft-bottom p { font-size: 13px !important; }
          .cyt-footer-academic .ft-legal-links { gap: 8px 18px; }
          .cyt-footer-academic .ft-legal-links a { font-size: 13px !important; }
        }
      ` }} />

      <div className="container ft-main">
        {/* Brand and contact details */}
        <div className="ft-brand">
          <div className="ft-brand-id">
            <Link href="/" className="footer-logo-chip">
              <ImageTag alt="Choose Your Therapist" height={"60"} width={"180"} src={logo1} />
            </Link>
            <p className="ft-tagline">Professional mental health support at your fingertips.</p>
          </div>
          <ul className="ft-contact">
            <li className="ft-c-phone"><i className="feather-phone" aria-hidden="true" /><a href="tel:+918077757951">Call +91 80777 57951</a></li>
            <li><i className="feather-mail" aria-hidden="true" /><a href="mailto:Chooseyourtherapist@gmail.com">Chooseyourtherapist@gmail.com</a></li>
            <li><i className="feather-map-pin" aria-hidden="true" /><span>Sector 51, Noida, Uttar Pradesh, India</span></li>
          </ul>
          {/* phones: Call and WhatsApp side by side (the phone number line above is hidden there) */}
          <a className="ft-call" href="tel:+918077757951"><i className="feather-phone" aria-hidden="true" /> Call us</a>
          <a className="ft-wa" href="https://wa.me/918077757951" target="_blank" rel="noopener noreferrer"><i className="feather-message-circle" aria-hidden="true" /> WhatsApp us</a>
        </div>

        {/* Link groups */}
        <nav className="ft-groups" aria-label="Footer">
          {GROUPS.map((g, i) => {
            const isOpen = open.includes(i);
            const id = `ft-g-${i}`;
            return (
              <div key={g.title} className={`ft-g${isOpen ? " open" : ""}`}>
                <p className="ft-title">
                  {phone
                    ? <button type="button" className="ft-g-btn" aria-expanded={isOpen} aria-controls={id} onClick={() => toggle(i)}>{g.title}</button>
                    : g.title}
                </p>
                <ul id={id} className={`ft-link${g.cities ? " ft-cities" : ""}`}>
                  {g.links.map(([label, href, cls], k) => <li key={`${href}-${k}`} className={cls}><Link href={href}>{label}</Link></li>)}
                </ul>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Clean Disclaimer Bar */}
      <div className="disclaimer-bar">
        <div className="container">
          <div className="legal-block">
            <p className="ft-legal-h">Disclaimer</p>
            <p className="mb-0">
              The information available on this website — including but not limited to articles, blogs, self-assessment tools, wellness resources, FAQs and other content (&quot;Content&quot;) — is published by Choose Your Therapist solely for informational purposes and is not a substitute for professional medical or psychological advice, diagnosis or treatment.
            </p>
            <p className="mb-0">
              The Content must not be construed as therapy, medical advice, diagnosis or prescription. We strongly advise you to consult a qualified, licensed mental health professional regarding your specific condition or treatment. Reliance on any information on this website is solely at your own discretion and risk. For a medical or psychiatric emergency, contact your nearest hospital or <span className="fw-bold">Tele Manas: 1800-89-14416</span> immediately.
            </p>
          </div>
        </div>
      </div>

      {/* Copyright strip */}
      <div className="container ft-bottom">
        <p>© {currentYear} <Link href="/">Choose Your Therapist LLP</Link>. All Rights Reserved.</p>
        <div className="ft-legal-links">
          <Link href="/terms-conditions">Terms of Service</Link>
          <Link href="/privacy-policy">Privacy Policy</Link>
          <Link href="/cancellation-policy">Cancellation Policy</Link>
          <a href="#cookie-settings" role="button" onClick={(e) => { e.preventDefault(); window.dispatchEvent(new Event("cyt:cookie-settings")); }}>Cookie settings</a>
        </div>
      </div>
    </footer>
  );
}
