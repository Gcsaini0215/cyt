import React, { useEffect, useState } from "react";
import Head from "next/head";
import ProfileHeader from "../../components/view_profile/header";
import ProfileInfoTab from "../../components/view_profile/profile-info-tab";
import Footer from "../../components/footer";
import MyNavbar from "../../components/navbar";
import { fetchById, fetchData } from "../../utils/actions";
import {
  GetFavoriteTherapistListUrl,
  getTherapistProfile
} from "../../utils/url";
import { isObjectId } from "../../utils/therapist-slug";
import { getSlugMaps, currentSlugFor } from "../../utils/therapist-slug-maps";
import ErrorPage from "../error-page";
import PageProgressBar from "../../components/global/page-progress";
import ProfileWorkshop from "../../components/view_profile/profile-workshop";
import ProfileReview from "../../components/view_profile/profile-review";
import BookingPanel from "../../components/view_profile/booking-panel";
import SocialShare from "../../components/global/social-share";
import { useRouter } from "next/router";
import { getDecodedToken } from "../../utils/jwt";
import Link from "next/link";
import RelatedTherapists from "../../components/global/related-therapists";
import {
  pickRelated, profileSeo, expertiseOf, languagesOf, minFeeOf, cityOf, concernLinksOf, placeLinkOf, modesOf, cleanName,
} from "../../utils/related-therapists";
import dynamic from "next/dynamic";
import { trackProfileView, trackProfileAction, startProfilePresence } from "../../utils/profile-stats";
import OwnerInsightsBar from "../../components/therapists/owner-insights-bar";
import { therapistPhotoUrl, therapistCardUrl, siteCardUrl } from "../../utils/og-urls";
import FaqBlock from "../../components/seo/faq-block";
/* weekly hours as words + schema.org opening hours (for answer engines) */
const WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const minsOf = (t) => {
  const m = String(t || "").trim().toLowerCase().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!m) return null;
  let h = Number(m[1]);
  if (m[3]) h = (h % 12) + (m[3] === "pm" ? 12 : 0);
  return h * 60 + Number(m[2] || 0);
};
const hhmm = (n) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
const ampm = (n) => { const h = Math.floor(n / 60) % 24, mm = n % 60; return `${h % 12 || 12}${mm ? `:${String(mm).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`; };
function weeklyHours(profile) {
  const byDay = {};
  (profile?.availabilities || []).forEach((d) => {
    const day = WEEK.find((w) => w.toLowerCase() === String(d.day || "").trim().toLowerCase());
    const ranges = (d.times || []).map((t) => [minsOf(t.open), minsOf(t.close)]).filter(([o, c]) => o != null && c != null && c > o);
    if (day && ranges.length) byDay[day] = ranges;
  });
  const days = WEEK.filter((d) => byDay[d]);
  // group days that share the same hours: "Monday to Thursday: 5 PM–7 PM and 9 PM–10 PM"
  const groups = [];
  days.forEach((d) => {
    const key = byDay[d].map((r) => r.join("-")).join(",");
    const last = groups[groups.length - 1];
    if (last && last.key === key && WEEK.indexOf(d) === WEEK.indexOf(last.days[last.days.length - 1]) + 1) last.days.push(d);
    else groups.push({ key, days: [d], ranges: byDay[d] });
  });
  const text = groups.map((g) => {
    const when = g.days.length > 2 ? `${g.days[0]} to ${g.days[g.days.length - 1]}` : g.days.join(" and ");
    return `${when}: ${g.ranges.map(([o, c]) => `${ampm(o)}–${ampm(c)}`).join(" and ")}`;
  }).join("; ");
  const spec = days.flatMap((d) => byDay[d].map(([o, c]) => ({ "@type": "OpeningHoursSpecification", "dayOfWeek": `https://schema.org/${d}`, "opens": hhmm(o), "closes": hhmm(c) })));
  return { count: days.length, text, spec };
}
const FORMAT_LABEL = { video: "video call", audio: "voice call", "in-person": "in person" };
// "Grief And Loss" -> "grief and loss"
const lowerTopic = (s) => String(s || "").replace(/\s+/g, " ").trim().toLowerCase();

const BookingPopup = dynamic(() => import("../../components/global/booking-popup"), { ssr: false });

export async function getServerSideProps(context) {
  const param = context.params.id;
  const query = context.resolvedUrl.includes("?") ? context.resolvedUrl.slice(context.resolvedUrl.indexOf("?")) : "";
  const moved = (slug) => ({ redirect: { destination: `/view-profile/${slug}${query}`, statusCode: 301 } });
  try {
    let id = param;
    let slug = null;

    if (!isObjectId(param)) {
      let maps = await getSlugMaps();
      if (!maps.bySlug[param]) maps = await getSlugMaps(true); // newly listed / just edited
      if (!maps.bySlug[param]) {
        const current = currentSlugFor(param, maps);
        return current ? moved(current) : { notFound: true };
      }
      id = maps.bySlug[param];
      slug = param;
    }

    const res = await fetchData(getTherapistProfile + id);
    if (res && res.data && Object.keys(res.data).length > 0) {
      if (!slug) {
        // old /view-profile/<_id> link: send it (and its search ranking) to the name URL
        const { slugById } = await getSlugMaps();
        if (slugById[id]) return moved(slugById[id]);
      }
      // other profiles to link to: same city / expertise first
      let related = [];
      try {
        const { list } = await getSlugMaps();
        related = pickRelated(list, { exclude: id, city: cityOf(res.data), expertise: expertiseOf(res.data), limit: 6 });
      } catch (e) { /* the page works without them */ }
      return {
        props: {
          initialProfile: res.data,
          id,
          urlKey: slug || id,
          related,
        }
      };
    }
  } catch (err) {
    console.error("Error in getServerSideProps:", err);
  }

  return {
    props: {
      initialProfile: null,
      id: param,
      urlKey: param,
      error: true
    }
  };
}

export default function ViewProfile({ initialProfile, id, urlKey, related = [], error: serverError }) {
  const router = useRouter();
  const [profile, setProfile] = useState(initialProfile);
  const [error, setError] = useState(serverError || false);
  const [loading, setLoading] = useState(!initialProfile && !serverError);
  const [favrioutes, setFavrioutes] = useState([]);

  // Moving from one profile to another (e.g. a "Similar therapists" card) reuses this page
  // component with new props — take the new therapist's data instead of keeping the old one.
  useEffect(() => {
    if (initialProfile) {
      setProfile(initialProfile);
      setError(false);
      setLoading(false);
    } else if (serverError) {
      setError(true);
    }
  }, [initialProfile, serverError]);

  useEffect(() => {
    if (initialProfile) return;
    if (!router.isReady || !id) return;

    const getData = async () => {
      try {
        const res = await fetchData(getTherapistProfile + id);
        if (res && res.data && Object.keys(res.data).length > 0) {
          setProfile(res.data);
        } else {
          setError(true);
        }
        setLoading(false);
      } catch (err) {
        setLoading(false);
        setError(true);
      }
    };

    getData();
  }, [router.isReady, id, initialProfile]);

  useEffect(() => {
    const getFavrioutes = async () => {
      try {
        const res = await fetchById(GetFavoriteTherapistListUrl);
        if (res && res.data) {
          setFavrioutes(res.data.therapists || []);
        }
      } catch (err) {
        console.log(err);
      }
    };

    const data = getDecodedToken();
    if (data && data.role !== 1) {
      getFavrioutes();
    }
  }, []);

  /* ── Profile insights for the therapist: a view, and which buttons people press ── */
  useEffect(() => {
    if (profile?._id) trackProfileView(String(profile._id));
  }, [profile?._id]);
  // "viewing now" on the therapist's dashboard
  useEffect(() => (profile?._id ? startProfilePresence(String(profile._id)) : undefined), [profile?._id]);
  useEffect(() => {
    const tid = profile?._id ? String(profile._id) : "";
    if (!tid) return undefined;
    const onClick = (e) => {
      const el = e.target.closest?.("a, button");
      if (!el) return;
      const href = el.getAttribute("href") || "";
      const label = (el.textContent || "").toLowerCase();
      if (/\/book\/|therapist-checkout|[?&]book=/.test(href) || /\bbook\b/.test(label)) trackProfileAction(tid, "book");
      else if (/^tel:|wa\.me|whatsapp|^mailto:/.test(href) || /call|whatsapp/.test(label)) trackProfileAction(tid, "contact");
      else if (/share|copy link/.test(label) || /share/.test(el.getAttribute("aria-label") || "")) trackProfileAction(tid, "share");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [profile?._id]);

  /* ── Profile View Tracking (recently viewed, this browser only) ── */
  useEffect(() => {
    if (!id || !profile) return;
    try {
      const KEY = "cyt_views";
      const existing = JSON.parse(localStorage.getItem(KEY) || "{}");
      const prev = existing[id] || { count: 0 };
      existing[id] = {
        count:       prev.count + 1,
        name:        profile.user?.name        || prev.name        || "",
        specialty:   profile.profile_type      || prev.specialty   || "",
        photo:       profile.user?.profile     || prev.photo       || null,
        lastViewed:  new Date().toISOString(),
        firstViewed: prev.firstViewed          || new Date().toISOString(),
      };
      localStorage.setItem(KEY, JSON.stringify(existing));
    } catch {}
  }, [id, profile]);

  /* Motion (2026-12-03): blocks under the header fade up as they scroll into view; the weekly-hours bars
     grow and the first-session steps pop in once seen. Off for prefers-reduced-motion; anything already
     on screen shows at once, and without JS nothing is hidden (the class is only added here). */
  useEffect(() => {
    if (!profile?._id || typeof window === "undefined" || !("IntersectionObserver" in window)) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const els = [...document.querySelectorAll(".vp-main .pit-card, .vp-main .prv, .vp-main .pr-about, .vp-main .fqb, .vp-body .rt")];
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("vp-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    els.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.92) { el.classList.add("vp-in"); return; } // on screen already
      el.classList.add("vp-rv");
      io.observe(el);
    });
    return () => io.disconnect();
  }, [profile?._id]);

  if (error) {
    return <ErrorPage />;
  }

  const seo = profileSeo(profile || {});
  const profileName = cleanName(profile) || "Expert Therapist";
  const profileType = profile?.profile_type || "Psychologist";
  const profileCity = cityOf(profile) || "India";
  const profileLocation = `in ${profileCity}`;

  // Images for search / AI answers / link previews, all on our own domain (the raw upload's file name
  // can have spaces, which made it an invalid og:image): a square photo for the schema, and a
  // 1200x630 card (photo + name + role) for og:image.
  const profileImage = therapistPhotoUrl(profile) || siteCardUrl("directory");
  const shareCard = therapistCardUrl(profile) || siteCardUrl("directory");

  // Review stats
  const reviews = profile?.reviews || [];
  const reviewCount = reviews.length;
  const avgRating = reviewCount > 0
    ? (reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / reviewCount).toFixed(1)
    : null;

  // Extract top keywords from review text
  const stopwords = new Set(["this","that","with","have","from","they","will","been","were","their","what","when","which","there","about","would","could","very","just","also","more","some","than","then","into","your","like","time","only","over","such","after","most","well","much","good","great","really","helped","highly","thank","very","session","sessions","sessions"]);
  const reviewKeywords = reviews
    .flatMap(r => (r.description || "").toLowerCase().replace(/[^a-z\s]/g, "").split(/\s+/))
    .filter(w => w.length > 4 && !stopwords.has(w))
    .reduce((acc, w) => { acc[w] = (acc[w] || 0) + 1; return acc; }, {});
  const topReviewKeywords = Object.entries(reviewKeywords)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([w]) => w)
    .join(", ");

  // Clean bio
  const rawBio = profile?.user?.bio ? profile.user.bio.replace(/<[^>]*>/g, '').trim() : "";
  const profileBio = rawBio || `Book a session with ${profileName}, a verified ${profileType} ${profileLocation} on Choose Your Therapist.`;

  // SEO description: who, where, for what, how, from how much (+ rating) — built in utils/related-therapists
  const seoDescription = seo.description;

  // Keywords — base + review-extracted
  const baseKeywords = `${profileName}, ${profileType} in ${profileCity}, psychologist in ${profileCity}, therapist, online therapy, verified therapist`;
  const seoKeywords = topReviewKeywords ? `${baseKeywords}, ${topReviewKeywords}` : baseKeywords;

  // always the www host: the bare domain 301s to www, so it can't be the canonical
  const currentUrl = `https://www.chooseyourtherapist.in/view-profile/${urlKey || id}`;
  const seoTitle = seo.title;

  // Parse specializations / expertise areas
  const expertiseAreas = expertiseOf(profile);

  // Languages
  const languagesList = languagesOf(profile).length ? languagesOf(profile) : ["English", "Hindi"];
  const minFee = minFeeOf(profile);
  // "3-5 Years" / "5" → "3-5 years"
  const experience = (() => {
    const raw = String(profile?.year_of_exp || "").trim();
    if (!raw || raw === "0") return "";
    return /year/i.test(raw) ? raw.replace(/Years?/i, (m) => m.toLowerCase()) : `${raw} years`;
  })();
  const first = profileName.replace(/^dr\.?\s+/i, "").split(" ")[0];
  const modes = modesOf(profile) || "Online";
  const area = profile?.office_area?.label;
  const badges = Array.isArray(profile?.achievements) ? profile.achievements : [];
  const hours = weeklyHours(profile);
  const approved = profile?.verification_status === "approved";
  // every fee as a schema.org Offer, e.g. "Individual Counselling — voice call: ₹800"
  const offers = (profile?.fees || []).flatMap((svc) => (svc.formats || [])
    .filter((f) => Number(f.fee) > 0)
    .map((f) => ({
      "@type": "Offer",
      "name": `${svc.name} — ${FORMAT_LABEL[String(f.type || "").toLowerCase()] || f.type}`,
      "price": Number(f.fee),
      "priceCurrency": "INR",
      "url": `https://www.chooseyourtherapist.in/book/${urlKey || id}`,
    })));
  const profileFaq = [
    minFee && { q: `How much does a session with ${profileName} cost?`, a: `Sessions with ${profileName} start at ₹${minFee.toLocaleString("en-IN")} per session. The fee for each service and format is shown before you pay, and you pay online when you book.` },
    { q: `Does ${first} offer online or in-person sessions?`, a: modes === "Online & in-person"
      ? `Both. ${profileName} sees clients online by video or audio call from anywhere${area ? `, and in person in ${area}` : ", and in person"}. Pick the format when you choose a time.`
      : modes === "In-person" ? `${profileName} sees clients in person${area ? ` in ${area}` : ""}. You choose the time and pay online when you book.`
      : `${profileName} sees clients online by video or audio call, so you can join from anywhere in India or abroad.` },
    languagesList.length && { q: `Which languages does ${first} speak in sessions?`, a: `${profileName} offers sessions in ${languagesList.join(", ")}.` },
    expertiseAreas.length && { q: `What does ${profileName} help with?`, a: `${profileName} works with ${expertiseAreas.slice(0, 8).map(lowerTopic).join(", ")}${expertiseAreas.length > 8 ? ", and more" : ""}.` },
    hours.count > 0 && { q: `When is ${first} available for sessions?`, a: `${profileName} sees clients ${hours.count === 7 ? "all 7 days" : `${hours.count} day${hours.count === 1 ? "" : "s"}`} a week (India time): ${hours.text}. The next free slots are shown on this page.` },
    // only say "verified" when CYT has approved the documents (verification_status), not for profiles still under review
    approved
      ? { q: `Is ${profileName} a verified ${profileType.toLowerCase()}?`, a: `Yes. Choose Your Therapist has checked ${first}'s qualifications${profile?.qualification ? ` (${profile.qualification})` : ""} and identity documents.${experience ? ` ${first} has ${experience} of experience.` : ""}` }
      : { q: `What are ${profileName}'s qualifications?`, a: `${profile?.qualification ? `${profileName} lists ${profile.qualification}` : `${profileName} is a ${profileType.toLowerCase()}`}${experience ? `, with ${experience} of experience` : ""}. Choose Your Therapist reviews the qualifications and identity documents of every psychologist on the platform.` },
    { q: `How do I book a session with ${first}?`, a: `Choose a free time on this page, then confirm and pay online. You get a confirmation by email, and for online sessions a meeting link in My Sessions. Times are shown in India time (IST).` },
  ].filter(Boolean);

  // Credentials / qualifications
  const credentialList = [];
  if (profile?.qualification) {
    credentialList.push({
      "@type": "EducationalOccupationalCredential",
      "credentialCategory": "degree",
      "name": profile.qualification
    });
  }
  const licenceNo = profile?.license_number || profile?.rci_number;
  if (licenceNo) {
    credentialList.push({
      "@type": "EducationalOccupationalCredential",
      "credentialCategory": "license",
      "name": `Registration No: ${licenceNo}`,
      "recognizedBy": {
        "@type": "Organization",
        "name": "Rehabilitation Council of India",
        "url": "https://www.rehabcouncil.nic.in"
      }
    });
  }

  // --- Schema 1: the psychologist (Person — not Physician: schema.org's Physician is a medical doctor) ---
  const psychologistSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${currentUrl}#psychologist`,
    "name": profileName,
    "jobTitle": profileType,
    "description": profileBio.substring(0, 500),
    "image": {
      "@type": "ImageObject",
      "url": profileImage,
      "width": 800,
      "height": 800,
      "caption": `${profileName}, ${profileType}`
    },
    "url": currentUrl,
    "knowsLanguage": languagesList,
    // CYT achievements the therapist has earned (each verifiable at /verify-achievement/<code>)
    ...(badges.length > 0 && { "award": badges.map((b) => `${b.title} — Choose Your Therapist`) }),
    "medicalSpecialty": profileType,
    "worksFor": {
      "@type": "MedicalOrganization",
      "name": "Choose Your Therapist",
      "url": "https://www.chooseyourtherapist.in"
    },
    ...(expertiseAreas.length > 0 && { "knowsAbout": expertiseAreas }),
    ...(credentialList.length > 0 && { "hasCredential": credentialList }),
    "hasOccupation": {
      "@type": "Occupation",
      "name": profileType,
      // schema.org has no Psychologist type — the international occupation code says it (ISCO-08 2634)
      "occupationalCategory": {
        "@type": "CategoryCode",
        "codeValue": "2634",
        "name": "Psychologists",
        "inCodeSet": { "@type": "CategoryCodeSet", "name": "ISCO-08", "url": "https://www.ilo.org/public/english/bureau/stat/isco/isco08/" }
      },
      ...(experience && { "experienceRequirements": `${experience} experience` })
    },
    "address": {
      "@type": "PostalAddress",
      "addressRegion": profile?.state || profile?.user?.state || "India",
      "addressLocality": profileCity !== "India" ? profileCity : undefined,
      "addressCountry": "IN"
    },
    ...(avgRating && {
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": avgRating,
        "reviewCount": reviewCount,
        "bestRating": "5",
        "worstRating": "1"
      }
    }),
    ...(reviewCount > 0 && {
      "review": reviews.slice(0, 5).map(r => ({
        "@type": "Review",
        "author": { "@type": "Person", "name": r.name || "Verified Client" },
        "reviewRating": { "@type": "Rating", "ratingValue": r.rating || 5, "bestRating": "5" },
        "reviewBody": (r.description || "").substring(0, 300),
        ...(r.createdAt && { "datePublished": new Date(r.createdAt).toISOString().split("T")[0] })
      }))
    })
  };

  // --- Schema 2: MedicalBusiness (for the therapist's practice listing) ---
  const practiceSchema = {
    "@context": "https://schema.org",
    "@type": "MedicalBusiness",
    "@id": `${currentUrl}#practice`,
    "name": `${profileName} | ${profileType}`,
    "description": `Book an online or in-person session with ${profileName}, a verified ${profileType} ${profileLocation} on Choose Your Therapist.`,
    "image": [profileImage, shareCard],
    "url": currentUrl,
    "medicalSpecialty": profileType,
    "availableService": expertiseAreas.map(area => ({
      "@type": "MedicalTherapy",
      "name": area
    })),
    "address": {
      "@type": "PostalAddress",
      "addressRegion": profile?.state || profile?.user?.state || "India",
      "addressLocality": profileCity !== "India" ? profileCity : undefined,
      "addressCountry": "IN"
    },
    ...(minFee && { "priceRange": `From ₹${minFee} per session` }),
    ...(offers.length > 0 && { "makesOffer": offers }),
    ...(hours.spec.length > 0 && { "openingHoursSpecification": hours.spec }),
    "parentOrganization": {
      "@type": "MedicalOrganization",
      "name": "Choose Your Therapist",
      "url": "https://www.chooseyourtherapist.in"
    },
    ...(avgRating && {
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": avgRating,
        "reviewCount": reviewCount,
        "bestRating": "5",
        "worstRating": "1"
      }
    })
  };

  // --- Schema 3: BreadcrumbList ---
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${currentUrl}#breadcrumb`,
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.chooseyourtherapist.in/" },
      { "@type": "ListItem", "position": 2, "name": "Find a Psychologist", "item": "https://www.chooseyourtherapist.in/view-all-therapist" },
      { "@type": "ListItem", "position": 3, "name": `${profileName} — ${profileType}`, "item": currentUrl }
    ]
  };

  // --- Schema 4: ProfilePage (GEO signal — helps AI cite this page directly) ---
  const profilePageSchema = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "name": seoTitle,
    "description": seoDescription,
    "url": currentUrl,
    "dateModified": new Date(profile?.updatedAt || profile?.user?.updatedAt || Date.now()).toISOString().split("T")[0],
    "mainEntity": { "@id": `${currentUrl}#psychologist` },
    "breadcrumb": { "@id": `${currentUrl}#breadcrumb` },
    "speakable": {
      "@type": "SpeakableSpecification",
      "cssSelector": ["h1", "h2", ".therapist-bio"]
    }
  };

  const schemaData = [psychologistSchema, practiceSchema, breadcrumbSchema, profilePageSchema];

  return loading ? (
    <PageProgressBar />
  ) : (
    <div id="__next">
      <Head>
        <title>{seoTitle}</title>
        <meta name="description" content={seoDescription} />
        <meta name="keywords" content={seoKeywords} />
        <meta name="robots" content="index, follow" />
        <meta name="author" content="Choose Your Therapist" />
        <meta name="language" content="English" />

        {/* Open Graph */}
        <meta key="og:type" property="og:type" content="profile" />
        <meta property="og:url" content={currentUrl} />
        <meta property="og:title" content={seoTitle} />
        <meta property="og:description" content={seoDescription} />
        <meta key="og:image" property="og:image" content={shareCard} />
        <meta property="og:image:secure_url" content={shareCard} />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={`${profileName} - ${profileType}`} />
        <meta key="og:site_name" property="og:site_name" content="Choose Your Therapist" />
        <meta key="og:locale" property="og:locale" content="en_IN" />

        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:url" content={currentUrl} />
        <meta name="twitter:title" content={seoTitle} />
        <meta name="twitter:description" content={seoDescription} />
        <meta name="twitter:image" content={shareCard} />
        <meta name="twitter:site" content="@chooseyourtherapist" />

        {/* Additional */}
        <meta name="theme-color" content="#1e7a4c" />
        <meta name="application-name" content="Choose Your Therapist" />
        <link rel="canonical" href={currentUrl} />

        {/* Schema.org — Psychologist + MedicalBusiness + BreadcrumbList + ProfilePage */}
        {schemaData.map((schema, i) => (
          <script
            key={i}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
          />
        ))}
      </Head>
      <MyNavbar />
      {profile && <OwnerInsightsBar ownerUserId={profile.user?._id || profile.user} />}
      {profile && (
        <>
          <ProfileHeader key={`h-${profile._id}`} pageData={profile} favrioutes={favrioutes} />
          {/* 2026-12-03: content on the left, sticky booking panel on the right (desktop); one column below 1024px */}
          <div style={{ background: "#fff" }}><div className="vp-layout">
            <div className="vp-main">
              <ProfileInfoTab key={`i-${profile._id}`} pageData={profile} />
              <ProfileReview key={`r-${profile._id}`} profile={profile} />
            <section className="pr-about" aria-labelledby="pr-about-h">
              <style dangerouslySetInnerHTML={{ __html: PR_CSS }} />
              <h2 id="pr-about-h">{profileName} — {profileType} in {profileCity}</h2>
              <p>
                {first} offers {(modesOf(profile) || "online").toLowerCase()} sessions
                {languagesList.length ? ` in ${languagesList.join(", ")}` : ""}
                {minFee ? `, with fees from ₹${minFee.toLocaleString("en-IN")} per session` : ""}. Book directly on Choose Your Therapist —
                every psychologist here is verified.
              </p>
              {/* links to the matching concern pages — a quiet line, not a second "helps with" list */}
              {concernLinksOf(profile).length > 0 && (
                <p className="pr-links">
                  <span>Other psychologists for </span>
                  {concernLinksOf(profile).map((c, i) => <React.Fragment key={c.href}>{i > 0 && " · "}<Link href={c.href}>{c.label}</Link></React.Fragment>)}
                </p>
              )}
              {placeLinkOf(profile) && (
                <p className="pr-place">More verified psychologists in <Link href={placeLinkOf(profile).href}>{placeLinkOf(profile).label}</Link> · <Link href="/view-all-therapist">Browse all psychologists</Link></p>
              )}
            </section>
            <FaqBlock id="profile-faq" title={`Questions about ${profileName}`} items={profileFaq} />
            </div>
            <aside className="vp-side" aria-label="Book a session">
              <div className="vp-side-in"><BookingPanel key={`b-${profile._id}`} pageData={profile} /></div>
            </aside>
          </div></div>
          <div className="vp-body" style={{ background: "#fff" }}>
            <RelatedTherapists
              id="similar"
              title="Similar therapists"
              subtitle={`Other verified therapists${profileCity !== "India" ? ` in and around ${profileCity}` : ""} with similar expertise`}
              items={related}
              moreHref="/view-all-therapist"
              moreLabel="All psychologists"
            />
          </div>
        </>
      )}
      <BookingPopup delay={40000} scrollAt={0.75} showHeading={false} showLocation={false} showSource={false}
        title="Need help choosing?" note="Not sure this psychologist is the right fit? Our team will guide you on WhatsApp." sourceTag="Popup · Profile" />
      <Footer />
    </div>
  );
}

const PR_CSS = `
/* one width for every block under the header card: max 1180, 32px / 14px sides (same as the card) */
.pr-about { max-width: 1180px; margin: 0 auto; padding: 34px 32px 6px; font-family: inherit; }
.pr-about h2 { margin: 0 0 8px; font-size: 22px; font-weight: 800; color: #0f2a1d; letter-spacing: -.2px; }
.pr-about p { margin: 0 0 12px; font-size: 15px; line-height: 1.7; color: #2f3d35; max-width: 860px; }
.pr-links { margin: 4px 0 10px !important; font-size: 14px !important; line-height: 1.8 !important; color: #5f6f66 !important; }
.pr-links span { color: #46564c; font-weight: 600; }
.pr-links a { color: #14532d; font-weight: 700; text-decoration: none; border-bottom: 1px solid #cfe6d8; }
.pr-links a:hover { border-bottom-color: #14532d; }
.pr-place { font-size: 14px !important; color: #5f6f66 !important; }
.pr-badges { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 6px 0 14px; }
.pr-badges > span { font-size: 14px; font-weight: 700; color: #0f2a1d; margin-right: 2px; }
.pr-badge { display: inline-flex; align-items: center; gap: 6px; padding: 6px 13px; border-radius: 999px; font-size: 13.5px; font-weight: 800; text-decoration: none; border: 1px solid; }
.pr-badge i { font-style: normal; font-size: 14px; }
.pr-badge.bronze { background: #fbf1e6; border-color: #e7c7a4; color: #8a4f1c; }
.pr-badge.silver { background: #f3f5f7; border-color: #d3d9df; color: #46564c; }
.pr-badge.gold { background: #fdf6e3; border-color: #ecd18f; color: #8a5a06; }
.pr-badge.platinum { background: #e9f7ee; border-color: #a9dcbb; color: #14532d; }
.pr-place a { color: #14532d; font-weight: 700; }
.vp-body .rt { padding-left: 32px; padding-right: 32px; padding-bottom: 40px; }

/* ── two columns on desktop: profile left (~740px), booking panel right, sticky (2026-12-03) ── */
.vp-layout { max-width: 1180px; margin: 0 auto; padding: 0 32px 10px; display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 36px; align-items: start; position: relative; }
.vp-main { min-width: 0; }
/* the blocks inside the column drop their own page-width padding */
.vp-main .pit-w, .vp-main .prv-w { max-width: none; padding: 0; }
.vp-main .pr-about, .vp-main .fqb { max-width: none; }
.vp-side { position: sticky; top: 92px; padding-top: 6px; }
/* a short laptop screen: the panel scrolls inside itself instead of losing the Book button */
.vp-side-in { max-height: calc(100vh - 110px); overflow-y: auto; scrollbar-width: thin; border-radius: 18px; }
/* one rhythm in the left column: every block is a card with the same edge, padding, gap and heading size */
.vp-main { display: flex; flex-direction: column; gap: 16px; padding-bottom: 8px; }
.vp-main .pit { padding: 0; }
.vp-main .pit-stack { gap: 16px; }
.vp-main .prv, .vp-main .pr-about, .vp-main .fqb { margin: 0; background: #fff; border: 1px solid #e4ece7; border-radius: 16px; padding: 24px 26px; box-shadow: 0 1px 3px rgba(15,61,36,.05); }
.vp-main .pit-h, .vp-main .prv-head h2, .vp-main .pr-about h2, .vp-main .fqb h2 { font-size: 19px !important; font-weight: 800; letter-spacing: -.1px; margin-top: 0; }
.vp-main .prv-head { margin-bottom: 14px; }
.vp-main .prv-empty .prv-head { margin: 0; padding: 0; border: 0; background: none; }
.vp-main .prv-card { box-shadow: none; background: #fafcfb; }
.vp-main .pr-about p { max-width: none; }
.vp-main .pr-about p:last-child { margin-bottom: 0; }
.vp-main .fqb-list { max-width: none; }
/* "helps with": 2 columns fit the narrower profile column */
@media (min-width: 600px) { .vp-main .pit-lg ul { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 1023px) {
  /* same 14px sides as the header card on phones and iPad portrait */
  .vp-layout { display: block; padding: 0 14px 10px; }
  .vp-side { display: none; }
}
@media (max-width: 599px) {
  .vp-layout { padding: 0 14px 6px; }
  .vp-main { gap: 12px; }
  .vp-main .pit-stack { gap: 12px; }
  .vp-main .prv, .vp-main .pr-about, .vp-main .fqb { padding: 18px 16px; border-radius: 14px; }
  .vp-main .pit-h, .vp-main .prv-head h2, .vp-main .pr-about h2, .vp-main .fqb h2 { font-size: 17.5px !important; }
  .pr-about { padding: 28px 14px 4px; }
  .pr-about h2 { font-size: 20px; }
  .vp-body .rt { padding-left: 14px; padding-right: 14px; }
}
`;
