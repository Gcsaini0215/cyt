import React, { useState, useEffect } from "react";
import { usePublicStats, sessionsText, ratingText, reviewsText } from "../utils/public-stats";
import { useRouter } from "next/router";
import Head from "next/head";
import dynamic from "next/dynamic";
import { createPortal } from "react-dom";
import PackageModal, { PACKAGES, inr, perDay } from "../components/therapist/package-modal";
import Link from "next/link";
import MyNavbar from "../components/navbar";
import PhotoHero from "../components/global/photo-hero";
import Footer from "../components/footer";
import { RegistrationsRow } from "../components/about/registrations";
import FaqBlock from "../components/seo/faq-block";
import OtpInput from "../components/global/otp-input";
import { siteCardUrl } from "../utils/og-urls";

// how much of each session fee the therapist keeps — shared with /therapist-how-it-works
import { SHARE_STEPS } from "../utils/therapist-share";
function ShareLadder({ compact = false }) {
  return (
    <div className={`trs-share${compact ? " compact" : ""}`}>
      <div className="trs-share-h"><b>You keep 70% — and more as you grow</b><span>Your share of every session fee, by level</span></div>
      <ol>
        {SHARE_STEPS.map((x) => (
          <li key={x.you}>
            <span className="trs-share-row"><span className="trs-share-bar"><i style={{ width: `${x.you}%` }}><em>You {x.you}%</em></i></span><small>CYT {x.cyt}%</small></span>
            <span className="trs-share-txt"><b>{x.when}</b>{x.how}</span>
          </li>
        ))}
      </ol>
      <p>Each session keeps the share it was completed at. If your average rating drops under 4★, CYT&apos;s share is 30% until it&apos;s back to 4★. CYT never keeps less than 7%.</p>
    </div>
  );
}

// the share card: the same style as the home page (real therapist photos), with the joining headline
const JOIN_CARD = siteCardUrl("join");
const PAGE_URL = "https://www.chooseyourtherapist.in/therapist-registration";
// the answers psychologists look for before signing up — shown on the page and as FAQPage schema.
// Written answer-first (the first sentence answers the question on its own) so search snippets and AI
// answers can quote one line. Every fact here is also on the page (packages, share levels, steps).
const JOIN_FAQ = [
  { q: "How do I join Choose Your Therapist as a psychologist?", a: "Apply online on this page in about 5 minutes: add your details, your practice and three documents (resume, degree certificate and a photo ID), then choose a listing package. The CYT team verifies your documents, usually within 1–2 business days, and you pay for your listing only after you're approved." },
  { q: "Who can join Choose Your Therapist?", a: "Counselling psychologists, clinical psychologists, psychiatrists, counsellors and special educators practising in India (or Indian practitioners abroad) with a relevant degree or diploma. Every application is checked by the CYT team before the profile goes live." },
  { q: "Is it free to apply?", a: "Yes. Applying is free and nothing is charged when you apply. You pay for your listing package only after your profile is approved." },
  { q: "How much does it cost to be listed?", a: "Listing plans are ₹999 for a month, ₹4,999 for 6 months and ₹7,300 for 12 months, paid only after your profile is approved. Longer plans add priority placement in the directory and a Top Pick badge." },
  { q: "How much do I earn from each booking?", a: "You keep 70% of every session fee from day one (30% to CYT), and your share rises as you earn achievements on CYT — 75%, 80%, 85%, and up to 93% for the most experienced, well-reviewed therapists. Each session keeps the share it was completed at." },
  { q: "Can I set my own session fees?", a: "Yes. You set your own fee for each service and each format — video, audio or in person — and you can change it from your dashboard." },
  { q: "What documents do I need to apply?", a: "Your resume or CV (PDF or DOC), your degree or diploma certificate, and a photo ID such as Aadhaar, PAN, Voter ID, passport or driving licence. An RCI registration number is welcome if you have one. Your photo ID is used to verify you and is never shown publicly." },
  { q: "How long does verification take?", a: "Usually 1–2 business days. You can check where your application is at any time from this page with your email, and you get an email when your profile is approved and goes live." },
  { q: "Can I see clients online and in person?", a: "Yes. Choose video, audio and in-person sessions in your profile. For in-person sessions you place your practice on a map — clients see only the area until they book, and you choose whether your clinic's exact pin is shown." },
  { q: "How do clients book and pay?", a: "Clients pick a free time from the availability you set, and pay online when they book. You get the booking by email and on your dashboard; online sessions get a Google Meet link when you connect your Google account." },
  { q: "What happens if my rating drops?", a: "If your average rating drops under 4★, CYT's share is 30% until it is back to 4★. CYT never keeps less than 7% of a session fee." },
  { q: "Can I finish my application later?", a: "Yes. Your progress is saved on the device you started on, so you can come back and continue; documents have to be picked again. If you stop part-way, the CYT team may call or WhatsApp you to help you finish." },
  { q: "I'm already listed — where do I sign in?", a: "Sign in to your practice at chooseyourtherapist.in/login with the email you applied with; a one-time code is sent to your email, so there is no password to remember." },
];

// One @graph: the page, the listing service with its real prices, how to apply, and the breadcrumb.
// (FAQPage comes from <FaqBlock> with the same JOIN_FAQ list.)
const SITE = "https://www.chooseyourtherapist.in";
const PAGE_MODIFIED = "2026-12-02";
const JOIN_SCHEMA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${PAGE_URL}#page`,
      url: PAGE_URL,
      name: "Join Choose Your Therapist as a psychologist or therapist",
      description: "Psychologists and counsellors in India: apply free in 5 minutes, get a verified profile and online or in-person bookings, and keep 70% to 93% of every session fee. Listing from ₹999, paid only after approval.",
      inLanguage: "en-IN",
      dateModified: PAGE_MODIFIED,
      audience: { "@type": "Audience", audienceType: "Psychologists, counsellors, psychiatrists and special educators in India" },
      isPartOf: { "@type": "WebSite", "@id": `${SITE}#website`, name: "Choose Your Therapist", url: SITE },
      publisher: { "@id": `${SITE}#organization` },
      about: { "@id": `${PAGE_URL}#service` },
      mainEntity: { "@id": `${PAGE_URL}#service` },
      primaryImageOfPage: { "@type": "ImageObject", url: JOIN_CARD, width: 1200, height: 630 },
      breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` },
      // the short answer blocks a voice assistant / AI answer can read out
      speakable: { "@type": "SpeakableSpecification", cssSelector: [".phx-lead", ".tj-glance-sum"] },
    },
    {
      "@type": "Service",
      "@id": `${PAGE_URL}#service`,
      name: "Therapist listing on Choose Your Therapist",
      serviceType: "Online directory listing and booking platform for psychologists and therapists",
      description: "A verified therapist profile in the Choose Your Therapist directory with online (video, audio) and in-person bookings, online payments, invoices, client notes and a therapist dashboard. Therapists set their own fees and keep 70% of every session fee, rising to up to 93%.",
      provider: { "@type": "Organization", "@id": `${SITE}#organization`, name: "Choose Your Therapist", url: SITE },
      areaServed: { "@type": "Country", name: "India" },
      audience: { "@type": "Audience", audienceType: "Psychologists, counsellors, psychiatrists and special educators" },
      offers: {
        "@type": "AggregateOffer",
        priceCurrency: "INR",
        lowPrice: Math.min(...PACKAGES.map((p) => p.amount)),
        highPrice: Math.max(...PACKAGES.map((p) => p.amount)),
        offerCount: PACKAGES.length,
        offers: PACKAGES.map((p) => ({
          "@type": "Offer",
          name: `${p.label} listing`,
          price: p.amount,
          priceCurrency: "INR",
          description: `${p.label} listing. Paid only after the profile is approved.`,
          eligibleDuration: { "@type": "QuantitativeValue", value: Math.max(1, Math.round(p.days / 30)), unitCode: "MON" },
          url: PAGE_URL,
          availability: "https://schema.org/InStock",
        })),
      },
    },
    {
      "@type": "HowTo",
      "@id": `${PAGE_URL}#howto`,
      name: "How to join Choose Your Therapist as a psychologist",
      description: "Apply online in about 5 minutes; the CYT team verifies you and you pay for your listing only after approval.",
      totalTime: "PT5M",
      estimatedCost: { "@type": "MonetaryAmount", currency: "INR", value: 0 },
      supply: [
        { "@type": "HowToSupply", name: "Resume or CV (PDF or DOC)" },
        { "@type": "HowToSupply", name: "Degree or diploma certificate" },
        { "@type": "HowToSupply", name: "Photo ID (Aadhaar, PAN, Voter ID, passport or driving licence)" },
      ],
      step: [
        { "@type": "HowToStep", position: 1, name: "Add your details", text: "Enter your full name, email and 10-digit mobile number.", url: `${PAGE_URL}#apply` },
        { "@type": "HowToStep", position: 2, name: "Describe your practice", text: "Choose your profile type and session mode (online, in person or both), write 50–250 words about yourself, and pin your clinic on the map for in-person sessions.", url: `${PAGE_URL}#apply` },
        { "@type": "HowToStep", position: 3, name: "Upload documents", text: "Upload your resume, your highest qualification certificate and a photo ID (each file up to 5MB).", url: `${PAGE_URL}#apply` },
        { "@type": "HowToStep", position: 4, name: "Choose a package and verify your email", text: "Pick a 1, 6 or 12-month listing package (paid only after approval), accept the terms, then enter the 6-digit code sent to your email. The CYT team reviews your documents within 1–2 business days.", url: `${PAGE_URL}#apply` },
      ],
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${PAGE_URL}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Join as a therapist", item: PAGE_URL },
      ],
    },
  ],
};
const BookingPopup = dynamic(() => import("../components/global/booking-popup"), { ssr: false });
import { therapistRegistrationUrl, verifyOtpUrl, checkTherapistEmailUrl, checkTherapistStatusUrl, resendTherapistOtpUrl, SubmitConsultationUrl } from "../utils/url";
import { postData, postFormData, postFormUrlEncoded } from "../utils/actions";

// Drop-off leads (2026-12-02): once someone finishes step 1, their name / email / mobile go to the team's
// lead list (the same /save-lead the "Need help joining CYT?" popup uses — it only emails the CYT team), so
// a therapist who stops half-way can be called and helped to finish. Once per email per device; it never
// blocks the form and a failure is silent. Step 1 tells them this may happen.
const LEAD_KEY = "cyt_ther_reg_lead";
function saveStartedLead(f) {
  const email = f.email.trim().toLowerCase();
  try { if (localStorage.getItem(LEAD_KEY) === email) return; } catch { /* storage blocked */ }
  postFormUrlEncoded(SubmitConsultationUrl, {
    name: f.name.trim(),
    phone: f.phone,
    email,
    subject: "Therapist application started",
    concern: "Started the therapist application (finished step 1 of 4: name, email, mobile) — call to help them finish. Marked converted automatically if they submit it.",
    source: "Therapist registration · started",
  }).then((res) => {
    if (res?.status) {
      try {
        localStorage.setItem(LEAD_KEY, email);
        localStorage.setItem("cyt_lead_sent", String(Date.now())); // the "Need help joining?" popup stays shut
      } catch { /* ignore */ }
    }
  }).catch(() => { /* not the visitor's problem */ });
}

const MapPicker = dynamic(() => import("../components/therapist/map-picker"), { ssr: false });

const PROFILE_TYPES = ["Counselling Psychologist", "Psychiatrist", "Clinical Psychologist", "Special Educator"];
const MODES = [
  { label: "Virtual", value: "1", icon: "feather-video" },
  { label: "In-Person", value: "2", icon: "feather-map-pin" },
  { label: "Both", value: "3", icon: "feather-globe" },
];
const ABOUT_MIN = 50;
const ABOUT_MAX = 250;
const wordCount = (t) => (t || "").trim().split(/\s+/).filter(Boolean).length;
const needsAddress = (mode) => mode === "2" || mode === "3";
const ID_CARD_TYPES = ["Aadhar Card", "PAN Card", "Voter ID", "Passport", "Driving License"];
const MAX_FILE_MB = 5;

// a PDF / Word file with the right extension and type, from its first bytes (null if it isn't one)
const DOC_TYPES = { pdf: "application/pdf", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
async function fixDocType(file) {
  try {
    const b = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const hex = Array.from(b).map((x) => x.toString(16).padStart(2, "0")).join("");
    const named = (file.name || "").match(/\.(pdf|docx?)$/i)?.[1]?.toLowerCase();
    const kind = hex.startsWith("25504446") ? "pdf" : hex.startsWith("d0cf11e0") ? "doc" : hex.startsWith("504b0304") ? (named === "doc" ? "doc" : "docx") : null;
    if (!kind) return null;
    const base = (file.name || "document").replace(/\.[^.]*$/, "") || "document";
    if (named === kind && file.type === DOC_TYPES[kind]) return file;
    return new File([file], `${base}.${kind}`, { type: DOC_TYPES[kind], lastModified: file.lastModified || Date.now() });
  } catch (e) { return null; }
}

// photo → JPEG, longest side ≤ 2000px (readable for verification, well under the 5MB limit). Returns null if the
// browser can't read the image (e.g. HEIC outside Safari).
async function toJpeg(file, max = 2000) {
  try {
    const url = URL.createObjectURL(file);
    const img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = url; });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.85));
    if (!blob) return null;
    const name = `${(file.name || "photo").replace(/\.[^.]+$/, "")}.jpg`;
    return new File([blob], name, { type: "image/jpeg", lastModified: Date.now() });
  } catch (e) { return null; }
}
const DRAFT_KEY = "cyt_therapist_reg_draft";

// Four short steps; each validates only its own fields. The package (the money question) comes LAST —
// it used to be the first thing a visitor saw, before they had put in anything (2026-12-02).
const FORM_STEPS = [
  { key: "details", label: "Your details", icon: "feather-user" },
  { key: "practice", label: "Your practice", icon: "feather-briefcase" },
  { key: "documents", label: "Documents", icon: "feather-upload-cloud" },
  { key: "package", label: "Package", icon: "feather-package" },
];
const STEP_COUNT = FORM_STEPS.length;
const stepKey = (n) => FORM_STEPS[n - 1]?.key;

// The 10-digit Indian mobile number out of whatever was typed or pasted
// ("+91 98765 43210" and "098765 43210" both → 9876543210).
const cleanPhone = (raw) => {
  let d = String(raw || "").replace(/\D/g, "");
  if (d.length > 10 && d.startsWith("91")) d = d.slice(2);
  else if (d.length > 10 && d.startsWith("0")) d = d.replace(/^0+/, "");
  return d.slice(0, 10);
};
const RESEND_COOLDOWN = 30;

// Earnings example: starting share
const START_SHARE = 0.7;
const TOP_SHARE = 0.93;
const WEEKS_PER_MONTH = 4.33;
const inrN = (n) => `₹${Math.round(n).toLocaleString("en-IN")}`;
// the monthly subscription (₹999) — the price a listing starts at. No per-month breakdown of the longer plans anywhere.
const MONTHLY_PK = PACKAGES.find((p) => p.id === "1_month") || PACKAGES[0];



const JOURNEY_STEPS = [
  { label: "Application", icon: "feather-edit-3" },
  { label: "Review",      icon: "feather-search" },
  { label: "Approval",    icon: "feather-shield" },
  { label: "Payment",     icon: "feather-credit-card" },
  { label: "Live",        icon: "feather-zap" },
];

function JourneySteps({ current, isMobile }) {
  const circleSize = isMobile ? 22 : 28;
  return (
    <div style={{ background: "#fff", border: "1px solid #e3ebe6", borderRadius: 16, padding: isMobile ? "12px 10px" : "16px 22px", marginBottom: 24, boxShadow: "0 24px 48px -28px rgba(20,83,45,.4), 0 2px 8px rgba(20,83,45,.05)" }}>
      <div style={{ display: "flex", alignItems: isMobile ? "flex-start" : "center" }}>
        {JOURNEY_STEPS.map((s, i) => {
          const done = i < current;
          const active = i === current;
          const state = done ? "done" : active ? "active" : "upcoming";
          const color = state === "upcoming" ? "#cbd5c9" : "#0f3d24";
          return (
            <React.Fragment key={s.label}>
              <div style={{
                display: "flex", flexDirection: isMobile ? "column" : "row",
                alignItems: "center", gap: isMobile ? 3 : 7, flex: 1, minWidth: 0, justifyContent: "center",
              }}>
                <div style={{
                  width: circleSize, height: circleSize, borderRadius: "50%", flexShrink: 0,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  background: state === "done" ? "#0f3d24" : state === "active" ? "#f0fdf4" : "#fff",
                  border: `2px solid ${state === "active" ? "#1e7a4c" : color}`,
                  boxShadow: state === "active" ? "0 0 0 3px rgba(34,135,86,0.12)" : "none",
                  transition: "all 0.2s",
                }}>
                  {state === "done"
                    ? <i className="feather-check" style={{ fontSize: isMobile ? 10 : 12, color: "#fff" }}></i>
                    : <i className={s.icon} style={{ fontSize: isMobile ? 10 : 12, color: state === "active" ? "#1e7a4c" : "#94a3b8" }}></i>}
                </div>
                <span style={{
                  fontSize: isMobile ? 8.5 : 12, fontWeight: state === "upcoming" ? 600 : 800,
                  color: state === "upcoming" ? "#94a3b8" : "#0f3d24",
                  whiteSpace: "nowrap",
                }}>{s.label}</span>
              </div>
              {i < JOURNEY_STEPS.length - 1 && (
                <div style={{
                  flex: isMobile ? "0 0 8px" : "0 0 20px", height: 2, minWidth: isMobile ? 8 : 20,
                  alignSelf: isMobile ? "flex-start" : "center",
                  marginTop: isMobile ? circleSize / 2 - 1 : 0,
                  background: i < current ? "#0f3d24" : "#e2e8f0", transition: "background 0.2s",
                }} />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

const EMPTY = {
  name: "", email: "", phone: "",
  profileType: "", mode: "",
  about: "",
  officeAddress: "", officePincode: "", officeCity: "", officeState: "", officeLat: null, officeLng: null,
  resumeFile: null, qualificationCertFile: null, idCardFile: null, idCardType: "",
  agreeTerms: false,
  preferredPlan: "", planTerms: false,
};

function validateStep(step, f) {
  const k = stepKey(step);
  if (k === "details") {
    const name = f.name.trim();
    if (!name || name.length < 3)                            return "Enter your full name (min 3 characters)";
    if (name.length > 30)                                    return "Name can be at most 30 characters";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email))        return "Enter a valid email address";
    if (!/^[6-9]\d{9}$/.test(f.phone))                       return "Enter a valid 10-digit mobile number";
  }
  if (k === "practice") {
    if (!f.profileType)                                      return "Select your profile type";
    if (!f.mode)                                             return "Select your preferred service mode";
    const words = wordCount(f.about);
    if (words < ABOUT_MIN)                                   return `Write at least ${ABOUT_MIN} words about yourself (${words} so far)`;
    if (words > ABOUT_MAX)                                   return `Keep your About under ${ABOUT_MAX} words (${words} now)`;
    if (needsAddress(f.mode)) {
      if (f.officeAddress.trim().length < 10)                return "Enter the full address where you see clients";
      if (!/^\d{6}$/.test(f.officePincode))                  return "Enter a valid 6-digit PIN code";
      if (!f.officeCity.trim() || !f.officeState.trim())     return "Enter your city and state";
      if (f.officeLat == null || f.officeLng == null)        return "Place your clinic's pin on the map";
    }
  }
  if (k === "documents") {
    if (!f.resumeFile)                                       return "Upload your resume";
    if (!f.qualificationCertFile)                            return "Upload your highest qualification certificate";
    if (!f.idCardType)                                       return "Select your ID card type";
    if (!f.idCardFile)                                       return "Upload your ID card";
  }
  if (k === "package") {
    if (!f.preferredPlan)                                    return "Choose a package for your profile";
    if (!f.planTerms)                                        return "Please confirm you have read the listing charge and the 70:30 split";
    if (!f.agreeTerms)                                       return "Please agree to the terms and conditions";
  }
  return null;
}

// the first step that still has a problem (and what it is) — so a final check can open that step
function firstProblem(f) {
  for (let n = 1; n <= STEP_COUNT; n += 1) {
    const err = validateStep(n, f);
    if (err) return { step: n, err };
  }
  return null;
}

/* ── Count-up numbers. The server HTML has the final value (no-JS / SEO see the real number); once on screen
   it counts up from 0, and later changes (the calculator's sliders) tween from the old value. ── */
const prefersReduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
function CountUp({ value, decimals = 0, prefix = "", suffix = "", duration = 1400 }) {
  const ref = React.useRef(null);
  const [shown, setShown] = useState(value);
  const cur = React.useRef(value);
  const started = React.useRef(false);
  const raf = React.useRef(0);
  // the latest target — the public stats arrive after mount, and the observer callback below would
  // otherwise count up to the first (fallback) number it saw
  const target = React.useRef(value);
  target.current = value;
  const animate = React.useCallback((from, to, ms) => {
    cancelAnimationFrame(raf.current);
    if (prefersReduced() || from === to) { cur.current = to; setShown(to); return; }
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / ms);
      const v = from + (to - from) * (1 - Math.pow(1 - p, 3)); // ease-out
      cur.current = v; setShown(v);
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReduced() || typeof IntersectionObserver === "undefined") { started.current = true; return undefined; }
    cur.current = 0; setShown(0);
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !started.current) { started.current = true; animate(0, target.current, duration); io.disconnect(); }
    }, { threshold: 0.35 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf.current); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (started.current) animate(cur.current, value, Math.min(duration, 600));
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const txt = Number(shown).toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return <span ref={ref} className="tj-num">{prefix}{txt}{suffix}</span>;
}

/* ── counters band: the public numbers (same source as the banner) + the two facts every applicant asks ── */
function CounterBand({ ps }) {
  const sessions = Number(ps?.sessions?.total || 0);
  const rating = Number(ps?.google?.rating || 5);
  const items = [
    { icon: "feather-calendar", node: <CountUp value={sessions} suffix="+" />, label: "sessions booked on CYT" },
    { icon: "feather-star", node: <CountUp value={rating} decimals={1} suffix=" ★" duration={1100} />, label: `Google rating · ${reviewsText(ps)} reviews` },
    { icon: "feather-trending-up", node: <CountUp value={93} prefix="up to " suffix="%" duration={1300} />, label: "of every session fee you keep" },
    { icon: "feather-clock", node: <CountUp value={5} suffix=" min" duration={900} />, label: "to apply — free, pay after approval" },
  ];
  return (
    <section className="tj-counters-wrap" aria-label="Choose Your Therapist in numbers">
      <ul className="tj-counters tj-box">
        {items.map((x, i) => (
          <li key={x.label} data-reveal="" style={{ "--d": `${i * 90}ms` }}>
            <span className="tj-c-ic"><i className={x.icon} aria-hidden="true" /></span>
            <span className="tj-c-txt"><b>{x.node}</b><small>{x.label}</small></span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── Earnings example: fee × sessions → what you keep, and how fast a package pays for itself ── */
function EarningsCalc({ fee, setFee, perWeek, setPerWeek, onApply }) {
  const monthly = perWeek * WEEKS_PER_MONTH;
  const perSession = fee * START_SHARE;
  const keep = monthly * perSession;
  const keepTop = monthly * fee * TOP_SHARE;
  const payback = Math.max(1, Math.ceil(MONTHLY_PK.amount / perSession)); // sessions that cover the ₹999 month
  return (
    <section className="tj-calc" aria-labelledby="tj-calc-h">
      <div className="tj-calc-in" data-reveal="">
        <div className="tj-calc-copy">
          <span className="tj-eyebrow"><i className="feather-trending-up" aria-hidden="true" /> Earnings example</span>
          <h2 id="tj-calc-h">What could you earn on CYT?</h2>
          <p>You set your own fee. You keep <b>70% of every session</b> from day one — and up to <b>93%</b> as you grow on CYT.</p>
          <label className="tj-range">
            <span>Your session fee <b>{inrN(fee)}</b></span>
            <input type="range" min={500} max={5000} step={100} value={fee} onChange={(e) => setFee(Number(e.target.value))} aria-label="Session fee in rupees" />
            <small><span>₹500</span><span>₹5,000</span></small>
          </label>
          <label className="tj-range">
            <span>Sessions a week <b>{perWeek}</b></span>
            <input type="range" min={1} max={30} step={1} value={perWeek} onChange={(e) => setPerWeek(Number(e.target.value))} aria-label="Sessions a week" />
            <small><span>1</span><span>30</span></small>
          </label>
        </div>
        <div className="tj-calc-out" aria-live="polite">
          <span className="tj-out-l">You keep each month (at 70%)</span>
          <b className="tj-out-big"><CountUp value={Math.round(keep)} prefix="₹" duration={1200} /></b>
          <span className="tj-out-s">≈ {Math.round(monthly)} sessions × {inrN(perSession)} each</span>
          <div className="tj-out-row">
            <span><i className="feather-award" aria-hidden="true" /> At the top level (93%)</span><b><CountUp value={Math.round(keepTop)} prefix="₹" duration={1200} /></b>
          </div>
          <div className="tj-out-row gold">
            <span><i className="feather-zap" aria-hidden="true" /> Your {inr(MONTHLY_PK.amount)} monthly listing is covered by</span><b>{payback} session{payback > 1 ? "s" : ""} a month</b>
          </div>
          <button type="button" className="tj-cta" onClick={onApply}>Start your application <i className="feather-arrow-right" aria-hidden="true" /></button>
          <p className="tj-fine">An example, not a promise — what you earn depends on your fee, your availability and how many clients book you.</p>
        </div>
      </div>
    </section>
  );
}

/* ── "Your practice in your pocket": a person cutout + two real phone screenshots of the therapist app
   (sample data, the same shots as /therapist-how-it-works) ── */
const GUIDE_IMG = (n) => `/images/therapist-guide/${n}`;
function PocketCollage({ onApply }) {
  return (
    <section className="tj-pocket" aria-labelledby="tj-pocket-h">
      <div className="tj-pocket-in">
        <div className="tj-pocket-copy" data-reveal="">
          <span className="tj-eyebrow"><i className="feather-smartphone" aria-hidden="true" /> Your practice, in your pocket</span>
          <h2 id="tj-pocket-h">Run everything from your phone</h2>
          <p>Your next session, earnings, bookings and reviews on one screen — and a profile clients can book in a few taps.</p>
          <ul>
            <li><i className="feather-bell" aria-hidden="true" /> New bookings and reminders, the moment they happen</li>
            <li><i className="feather-video" aria-hidden="true" /> Join online sessions straight from the app</li>
            <li><i className="feather-bar-chart-2" aria-hidden="true" /> Earnings, sessions and ratings at a glance</li>
          </ul>
          <div className="tj-pocket-ctas">
            <button type="button" className="tj-cta" onClick={onApply}>Start your application <i className="feather-arrow-right" aria-hidden="true" /></button>
            <a href="/therapist-how-it-works" className="tj-hero-link">See the full dashboard tour</a>
          </div>
        </div>

        <div className="tj-pocket-art" data-reveal="" style={{ "--d": "120ms" }}>
          <span className="tj-arch" aria-hidden="true" />
          <img className="tj-person" src="/assets/img/join-psychologist-cutout.webp" alt="A psychologist using the Choose Your Therapist app on her phone" width="686" height="900" loading="lazy" decoding="async" />
          <figure className="tj-phone back">
            <span className="tj-phone-scr">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={GUIDE_IMG("public-profile-phone.webp")} srcSet={`${GUIDE_IMG("public-profile-phone-sm.webp")} 360w, ${GUIDE_IMG("public-profile-phone.webp")} 520w`} sizes="230px" alt="A therapist's public profile on Choose Your Therapist, as clients see it on a phone (sample data)" width="520" height="1120" loading="lazy" decoding="async" />
            </span>
          </figure>
          <figure className="tj-phone front">
            <span className="tj-phone-scr">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={GUIDE_IMG("dashboard-phone.webp")} srcSet={`${GUIDE_IMG("dashboard-phone-sm.webp")} 360w, ${GUIDE_IMG("dashboard-phone.webp")} 520w`} sizes="250px" alt="The Choose Your Therapist therapist dashboard on a phone: next session, earnings, sessions and rating (sample data)" width="520" height="1125" loading="lazy" decoding="async" />
            </span>
          </figure>
          <span className="tj-float a" aria-hidden="true"><i className="feather-calendar" /> <span><b>New booking</b><small>Video session · Thu 11:00</small></span></span>
          <span className="tj-float b" aria-hidden="true"><i className="feather-star" /> <span><b>Client reviews</b><small>build trust on your profile</small></span></span>
          <span className="tj-float c" aria-hidden="true"><i className="feather-trending-up" /> <span><b>You keep 70%+</b><small>of every session</small></span></span>
        </div>
      </div>
      <p className="tj-pocket-note">Screens show sample data.</p>
    </section>
  );
}

/* ── "At a glance": one answer-first summary (the schema's speakable block) + a facts table — the lines search
   snippets and AI answers quote. Same facts as the FAQ / packages / share levels; nothing new is claimed. ── */
function AtAGlance() {
 const facts = [
    { k: "Cost to apply", v: "Free — nothing is charged when you apply" },
    { k: "Listing plans", v: PACKAGES.map((p) => `${p.label} ${inr(p.amount)}`).join(" · ") + " — paid only after approval" },
    { k: "What you keep", v: `${Math.round(START_SHARE * 100)}% of every session fee from day one, rising to 75%, 80%, 85% and up to ${Math.round(TOP_SHARE * 100)}%` },
    { k: "Your fees", v: "You set your own fee for each service and format" },
    { k: "Time to apply", v: "About 5 minutes; progress is saved on your device" },
    { k: "Verification", v: "Usually 1–2 business days, by the CYT team" },
    { k: "Documents", v: "Resume / CV, degree or diploma certificate, photo ID (RCI number welcome)" },
    { k: "Who can join", v: "Counselling & clinical psychologists, psychiatrists, counsellors and special educators in India, or Indian practitioners abroad" },
    { k: "Session modes", v: "Video, audio and in person (your clinic on a map)" },
    { k: "Bookings & payments", v: "Clients book your free slots and pay online; you get each booking by email and on your dashboard" },
  ];
  return (
    <section className="tj-sec tj-glance" aria-labelledby="tj-glance-h">
      <div className="tj-glance-in" data-reveal="">
        <div className="tj-glance-copy">
          <span className="tj-eyebrow"><i className="feather-zap" aria-hidden="true" /> At a glance</span>
          <h2 id="tj-glance-h">Joining Choose Your Therapist, in short</h2>
          <p className="tj-glance-sum">
            Psychologists, psychiatrists and counsellors in India can join Choose Your Therapist by applying free on this page in about 5 minutes.
            After the CYT team verifies your documents (usually 1–2 business days), you pay for a listing — from {inr(MONTHLY_PK.amount)} —
            and clients book and pay for your sessions online or in person. You keep {Math.round(START_SHARE * 100)}% of every session fee, rising to up to {Math.round(TOP_SHARE * 100)}%.
          </p>
          <nav className="tj-glance-links" aria-label="Related pages">
            <a href="/therapist-how-it-works"><i className="feather-layout" aria-hidden="true" /> How the therapist dashboard works</a>
            <a href="/view-all-therapist"><i className="feather-users" aria-hidden="true" /> See verified therapists on CYT</a>
            <a href="/login?as=therapist"><i className="feather-log-in" aria-hidden="true" /> Already listed? Sign in</a>
          </nav>
        </div>
        <dl className="tj-facts">
          {facts.map((f) => (<div key={f.k}><dt>{f.k}</dt><dd>{f.v}</dd></div>))}
        </dl>
      </div>
    </section>
  );
}

/* ── The rest of what a therapist wants to know before applying (facts from the FAQ / how-it-works) ── */
const JOIN_TIMELINE = [
  { icon: "feather-edit-3", t: "Apply in ~5 minutes", d: "Your details, your practice and three documents. Progress is saved on this device." },
  { icon: "feather-search", t: "We verify you", d: "The CYT team checks your documents — usually within 1–2 business days." },
  { icon: "feather-credit-card", t: "Pay only after approval", d: "Nothing is charged when you apply. Pay for your listing once you're approved." },
  { icon: "feather-zap", t: "Go live & get booked", d: "Your verified profile appears in the directory and clients book your free slots." },
];
const JOIN_GETS = [
  { icon: "feather-shield", t: "Verified profile", d: "A verified badge and a profile page clients can find in our directory." },
  { icon: "feather-calendar", t: "Bookings on autopilot", d: "Clients pick a free slot from the availability you set and pay online." },
  { icon: "feather-video", t: "Online & in person", d: "Video, audio and in-person sessions. Google Meet links when you connect Google." },
  { icon: "feather-map-pin", t: "Your clinic on the map", d: "Clients see your area; you choose whether the exact pin is shown." },
  { icon: "feather-file-text", t: "Invoices & client notes", d: "Booking, invoice and client-record tools in your therapist dashboard." },
  { icon: "feather-trending-up", t: "Keep up to 93%", d: "Start at 70% of every session fee; your share rises as you grow on CYT." },
];
function JoinInfo({ onApply }) {
  return (
    <>
      <section className="tj-sec" aria-labelledby="tj-how-h">
        <div className="tj-head" data-reveal="">
          <span className="tj-eyebrow"><i className="feather-map" aria-hidden="true" /> How joining works</span>
          <h2 id="tj-how-h">From application to your first booking</h2>
        </div>
        <ol className="tj-time" data-reveal="">
          {JOIN_TIMELINE.map((s, i) => (
            <li key={s.t} data-reveal="" style={{ "--d": `${120 + i * 110}ms` }}><span className="tj-time-n"><i className={s.icon} aria-hidden="true" /><b>{i + 1}</b></span><h3>{s.t}</h3><p>{s.d}</p></li>
          ))}
        </ol>
      </section>
      <section className="tj-sec alt" aria-labelledby="tj-get-h">
        <div className="tj-head" data-reveal="">
          <span className="tj-eyebrow"><i className="feather-gift" aria-hidden="true" /> What you get</span>
          <h2 id="tj-get-h">Everything to run your practice online</h2>
        </div>
        <div className="tj-grid">
          {JOIN_GETS.map((g, i) => (
            <div key={g.t} className="tj-card" data-reveal="" style={{ "--d": `${(i % 3) * 90}ms` }}><span className="tj-ic"><i className={g.icon} aria-hidden="true" /></span><h3>{g.t}</h3><p>{g.d}</p></div>
          ))}
        </div>
      </section>
      <section className="tj-sec" aria-labelledby="tj-who-h">
        <div className="tj-who" data-reveal="">
          <div>
            <span className="tj-eyebrow"><i className="feather-users" aria-hidden="true" /> Who can join</span>
            <h2 id="tj-who-h">Built for qualified mental-health professionals</h2>
            <ul>
              {["Counselling & clinical psychologists", "Psychiatrists", "Counsellors and special educators", "Practising in India, or Indian practitioners abroad"].map((x) => (
                <li key={x}><i className="feather-check" aria-hidden="true" /> {x}</li>
              ))}
            </ul>
          </div>
          <div className="tj-docs">
            <b>Keep these ready</b>
            <span><i className="feather-file-text" aria-hidden="true" /> Resume / CV (PDF or DOC)</span>
            <span><i className="feather-award" aria-hidden="true" /> Degree or diploma certificate</span>
            <span><i className="feather-credit-card" aria-hidden="true" /> Aadhaar, PAN or another photo ID</span>
            <span className="tj-docs-note"><i className="feather-info" aria-hidden="true" /> An RCI registration number is welcome if you have one.</span>
            <button type="button" className="tj-cta" onClick={onApply}>Apply now — it's free to apply <i className="feather-arrow-right" aria-hidden="true" /></button>
          </div>
        </div>
      </section>
    </>
  );
}

// small thumbnail for image uploads (object URL released when the file changes)
function FileThumb({ file }) {
  const [url, setUrl] = React.useState("");
  React.useEffect(() => {
    if (!file || !file.type?.startsWith("image/")) { setUrl(""); return undefined; }
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  if (!url) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" style={{ width: 54, height: 54, objectFit: "cover", borderRadius: 6, border: "1px solid #dbe3df" }} />;
}

const STAGE_INFO = {
  email_pending: { icon: "feather-mail",         color: "#fbbf24", label: "Email verification pending", text: "Please check your inbox for the OTP to verify your email." },
  review:        { icon: "feather-search",       color: "#38bdf8", label: "Under review",                text: "Your application is with our team for review." },
  approved:      { icon: "feather-check-circle", color: "#4ade80", label: "Approved",                    text: "You're approved! Log in to access your therapist dashboard." },
};

const STAGE_TO_STEP = { email_pending: 0, review: 1, approved: 2 };

/* "Already applied? Check status" — a text link that opens a small centred modal */
function StatusCheckLink({ onResult }) {
  const [open, setOpen] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState(null);
  const [err, setErr] = React.useState("");
  const [packagesOpen, setPackagesOpen] = React.useState(false);

  const close = () => { setOpen(false); setResult(null); setErr(""); };

  React.useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open]);

  const check = async () => {
    setErr(""); setResult(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setErr("Enter a valid email address"); return; }
    setLoading(true);
    try {
      const res = await postData(checkTherapistStatusUrl, { email });
      setResult(res.data);
      onResult?.(res.data);
    } catch (e) {
      setErr(e.response?.data?.message || "No application found for this email");
    }
    setLoading(false);
  };

  const info = result ? (STAGE_INFO[result.stage] || STAGE_INFO.review) : null;

  return (
    <>
      <button type="button" className="trs-link" onClick={() => setOpen(true)}>
        <i className="feather-search" aria-hidden="true" /> Already applied? <u>Check status</u>
      </button>
      {open && createPortal(
        <div className="sc-bg" onClick={close}>
          <div className="sc-modal" role="dialog" aria-modal="true" aria-labelledby="sc-title" onClick={(e) => e.stopPropagation()}>
            <div className="sc-head">
              <h3 id="sc-title">Check application status</h3>
              <button type="button" className="sc-x" onClick={close} aria-label="Close"><i className="feather-x" /></button>
            </div>
            <p className="sc-sub">Enter the email you applied with.</p>
            <form onSubmit={(e) => { e.preventDefault(); check(); }} noValidate>
              <input type="email" inputMode="email" autoComplete="email" autoFocus value={email} placeholder="you@example.com"
                onChange={(e) => { setEmail(e.target.value); setErr(""); setResult(null); }} className="sc-input" />
              {err && <p className="sc-err" role="alert">{err}</p>}
              <button type="submit" className="sc-btn" disabled={loading}>{loading ? "Checking…" : "Check status"}</button>
            </form>
            {info && (
              <div className="sc-result" style={{ borderColor: `${info.color}88`, background: `${info.color}14` }}>
                <b><i className={info.icon} style={{ color: info.color }} /> {info.label}</b>
                <p>{info.text}</p>
                {result.appliedOn && (
                  <small>Applied on {new Date(result.appliedOn).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</small>
                )}
              </div>
            )}
            <button type="button" className="sc-pay" onClick={() => { setOpen(false); setPackagesOpen(true); }}>
              <i className="feather-package" aria-hidden="true" /> Packages — subscribe, renew or see expiry
            </button>
          </div>
        </div>,
        document.body
      )}
      {packagesOpen && <PackageModal initialEmail={email} onClose={() => setPackagesOpen(false)} />}
    </>
  );
}

function SuccessScreen({ name, email, plan }) {
  const pk = PACKAGES.find((x) => x.id === plan);
  // "Dr Riya Sharma" → "Riya" (not "Application received, Dr!")
  const first = String(name || "").trim().replace(/^(dr|mr|mrs|ms|miss|prof)\.?\s+/i, "").split(/\s+/)[0];
  return (
    <div className="tr-done">
      <span className="tr-done-ic"><i className="feather-check" aria-hidden="true" /></span>
      <h2>Application received{first ? `, ${first}` : ""}!</h2>
      <p className="tr-done-sub">
        Our team is now checking your resume, qualification certificate and ID. You&rsquo;ll hear back within{" "}
        <b>1–2 business days</b> at <b className="tr-done-mail">{email}</b>.
      </p>
      <ol className="tr-done-next" aria-label="What happens next">
        <li className="done"><b><i className="feather-check" aria-hidden="true" /></b><span>Application &amp; email verified</span></li>
        <li className="on"><b>2</b><span>Document review <small>1–2 business days</small></span></li>
        <li><b>3</b><span>Approval email &amp; listing payment{pk ? <small>{pk.label} · {inr(pk.amount)}</small> : null}</span></li>
        <li><b>4</b><span>Profile goes live — clients can book you</span></li>
      </ol>
      <div className="tr-done-tip">
        <i className="feather-zap" aria-hidden="true" />
        <span><b>Get booked faster:</b> once you&rsquo;re live, add a clear photo, your fees and your weekly availability — clients can only book the free slots you set.</span>
      </div>
      <div className="tr-done-help">
        <a className="wa" href="https://wa.me/918077757951?text=Hi%2C%20I%20registered%20as%20a%20therapist%20and%20need%20assistance." target="_blank" rel="noreferrer">
          <i className="feather-message-circle" aria-hidden="true" /> WhatsApp us
        </a>
        <a href="mailto:hello@chooseyourtherapist.in"><i className="feather-mail" aria-hidden="true" /> Email us</a>
      </div>
      <div className="tr-done-ctas">
        <Link href="/therapist-how-it-works" className="tr-done-btn">See how your dashboard works <i className="feather-arrow-right" aria-hidden="true" /></Link>
        <Link href="/" className="tr-done-link"><i className="feather-home" aria-hidden="true" /> Back to home</Link>
      </div>
    </div>
  );
}

export default function TherapistRegistration() {
  const ps = usePublicStats();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [checkedStage, setCheckedStage] = useState(null);
  const router = useRouter();
  const [packagesFor, setPackagesFor] = useState(null); // email to open the packages modal with
  useEffect(() => {
    if (router.isReady && router.query.packages) setPackagesFor(typeof router.query.email === "string" ? router.query.email : "");
  }, [router.isReady, router.query.packages, router.query.email]);
  const closePackages = () => {
    setPackagesFor(null);
    // drop ?packages from the address bar so a refresh doesn't reopen it
    if (router.query.packages) router.replace("/therapist-registration", undefined, { shallow: true });
  };
  const [isMobile, setIsMobile] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMsg, setResendMsg] = useState("");
  const [step, setStep] = useState(1);
  const [fileErrors, setFileErrors] = useState({});
  const [draftRestored, setDraftRestored] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  // earnings example (shared with the package step's "pays for itself" line)
  const [calcFee, setCalcFee] = useState(1000);
  const [calcWeek, setCalcWeek] = useState(8);
  const formTopRef = React.useRef(null);
  const infoRef = React.useRef(null);

  // scroll reveal for the sections under the form. The hiding class is added here, in the browser, so the
  // server HTML (and anyone without JS) always shows everything; reduced-motion users get no animation.
  useEffect(() => {
    const root = infoRef.current;
    if (!root || prefersReduced() || typeof IntersectionObserver === "undefined") return undefined;
    root.classList.add("tj-anim");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    root.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [submitted, otpStep]);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const t = setInterval(() => setResendIn((s) => (s <= 1 ? 0 : s - 1)), 1000);
    return () => clearInterval(t);
  }, [resendIn]);

  // Restore a saved draft (text fields only — browsers can't keep picked files). Coming back now reopens the
  // step they were on (up to Documents — files have to be picked again), instead of always starting at step 1.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (saved && (saved.name || saved.email || saved.phone)) {
        const { step: savedStep, ...fields } = saved;
        setForm((f) => ({ ...f, ...fields }));
        const docsStep = FORM_STEPS.findIndex((s) => s.key === "documents") + 1;
        if (Number.isInteger(savedStep) && savedStep > 1) setStep(Math.min(savedStep, docsStep));
        setDraftRestored(true);
      }
    } catch { /* storage blocked or bad JSON */ }
  }, []);

  // Keep the draft up to date while they type
  useEffect(() => {
    if (submitted) return;
    const { name, email, phone, profileType, mode, about, officeAddress, officePincode, officeCity, officeState, officeLat, officeLng, idCardType, preferredPlan } = form;
    if (!name && !email && !phone) return;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ name, email, phone, profileType, mode, about, officeAddress, officePincode, officeCity, officeState, officeLat, officeLng, idCardType, preferredPlan, step })); } catch { /* ignore */ }
  }, [form, submitted, step]);

  const clearDraft = () => { try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ } };
  const startOver = () => { clearDraft(); setForm(EMPTY); setStep(1); setDraftRestored(false); setError(""); };

  const scrollToForm = () => {
    const el = formTopRef.current;
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 150, behavior: "smooth" });
  };

  // file picked (or photographed) — check the size straight away, not at submit. A photo is first made a
  // JPEG of at most 2000px: a phone camera photo is often over 5MB, and a gallery photo can be HEIC or WebP,
  // which the server doesn't take — both used to stop people at this step or at the final submit.
  const pickFile = async (key, raw) => {
    if (!raw) { set(key, null); return; }
    let file = raw;
    const okType = /\.(pdf|jpe?g|png|docx?)$/i.test(raw.name || "");
    if (raw.type?.startsWith("image/") || /\.(heic|heif|webp)$/i.test(raw.name || "")) {
      setFileErrors((e) => ({ ...e, [key]: "" }));
      file = (await toJpeg(raw)) || raw;
      if (file === raw && !okType) {
        setFileErrors((e) => ({ ...e, [key]: "This photo format can't be read — please upload a JPG, PNG or PDF (or take a screenshot of it)." }));
        return;
      }
    } else {
      // the server takes a document only when its name AND type match; files from Drive/WhatsApp often come as
      // "application/octet-stream" or without an extension — work out what it really is from its first bytes
      file = (await fixDocType(raw)) || raw;
      if (!/\.(pdf|jpe?g|png|docx?)$/i.test(file.name || "")) {
        setFileErrors((e) => ({ ...e, [key]: "Please upload a PDF, DOC, JPG or PNG file." }));
        return;
      }
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setFileErrors((e) => ({ ...e, [key]: `This file is ${(file.size / 1048576).toFixed(1)}MB — please upload one under ${MAX_FILE_MB}MB.` }));
      return;
    }
    setFileErrors((e) => ({ ...e, [key]: "" }));
    set(key, file);
  };

  const goNext = async () => {
    setError("");
    const err = validateStep(step, form);
    if (err) { setError(err); scrollToForm(); return; }
    if (stepKey(step) === "details") {
      // tell them now (not after uploading documents) if this email is already registered
      setLoading(true);
      try {
        await postData(checkTherapistEmailUrl, { email: form.email });
      } catch (err2) {
        const msg = err2.response?.data?.message || "";
        if (err2.response?.status === 400 && msg) { setLoading(false); setError(msg); scrollToForm(); return; }
      }
      setLoading(false);
      saveStartedLead(form); // fire and forget — see saveStartedLead
    }
    setStep((n) => Math.min(STEP_COUNT, n + 1));
    scrollToForm();
  };
  // "Start your application" buttons further down the page
  const applyNow = () => {
    const el = formTopRef.current;
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 120, behavior: "smooth" });
    setTimeout(() => el?.querySelector("input, button.pk-card")?.focus({ preventScroll: true }), 500);
  };
  const goBack = () => { setError(""); setStep((n) => Math.max(1, n - 1)); scrollToForm(); };

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 992);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const setProfileType = (v) => set("profileType", v);

  // PIN code → city + state (India Post) and a map centre (OpenStreetMap search)
  const [pinInfo, setPinInfo] = useState({ loading: false, msg: "", center: null });
  useEffect(() => {
    const pin = form.officePincode;
    if (!/^\d{6}$/.test(pin) || !needsAddress(form.mode)) { setPinInfo((p) => ({ ...p, msg: "", loading: false })); return undefined; }
    let alive = true;
    setPinInfo((p) => ({ ...p, loading: true, msg: "" }));
    fetch(`https://api.postalpincode.in/pincode/${pin}`)
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        const po = d?.[0]?.PostOffice?.[0];
        if (po) {
          setForm((f) => ({ ...f, officeCity: f.officeCity || po.District || "", officeState: f.officeState || po.State || "" }));
          setPinInfo((p) => ({ ...p, loading: false, msg: `${po.District}, ${po.State}` }));
        } else setPinInfo((p) => ({ ...p, loading: false, msg: "We couldn't find this PIN — please check it." }));
      })
      .catch(() => alive && setPinInfo((p) => ({ ...p, loading: false })));
    fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&postalcode=${pin}`)
      .then((r) => r.json())
      .then((d) => { if (alive && d?.[0]) setPinInfo((p) => ({ ...p, center: { lat: +d[0].lat, lng: +d[0].lon } })); })
      .catch(() => {});
    return () => { alive = false; };
  }, [form.officePincode, form.mode]);

  const handleReview = async (e) => {
    e.preventDefault();
    setError("");
    // a problem on an earlier step (e.g. documents to pick again after coming back) opens that step,
    // instead of showing an error about a field that isn't on screen
    const problem = firstProblem(form);
    if (problem) { setStep(problem.step); setError(problem.err); scrollToForm(); return; }

    setLoading(true);
    try {
      await postData(checkTherapistEmailUrl, { email: form.email });
    } catch (err2) {
      setLoading(false);
      const msg = err2.response?.data?.message || "";
      if (err2.response?.status === 400 && msg) {
        setError(msg);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      // network/server error — allow to proceed
    }
    setLoading(false);
    setReviewing(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submittingRef = React.useRef(false); // one registration per tap — a second one would email a second code
  const submitErrRef = React.useRef(null);
  const handleSubmit = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setError("");
    setLoading(true);
    const data = new FormData();
    data.append("resume", form.resumeFile);
    data.append("qualification_certificate", form.qualificationCertFile);
    data.append("id_card", form.idCardFile);
    data.append("idCardType", form.idCardType);
    data.append("name", form.name);
    data.append("phone", form.phone);
    data.append("email", form.email);
    data.append("type", form.profileType);
    data.append("mode", form.mode);
    data.append("about", form.about.trim());
    if (form.preferredPlan && form.planTerms) {
      data.append("preferredPlan", form.preferredPlan);
      data.append("planTermsAccepted", "true");
    }
    if (needsAddress(form.mode)) {
      data.append("officeAddress", form.officeAddress.trim());
      data.append("officePincode", form.officePincode);
      data.append("officeCity", form.officeCity.trim());
      data.append("officeState", form.officeState.trim());
      if (form.officeLat != null) { data.append("officeLat", String(form.officeLat)); data.append("officeLng", String(form.officeLng)); }
    }

    try {
      const response = await postFormData(therapistRegistrationUrl, data);
      if (response.status) {
        setRegisteredEmail(form.email.trim().toLowerCase());
        setReviewing(false);
        setOtpStep(true);
        setResendIn(RESEND_COOLDOWN);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setError(response.message || "We couldn't submit your application. Please try again.");
      }
    } catch (err) {
      const msg = err.response?.data?.message;
      // no reply (or a gateway error) doesn't mean it failed — the application may have been saved and only the
      // reply lost on the way. If the server has it, go on to the OTP step instead of asking them to submit again.
      let saved = false;
      if (!msg || (err.response?.status || 0) >= 500) {
        try {
          const st = await postData(checkTherapistStatusUrl, { email: form.email.trim().toLowerCase() });
          saved = !!st?.status && ["email_pending", "review"].includes(st?.data?.stage);
        } catch (e) { /* not saved, or still unreachable */ }
      }
      if (saved) {
        setRegisteredEmail(form.email.trim().toLowerCase());
        setReviewing(false);
        setOtpStep(true);
        setResendIn(0); // the email may not have gone — let them resend straight away
        window.scrollTo({ top: 0, behavior: "smooth" });
        submittingRef.current = false;
        setLoading(false);
        return;
      }
      setError(msg || "We couldn't reach the server. Please check your connection and try again — your details are saved.");
    }
    submittingRef.current = false;
    setLoading(false);
    // bring the message into view, right above the button
    setTimeout(() => submitErrRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  };

  const handleOtpChange = (value) => { setOtp(value.replace(/\D/g, "").slice(0, 6)); if (otpError) setOtpError(""); };

  // there was no wait between resends — every tap emailed again
  const resendOtp = async () => {
    if (resendLoading || resendIn > 0) return;
    setResendMsg("");
    setOtpError("");
    setResendLoading(true);
    try {
      await postData(resendTherapistOtpUrl, { email: registeredEmail.trim().toLowerCase() });
      setOtp("");
      setResendIn(RESEND_COOLDOWN);
      setResendMsg("Code sent again — it's the same code as before, so any of our emails will work.");
    } catch (err) {
      setOtpError(err.response?.data?.message || "Failed to resend OTP. Please try again.");
    }
    setResendLoading(false);
  };

  const verifyingRef = React.useRef(false); // a quick double tap must not send the code twice
  const finishVerified = () => { setOtp(""); setOtpStep(false); setSubmitted(true); clearDraft(); };
  const verifyOtp = async (value) => {
    if (verifyingRef.current) return;
    const code = String(typeof value === "string" ? value : otp).replace(/\D/g, "");
    setOtpError("");
    setResendMsg("");
    if (code.length !== 6) return setOtpError("Please enter the 6-digit code from the email.");
    verifyingRef.current = true;
    setLoading(true);
    try {
      const response = await postData(verifyOtpUrl, { email: registeredEmail.trim().toLowerCase(), otp: code });
      if (response.status) finishVerified();
      else setOtpError(response.message || "That code didn't match. Please use the code from the most recent email.");
    } catch (err) {
      const data = err.response?.data;
      // already verified (e.g. the first tap went through) — just show the success screen
      if (data?.code === "OTP_ALREADY_USED") finishVerified();
      else setOtpError(data?.message || "OTP verification failed. Please try again.");
    }
    verifyingRef.current = false;
    setLoading(false);
  };

  // same field look as the sign-in / sign-up pages (rounded, soft fill, green focus ring)
  const inputStyle = {
    width: "100%", background: "#f8faf9", border: "1.5px solid #dbe5df",
    borderRadius: 12, padding: "12px 14px", fontSize: 15, color: "#0b1712",
    outline: "none", transition: "border-color .15s ease, box-shadow .15s ease, background .15s ease",
    fontFamily: "inherit", minHeight: 48,
  };
  const labelStyle = { fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 6, display: "block" };
  const sectionHead = { fontSize: 19, fontWeight: 800, color: "#0b1712", marginBottom: 18, display: "flex", alignItems: "center", gap: 10, letterSpacing: "-.01em" };
  const sectionNum = { display: "inline-flex", alignItems: "center", justifyContent: "center", width: 30, height: 30, borderRadius: 9, background: "#1e7a4c", color: "#fff", fontSize: 13, fontWeight: 900, flexShrink: 0, border: "1px solid rgba(227,168,58,.6)" };
  const fieldWrap = { marginBottom: 18 };
  const gridTwo = { display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: "0 18px", alignItems: "start" };

  return (
    <>
      <Head>
        <title>Join as a Psychologist or Therapist — Keep up to 93% | CYT</title>
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
        <meta name="description" content="Psychologists and counsellors in India: apply free in 5 minutes, get a verified profile and bookings, and keep 70%–93% of every fee. Listing from ₹999." />
        <link rel="canonical" href="https://www.chooseyourtherapist.in/therapist-registration" />

        <meta key="og:type" property="og:type" content="website" />
        <meta property="og:locale" content="en_IN" />
        <meta property="og:site_name" content="Choose Your Therapist" />
        <meta property="og:url" content="https://www.chooseyourtherapist.in/therapist-registration" />
        <meta property="og:title" content="Join Choose Your Therapist — get booked, keep up to 93%" />
        <meta property="og:description" content="Apply free in 5 minutes. A verified profile, online and in-person bookings, and 70%–93% of every session fee. Listing from ₹999, paid only after approval." />
        <meta key="og:image" property="og:image" content={JOIN_CARD} />
        <meta property="og:image:secure_url" content={JOIN_CARD} />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Grow your practice with Choose Your Therapist — verified psychologists across India" />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Join Choose Your Therapist — get booked, keep up to 93%" />
        <meta name="twitter:description" content="Apply free in 5 minutes. Verified profile, online and in-person bookings, 70%–93% of every session fee. Listing from ₹999." />
        <meta name="twitter:image" content={JOIN_CARD} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JOIN_SCHEMA) }} />
      </Head>

      <style dangerouslySetInnerHTML={{ __html: `
        .trs-main input:focus, .trs-main textarea:focus { border-color: #1e7a4c !important; background: #fff !important; box-shadow: 0 0 0 3px #dcefe3 !important; }
        .req { color: #ef4444; }
        /* 2026-11-16: the form already sits in one card (.trs-shell) — sections are no longer boxes inside it (they were
           3–4 boxes deep on phones). A section is its heading + content; two sections in a row get a thin line between. */
        .section-card { background: none; border: 0; border-radius: 0; padding: 0; margin-bottom: 26px; }
        .section-card + .section-card { border-top: 1px solid #e3ebe6; padding-top: 22px; }
        @keyframes trspin { to { transform: rotate(360deg); } }

        .af-doc { border: 1px solid #dbe3df; border-radius: 4px; background: #fff; overflow: hidden; }
        .af-titlebar { background: #0f3d24; text-align: left; padding: 18px 24px; border-radius: 4px 4px 0 0; border-bottom: 3px solid #e3a83a; }
        .af-titlebar-eyebrow { font-size: 10.5px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: rgba(255,255,255,0.65) !important; margin: 0 0 4px; }
        .af-titlebar-title { font-size: 18px; font-weight: 800; letter-spacing: 0.6px; text-transform: uppercase; margin: 0; color: #ffffff !important; }
        .af-titlebar-sub { font-size: 12px; color: rgba(255,255,255,0.7) !important; margin: 6px 0 0; }
        .tr-steps { display: flex; gap: 8px; margin-bottom: 10px; }
        .tr-step { flex: 1; display: flex; align-items: center; gap: 8px; min-width: 0; }
        .tr-step-dot { width: 28px; height: 28px; border-radius: 50%; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 12.5px; font-weight: 800; background: #fff; border: 2px solid #cbd5c9; color: #94a3b8; }
        .tr-step.on .tr-step-dot { border-color: #1e7a4c; color: #14532d; background: #f0fdf4; box-shadow: 0 0 0 3px rgba(34,135,86,.12); }
        .tr-step.done .tr-step-dot { background: #14532d; border-color: #14532d; color: #fff; }
        .tr-step-label { font-size: 13px; font-weight: 700; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .tr-step.on .tr-step-label, .tr-step.done .tr-step-label { color: #0f3d24; }
        .tr-bar { height: 4px; border-radius: 999px; background: #e8efeb; margin-bottom: 22px; overflow: hidden; }
        .tr-bar i { display: block; height: 100%; background: linear-gradient(90deg, #22a35a, #14532d); border-radius: 999px; transition: width .35s ease; }
        .tr-note { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; border-radius: 10px; padding: 10px 14px; margin-bottom: 16px; font-size: 13px; font-weight: 600; }
        .tr-note button { margin-left: auto; background: none; border: none; color: #1d4ed8; font-weight: 800; text-decoration: underline; cursor: pointer; font-size: 13px; }
        .pk-intro { margin: 0 0 16px; font-size: 13.5px; color: #475569; line-height: 1.6; }
        .pk-intro b { color: #14532d; }
        .pk-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
        .pk-card { position: relative; display: flex; flex-direction: column; align-items: flex-start; text-align: left; gap: 2px; padding: 18px 16px 16px; border-radius: 14px; border: 1.5px solid #dbe5df; background: #fff; cursor: pointer; font-family: inherit; transition: border-color .15s, box-shadow .15s, background .15s; }
        .pk-card:hover { border-color: #9fcdb2; }
        .pk-card.on { border-color: #1e7a4c; background: #f3faf6; box-shadow: 0 0 0 3px #dcefe3; }
        .pk-tag { position: absolute; top: -10px; left: 14px; padding: 2px 9px; border-radius: 999px; background: #e3a83a; color: #3a2d05; font-size: 10.5px; font-weight: 800; letter-spacing: .02em; }
        .pk-radio { position: absolute; top: 14px; right: 14px; width: 20px; height: 20px; border-radius: 50%; border: 2px solid #cbd5e1; background: #fff; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 11px; }
        .pk-card.on .pk-radio { border-color: #1e7a4c; background: #1e7a4c; }
        .pk-label { font-size: 13px; font-weight: 700; color: #475569; }
        .pk-price { font-size: 26px; font-weight: 900; color: #0f3d24; line-height: 1.15; }
        .pk-day { display: inline-block; margin: 3px 0 2px; padding: 2px 8px; border-radius: 999px; background: #e8f5ee; color: #14532d; font-size: 12px; font-weight: 800; }
        .pk-per { font-size: 12px; color: #64748b; margin-bottom: 8px; }
        .pk-card ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
        .pk-card li { margin: 0; display: flex; gap: 6px; align-items: flex-start; font-size: 12.5px; color: #334155; line-height: 1.4; }
        .pk-card li::before { content: none; }
        .pk-card li i { color: #1e7a4c; font-size: 12px; margin-top: 2px; }
        .pk-terms { margin-top: 20px; padding: 16px 0 0; border-top: 1px solid #e3ebe6; font-size: 13px; color: #334155; } /* was a box inside the section box */
        .pk-terms > b { display: block; font-size: 12px; text-transform: uppercase; letter-spacing: .06em; color: #4b5d53; margin-bottom: 6px; }
        .pk-terms ul { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 6px; line-height: 1.55; }
        .pk-terms li { margin: 0; }
        .pk-guide { display: inline-flex; align-items: center; gap: 5px; margin-top: 12px; padding: 6px 0; font-size: 13.5px; font-weight: 800; color: #1e7a4c !important; text-decoration: underline; text-underline-offset: 3px; line-height: 1.4; }
        .pk-guide:hover { color: #14532d !important; }
        .pk-check-link { color: #1e7a4c !important; font-weight: 800; text-decoration: underline; text-underline-offset: 2px; }
        .pk-check { display: flex; gap: 10px; align-items: flex-start; margin-top: 12px; padding: 14px 16px; border-radius: 12px; border: 1.5px solid #cbd5c9; background: #fafafa; cursor: pointer; font-size: 13.5px; color: #334155; line-height: 1.55; }
        .pk-check.on { border-color: #86efac; background: #f0fdf4; color: #14532d; }
        .pk-check input { width: 18px; height: 18px; margin: 2px 0 0; flex-shrink: 0; accent-color: #1e7a4c; position: static; opacity: 1; }
        @media (max-width: 1180px) and (min-width: 900px) { .pk-grid { grid-template-columns: 1fr; } }
        @media (max-width: 640px) { .pk-grid { grid-template-columns: 1fr; gap: 14px; } }
        .tr-hint { font-size: 12px; color: #64748b; margin: 8px 0 0; display: flex; align-items: center; gap: 6px; }
        .tr-chips { display: flex; flex-wrap: wrap; gap: 8px; }
        .tr-chip { display: inline-flex; align-items: center; gap: 6px; padding: 10px 14px; border-radius: 999px; border: 1.5px solid #cbd5c9; background: #fff; color: #334155; font-size: 13px; font-weight: 600; cursor: pointer; font-family: inherit; transition: all .15s; }
        .tr-chip:hover { border-color: #86efac; }
        .tr-chip.on { border-color: #1e7a4c; background: #f0fdf4; color: #14532d; font-weight: 700; }
        .tr-chip.sm { padding: 7px 12px; font-size: 12.5px; }
        .tr-chip i { font-size: 13px; }
        .tr-upload { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; border: 2px dashed #cbd5c9; border-radius: 12px; padding: 14px; background: #fafafa; }
        .tr-upload.has { border-style: solid; border-color: #86efac; background: #f0fdf4; }
        .tr-upload-name { flex: 1; min-width: 140px; display: flex; flex-direction: column; }
        .tr-upload-name b { font-size: 13.5px; color: #1e293b; word-break: break-all; }
        .tr-upload-name span { font-size: 11.5px; color: #64748b; }
        .tr-btn-sm { display: inline-flex; align-items: center; gap: 6px; padding: 9px 14px; border-radius: 9px; background: #14532d; color: #fff; font-size: 13px; font-weight: 700; cursor: pointer; margin: 0; }
        .tr-btn-sm.ghost { background: #fff; color: #14532d; border: 1.5px solid #86efac; }
        .tr-link { background: none; border: none; color: #dc2626; font-size: 12.5px; font-weight: 700; cursor: pointer; }
        .tr-file-err { margin: 6px 0 0; font-size: 12.5px; color: #dc2626; font-weight: 600; }
        .tr-nav { display: flex; gap: 10px; margin-top: 4px; }
        .tr-addr { border: 1px solid #fde68a; background: #fffdf5; border-radius: 12px; padding: 16px; margin-top: 4px; }
        .tr-addr-title { margin: 0 0 12px; font-size: 13.5px; font-weight: 800; color: #92400e; display: flex; align-items: center; gap: 7px; }
        .tr-map { height: 280px; border-radius: 12px; border: 1.5px solid #cbd5c9; overflow: hidden; z-index: 0; background: #e8efeb; }
        .tr-map-bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 8px; }
        .tr-map-status { font-size: 12.5px; color: #475569; font-weight: 600; display: inline-flex; align-items: center; gap: 5px; }
        .tr-map-status i { color: #16a34a; }
        .tr-words { text-align: right; font-size: 12px; font-weight: 700; color: #94a3b8; margin-top: 6px; }
        .tr-words.ok { color: #16a34a; }
        .tr-words.over { color: #dc2626; }
        @media (max-width: 575px) { .tr-map { height: 240px; } }
        .tr-back { flex: 1; padding: 14px; border-radius: 10px; border: 1.5px solid #cbd5c9; background: #fff; color: #374151; font-size: 14px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; }
        .tr-next { flex: 2; padding: 14px; border-radius: 10px; border: none; background: linear-gradient(135deg, #1b5e20, #1e7a4c); color: #fff; font-size: 15px; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 10px; }
        .tr-next:disabled { opacity: .7; cursor: not-allowed; }
        @media (max-width: 575px) {
          .tr-step-label { font-size: 12px; }
          .tr-step-dot { width: 24px; height: 24px; font-size: 11px; }
          .tr-step { gap: 5px; flex: 0 0 auto; }
          /* four labels don't fit a phone ("Your d…", "Docu…") — show just the current step's name */
          .tr-step:not(.on) .tr-step-label { display: none; }
          .tr-step.on { flex: 1 1 auto; }
        }
        .trs-shell { max-width: none; margin: 0; display: grid; grid-template-columns: 340px minmax(0, 1fr); border: 1px solid #e3ebe6; border-radius: 24px; overflow: clip; background: #fff; box-shadow: 0 30px 60px -30px rgba(20,83,45,.35), 0 2px 8px rgba(20,83,45,.05); }
        .trs-side { background: linear-gradient(170deg, #f6faf7 0%, #eef6f1 100%); border-right: 1px solid #e3ebe6; }
        .trs-side-in { position: sticky; top: 96px; padding: 32px 28px; display: flex; flex-direction: column; gap: 16px; }
        .trs-h { font-size: 23px; font-weight: 800; color: #0b1712; margin: 0; line-height: 1.25; letter-spacing: -.01em; }
        .trs-sub { margin: 0; font-size: 14.5px; color: #5b6b62; line-height: 1.6; }
        .trs-share { margin: 16px 0 4px; padding: 14px; border-radius: 14px; background: #fff; border: 1px solid #dcebe2; }
        .trs-share-h b { display: block; font-size: 14.5px; color: #0f3d24; } .trs-share-h span { display: block; font-size: 12px; color: #64748b; margin-top: 1px; }
        .trs-share ol { list-style: none; margin: 10px 0 8px; padding: 0; display: flex; flex-direction: column; gap: 8px; }
        .trs-share li { margin: 0; display: flex; flex-direction: column; gap: 3px; }
        .trs-share li::before { content: none; }
        .trs-share-row { display: flex; align-items: center; gap: 8px; }
        .trs-share-row > small { flex: 0 0 56px; text-align: right; font-size: 11px; font-weight: 800; color: #8a5a06; white-space: nowrap; }
        .trs-share-bar { flex: 1; min-width: 0; position: relative; display: flex; align-items: center; height: 24px; border-radius: 7px; background: #fdf3dc; overflow: hidden; }
        .trs-share-bar i { display: flex; align-items: center; height: 100%; background: linear-gradient(90deg, #14532d, #22a35a); border-radius: 7px 0 0 7px; }
        .trs-share-bar em { font-style: normal; font-size: 11.5px; font-weight: 800; color: #fff; padding-left: 8px; white-space: nowrap; }
        .trs-share-txt { font-size: 12px; color: #475569; line-height: 1.4; } .trs-share-txt b { color: #0f3d24; margin-right: 6px; }
        .trs-share p { margin: 0; font-size: 11.5px; color: #64748b; line-height: 1.5; }
        /* "You keep 70%" once per screen: beside the form (sidebar) on wide screens, inside the form when the sidebar
           drops below it — and never as a box inside "How it works" */
        .pk-terms .trs-share { margin-top: 14px; padding: 14px 0 0; background: none; border: 0; border-top: 1px dashed #dfe9e3; border-radius: 0; }
        @media (min-width: 900px) { .pk-terms .trs-share { display: none; } }
        @media (max-width: 899px) { .trs-side .trs-share { display: none; } }
        .trs-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
        .trs-list li { margin: 0; display: flex; align-items: flex-start; gap: 10px; font-size: 14.5px; color: #26392f; line-height: 1.45; }
        .trs-list li::before { content: none; }
        .trs-list li i { width: 22px; height: 22px; border-radius: 50%; background: #dcf2e4; color: #1e7a4c; display: inline-flex; align-items: center; justify-content: center; font-size: 12px; flex-shrink: 0; }
        .trs-box { display: flex; flex-direction: column; gap: 7px; padding: 14px; border-radius: 14px; background: #fff; border: 1px solid #e3ebe6; font-size: 13.5px; color: #33463b; }
        .trs-box b { font-size: 12px; text-transform: uppercase; letter-spacing: .06em; color: #4b5d53; }
        .trs-box span { display: flex; align-items: center; gap: 8px; }
        .trs-box i { color: #1e7a4c; }
        .trs-help { display: flex; flex-direction: column; gap: 6px; padding-top: 14px; border-top: 1px solid #dfe9e3; font-size: 13px; color: #5b6b62; }
        .trs-help span { display: flex; align-items: center; gap: 7px; }
        .trs-help a { color: #1e7a4c; font-weight: 700; }
        .trs-main { min-width: 0; }
        .trs-link { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; padding: 0; border: none; background: none; color: #1e7a4c; font-size: 14px; font-weight: 700; cursor: pointer; text-align: left; }
        .trs-link u { text-underline-offset: 3px; }
        .trs-link:hover { color: #14532d; }
        .sc-bg { position: fixed; inset: 0; z-index: 100000; background: rgba(10,30,20,.35); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; padding: 16px; font-family: 'Inter', system-ui, sans-serif; }
        .sc-modal { width: 100%; max-width: 420px; max-height: calc(100dvh - 32px); overflow-y: auto; background: #fff; border-radius: 20px; padding: 22px 22px 18px; box-shadow: 0 30px 60px -20px rgba(0,0,0,.4); }
        .sc-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
        .sc-head h3 { margin: 0; font-size: 19px; font-weight: 800; color: #0b1712; }
        .sc-x { width: 34px; height: 34px; border-radius: 10px; border: 1px solid #dbe5df; background: #fff; color: #0b1712; display: flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }
        .sc-sub { margin: 6px 0 14px; font-size: 14px; color: #64748b; }
        .sc-input { width: 100%; height: 48px; border-radius: 12px; border: 1.5px solid #dbe5df !important; background: #f8faf9 !important; padding: 0 14px !important; font-size: 15px; outline: none; box-shadow: none !important; }
        .sc-input:focus { border-color: #1e7a4c !important; background: #fff !important; box-shadow: 0 0 0 3px #dcefe3 !important; }
        .sc-err { margin: 8px 0 0; font-size: 13px; color: #b91c1c; font-weight: 600; }
        .sc-btn { width: 100%; height: 48px; margin-top: 10px; border: none; border-radius: 12px; background: #1e7a4c; color: #fff; font-size: 15px; font-weight: 800; cursor: pointer; }
        .sc-btn:disabled { opacity: .6; cursor: wait; }
        .sc-result { margin-top: 14px; padding: 12px 14px; border-radius: 12px; border: 1px solid; }
        .sc-result b { display: flex; align-items: center; gap: 7px; font-size: 14.5px; color: #0b1712; }
        .sc-result p { margin: 4px 0 0; font-size: 13.5px; color: #475569; line-height: 1.5; }
        .sc-result small { display: block; margin-top: 6px; font-size: 12px; color: #64748b; }
        .sc-pay { width: 100%; background: #fff; cursor: pointer; font-family: inherit; margin-top: 14px; display: flex; align-items: center; justify-content: center; gap: 7px; height: 42px; border-radius: 11px; border: 1.5px solid #dbe5df; color: #14532d !important; font-size: 13.5px; font-weight: 700; text-decoration: none !important; }
        .sc-pay:hover { background: #f0fdf4; }
        @media (max-width: 1100px) { .trs-shell { grid-template-columns: 290px minmax(0, 1fr); } .trs-side-in { padding: 26px 22px; } }
        /* iPad portrait & phones: form first, the info panel becomes a strip under it */
        @media (max-width: 899px) {
          .trs-shell { grid-template-columns: 1fr; border-radius: 20px; }
          .trs-main { order: 1; }
          .trs-side { order: 2; border-right: none; border-top: 1px solid #e3ebe6; }
          .trs-side-in { position: static; padding: 20px 18px; gap: 12px; }
          .trs-h { font-size: 19px; }
          .trs-sub { display: none; }
              }
        .af-notice { display: flex; gap: 10px; align-items: flex-start; background: #fffbeb; border: 1px solid #fde68a; border-left: 3px solid #e3a83a; border-radius: 3px; padding: 12px 14px; margin: 18px; font-size: 11.5px; color: #78350f; line-height: 1.6; }

        /* ── 2026-12-02 brand pass: deep green + gold side panel (same family as sign-in / sign-up) ── */
        .trs-side { position: relative; background: linear-gradient(150deg, #1e7a4c 0%, #1a6b43 55%, #14532d 100%); border-right: none; color: #fff; isolation: isolate; overflow: hidden; }
        .trs-side::before { content: ""; position: absolute; left: -80px; top: -80px; width: 240px; height: 240px; border-radius: 50%; background: radial-gradient(circle, rgba(227,168,58,.22), transparent 70%); pointer-events: none; z-index: -1; }
        .trs-side-tag { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; border-radius: 20px; background: rgba(227,168,58,.16); border: 1px solid rgba(243,201,107,.45); color: #ecc77d; font-size: 12px; font-weight: 800; letter-spacing: .3px; text-transform: uppercase; }
        .trs-side .trs-h { color: #fff; }
        .trs-side .trs-sub { color: rgba(255,255,255,.78); }
        .trs-side .trs-link { color: #ecc77d; }
        .trs-side .trs-link:hover { color: #ffe3a3; }
        .trs-side .trs-list li { color: rgba(255,255,255,.94); }
        .trs-side .trs-list li i { background: rgba(227,168,58,.18); border: 1px solid rgba(243,201,107,.5); color: #ecc77d; }
        .trs-side .trs-help { border-top-color: rgba(255,255,255,.16); color: rgba(255,255,255,.78); }
        .trs-side .trs-help a { color: #ecc77d; }
        .trs-side .trs-share, .trs-side .trs-box { box-shadow: 0 14px 30px -20px rgba(0,0,0,.5); border-color: rgba(255,255,255,.2); }
        .trs-side .trs-reg { margin-top: 2px; padding: 12px; border-radius: 14px; background: #fff; }
        .trs-trust { list-style: none; margin: 16px 0 0; padding: 0; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
        .trs-trust li { margin: 0; display: inline-flex; align-items: center; gap: 6px; padding: 6px 11px; border-radius: 999px; background: #f6faf7; border: 1px solid #e3ebe6; font-size: 12.5px; font-weight: 600; color: #475569; }
        .trs-trust li::before { content: none; }
        .trs-trust li i { color: #1e7a4c; }
        .trs-trust a { color: #1e7a4c; font-weight: 800; }
        .trs-reg-main { margin-top: 16px; }
        .trs-share-d { border-radius: 14px; background: rgba(255,255,255,.1); border: 1px solid rgba(236,199,125,.45); }
        .trs-share-d > summary { list-style: none; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px; cursor: pointer; }
        .trs-share-d > summary::-webkit-details-marker { display: none; }
        .trs-share-d > summary b { display: block; font-size: 15px; color: #ecc77d; }
        .trs-share-d > summary small { display: block; font-size: 12px; color: rgba(255,255,255,.75); }
        .trs-share-d > summary i { color: #ecc77d; transition: transform .2s ease; }
        .trs-share-d[open] > summary i { transform: rotate(180deg); }
        .trs-share-d .trs-share { margin: 0 8px 8px; }
        @media (max-width: 899px) { .trs-side .trs-share-d { display: none; } }
        .trs-main::before { content: ""; display: block; height: 3px; margin: -30px 0 27px; border-radius: 0 0 3px 3px; background: linear-gradient(90deg, #1e7a4c, #e3a83a); }
        @media (max-width: 991px) { .trs-main::before { margin: -20px 0 17px; } }

        .tr-back { border-radius: 12px; border-color: #dbe5df; color: #14532d; }
        .tr-back:hover { background: #f0fdf4; border-color: #1e7a4c; }
        .tr-next { border-radius: 12px; border: 1px solid rgba(227,168,58,.55); background: linear-gradient(135deg, #1e7a4c 0%, #14532d 100%); box-shadow: 0 12px 24px -14px rgba(20,83,45,.9), inset 0 1px 0 rgba(255,255,255,.14); transition: filter .18s ease; }
        .tr-next i { color: #ecc77d; }
        .tr-next:hover:not(:disabled) { filter: brightness(1.08); }
        .tr-next:focus-visible, .tr-back:focus-visible, .tj-cta:focus-visible { outline: 3px solid rgba(227,168,58,.6); outline-offset: 2px; }
        .tr-step.on .tr-step-dot { background: #1e7a4c; color: #fff; border-color: #e3a83a; box-shadow: 0 0 0 3px rgba(227,168,58,.18); }
        .tr-bar i { background: linear-gradient(90deg, #1e7a4c, #e3a83a); }
        .tr-note { background: #f0fdf4; border-color: #bbf7d0; color: #14532d; }
        .tr-note button { color: #14532d; }
        .pk-payback { display: flex; align-items: center; gap: 8px; margin: 14px 0 0; padding: 11px 14px; border-radius: 12px; background: #fffaf0; border: 1px solid #f0dfba; font-size: 13.5px; color: #5b4a2a; line-height: 1.5; }
        .pk-payback i { color: #b7791f; font-size: 16px; flex-shrink: 0; }
        .pk-payback b { color: #14532d; }

        /* OTP step */
        .tr-otp-card { max-width: 480px; margin: 0 auto; background: #fff; border: 1px solid #e3ebe6; border-radius: 24px; overflow: hidden; box-shadow: 0 30px 60px -30px rgba(20,83,45,.35), 0 2px 8px rgba(20,83,45,.05); }
        .tr-otp-top { padding: 22px 26px 18px; background: linear-gradient(150deg, #1e7a4c 0%, #1a6b43 55%, #14532d 100%); color: #fff; border-bottom: 3px solid #e3a83a; }
        .tr-otp-top small { display: block; font-size: 11px; font-weight: 800; letter-spacing: 1.6px; text-transform: uppercase; color: #ecc77d; }
        .tr-otp-top h1 { margin: 4px 0 2px; font-size: 22px; font-weight: 800; color: #fff !important; }
        .tr-otp-top p { margin: 0; font-size: 13px; color: rgba(255,255,255,.78); }
        .tr-otp-body { padding: 24px 26px 22px; }
        .tr-otp-body .tr-otp-to { margin: 0 0 18px; font-size: 14px; color: #64748b; line-height: 1.6; }
        .tr-otp-body .tr-otp-to b { color: #14532d; overflow-wrap: anywhere; }
        .tr-otp-msg { margin: 12px 0 0; padding: 10px 12px; border-radius: 10px; font-size: 13px; }
        .tr-otp-msg.err { background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; }
        .tr-otp-msg.ok { background: #eef6f1; border: 1px solid #cfe3d6; color: #14532d; }
        .tr-otp-body .tr-next { width: 100%; margin-top: 16px; min-height: 52px; }
        .tr-otp-resend { margin: 14px 0 0; text-align: center; font-size: 13.5px; color: #64748b; }
        .tr-otp-resend button { background: none; border: none; padding: 0; color: #1e7a4c; font-weight: 800; cursor: pointer; }
        .tr-otp-resend button:disabled { color: #94a3b8; cursor: default; }

        /* success */
        .tr-done { max-width: 560px; margin: 0 auto; padding: 40px 20px 36px; text-align: center; }
        .tr-done-ic { width: 76px; height: 76px; margin: 0 auto 18px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #1e7a4c, #14532d); border: 3px solid #ecc77d; box-shadow: 0 16px 30px -16px rgba(20,83,45,.8); }
        .tr-done-ic i { font-size: 34px; color: #fff; }
        .tr-done h2 { font-size: 26px; font-weight: 800; color: #0b1712; margin: 0 0 10px; letter-spacing: -.01em; }
        .tr-done-sub { margin: 0 0 22px; font-size: 15px; color: #5b6b62; line-height: 1.7; }
        .tr-done-sub b { color: #0b1712; } .tr-done-mail { overflow-wrap: anywhere; }
        .tr-done-next { list-style: none; margin: 0 0 18px; padding: 16px 18px; border-radius: 16px; background: #f6faf7; border: 1px solid #e3ebe6; text-align: left; display: flex; flex-direction: column; gap: 12px; }
        .tr-done-next li { margin: 0; display: flex; align-items: center; gap: 12px; font-size: 14.5px; font-weight: 700; color: #94a3b8; }
        .tr-done-next li::before { content: none; }
        .tr-done-next li > b { width: 28px; height: 28px; border-radius: 50%; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; font-size: 12.5px; background: #fff; border: 1.5px solid #dbe5df; color: #94a3b8; }
        .tr-done-next li span small { display: block; font-size: 12px; font-weight: 600; color: #64748b; }
        .tr-done-next li.done, .tr-done-next li.on { color: #14532d; }
        .tr-done-next li.done > b { background: #1e7a4c; border-color: #1e7a4c; color: #fff; }
        .tr-done-next li.on > b { background: #1e7a4c; border-color: #e3a83a; color: #fff; }
        .tr-done-tip { display: flex; gap: 10px; align-items: flex-start; text-align: left; margin: 0 0 18px; padding: 12px 14px; border-radius: 12px; background: #fffaf0; border: 1px solid #f0dfba; font-size: 13.5px; color: #5b4a2a; line-height: 1.55; }
        .tr-done-tip i { color: #b7791f; font-size: 16px; margin-top: 2px; }
        .tr-done-tip b { color: #14532d; }
        .tr-done-help { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; margin-bottom: 18px; }
        .tr-done-help a { display: inline-flex; align-items: center; gap: 7px; height: 42px; padding: 0 16px; border-radius: 11px; border: 1.5px solid #dbe5df; color: #14532d !important; font-size: 13.5px; font-weight: 700; text-decoration: none !important; }
        .tr-done-help a.wa { background: #25D366; border-color: #25D366; color: #fff !important; }
        .tr-done-ctas { display: flex; flex-direction: column; align-items: center; gap: 12px; }
        .tr-done-btn { display: inline-flex; align-items: center; gap: 8px; height: 50px; padding: 0 24px; border-radius: 12px; border: 1px solid rgba(227,168,58,.55); background: linear-gradient(135deg, #1e7a4c 0%, #14532d 100%); color: #fff !important; font-weight: 800; font-size: 15px; text-decoration: none !important; box-shadow: 0 12px 24px -14px rgba(20,83,45,.9); }
        .tr-done-btn i { color: #ecc77d; }
        .tr-done-link { display: inline-flex; align-items: center; gap: 6px; color: #64748b !important; font-size: 13.5px; font-weight: 700; text-decoration: none !important; }

        /* ── page sections under the form: earnings example, how joining works, what you get, who can join ── */
        .tj-wrap { background: #fff; }
        .tj-eyebrow { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 800; letter-spacing: .5px; text-transform: uppercase; color: #b7791f; }
        .tj-cta { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 50px; padding: 0 22px; border-radius: 12px; border: 1px solid rgba(227,168,58,.55); background: linear-gradient(135deg, #1e7a4c 0%, #14532d 100%); color: #fff; font-size: 15px; font-weight: 800; cursor: pointer; box-shadow: 0 12px 24px -14px rgba(20,83,45,.9); transition: filter .18s ease; }
        .tj-cta i { color: #ecc77d; }
        .tj-cta:hover { filter: brightness(1.08); }
        .tj-calc { padding: 8px 0 44px; }
        .tj-calc-in { max-width: 1100px; margin: 0 auto; display: grid; grid-template-columns: 1.1fr 1fr; gap: 28px; align-items: center; padding: 30px; border-radius: 24px; background: linear-gradient(160deg, #f6faf7, #eef6f1); border: 1px solid #e3ebe6; }
        .tj-calc-copy h2 { font-size: 28px; font-weight: 800; color: #0b1712; margin: 6px 0 8px; letter-spacing: -.01em; line-height: 1.2; }
        .tj-calc-copy > p { margin: 0 0 20px; font-size: 15px; color: #475569; line-height: 1.6; }
        .tj-calc-copy > p b { color: #14532d; }
        .tj-range { display: block; margin: 0 0 18px; }
        .tj-range > span { display: flex; justify-content: space-between; align-items: baseline; font-size: 14px; font-weight: 700; color: #334155; margin-bottom: 6px; }
        .tj-range > span b { font-size: 18px; color: #14532d; }
        .tj-range input[type=range] { width: 100%; accent-color: #1e7a4c; height: 28px; margin: 0; padding: 0 !important; border: 0 !important; background: none !important; box-shadow: none !important; }
        .tj-range small { display: flex; justify-content: space-between; font-size: 11.5px; color: #94a3b8; }
        .tj-calc-out { padding: 24px; border-radius: 20px; background: linear-gradient(150deg, #1e7a4c 0%, #1a6b43 55%, #14532d 100%); color: #fff; display: flex; flex-direction: column; gap: 6px; box-shadow: 0 24px 50px -28px rgba(20,83,45,.9); }
        .tj-out-l { font-size: 13px; font-weight: 700; color: rgba(255,255,255,.75); }
        .tj-out-big { font-size: 40px; font-weight: 900; line-height: 1.1; color: #fff; letter-spacing: -.02em; }
        .tj-out-s { font-size: 13px; color: rgba(255,255,255,.7); margin-bottom: 8px; }
        .tj-out-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.12); font-size: 13.5px; color: rgba(255,255,255,.88); }
        .tj-out-row span { display: inline-flex; align-items: center; gap: 7px; }
        .tj-out-row b { color: #fff; white-space: nowrap; }
        .tj-out-row.gold { background: rgba(227,168,58,.16); border-color: rgba(243,201,107,.45); }
        .tj-out-row.gold b, .tj-out-row i { color: #ecc77d; }
        .tj-calc-out .tj-cta { margin-top: 10px; width: 100%; background: linear-gradient(135deg, #ecc77d, #e3a83a); color: #14532d; border-color: #ecc77d; }
        .tj-calc-out .tj-cta i { color: #14532d; }
        .tj-fine { margin: 6px 0 0; font-size: 11.5px; color: rgba(255,255,255,.6); line-height: 1.5; }
        .tj-sec { padding: 44px 16px; }
        .tj-sec.alt { background: #f6faf7; border-top: 1px solid #e3ebe6; border-bottom: 1px solid #e3ebe6; }
        .tj-sec > * { max-width: 1100px; margin-left: auto; margin-right: auto; }
        .tj-head { text-align: center; margin-bottom: 26px; }
        .tj-head h2, .tj-who h2 { font-size: 28px; font-weight: 800; color: #0b1712; margin: 6px 0 0; letter-spacing: -.01em; line-height: 1.2; }
        .tj-time { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; counter-reset: none; }
        .tj-time li { margin: 0; position: relative; padding: 20px 18px; border-radius: 18px; background: #fff; border: 1px solid #e3ebe6; box-shadow: 0 18px 36px -28px rgba(20,83,45,.5); }
        .tj-time li::before { content: none; }
        .tj-time-n { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: 14px; background: #1e7a4c; color: #fff; font-size: 19px; margin-bottom: 12px; }
        .tj-time-n b { position: absolute; top: -7px; right: -7px; width: 22px; height: 22px; border-radius: 50%; background: #e3a83a; color: #14532d; font-size: 11.5px; display: flex; align-items: center; justify-content: center; border: 2px solid #fff; }
        .tj-time h3, .tj-card h3 { font-size: 16.5px; font-weight: 800; color: #0b1712; margin: 0 0 6px; }
        .tj-time p, .tj-card p { margin: 0; font-size: 14px; color: #5b6b62; line-height: 1.55; }
        .tj-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
        .tj-card { padding: 20px; border-radius: 18px; background: #fff; border: 1px solid #e3ebe6; transition: border-color .15s ease, box-shadow .15s ease; }
        .tj-card:hover { border-color: #9fcdb2; box-shadow: 0 18px 36px -26px rgba(20,83,45,.5); }
        .tj-ic { display: inline-flex; align-items: center; justify-content: center; width: 42px; height: 42px; border-radius: 12px; background: #e8f5ee; color: #1e7a4c; font-size: 18px; margin-bottom: 12px; }
        .tj-who { display: grid; grid-template-columns: 1.2fr 1fr; gap: 28px; align-items: center; }
        .tj-who ul { list-style: none; margin: 18px 0 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
        .tj-who li { margin: 0; display: flex; align-items: center; gap: 10px; font-size: 15.5px; color: #26392f; }
        .tj-who li::before { content: none; }
        .tj-who li i { width: 26px; height: 26px; border-radius: 50%; background: #dcf2e4; color: #1e7a4c; display: inline-flex; align-items: center; justify-content: center; font-size: 13px; flex-shrink: 0; }
        .tj-docs { display: flex; flex-direction: column; gap: 10px; padding: 22px; border-radius: 20px; background: #fff; border: 1px solid #e3ebe6; box-shadow: 0 24px 48px -30px rgba(20,83,45,.5); font-size: 14.5px; color: #33463b; }
        .tj-docs > b { font-size: 12px; text-transform: uppercase; letter-spacing: .06em; color: #b7791f; }
        .tj-docs span { display: flex; align-items: center; gap: 9px; }
        .tj-docs span i { color: #1e7a4c; }
        .tj-docs-note { font-size: 13px; color: #64748b; }
        .tj-docs .tj-cta { margin-top: 6px; }
        @media (max-width: 991px) {
          .tj-calc-in { grid-template-columns: 1fr; padding: 20px; gap: 20px; }
          .tj-time { grid-template-columns: 1fr 1fr; }
          .tj-grid { grid-template-columns: 1fr 1fr; }
          .tj-who { grid-template-columns: 1fr; }
        }
        @media (max-width: 575px) {
          .tj-calc { padding: 0 0 30px; }
          .tj-calc-copy h2, .tj-head h2, .tj-who h2 { font-size: 22px; }
          .tj-out-big { font-size: 34px; }
          .tj-sec { padding: 32px 14px; }
          .tj-time, .tj-grid { grid-template-columns: 1fr; gap: 12px; }
          .tj-time li { display: grid; grid-template-columns: 44px 1fr; column-gap: 14px; padding: 16px; }
          .tj-time-n { grid-row: span 2; margin: 0; }
          .tj-card { display: grid; grid-template-columns: 42px 1fr; column-gap: 14px; padding: 16px; }
          .tj-ic { grid-row: span 2; margin: 0; }
          .tj-cta { width: 100%; }
          .tr-done h2 { font-size: 22px; }
        }
        /* ── ONE width for every section on this page (2026-12-02): the same max width and side gutters as the
           banner (.phx-in) and the site's .container — 16px phones, 40px tablets, 40–56px laptops, max 1380px.
           Sections used to mix 1100px/16px with the container's 40px, so their left/right edges didn't line up. */
        :root { --tj-max: 1380px; --tj-g: 16px; }
        @media (min-width: 601px) and (max-width: 1023px) { :root { --tj-g: 40px; } }
        @media (min-width: 1024px) { :root { --tj-g: clamp(40px, 4.5vw, 56px); } }
        @media (min-width: 1300px) { :root { --tj-g: 40px; } }
        .tj-box { width: 100%; max-width: var(--tj-max); margin-left: auto; margin-right: auto; padding-left: var(--tj-g); padding-right: var(--tj-g); box-sizing: border-box; }
        .tj-calc-in { max-width: none !important; }
        .tj-pocket { padding-left: 0 !important; padding-right: 0 !important; }
        .tj-pocket-in, .tj-pocket-note { max-width: var(--tj-max) !important; padding-left: var(--tj-g); padding-right: var(--tj-g); box-sizing: border-box; }
        .tj-sec { padding-left: 0 !important; padding-right: 0 !important; }
        .tj-sec > * { max-width: var(--tj-max) !important; padding-left: var(--tj-g); padding-right: var(--tj-g); box-sizing: border-box; }
        .tj-sec > .tj-head { max-width: var(--tj-max) !important; }
        .trs-faq .fqb { max-width: var(--tj-max); padding-left: var(--tj-g); padding-right: var(--tj-g); box-sizing: border-box; }
        .tj-counters { max-width: var(--tj-max); }

        /* ── at a glance (answer-first summary + facts) ── */
        .tj-glance { background: #f6faf7; border-top: 1px solid #e3ebe6; }
        .tj-glance-in { display: grid; grid-template-columns: 1fr 1.15fr; gap: 28px; align-items: start; }
        .tj-glance-copy h2 { font-size: 28px; font-weight: 800; color: #0b1712; margin: 6px 0 12px; letter-spacing: -.01em; line-height: 1.2; }
        .tj-glance-sum { margin: 0 0 18px; font-size: 16px; color: #26392f; line-height: 1.7; }
        .tj-glance-links { display: flex; flex-direction: column; gap: 8px; }
        .tj-glance-links a { display: inline-flex; align-items: center; gap: 8px; font-size: 14.5px; font-weight: 700; color: #1e7a4c !important; text-decoration: none !important; }
        .tj-glance-links a:hover { text-decoration: underline !important; text-underline-offset: 3px; }
        .tj-facts { margin: 0; border-radius: 18px; background: #fff; border: 1px solid #e3ebe6; overflow: hidden; box-shadow: 0 18px 36px -28px rgba(20,83,45,.5); }
        .tj-facts > div { display: grid; grid-template-columns: 170px 1fr; gap: 14px; padding: 12px 18px; border-top: 1px solid #eef2f0; }
        .tj-facts > div:first-child { border-top: 0; }
        .tj-facts > div:nth-child(odd) { background: #fbfdfc; }
        .tj-facts dt { margin: 0; font-size: 13px; font-weight: 800; color: #14532d; }
        .tj-facts dd { margin: 0; font-size: 14px; color: #33463b; line-height: 1.55; }
        @media (max-width: 991px) { .tj-glance-in { grid-template-columns: 1fr; } }
        @media (max-width: 575px) {
          .tj-glance-copy h2 { font-size: 22px; } .tj-glance-sum { font-size: 15px; }
          .tj-facts > div { grid-template-columns: 1fr; gap: 2px; padding: 11px 14px; }
        }

        /* ── counters band ── */
        .tj-counters-wrap { padding: 6px 0 34px; background: #fff; }
        .tj-counters { list-style: none; margin: 0 auto; display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
        .tj-counters li { margin: 0; position: relative; display: flex; align-items: center; gap: 12px; padding: 18px 16px; border-radius: 18px; background: #fff; border: 1px solid #e3ebe6; box-shadow: 0 18px 36px -28px rgba(20,83,45,.55); overflow: hidden; }
        .tj-counters li::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 3px; background: linear-gradient(90deg, #1e7a4c, #e3a83a); }
        .tj-c-ic { flex-shrink: 0; width: 44px; height: 44px; border-radius: 13px; display: inline-flex; align-items: center; justify-content: center; background: #e8f5ee; color: #1e7a4c; font-size: 19px; }
        .tj-counters li:nth-child(2) .tj-c-ic, .tj-counters li:nth-child(3) .tj-c-ic { background: #fdf3dc; color: #b7791f; }
        .tj-c-txt { min-width: 0; display: flex; flex-direction: column; }
        .tj-c-txt b { font-size: 24px; font-weight: 900; color: #14532d; line-height: 1.15; letter-spacing: -.01em; white-space: nowrap; }
        .tj-c-txt small { font-size: 12.5px; color: #64748b; line-height: 1.35; }
        .tj-num { font-variant-numeric: tabular-nums; }
        @media (max-width: 991px) { .tj-counters { grid-template-columns: repeat(2, 1fr); } }
        @media (max-width: 575px) {
          .tj-counters-wrap { padding: 0 0 26px; }
          .tj-counters { gap: 10px; }
          .tj-counters li { flex-direction: column; align-items: flex-start; gap: 8px; padding: 14px 12px; }
          .tj-c-ic { width: 36px; height: 36px; font-size: 16px; border-radius: 11px; }
          .tj-c-txt b { font-size: 20px; } .tj-c-txt small { font-size: 11.5px; }
        }

        /* ── scroll reveal (only once the browser has added .tj-anim) ── */
        .tj-anim [data-reveal] { opacity: 0; transform: translateY(24px); transition: opacity .65s ease, transform .7s cubic-bezier(.2,.75,.25,1); transition-delay: var(--d, 0ms); will-change: opacity, transform; }
        .tj-anim [data-reveal].is-in { opacity: 1; transform: none; }
        .tj-anim .tj-pocket-art[data-reveal] { transform: translateY(30px) scale(.97); }
        .tj-anim .tj-pocket-art[data-reveal].is-in { transform: none; }

        /* ── gentle, continuous motion ── */
        @keyframes tjFloat { 0%, 100% { translate: 0 0; } 50% { translate: 0 -8px; } }
        @keyframes tjShine { 0%, 70% { transform: translateX(-120%) skewX(-18deg); } 100% { transform: translateX(260%) skewX(-18deg); } }
        @keyframes tjPulse { 0% { box-shadow: 0 0 0 0 rgba(227,168,58,.45); } 100% { box-shadow: 0 0 0 14px rgba(227,168,58,0); } }
        .tj-float { animation: tjFloat 5.5s ease-in-out infinite; }
        .tj-float.b { animation-delay: -1.8s; } .tj-float.c { animation-delay: -3.4s; }
        .tj-phone.front { animation: tjFloat 7s ease-in-out infinite; }
        .tj-phone.back { animation: tjFloat 8s ease-in-out infinite -2.5s; }
        .tj-cta { position: relative; overflow: hidden; }
        .tj-cta::after { content: ""; position: absolute; top: 0; bottom: 0; left: 0; width: 38%; background: linear-gradient(90deg, transparent, rgba(255,255,255,.28), transparent); transform: translateX(-120%) skewX(-18deg); pointer-events: none; }
        .tj-hero-cta .tj-cta::after, .tj-calc-out .tj-cta::after { animation: tjShine 4.2s ease-in-out infinite 1.2s; }
        .tj-hero-cta .tj-cta { animation: tjPulse 2.4s ease-out infinite 1.5s; }
        .tj-card, .tj-time li, .tj-counters li { transition: transform .25s ease, box-shadow .25s ease, border-color .25s ease; }
        .tj-wrap .tj-card:hover, .tj-wrap .tj-time li:hover, .tj-wrap .tj-counters li:hover { transform: translateY(-4px); box-shadow: 0 24px 44px -26px rgba(20,83,45,.6); border-color: #b9dcc7; }
        .tj-card:hover .tj-ic { background: #1e7a4c; color: #fff; }
        .tj-ic { transition: background .25s ease, color .25s ease; }
        /* timeline: a green→gold line drawn across the four steps as it comes into view (desktop) */
        @media (min-width: 992px) {
          .tj-time { position: relative; }
          .tj-time::before { content: ""; position: absolute; left: 12%; right: 12%; top: 42px; height: 2px; border-radius: 2px; background: linear-gradient(90deg, #1e7a4c, #e3a83a); transform: scaleX(0); transform-origin: left; transition: transform 1.3s cubic-bezier(.2,.75,.25,1) .35s; z-index: 0; }
          .tj-time.is-in::before, .tj-wrap:not(.tj-anim) .tj-time::before { transform: scaleX(1); }
          .tj-time li { z-index: 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          .tj-float, .tj-phone.front, .tj-phone.back, .tj-hero-cta .tj-cta, .tj-cta::after { animation: none !important; }
          .tj-card, .tj-time li, .tj-counters li { transition: none; }
          .tj-wrap .tj-card:hover, .tj-wrap .tj-time li:hover, .tj-wrap .tj-counters li:hover { transform: none; }
          .tj-time::before { transform: scaleX(1) !important; transition: none !important; }
        }

        /* ── phone collage + person cutout ── */
        .tj-pocket { position: relative; padding: 56px 16px 36px; overflow: hidden; background: radial-gradient(1200px 500px at 80% 40%, #eef7f1 0%, #fff 65%); border-top: 1px solid #e3ebe6; }
        .tj-pocket-in { max-width: 1100px; margin: 0 auto; display: grid; grid-template-columns: 1fr 1.1fr; gap: 24px; align-items: center; }
        .tj-pocket-copy h2 { font-size: 30px; font-weight: 800; color: #0b1712; margin: 6px 0 10px; letter-spacing: -.01em; line-height: 1.15; }
        .tj-pocket-copy > p { margin: 0 0 18px; font-size: 15.5px; color: #475569; line-height: 1.6; }
        .tj-pocket-copy ul { list-style: none; margin: 0 0 22px; padding: 0; display: flex; flex-direction: column; gap: 10px; }
        .tj-pocket-copy li { margin: 0; display: flex; align-items: center; gap: 10px; font-size: 15px; color: #26392f; }
        .tj-pocket-copy li::before { content: none; }
        .tj-pocket-copy li i { width: 30px; height: 30px; border-radius: 9px; background: #e8f5ee; color: #1e7a4c; display: inline-flex; align-items: center; justify-content: center; font-size: 14px; flex-shrink: 0; }
        .tj-pocket-ctas { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
        .tj-pocket-art { position: relative; height: 560px; }
        .tj-arch { position: absolute; left: 4%; bottom: 0; width: 46%; height: 82%; border-radius: 999px 999px 28px 28px; background: linear-gradient(170deg, #1e7a4c 0%, #14532d 100%); box-shadow: inset 0 0 0 6px rgba(236,199,125,.35); }
        .tj-arch::after { content: ""; position: absolute; inset: 14px; border-radius: inherit; border: 1.5px dashed rgba(236,199,125,.45); }
        .tj-person { position: absolute; left: -2%; bottom: 0; width: 56%; height: auto; max-height: 100%; object-fit: contain; object-position: bottom; z-index: 2; filter: drop-shadow(0 20px 30px rgba(20,83,45,.25));
          /* the photo ends at the waist — fade the last bit instead of a hard cut line */
          -webkit-mask-image: linear-gradient(to bottom, #000 88%, transparent 100%); mask-image: linear-gradient(to bottom, #000 88%, transparent 100%); }
        .tj-phone { position: absolute; margin: 0; padding: 9px; border-radius: 34px; background: #0b1712; box-shadow: 0 30px 60px -24px rgba(11,23,18,.55), inset 0 0 0 2px #2a3a32; }
        .tj-phone-scr { display: block; border-radius: 26px; overflow: hidden; background: #fff; }
        .tj-phone-scr img { display: block; width: 100%; height: auto; }
        .tj-phone.front { width: 250px; right: 12%; top: 26px; z-index: 3; transform: rotate(4deg); }
        .tj-phone.back { width: 220px; right: -2%; top: 86px; z-index: 1; transform: rotate(10deg); opacity: .96; }
        .tj-float { position: absolute; z-index: 4; display: inline-flex; align-items: center; gap: 10px; padding: 10px 14px 10px 10px; border-radius: 14px; background: #fff; border: 1px solid #e3ebe6; box-shadow: 0 18px 36px -18px rgba(20,83,45,.45); white-space: nowrap; }
        .tj-float > i { width: 34px; height: 34px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; background: #e8f5ee; color: #1e7a4c; font-size: 16px; }
        .tj-float b { display: block; font-size: 13.5px; color: #0b1712; }
        .tj-float small { display: block; font-size: 11.5px; color: #64748b; }
        .tj-float.a { left: 34%; top: 8px; }
        .tj-float.b { right: 0; bottom: 70px; }
        .tj-float.c { left: 30%; bottom: 22px; }
        .tj-float.c > i { background: #fdf3dc; color: #b7791f; }
        .tj-pocket-note { max-width: 1100px; margin: 10px auto 0; text-align: right; font-size: 11.5px; color: #94a3b8; }
        @media (max-width: 991px) {
          .tj-pocket-in { grid-template-columns: 1fr; }
          .tj-pocket-art { height: 520px; max-width: 560px; width: 100%; margin: 0 auto; }
        }
        @media (max-width: 575px) {
          .tj-pocket { padding: 36px 14px 24px; }
          .tj-pocket-copy h2 { font-size: 24px; }
          .tj-pocket-art { height: 420px; }
          .tj-person { width: 58%; left: -4%; }
          .tj-arch { width: 50%; left: 0; }
          .tj-phone { padding: 6px; border-radius: 26px; } .tj-phone-scr { border-radius: 21px; }
          .tj-phone.front { width: 168px; right: 4%; top: 30px; }
          .tj-phone.back { width: 140px; right: -10%; top: 80px; }
          .tj-float { padding: 7px 10px 7px 7px; gap: 7px; } .tj-float > i { width: 28px; height: 28px; font-size: 13px; }
          .tj-float b { font-size: 12px; } .tj-float small { font-size: 10.5px; }
          .tj-float.a { left: 26%; top: 0; } .tj-float.b { display: none; } .tj-float.c { left: 24%; bottom: 10px; }
          .tj-pocket-ctas .tj-cta { width: 100%; }
        }
        .tj-hero-cta { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
        .tj-hero-link { display: inline-flex; align-items: center; gap: 6px; font-size: 14.5px; font-weight: 800; color: #14532d !important; text-decoration: underline !important; text-underline-offset: 3px; }
        @media (min-width: 1024px) { .tj-hero-cta { justify-content: center; } }
        /* the form card overlaps the hero's bottom edge — leave room for the buttons */
        .phx:has(.tj-hero-cta) { padding-bottom: 96px; }
        @media (max-width: 640px) { .tj-hero-cta { gap: 12px; } .tj-hero-cta .tj-cta { width: 100%; } .phx:has(.tj-hero-cta) { padding-bottom: 80px; } }
        @media (prefers-reduced-motion: reduce) { .tj-cta, .tr-next, .tj-card { transition: none; } }
      ` }} />

      <MyNavbar />
      <PhotoHero
        images={["/assets/img/hero/in-consultation-1920.webp", "/assets/img/hero/in-therapy-session-1920.webp", "/assets/img/hero/in-calm-room-1920.webp"]}
        pill={<><i className="feather-award" aria-hidden="true" /> For psychologists &amp; counsellors</>}
        title={<>Join as a therapist — <span>get booked, keep up to 93%</span></>}
        lead="A verified profile, online and in-person bookings, and payments handled for you. Apply free in 5 minutes — pay for your listing only after you're approved."
        stats={[{ value: sessionsText(ps), label: "sessions booked" }, { value: "70%+", label: "of every fee" }, { value: "5 min", label: "to apply" }]}
        action={!submitted && !otpStep ? (
          <div className="tj-hero-cta">
            <button type="button" className="tj-cta" onClick={applyNow}>Start your application <i className="feather-arrow-right" aria-hidden="true" /></button>
            <a href="#tj-calc-h" className="tj-hero-link"><i className="feather-trending-up" aria-hidden="true" /> See what you could earn</a>
          </div>
        ) : null}
      />

      {/* Full-bleed white backdrop — Footer.js forces <body> dark site-wide,
          so without this the margins around the container (and the gap
          before Footer actually starts) would show that dark green through. */}
      <div style={{ background: "#fff" }}>
      <div className="tj-box" style={{ paddingTop: 0, paddingBottom: isMobile ? 32 : 48 }}>
        {checkedStage && !submitted && (
          <div className="phx-overlap tr-journey-lift">
            <JourneySteps current={checkedStage ? (STAGE_TO_STEP[checkedStage] ?? (submitted ? 1 : 0)) : (submitted ? 1 : 0)} isMobile={isMobile} />
          </div>
        )}
        {submitted ? (
          <div className="phx-overlap" style={{ background: "#fff", borderRadius: 24, border: "1px solid #e3ebe6", boxShadow: "0 30px 60px -30px rgba(20,83,45,.35)" }}>
            <SuccessScreen name={form.name} email={registeredEmail} plan={form.preferredPlan} />
          </div>
        ) : otpStep ? (
          /* ── OTP VERIFICATION ── */
          <div className={checkedStage ? "" : "phx-overlap"}>
            <div className="tr-otp-card">
              <div className="tr-otp-top">
                <small>Last step</small>
                <h1>Verify your email</h1>
                <p>Confirm it&rsquo;s you and your application goes to our team.</p>
              </div>
              <div className="tr-otp-body">
                <p className="tr-otp-to">We sent a 6-digit code to <b>{registeredEmail}</b>. It may take a minute — check Spam or Promotions too.</p>
                {/* the same 6-box code input as sign-in (paste / autofill friendly); a full code submits itself */}
                <OtpInput autoFocus value={otp} onChange={handleOtpChange} onComplete={(v) => verifyOtp(v)} disabled={loading} error={Boolean(otpError)} />
                {otpError && <p className="tr-otp-msg err" role="alert">{otpError}</p>}
                {resendMsg && !otpError && <p className="tr-otp-msg ok" role="status">{resendMsg}</p>}
                <button type="button" className="tr-next" onClick={() => verifyOtp()} disabled={loading}>
                  {loading
                    ? <><span style={{ width: 18, height: 18, border: "2.5px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "trspin 0.8s linear infinite" }}></span> Verifying…</>
                    : <>Verify &amp; submit application <i className="feather-arrow-right" /></>}
                </button>
                <p className="tr-otp-resend">
                  Didn&rsquo;t get the code?{" "}
                  <button type="button" onClick={resendOtp} disabled={resendLoading || resendIn > 0}>
                    {resendLoading ? "Sending…" : resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
                  </button>
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div id="apply" className={`trs-shell ${checkedStage ? "" : "phx-overlap"}`}>
          <aside className="trs-side" aria-label="Why join Choose Your Therapist">
            <div className="trs-side-in">
              <span className="trs-side-tag"><i className="feather-award" aria-hidden="true" /> For therapists</span>
              <h2 className="trs-h">Grow your practice with CYT</h2>
              <p className="trs-sub">Join verified psychologists and psychiatrists reaching clients across India.</p>
              <StatusCheckLink onResult={(data) => setCheckedStage(data?.stage || null)} />
              <ul className="trs-list">
                {["A verified profile in our therapist directory", "Clients book you online or in person", "Bookings, reminders and payments handled for you"]
                  .map((x) => <li key={x}><i className="feather-check" aria-hidden="true" /> {x}</li>)}
              </ul>
              {/* the full share ladder was ~500px tall beside a ~480px step-1 form — a big white gap. Folded now;
                  the documents list lives in "Who can join" under the form. */}
              <details className="trs-share-d">
                <summary><span><b>You keep 70% → up to 93%</b><small>See how your share grows</small></span><i className="feather-chevron-down" aria-hidden="true" /></summary>
                <ShareLadder compact />
              </details>
              {/* "takes 5 min / saved / help" and the registration badges moved under the form (2026-12-02) —
                  this column was ~280px taller than the step-1 form, leaving white space on the right */}
            </div>
          </aside>
          <div className="trs-main" style={{
            background: "#fff",
            padding: isMobile ? "20px 16px 24px" : "30px 32px 34px",
          }}>
            {reviewing ? (
              /* ── REVIEW SCREEN ── */
              <div>
                <h2 style={{ fontSize: isMobile ? 18 : 22, fontWeight: 900, color: "#1e293b", margin: "0 0 4px" }}>Review Your Application</h2>
                <p style={{ color: "#64748b", fontSize: 13, marginBottom: 24 }}>Please review all details before submitting.</p>

                {error && (
                  <div style={{ background: "#fef2f2", border: "1.5px solid #fca5a5", borderRadius: 10, padding: "12px 16px", marginBottom: 20, fontSize: 13, color: "#dc2626", fontWeight: 600, display: "flex", gap: 8, alignItems: "center" }}>
                    <i className="feather-alert-circle"></i> {error}
                  </div>
                )}

                {[
                  { title: "Personal Details", icon: "feather-user", color: "#1e7a4c", rows: [
                    ["Full Name", form.name], ["Email", form.email], ["Phone", form.phone],
                  ]},
                  { title: "Professional Profile", icon: "feather-briefcase", color: "#0ea5e9", rows: [
                    ["Profile Type", form.profileType],
                    ["Service Mode", MODES.find(m => m.value === form.mode)?.label || "—"],
                  ]},
                  { title: "About You", icon: "feather-align-left", color: "#8b5cf6", rows: [
                    [`About (${wordCount(form.about)} words)`, form.about.trim()],
                  ]},
                  { title: "Package", icon: "feather-package", color: "#1e7a4c", rows: [
                    ["Chosen package", (() => { const pk = PACKAGES.find((x) => x.id === form.preferredPlan); return pk ? `${pk.label} — ${inr(pk.amount)} (pay after approval)` : "—"; })()],
                    ["Listing & bookings", "Listing charge accepted · you keep 70% of every booking to start (30% to CYT), up to 93% as you earn achievements"],
                  ]},
                  ...(needsAddress(form.mode) ? [{ title: "Practice Location", icon: "feather-map-pin", color: "#f59e0b", rows: [
                    ["Address", `${form.officeAddress.trim()}, ${form.officeCity.trim()}, ${form.officeState.trim()} – ${form.officePincode}`],
                    ["Map pin", form.officeLat != null ? `${form.officeLat}, ${form.officeLng}` : "—"],
                  ]}] : []),
                ].map((section, si) => (
                  <div key={si} className="section-card" style={{ marginBottom: 16 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, paddingBottom: 10, borderBottom: "1.5px solid #f1f5f9" }}>
                      <div style={{ width: 26, height: 26, borderRadius: 7, background: section.color + "18", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <i className={section.icon} style={{ fontSize: 13, color: section.color }}></i>
                      </div>
                      <span style={{ fontSize: 14, fontWeight: 700, color: "#1e293b" }}>{section.title}</span>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: "10px 24px" }}>
                      {section.rows.map(([label, val], ri) => (
                        <div key={ri} style={section.rows.length === 1 ? { gridColumn: "1 / -1" } : undefined}>
                          <span style={{ fontSize: 10, fontWeight: 600, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.5px" }}>{label}</span>
                          <p style={{ fontSize: 13, fontWeight: 600, color: "#1e293b", margin: "3px 0 0", wordBreak: "break-word", lineHeight: 1.6, whiteSpace: "pre-line" }}>{val || "—"}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Documents */}
                <div className="section-card" style={{ marginBottom: 24 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, paddingBottom: 10, borderBottom: "1.5px solid #f1f5f9" }}>
                    <div style={{ width: 26, height: 26, borderRadius: 7, background: "#fffbeb", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <i className="feather-upload-cloud" style={{ fontSize: 13, color: "#f59e0b" }}></i>
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 700, color: "#1e293b" }}>Verification Documents</span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {[
                      { label: "Resume / CV", file: form.resumeFile, icon: "feather-file-text" },
                      { label: "Highest Qualification Certificate", file: form.qualificationCertFile, icon: "feather-award" },
                      { label: `ID Card${form.idCardType ? ` (${form.idCardType})` : ""}`, file: form.idCardFile, icon: "feather-credit-card" },
                    ].map(({ label, file, icon }) => (
                      <div key={label} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <i className={icon} style={{ fontSize: 14, color: file ? "#1e7a4c" : "#cbd5e1", flexShrink: 0 }}></i>
                        <div>
                          <span style={{ fontSize: 10, fontWeight: 600, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.5px", display: "block" }}>{label}</span>
                          <span style={{ fontSize: 13, color: file ? "#374151" : "#94a3b8" }}>{file ? file.name : "Not uploaded"}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* the error is also shown here, next to the button — the one at the top of the review was off-screen,
                    so a failed submit looked like nothing happened */}
                {error && (
                  <div ref={submitErrRef} role="alert" className="tr-submit-err" style={{ background: "#fef2f2", border: "1.5px solid #fca5a5", borderRadius: 10, padding: "12px 16px", marginBottom: 14, fontSize: 14, color: "#b91c1c", fontWeight: 700, display: "flex", gap: 8, alignItems: "flex-start", lineHeight: 1.45 }}>
                    <i className="feather-alert-circle" style={{ marginTop: 2 }}></i>
                    <span>{error}{/already registered/i.test(error) && <> — <a href="#" onClick={(e) => { e.preventDefault(); document.querySelector(".trs-link")?.click(); }} style={{ color: "#b91c1c", textDecoration: "underline" }}>check your application status</a> or <a href="/login" style={{ color: "#b91c1c", textDecoration: "underline" }}>sign in</a>.</>}</span>
                  </div>
                )}
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  <button type="button" onClick={() => { setReviewing(false); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                    style={{ flex: 1, minWidth: 120, padding: "14px", borderRadius: 3, border: "1.5px solid #cbd5c9", background: "#fff", color: "#374151", fontSize: 14, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                    <i className="feather-edit-2"></i> Edit Details
                  </button>
                  <button type="button" onClick={handleSubmit} disabled={loading}
                    style={{ flex: 2, minWidth: 180, padding: "14px", borderRadius: 3, border: "none", background: "linear-gradient(135deg,#1b5e20,#1e7a4c)", color: "#fff", fontSize: 14, fontWeight: 800, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
                    {loading
                      ? <><span style={{ width: 18, height: 18, border: "2.5px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "trspin 0.8s linear infinite" }}></span> Submitting...</>
                      : <><i className="feather-send"></i> Confirm &amp; Submit</>}
                  </button>
                </div>
              </div>
            ) : (
              /* ── MAIN FORM: 3 short steps ── */
              <form ref={formTopRef} noValidate onSubmit={(e) => { e.preventDefault(); if (step < STEP_COUNT) goNext(); else handleReview(e); }}>

                {/* step progress */}
                <div className="tr-steps" aria-label={`Step ${step} of ${STEP_COUNT}`}>
                  {FORM_STEPS.map((st, i) => {
                    const n = i + 1;
                    const state = n < step ? "done" : n === step ? "on" : "";
                    return (
                      <div key={st.label} className={`tr-step ${state}`}>
                        <span className="tr-step-dot">{n < step ? <i className="feather-check" /> : n}</span>
                        <span className="tr-step-label">{st.label}</span>
                      </div>
                    );
                  })}
                </div>
                {/* was step / 3 with four steps — the bar was full on step 3 and overflowed on step 4 */}
                <div className="tr-bar"><i style={{ width: `${(step / STEP_COUNT) * 100}%` }} /></div>

                {draftRestored && (
                  <div className="tr-note">
                    <i className="feather-rotate-ccw" />
                    <span>Welcome back — we kept what you filled in last time.</span>
                    <button type="button" onClick={startOver}>Start over</button>
                  </div>
                )}

                {error && (
                  <div role="alert" style={{ background: "#fef2f2", border: "1.5px solid #fca5a5", borderRadius: 10, padding: "12px 16px", marginBottom: 18, fontSize: 13, color: "#dc2626", fontWeight: 600, display: "flex", gap: 8, alignItems: "center" }}>
                    <i className="feather-alert-circle"></i> {error}
                  </div>
                )}

                {/* ── Step 1: details ── */}
                {stepKey(step) === "details" && (
                  <>
                    <div className="section-card">
                      <div style={sectionHead}><span style={sectionNum}>1</span> Your details</div>
                      <p className="pk-intro">Applying is free and takes about 5 minutes. <b>Nothing is charged until you&rsquo;re approved.</b></p>
                      <div style={gridTwo}>
                        <div style={fieldWrap}>
                          <label style={labelStyle} htmlFor="tr-name">Full Name <span className="req">*</span></label>
                          <input id="tr-name" style={inputStyle} type="text" autoComplete="name" maxLength={30} placeholder="Full name" value={form.name} onChange={e => set("name", e.target.value)} />
                        </div>
                        <div style={fieldWrap}>
                          <label style={labelStyle} htmlFor="tr-email">Email Address <span className="req">*</span></label>
                          <input id="tr-email" style={inputStyle} type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={e => set("email", e.target.value.trim())} />
                        </div>
                      </div>
                      <div style={{ ...fieldWrap, marginBottom: 0 }}>
                        <label style={labelStyle} htmlFor="tr-phone">Mobile Number <span className="req">*</span></label>
                        {/* "098765 43210" used to become 0987654321; a pasted "+91 98765 43210" now keeps the right 10 digits too */}
                        <input id="tr-phone" style={{ ...inputStyle, maxWidth: isMobile ? "100%" : "calc(50% - 9px)" }} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210"
                          value={form.phone} onChange={e => set("phone", cleanPhone(e.target.value))}
                          onPaste={e => { e.preventDefault(); set("phone", cleanPhone(e.clipboardData.getData("text"))); }} />
                        <p className="tr-hint">We&rsquo;ll send your verification code to your email after you submit.</p>
                        <p className="tr-hint"><i className="feather-phone-call" aria-hidden="true" /> If you stop part-way, our team may call or WhatsApp you on this number to help you finish.</p>
                      </div>
                    </div>
                  </>
                )}

                {/* ── Step 2: practice ── */}
                {stepKey(step) === "practice" && (
                  <div className="section-card">
                    <div style={sectionHead}><span style={sectionNum}>2</span> Your practice</div>

                    <div style={fieldWrap}>
                      <label style={labelStyle}>Profile Type <span className="req">*</span></label>
                      <div className="tr-chips" role="radiogroup" aria-label="Profile type">
                        {PROFILE_TYPES.map(opt => (
                          <button type="button" key={opt} role="radio" aria-checked={form.profileType === opt}
                            className={`tr-chip ${form.profileType === opt ? "on" : ""}`} onClick={() => setProfileType(opt)}>
                            {form.profileType === opt && <i className="feather-check" />} {opt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div style={fieldWrap}>
                      <label style={labelStyle}>Preferred Service Mode <span className="req">*</span></label>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                        {MODES.map(m => {
                          const checked = form.mode === m.value;
                          return (
                            <button type="button" key={m.value} onClick={() => set("mode", m.value)} aria-pressed={checked} style={{
                              border: `1.5px solid ${checked ? "#1e7a4c" : "#cbd5c9"}`, borderRadius: 10, padding: "12px 8px", cursor: "pointer",
                              background: checked ? "#f0fdf4" : "#fff", transition: "all 0.15s", fontFamily: "inherit",
                              display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
                            }}>
                              <i className={m.icon} style={{ fontSize: 18, color: checked ? "#1e7a4c" : "#94a3b8" }}></i>
                              <span style={{ fontSize: 12.5, fontWeight: checked ? 700 : 500, color: checked ? "#14532d" : "#475569" }}>{m.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {needsAddress(form.mode) && (
                      <div className="tr-addr">
                        <p className="tr-addr-title"><i className="feather-map-pin" /> Where do you see clients in person?</p>
                        <div style={fieldWrap}>
                          <label style={labelStyle} htmlFor="tr-addr">Full Address <span className="req">*</span></label>
                          <textarea id="tr-addr" rows={2} style={{ ...inputStyle, resize: "vertical" }} autoComplete="street-address"
                            placeholder="Clinic / building, street, area, landmark"
                            value={form.officeAddress} onChange={e => set("officeAddress", e.target.value)} />
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "160px 1fr 1fr", gap: "0 12px" }}>
                          <div style={{ ...fieldWrap, gridColumn: isMobile ? "1 / -1" : "auto" }}>
                            <label style={labelStyle} htmlFor="tr-pin">PIN Code <span className="req">*</span></label>
                            <input id="tr-pin" style={inputStyle} inputMode="numeric" autoComplete="postal-code" placeholder="6 digits"
                              value={form.officePincode} onChange={e => set("officePincode", e.target.value.replace(/\D/g, "").slice(0, 6))} />
                            {(pinInfo.loading || pinInfo.msg) && <p className="tr-hint">{pinInfo.loading ? "Looking up PIN…" : pinInfo.msg}</p>}
                          </div>
                          <div style={fieldWrap}>
                            <label style={labelStyle} htmlFor="tr-city">City <span className="req">*</span></label>
                            <input id="tr-city" style={inputStyle} autoComplete="address-level2" value={form.officeCity} onChange={e => set("officeCity", e.target.value)} />
                          </div>
                          <div style={fieldWrap}>
                            <label style={labelStyle} htmlFor="tr-state">State <span className="req">*</span></label>
                            <input id="tr-state" style={inputStyle} autoComplete="address-level1" value={form.officeState} onChange={e => set("officeState", e.target.value)} />
                          </div>
                        </div>
                        <label style={labelStyle}>Pin Your Clinic on the Map <span className="req">*</span></label>
                        <MapPicker search
                          value={form.officeLat != null ? { lat: form.officeLat, lng: form.officeLng } : null}
                          center={pinInfo.center}
                          onChange={({ lat, lng }) => setForm(f => ({ ...f, officeLat: lat, officeLng: lng }))}
                        />
                      </div>
                    )}

                    {(() => {
                      const words = wordCount(form.about);
                      const ok = words >= ABOUT_MIN && words <= ABOUT_MAX;
                      return (
                        <div style={{ ...fieldWrap, marginBottom: 0, marginTop: 18 }}>
                          <label style={labelStyle} htmlFor="tr-about">About You <span className="req">*</span></label>
                          <p className="tr-hint" style={{ margin: "-2px 0 8px" }}>
                            This appears on your public profile — you can edit it anytime later. Mention your approach, who you work with and your experience.
                          </p>
                          <textarea id="tr-about" rows={7} style={{ ...inputStyle, resize: "vertical", lineHeight: 1.6 }}
                            placeholder="e.g. I'm a counselling psychologist with 5 years of experience helping adults with anxiety, stress and relationship concerns. My approach combines CBT with mindfulness…"
                            value={form.about} onChange={e => set("about", e.target.value)} />
                          <div className={`tr-words ${ok ? "ok" : words > ABOUT_MAX ? "over" : ""}`}>
                            {words} / {ABOUT_MAX} words{words < ABOUT_MIN ? ` · at least ${ABOUT_MIN - words} more` : ""}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* ── Step 3: documents ── */}
                {stepKey(step) === "documents" && (
                  <div className="section-card">
                    <div style={sectionHead}><span style={sectionNum}>3</span> Verification documents</div>
                    <p style={{ fontSize: 13, color: "#64748b", marginTop: -8, marginBottom: 18 }}>
                      We verify every therapist before listing them. Clear photos or PDFs work best — each file up to {MAX_FILE_MB}MB.
                    </p>

                    {[
                      { key: "resumeFile", label: "Resume / CV", hint: "PDF or DOC", accept: ".pdf,.doc,.docx", icon: "feather-file-text", camera: false },
                      { key: "qualificationCertFile", label: "Highest Qualification Certificate", hint: "PDF, JPG or PNG", accept: ".pdf,.jpg,.jpeg,.png,.doc,.docx", icon: "feather-award", camera: true },
                    ].map(({ key, label, hint, accept, icon, camera }) => (
                      <div key={key} style={fieldWrap}>
                        <label style={labelStyle}>{label} <span className="req">*</span></label>
                        <div className={`tr-upload ${form[key] ? "has" : ""}`}>
                          {form[key] ? (
                            <>
                              <FileThumb file={form[key]} />
                              {!form[key].type?.startsWith("image/") && <i className={icon} style={{ fontSize: 26, color: "#1e7a4c" }} />}
                              <div className="tr-upload-name">
                                <b>{form[key].name}</b>
                                <span>{(form[key].size / 1048576).toFixed(1)}MB · ready</span>
                              </div>
                              <button type="button" className="tr-link" onClick={() => pickFile(key, null)}>Remove</button>
                            </>
                          ) : (
                            <>
                              <i className={icon} style={{ fontSize: 24, color: "#94a3b8" }} />
                              <div className="tr-upload-name"><b>Choose a file</b><span>{hint}</span></div>
                              <label className="tr-btn-sm">
                                <input type="file" accept={accept} hidden onChange={e => { pickFile(key, e.target.files?.[0]); e.target.value = ""; }} />
                                <i className="feather-upload" /> Upload
                              </label>
                              {camera && isMobile && (
                                <label className="tr-btn-sm ghost">
                                  <input type="file" accept="image/*" capture="environment" hidden onChange={e => { pickFile(key, e.target.files?.[0]); e.target.value = ""; }} />
                                  <i className="feather-camera" /> Photo
                                </label>
                              )}
                            </>
                          )}
                        </div>
                        {fileErrors[key] && <p className="tr-file-err">{fileErrors[key]}</p>}
                      </div>
                    ))}

                    <div style={fieldWrap}>
                      <label style={labelStyle}>ID Card <span className="req">*</span></label>
                      <div className="tr-chips" role="radiogroup" aria-label="ID card type" style={{ marginBottom: 10 }}>
                        {ID_CARD_TYPES.map(t => (
                          <button type="button" key={t} role="radio" aria-checked={form.idCardType === t}
                            className={`tr-chip sm ${form.idCardType === t ? "on" : ""}`} onClick={() => set("idCardType", t)}>
                            {form.idCardType === t && <i className="feather-check" />} {t}
                          </button>
                        ))}
                      </div>
                      <div className={`tr-upload ${form.idCardFile ? "has" : ""}`}>
                        {form.idCardFile ? (
                          <>
                            <FileThumb file={form.idCardFile} />
                            {!form.idCardFile.type?.startsWith("image/") && <i className="feather-credit-card" style={{ fontSize: 26, color: "#1e7a4c" }} />}
                            <div className="tr-upload-name">
                              <b>{form.idCardFile.name}</b>
                              <span>{(form.idCardFile.size / 1048576).toFixed(1)}MB · ready</span>
                            </div>
                            <button type="button" className="tr-link" onClick={() => pickFile("idCardFile", null)}>Remove</button>
                          </>
                        ) : (
                          <>
                            <i className="feather-credit-card" style={{ fontSize: 24, color: "#94a3b8" }} />
                            <div className="tr-upload-name"><b>{form.idCardType ? `Upload your ${form.idCardType}` : "Choose an ID type, then upload"}</b><span>JPG, PNG or PDF — never shown publicly</span></div>
                            <label className="tr-btn-sm">
                              <input type="file" accept=".jpg,.jpeg,.png,.pdf" hidden onChange={e => { pickFile("idCardFile", e.target.files?.[0]); e.target.value = ""; }} />
                              <i className="feather-upload" /> Upload
                            </label>
                            {isMobile && (
                              <label className="tr-btn-sm ghost">
                                <input type="file" accept="image/*" capture="environment" hidden onChange={e => { pickFile("idCardFile", e.target.files?.[0]); e.target.value = ""; }} />
                                <i className="feather-camera" /> Photo
                              </label>
                            )}
                          </>
                        )}
                      </div>
                      {fileErrors.idCardFile && <p className="tr-file-err">{fileErrors.idCardFile}</p>}
                    </div>

                    <p className="tr-hint" style={{ marginTop: 4 }}>
                      <i className="feather-lock" /> Your documents are used to verify you; your photo ID is never shown publicly.
                    </p>
                  </div>
                )}

                {/* ── Step 4: package — last, once they've put the work in ── */}
                {stepKey(step) === "package" && (
                  <div className="section-card">
                    <div style={sectionHead}><span style={sectionNum}>4</span> Choose a package for your profile</div>
                    <p className="pk-intro">Pick how long you&rsquo;d like your profile listed. <b>You pay only after your profile is approved</b> — nothing is charged now.</p>
                    <div className="pk-grid" role="radiogroup" aria-label="Packages">
                      {PACKAGES.map((pk) => {
                        const on = form.preferredPlan === pk.id;
                        return (
                          <button type="button" key={pk.id} role="radio" aria-checked={on} className={`pk-card ${on ? "on" : ""}`} onClick={() => set("preferredPlan", pk.id)}>
                            {pk.tag && <span className="pk-tag">{pk.tag}</span>}
                            <span className="pk-radio">{on && <i className="feather-check" />}</span>
                            <span className="pk-label">{pk.label}</span>
                            <span className="pk-price">{inr(pk.amount)}</span>
                            <span className="pk-day">{perDay(pk)}</span>
                            {/* no per-month breakdown ("₹608 / month") — only the package price */}
                            <ul>{pk.points.map((pt) => <li key={pt}><i className="feather-check" /> {pt}</li>)}</ul>
                          </button>
                        );
                      })}
                    </div>

                    {(() => {
                      // the chosen package's own price (no per-month breakdown); the ₹999 monthly plan until one is picked
                      const pk = PACKAGES.find((x) => x.id === form.preferredPlan) || MONTHLY_PK;
                      const perSession = calcFee * START_SHARE;
                      const n = Math.max(1, Math.ceil(pk.amount / perSession));
                      return (
                        <p className="pk-payback">
                          <i className="feather-zap" aria-hidden="true" />
                          <span>At a {inrN(calcFee)} session fee you keep {inrN(perSession)} a session — the <b>{pk.label}</b> plan ({inr(pk.amount)}) is covered by your first <b>{n} session{n > 1 ? "s" : ""}</b>. <a href="#tj-calc-h" className="pk-check-link">Try your own fee</a></span>
                        </p>
                      );
                    })()}

                    {/* "How it works" and the share levels live on /therapist-how-it-works now (linked in the agreement below) —
                        step 1 shows just the packages, the agreement and Continue (2026-11-16) */}
                    <label className={`pk-check ${form.planTerms ? "on" : ""}`}>
                      <input type="checkbox" checked={form.planTerms} onChange={(e) => set("planTerms", e.target.checked)} />
                      <span>Yes, I have read <a href="/therapist-how-it-works" target="_blank" rel="noopener" className="pk-check-link">How it works</a> and I accept the terms — the <b>website listing charge</b> and the <b>70:30 split for every booking</b>.</span>
                    </label>
                    <label className={`pk-check ${form.agreeTerms ? "on" : ""}`}>
                      <input type="checkbox" checked={form.agreeTerms} onChange={e => set("agreeTerms", e.target.checked)} />
                      <span>I agree to the <Link href="/terms-conditions" target="_blank" className="pk-check-link">Terms &amp; Conditions</Link> and <Link href="/privacy-policy" target="_blank" className="pk-check-link">Privacy Policy</Link>, and confirm the information and documents are accurate and mine.</span>
                    </label>
                    <p className="tr-hint" style={{ marginTop: 12 }}>
                      <i className="feather-info" /> Applications are reviewed within 1–2 business days. You&rsquo;ll hear back by email and phone.
                    </p>
                  </div>
                )}

                {/* ── navigation ── */}
                <div className="tr-nav">
                  {step > 1 && (
                    <button type="button" className="tr-back" onClick={goBack}>
                      <i className="feather-arrow-left" /> Back
                    </button>
                  )}
                  <button type="submit" className="tr-next" disabled={loading}>
                    {loading ? (
                      <><span style={{ width: 18, height: 18, border: "2.5px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "trspin 0.8s linear infinite" }}></span> Checking…</>
                    ) : step < STEP_COUNT ? (
                      <>{FORM_STEPS[step] ? `Continue to ${FORM_STEPS[step].label.toLowerCase()}` : "Continue"} <i className="feather-arrow-right" /></>
                    ) : (
                      <><i className="feather-eye" /> Review Application</>
                    )}
                  </button>
                </div>

                <div style={{ textAlign: "center", marginTop: 20, paddingTop: 16, borderTop: "1px solid #f1f5f9" }}>
                  {/* opened the client sign-in before — therapists land on their own wording now */}
                  <Link href="/login?as=therapist" style={{ fontSize: 13, color: "#64748b", textDecoration: "none", fontWeight: 600 }}>
                    Already listed on CYT? <span style={{ color: "#1e7a4c" }}>Sign in to your practice</span>
                  </Link>
                </div>
              </form>
            )}
            {!reviewing && (
              <>
                <ul className="trs-trust" aria-label="About applying">
                  <li><i className="feather-clock" aria-hidden="true" /> About 5 minutes</li>
                  <li><i className="feather-save" aria-hidden="true" /> Saved on this device</li>
                  <li><i className="feather-phone" aria-hidden="true" /> Help: <a href="tel:+918077757951">+91 80777 57951</a></li>
                </ul>
                <div className="trs-reg-main"><RegistrationsRow /></div>
              </>
            )}
          </div>
          </div>
        )}
      </div>
      </div>

      {/* earnings example + everything else a therapist wants to know before applying */}
      {!submitted && !otpStep && (
        <div className="tj-wrap" ref={infoRef}>
          <CounterBand ps={ps} />
          <div className="tj-box">
            <EarningsCalc fee={calcFee} setFee={setCalcFee} perWeek={calcWeek} setPerWeek={setCalcWeek} onApply={applyNow} />
          </div>
          <PocketCollage onApply={applyNow} />
          <JoinInfo onApply={applyNow} />
          <AtAGlance />
        </div>
      )}

      {/* the questions on a full-width light band — on the dark page colour they looked like part of the footer */}
      <div className="trs-faq" style={{ background: "#f6faf7", borderTop: "1px solid #e3ebe6", padding: "18px 0 30px" }}>
        <FaqBlock id="join-faq" title="Joining Choose Your Therapist — questions" items={JOIN_FAQ} />
      </div>
      {packagesFor !== null && <PackageModal initialEmail={packagesFor} onClose={closePackages} />}
      {/* therapists who stall on the form can ask for a call back */}
      <BookingPopup delay={20000} scrollAt={0.5} forTherapist showHeading={false} showLocation={false} showSource={false}
        title="Need help joining CYT?" note="Share your details — our team will call or WhatsApp you and help you get listed." sourceTag="Popup · Therapist registration" />
      <Footer />
    </>
  );
}
