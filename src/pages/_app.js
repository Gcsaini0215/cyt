import "@/App.css";
import "@/index.css";
import "@/components/bottom-navigation.css";
import Providers from "@/components/Providers";
import dynamic from "next/dynamic";
const CallbackWidget = dynamic(() => import("@/components/global/callback-widget"), { ssr: false });
const ActiveBookingBanner = dynamic(() => import("@/components/global/active-booking-banner"), { ssr: false });
// live chat: chime + top banner for new messages anywhere in the portals (components/chat/chat-notify.js)
const ChatNotifier = dynamic(() => import("@/components/chat/chat-notify"), { ssr: false });
import CookieConsent from "@/components/global/cookie-consent";
import Clarity from "@/components/global/clarity";
import SessionNotice from "@/components/global/session-notice";
import SiteMotion from "@/components/global/site-motion";
// react-datepicker.css removed (2026-11-16): no page uses the date picker any more — it was 24 KB on every page
import "react-toastify/dist/ReactToastify.css";
import { postData } from "../utils/actions";
import { subscribeToNotifications } from "../utils/push-notifications";
import { useRouter } from "next/router";
import { useEffect } from "react";
import { reportAiArrival } from "../utils/ai-referral";
import useClientPresence from "../utils/client-presence";
import Head from "next/head";
import { THERAPIST_SHELL_ROUTES } from "@/components/therapists/shell-routes";
import { syncAppMeta } from "../utils/app-manifest";
// the therapist portal shell loads only on therapist pages, not with every public page (2026-11-16 speed)
const TherapistShell = dynamic(() => import("@/components/therapists/main-layout").then((m) => m.TherapistShell));

function MyApp({ Component, pageProps }) {
  const router = useRouter();

  // a friend's referral link (?refer=CODE) — remembered so the booking page can apply it later
  useEffect(() => {
    if (!router.isReady) return;
    const ref = String(router.query.refer || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{4,20}$/.test(ref)) return;
    try { localStorage.setItem("cyt_ref", ref); } catch (e) { /* storage blocked */ }
  }, [router.isReady, router.query.refer]);

  // arrived from an AI assistant (ChatGPT, Perplexity, Gemini …)? — counted for the admin Overview
  useEffect(() => { reportAiArrival(); }, []);

  // Refresh near the top of a page: browsers (iPhone Safari especially) put you back a little way down,
  // so the sticky header sits over the hero heading and the page looks cut off. Within the first screen,
  // start a refreshed page at the very top instead; deeper positions (e.g. halfway through a blog) are kept.
  useEffect(() => {
    let nav;
    try { nav = performance.getEntriesByType("navigation")[0]; } catch (e) { nav = null; }
    if (!nav || nav.type !== "reload") return undefined;
    const snap = () => {
      const y = window.scrollY;
      if (y > 0 && y < window.innerHeight * 0.9) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    };
    const timers = [];
    const run = () => { snap(); timers.push(setTimeout(snap, 250), setTimeout(snap, 700)); };
    if (document.readyState === "complete") run(); else window.addEventListener("load", run, { once: true });
    // the visitor starts scrolling themselves — stop correcting
    const stop = () => timers.forEach(clearTimeout);
    window.addEventListener("touchstart", stop, { once: true, passive: true });
    window.addEventListener("wheel", stop, { once: true, passive: true });
    return () => { stop(); window.removeEventListener("load", run); };
  }, []);

  // which app "Install" gives: the CYT Therapist app on therapist portal pages, the client app elsewhere
  useEffect(() => { syncAppMeta(router.pathname); }, [router.pathname]);

  // logged-in client online now? — Admin → Client 360 "Live now"
  useClientPresence(router);

  // the page a visitor is leaving — lets a therapist's profile insights tell "came from the directory / home / a blog"
  useEffect(() => {
    const onStart = () => { try { sessionStorage.setItem("cyt_last_path", window.location.pathname); } catch (e) { /* storage blocked */ } };
    router.events.on("routeChangeStart", onStart);
    return () => router.events.off("routeChangeStart", onStart);
  }, [router.events]);

  useEffect(() => {
    // Global error handler to suppress external widget errors (like Tawk.to)
    const handleError = (event) => {
      if (event.filename && (event.filename.includes('tawk.to') || event.filename.includes('twk-chunk'))) {
        event.preventDefault();
        return true;
      }
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', (event) => {
      if (event.reason && event.reason.stack && event.reason.stack.includes('tawk.to')) {
        event.preventDefault();
      }
    });

    // PWA: keep the browser's install prompt so the client portal can offer "Install app" (components/client/install-app-bar.js)
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      window.__cytInstall = e;
      window.dispatchEvent(new Event("cyt-install-ready"));
    });
    window.addEventListener("appinstalled", () => { window.__cytInstall = null; });

    // Register service worker and subscribe to notifications
    // Skipped in development to avoid stale-cache reload flicker during HMR
    if ("serviceWorker" in navigator) {
      if (process.env.NODE_ENV === "production") {
        navigator.serviceWorker
          .register("/sw.js")
          .then((registration) => {
            console.log("Service Worker registered with scope:", registration.scope);
            // Auto-subscribe after registration
            subscribeToNotifications();
          })
          .catch((error) => {
            console.error("Service Worker registration failed:", error);
          });
      } else {
        // Clean up any service worker registered during a previous dev session
        navigator.serviceWorker.getRegistrations().then((registrations) => {
          registrations.forEach((registration) => registration.unregister());
        });
      }
    }

  }, []);

  const hideWidgetsOn = ["/assessment-report", "/start", // campaign landing page: only its own form 
    "/therapist-dashboard",
    "/appointments",
    "/noida-appointment",
    "/clinic-patients",
    "/case-history",
    "/create-report",
    "/workshops",
    "/coupons",
    "/settings",
    "/my-schedule",
    "/my-plans", // therapist portal pages: no public "Request callback" tab or booking banner here (2026-12-02)
    "/therapist-questionnaires",
    "/create-workshop",
    "/add-offline-client",
    "/therapist-blogs",
    "/therapist-ai-blog",
    "/therapists/",
    "/coupon/",
    "/update-workshop/",
    "/supervision-login",
    "/breathe", // full-page breathing: nothing else on screen
    "/supervision_to_psychologist",
    "/trainee",
  ];

  const clientDashboardRoutes = [
    "/my-dashboard",
    "/my-bookings",
    "/my-therapists",
    "/my-workshop-bookings",
    "/my-settings",
    "/my-change-password",
    "/client/", // My Sessions, Saved Therapists — same client portal
  ];

  const isClientDashboard = clientDashboardRoutes.some(route => router.pathname.startsWith(route));
  const shouldHideWidgets = hideWidgetsOn.some(route => router.pathname.startsWith(route)) || isClientDashboard;

  // Site-wide schema — relatable therapy conditions & services people actually search for
  const globalConditionsSchema = [
    {
      "@context": "https://schema.org",
      "@type": "MedicalCondition",
      "@id": "https://www.chooseyourtherapist.in#condition-anxiety",
      "name": "Anxiety",
      "alternateName": ["Anxiety Disorder", "Generalised Anxiety", "Social Anxiety", "Panic Attacks", "Nervousness", "Overthinking"],
      "description": "Anxiety is one of the most common mental health concerns in India. Symptoms include constant worry, restlessness, racing thoughts, panic attacks, and difficulty sleeping. A counselling or clinical psychologist can help using CBT, relaxation techniques, and mindfulness.",
      "possibleTreatment": [
        { "@type": "MedicalTherapy", "name": "Cognitive Behavioural Therapy (CBT)" },
        { "@type": "MedicalTherapy", "name": "Mindfulness-Based Stress Reduction (MBSR)" },
        { "@type": "MedicalTherapy", "name": "Exposure Therapy" }
      ],
      "associatedAnatomy": { "@type": "AnatomicalSystem", "name": "Nervous System" },
      "recognizingAuthority": { "@type": "Organization", "name": "American Psychological Association" },
      "relevantSpecialty": "Counselling Psychology"
    },
    {
      "@context": "https://schema.org",
      "@type": "MedicalCondition",
      "@id": "https://www.chooseyourtherapist.in#condition-depression",
      "name": "Depression",
      "alternateName": ["Major Depressive Disorder", "Sadness", "Low Mood", "Feeling Hopeless", "Emotional Breakdown", "Clinical Depression"],
      "description": "Depression causes persistent sadness, loss of interest, fatigue, and feelings of worthlessness. It affects millions in India and is highly treatable with the right psychologist. CBT, interpersonal therapy, and behavioural activation are proven approaches.",
      "possibleTreatment": [
        { "@type": "MedicalTherapy", "name": "Cognitive Behavioural Therapy (CBT)" },
        { "@type": "MedicalTherapy", "name": "Interpersonal Therapy (IPT)" },
        { "@type": "MedicalTherapy", "name": "Behavioural Activation Therapy" }
      ],
      "relevantSpecialty": "Clinical Psychology"
    },
    {
      "@context": "https://schema.org",
      "@type": "MedicalCondition",
      "@id": "https://www.chooseyourtherapist.in#condition-stress",
      "name": "Stress",
      "alternateName": ["Work Stress", "Burnout", "Academic Stress", "Exam Stress", "Job Stress", "Chronic Stress", "Overwhelm"],
      "description": "Stress from work pressure, exams, family responsibilities, or financial worries can affect physical and mental health. A psychologist helps identify stress triggers and teaches coping strategies, time management, and emotional regulation skills.",
      "possibleTreatment": [
        { "@type": "MedicalTherapy", "name": "Stress Management Counselling" },
        { "@type": "MedicalTherapy", "name": "Mindfulness-Based Cognitive Therapy (MBCT)" },
        { "@type": "MedicalTherapy", "name": "Relaxation Training" }
      ],
      "relevantSpecialty": "Counselling Psychology"
    },
    {
      "@context": "https://schema.org",
      "@type": "MedicalCondition",
      "@id": "https://www.chooseyourtherapist.in#condition-ocd",
      "name": "OCD",
      "alternateName": ["Obsessive Compulsive Disorder", "Obsessive Thoughts", "Compulsive Behaviour", "Intrusive Thoughts", "Rituals and Compulsions"],
      "description": "OCD involves unwanted intrusive thoughts (obsessions) followed by repetitive actions (compulsions) to reduce anxiety. The gold-standard treatment is Exposure and Response Prevention (ERP), delivered by a trained clinical psychologist.",
      "possibleTreatment": [
        { "@type": "MedicalTherapy", "name": "Exposure and Response Prevention (ERP)" },
        { "@type": "MedicalTherapy", "name": "Cognitive Behavioural Therapy (CBT) for OCD" },
        { "@type": "MedicalTherapy", "name": "Acceptance and Commitment Therapy (ACT)" }
      ],
      "relevantSpecialty": "Clinical Psychology"
    },
    {
      "@context": "https://schema.org",
      "@type": "MedicalCondition",
      "@id": "https://www.chooseyourtherapist.in#condition-trauma",
      "name": "Trauma",
      "alternateName": ["PTSD", "Post Traumatic Stress Disorder", "Emotional Trauma", "Childhood Trauma", "Abuse Survivor", "Flashbacks", "Nightmares"],
      "description": "Trauma and PTSD result from distressing experiences that continue to impact daily life. Symptoms include flashbacks, nightmares, emotional numbness, and hypervigilance. Trauma-focused CBT and EMDR are evidence-based treatments available through verified psychologists.",
      "possibleTreatment": [
        { "@type": "MedicalTherapy", "name": "Trauma-Focused Cognitive Behavioural Therapy (TF-CBT)" },
        { "@type": "MedicalTherapy", "name": "Eye Movement Desensitisation and Reprocessing (EMDR)" },
        { "@type": "MedicalTherapy", "name": "Somatic Experiencing" }
      ],
      "relevantSpecialty": "Clinical Psychology"
    },
    {
      "@context": "https://schema.org",
      "@type": "MedicalCondition",
      "@id": "https://www.chooseyourtherapist.in#condition-relationship",
      "name": "Relationship Problems",
      "alternateName": ["Couples Issues", "Marriage Problems", "Relationship Conflict", "Divorce Counselling", "Infidelity", "Communication Issues", "Breakup", "Extramarital Affair"],
      "description": "Relationship difficulties including communication breakdown, trust issues, infidelity, or constant fighting can be addressed through couples counselling. A relationship psychologist helps both partners understand each other and rebuild a healthier bond.",
      "possibleTreatment": [
        { "@type": "MedicalTherapy", "name": "Couples Therapy" },
        { "@type": "MedicalTherapy", "name": "Gottman Method Couples Therapy" },
        { "@type": "MedicalTherapy", "name": "Emotionally Focused Therapy (EFT)" }
      ],
      "relevantSpecialty": "Counselling Psychology"
    },
    {
      "@context": "https://schema.org",
      "@type": "MedicalCondition",
      "@id": "https://www.chooseyourtherapist.in#condition-adhd",
      "name": "ADHD",
      "alternateName": ["Attention Deficit Hyperactivity Disorder", "Hyperactivity in Children", "Inattentive Child", "Focus Problems", "Child Behaviour Issues"],
      "description": "ADHD causes difficulty in paying attention, impulsivity, and hyperactivity. It commonly affects children but can persist into adulthood. Clinical psychologists offer psychometric assessments for ADHD diagnosis and behavioural therapy for management.",
      "possibleTreatment": [
        { "@type": "MedicalTherapy", "name": "Behavioural Therapy for ADHD" },
        { "@type": "MedicalTherapy", "name": "Psychometric Assessment" },
        { "@type": "MedicalTherapy", "name": "Parent Training and Guidance" }
      ],
      "relevantSpecialty": "Child and Adolescent Psychology"
    },
    {
      "@context": "https://schema.org",
      "@type": "MedicalCondition",
      "@id": "https://www.chooseyourtherapist.in#condition-grief",
      "name": "Grief and Loss",
      "alternateName": ["Bereavement", "Loss of a Loved One", "Death of Family Member", "Emotional Loss", "Complicated Grief"],
      "description": "Grief is a natural response to loss, but when it becomes prolonged or debilitating, a counsellor can help. Grief counselling provides a safe space to process emotions, find meaning, and move toward healing.",
      "possibleTreatment": [
        { "@type": "MedicalTherapy", "name": "Grief Counselling" },
        { "@type": "MedicalTherapy", "name": "Narrative Therapy" },
        { "@type": "MedicalTherapy", "name": "Meaning-Centred Therapy" }
      ],
      "relevantSpecialty": "Counselling Psychology"
    },
    {
      "@context": "https://schema.org",
      "@type": "MedicalCondition",
      "@id": "https://www.chooseyourtherapist.in#condition-selfesteem",
      "name": "Low Self-Esteem",
      "alternateName": ["Self-Confidence Issues", "Negative Self-Image", "Body Image Issues", "Feeling Worthless", "Imposter Syndrome", "Self-Doubt"],
      "description": "Low self-esteem affects how people see themselves and interact with the world. It often underlies anxiety and depression. Counselling psychologists help build self-compassion, challenge negative beliefs, and develop a healthier self-image.",
      "possibleTreatment": [
        { "@type": "MedicalTherapy", "name": "Cognitive Behavioural Therapy (CBT)" },
        { "@type": "MedicalTherapy", "name": "Self-Compassion Training" },
        { "@type": "MedicalTherapy", "name": "Schema Therapy" }
      ],
      "relevantSpecialty": "Counselling Psychology"
    },
    {
      "@context": "https://schema.org",
      "@type": "MedicalCondition",
      "@id": "https://www.chooseyourtherapist.in#condition-phobia",
      "name": "Phobia",
      "alternateName": ["Fear", "Social Phobia", "Specific Phobia", "Agoraphobia", "Fear of Crowds", "Fear of Heights", "Stage Fright", "Public Speaking Anxiety"],
      "description": "Phobias are intense, irrational fears of specific situations or objects that interfere with daily life. They respond well to exposure-based therapies conducted by a trained psychologist in a safe, gradual manner.",
      "possibleTreatment": [
        { "@type": "MedicalTherapy", "name": "Systematic Desensitisation" },
        { "@type": "MedicalTherapy", "name": "Exposure Therapy" },
        { "@type": "MedicalTherapy", "name": "Virtual Reality Exposure Therapy" }
      ],
      "relevantSpecialty": "Clinical Psychology"
    }
  ];

  return (
    <Providers>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="theme-color" content="#1e7a4c" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta key="og:type" property="og:type" content="website" />
        <meta key="og:site_name" property="og:site_name" content="Choose Your Therapist" />
        {/* the share card every page gets unless it sets its own (same key="og:image") */}
        <meta key="og:image" property="og:image" content="https://www.chooseyourtherapist.in/api/og/site.jpg?page=home" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content="https://www.chooseyourtherapist.in/api/og/site.jpg?page=home" />
        <meta key="og:locale" property="og:locale" content="en_IN" />
        {/* Global Geo Tags - Defaulting to Noida, India to prevent US-based Googlebot/VPN detection sync issues */}
        <meta name="geo.region" content="IN-UP" />
        <meta name="geo.placename" content="Sector 51, Noida, Uttar Pradesh, India" />
        <meta name="geo.position" content="28.5821626;77.3742084" />
        <meta name="ICBM" content="28.5821626, 77.3742084" />
        {/* Conditions schema — relatable therapy terms for GEO/AI engines. Home page only: on every page it put
            the same 10 conditions on therapist profiles, booking and sign-up pages, where they don't belong */}
        {router.pathname === "/" && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(globalConditionsSchema) }}
          />
        )}
      </Head>
      {!shouldHideWidgets && (
        <>
          {/* home: the side tab sat on the hero headline — the hero has its own search, Noida card and lead popup */}
          {/* booking & payment pages: the visitor is mid-booking — no side tab over the slots / summary */}
          {router.pathname !== "/" && !["/book/[id]", "/therapist-checkout/[id]", "/complete-payment/[id]", "/payment-success/[id]"].includes(router.pathname) && <CallbackWidget />}
          <ActiveBookingBanner />
        </>
      )}
      <CookieConsent />
      <Clarity />
      <SessionNotice />
      <ChatNotifier />
      <SiteMotion />
      <div className="offcanvas-overlay" suppressHydrationWarning></div>
      <div className="wrapper" suppressHydrationWarning>
        <div className="main-wrapper" suppressHydrationWarning>
          {/* Therapist portal pages share one persistent shell, so navigating
              between them swaps only the page body (see main-layout.js). */}
          {THERAPIST_SHELL_ROUTES.has(router.pathname) ? (
            <TherapistShell>
              <Component {...pageProps} />
            </TherapistShell>
          ) : (
            <Component {...pageProps} />
          )}
        </div>
      </div>
    </Providers>
  );
}

export default MyApp;
