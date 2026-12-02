import React, { useEffect, useRef, useState } from "react";
import { usePublicStats, sessionsText, ratingText, reviewsText } from "../utils/public-stats";
import Link from "next/link";
import { useRouter } from "next/router";
import Head from "next/head";
import MyNavbar from "../components/navbar";
import Footer from "../components/footer";
import { isValidMail, sanitizeOtp } from "../utils/validators";
import { apiErrorMessage } from "../utils/api-error";
import { loginUrl, verifyOtpUrl } from "../utils/url";
import { getDecodedToken, setToken } from "../utils/jwt";
import { postData } from "../utils/actions";
import { safeNext } from "../utils/safe-next";
import OtpInput from "../components/global/otp-input";
import CanvasCaptcha from "../components/global/canvas-captcha";
import { GBP_URL } from "../components/about/visit-centre";
import PhotoHero from "../components/global/photo-hero";

// Sign in with a one-time code sent by email (no passwords).
// - ?next=/some/page brings people back to where they were after signing in.
// - The security code only appears after a couple of failed tries (the API rate-limits
//   OTP requests per user and per IP); first-time visitors just type their email.
// - An email with no account gets a "create account" option right here.
const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60;
const FAILS_KEY = "cyt_login_fails";
const CAPTCHA_AFTER = 2;

const readFails = () => { try { return Number(sessionStorage.getItem(FAILS_KEY) || 0); } catch { return 0; } };
const writeFails = (n) => { try { sessionStorage.setItem(FAILS_KEY, String(n)); } catch {} };

// "Open Gmail" etc. for the code step, picked from the email's domain
const inboxFor = (email) => {
  const d = String(email.split("@")[1] || "").toLowerCase();
  if (/gmail|googlemail/.test(d)) return { name: "Gmail", url: "https://mail.google.com/mail/u/0/#search/Choose+Your+Therapist" };
  if (/outlook|hotmail|live\.|msn/.test(d)) return { name: "Outlook", url: "https://outlook.live.com/mail/0/" };
  if (/yahoo|ymail|rocketmail/.test(d)) return { name: "Yahoo Mail", url: "https://mail.yahoo.com/" };
  if (/icloud|me\.com|mac\.com/.test(d)) return { name: "iCloud Mail", url: "https://www.icloud.com/mail" };
  return null;
};

export default function Login() {
  const ps = usePublicStats();
  const router = useRouter();
  const [who, setWho] = useState("client"); // client | therapist — wording only, same sign-in
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpView, setOtpView] = useState(false);
  const [notice, setNotice] = useState("");
  const [viaWhatsapp, setViaWhatsapp] = useState(false);
  const [error, setError] = useState("");
  const [noAccount, setNoAccount] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [sentTo, setSentTo] = useState(""); // the email the running cooldown belongs to
  const [fails, setFails] = useState(0);
  const captchaRef = useRef(null);
  const submittingRef = useRef(false);
  const next = safeNext(router.query.next);
  const needCaptcha = fails >= CAPTCHA_AFTER;

  useEffect(() => { setFails(readFails()); }, []);
  useEffect(() => {
    if (router.isReady && router.query.as === "therapist") setWho("therapist");
  }, [router.isReady]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((p) => (p <= 1 ? 0 : p - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  // already signed in
  useEffect(() => {
    if (!router.isReady) return;
    const data = getDecodedToken();
    if (data) router.replace(next || (data.role === 1 ? "/therapist-dashboard" : "/my-dashboard"));
  }, [router.isReady]);

  const fail = () => { const n = fails + 1; setFails(n); writeFails(n); };

  const requestOtp = async (isResend = false) => {
    if (loading) return;
    const mail = email.trim();
    // the 60s wait sticks to the address it was started for — "Change email" and back used to skip it
    if (cooldown > 0 && (isResend || mail.toLowerCase() === sentTo)) return;
    setError("");
    setNoAccount(false);
    if (!isValidMail(mail)) { setError("Please enter a valid email address."); return; }
    if (!isResend && needCaptcha && !captchaRef.current?.isValid()) {
      setError("The security code doesn't match. Please try again.");
      captchaRef.current?.refresh();
      return;
    }
    try {
      setLoading(true);
      const res = await postData(loginUrl, { email: mail, portal: "site" });
      if (res.status) {
        setViaWhatsapp(Boolean(res.data?.whatsapp));
        setNotice(isResend ? "We've sent a new code." : "");
        setOtp("");
        setOtpView(true);
        setCooldown(RESEND_COOLDOWN);
        setSentTo(mail.toLowerCase());
      } else {
        setError(res.message || "Couldn't send the code. Please try again.");
        fail();
      }
    } catch (err) {
      const status = err.response?.status;
      if (status === 404) { setNoAccount(true); }
      else {
        if (status === 429) { setCooldown(RESEND_COOLDOWN); setSentTo(mail.toLowerCase()); }
        setError(apiErrorMessage(err, "Couldn't send the code. Please try again."));
        fail();
      }
    } finally {
      setLoading(false);
      captchaRef.current?.refresh();
    }
  };

  const verify = async (value) => {
    if (loading || submittingRef.current) return;
    const code = sanitizeOtp(value ?? otp, OTP_LENGTH);
    setError("");
    if (code.length !== OTP_LENGTH) { setError("Please enter the 6-digit code."); return; }
    try {
      submittingRef.current = true;
      setLoading(true);
      const res = await postData(verifyOtpUrl, { email: email.trim(), otp: code, portal: "site" });
      if (res.status) {
        setToken(res.token);
        writeFails(0);
        const role = res.data?.role;
        router.push(next || (role === 1 ? "/therapist-dashboard" : "/my-dashboard"));
      } else {
        setError(res.message || "That code didn't work. Please try again.");
        fail();
      }
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't check the code. Please try again."));
      fail();
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  const changeEmail = () => {
    setOtpView(false); setOtp(""); setError(""); setNotice("");
  };
  const waitHere = cooldown > 0 && email.trim().toLowerCase() === sentTo;

  const inbox = inboxFor(email);
  const registerHref = `/register?email=${encodeURIComponent(email.trim())}${next ? `&next=${encodeURIComponent(next)}` : ""}`;
  const isTher = who === "therapist";

  return (
    <>
      <Head>
        <title>Sign in | Choose Your Therapist</title>
        <meta name="robots" content="noindex, follow" />
        <meta name="description" content="Sign in to Choose Your Therapist with a one-time code sent to your email — manage your sessions and talk to your psychologist." />
        <link rel="canonical" href="https://www.chooseyourtherapist.in/login" />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <MyNavbar />

      <PhotoHero
        images={["/assets/img/hero/in-calm-room-1920.webp", "/assets/img/hero/in-therapy-session-1920.webp", "/assets/img/hero/in-consultation-1920.webp"]}
        pill={<><i className="feather-lock" aria-hidden="true" /> Secure sign-in</>}
        title={isTher ? <>Sign in to <span>your practice</span></> : <>Sign in to <span>your safe space</span></>}
        lead={isTher ? "Bookings, availability and payouts — all in one place." : "Your sessions, your psychologist and your invoices — all in one place."}
        stats={isTher
          ? [{ value: sessionsText(ps), label: "sessions on CYT" }, { value: "No password", label: "a one-time code" }, { value: "Weekly", label: "payouts" }]
          : [{ value: sessionsText(ps), label: "sessions booked" }, { value: `${ratingText(ps)} ★`, label: "on Google" }, { value: "No password", label: "a one-time code" }]}
      />

      <main className="lg-page">
        <div className="lg-shell">
          {/* left: why sign in (desktop) / a slim strip (phones) */}
          <aside className="lg-side" aria-label="Why sign in">
            <span className="lg-side-tag"><i className={isTher ? "feather-briefcase" : "feather-heart"} aria-hidden="true" /> {isTher ? "For therapists" : "For clients"}</span>
            <h2 className="lg-side-h">{isTher ? "Therapist sign-in" : "Client sign-in"}</h2>
            <p className="lg-side-sub">
              {isTher ? "Manage your profile, availability, bookings and payouts." : "Pick up where you left off with your psychologist."}
            </p>
            <ul>
              {(isTher
                ? ["Bookings and session calendar", "Profile, fees and availability", "Client notes and invoices"]
                : ["Your upcoming and past sessions", "Book again with your psychologist", "Invoices and session details"]
              ).map((x) => <li key={x}><i className="feather-check" aria-hidden="true" /> {x}</li>)}
            </ul>
            <div className="lg-trust">
              <span><i className="feather-lock" aria-hidden="true" /> No password — a one-time code each time</span>
              <a href={GBP_URL} target="_blank" rel="noreferrer">★ {ratingText(ps)} on Google · {sessionsText(ps)} sessions</a>
            </div>
          </aside>

          {/* right: the form */}
          <section className="lg-card" aria-labelledby="lg-h">
            {/* a two-way switch (wording only), so plain pressed buttons — it used to claim to be tabs with no tab panels */}
            <div className="lg-who" role="group" aria-label="I am a">
              <button type="button" aria-pressed={!isTher} className={!isTher ? "on" : ""} onClick={() => setWho("client")}>
                <i className="feather-user" aria-hidden="true" /> I'm a client
              </button>
              <button type="button" aria-pressed={isTher} className={isTher ? "on" : ""} onClick={() => setWho("therapist")}>
                <i className="feather-briefcase" aria-hidden="true" /> I'm a therapist
              </button>
            </div>

            {!otpView ? (
              <form onSubmit={(e) => { e.preventDefault(); requestOtp(false); }} noValidate>
                <h2 id="lg-h">Sign in</h2>
                <p className="lg-sub">Enter your email — we'll send you a 6-digit code.</p>

                <label className="lg-field" htmlFor="lg-email">
                  <span>Email address</span>
                  <span className="lg-input">
                    <i className="feather-mail" aria-hidden="true" />
                    {/* typing clears the last error — "enter a valid email" used to stay up under a correct address */}
                    <input id="lg-email" name="email" type="email" inputMode="email" autoComplete="email" autoFocus
                      value={email} onChange={(e) => { setEmail(e.target.value); setNoAccount(false); if (error) setError(""); }}
                      placeholder="you@example.com" aria-invalid={Boolean(error) || noAccount} />
                  </span>
                </label>

                {needCaptcha && (
                  <div className="lg-field">
                    <span>Security check</span>
                    <CanvasCaptcha ref={captchaRef} disabled={loading} />
                  </div>
                )}

                {error && <p className="lg-err" role="alert">{error}</p>}
                {noAccount && (
                  <div className="lg-noacc" role="alert">
                    <b>There's no account for {email.trim()} yet.</b>
                    {isTher
                      ? <span>Therapists join through our application. <Link href="/therapist-registration">Apply to join →</Link></span>
                      : <span>Create one in a minute — it's free. <Link href={registerHref}>Create account →</Link></span>}
                  </div>
                )}

                <button type="submit" className="lg-btn" disabled={loading || waitHere}>
                  {loading ? "Sending…" : waitHere ? `Wait ${cooldown}s` : <>Send login code <i className="feather-arrow-right" aria-hidden="true" /></>}
                </button>

                <p className="lg-alt">
                  {isTher
                    ? <>Not on Choose Your Therapist yet? <Link href="/therapist-registration">Join as a therapist</Link></>
                    : <>New here? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Create an account</Link></>}
                </p>
              </form>
            ) : (
              <div>
                <h2 id="lg-h">Check your inbox</h2>
                <p className="lg-sub">We sent a 6-digit code to <b>{email.trim()}</b>{viaWhatsapp && <> and to your <b>WhatsApp</b></>}. It may take a minute — check Spam or Promotions too.</p>
                {inbox && (
                  <a className="lg-inbox" href={inbox.url} target="_blank" rel="noreferrer"><i className="feather-mail" aria-hidden="true" /> Open {inbox.name}</a>
                )}
                <div className="lg-otp">
                  <OtpInput autoFocus value={otp} onChange={(v) => { setOtp(v); if (error) setError(""); }}
                    onComplete={(v) => verify(v)} disabled={loading} error={Boolean(error)} />
                </div>
                {notice && !error && <p className="lg-ok" role="status">{notice}</p>}
                {error && <p className="lg-err" role="alert">{error}</p>}
                <button type="button" className="lg-btn" onClick={() => verify()} disabled={loading}>
                  {loading ? "Checking…" : "Verify & sign in"}
                </button>
                <div className="lg-row">
                  <button type="button" className="lg-ghost" onClick={() => requestOtp(true)} disabled={loading || cooldown > 0}>
                    <i className="feather-refresh-cw" aria-hidden="true" /> {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
                  </button>
                  <button type="button" className="lg-ghost" onClick={changeEmail} disabled={loading}>
                    <i className="feather-edit-2" aria-hidden="true" /> Change email
                  </button>
                </div>
              </div>
            )}

            <p className="lg-privacy"><i className="feather-shield" aria-hidden="true" /> We never share your email. <Link href="/privacy-policy">Privacy policy</Link></p>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}

const CSS = `
body { background: #f4f7f5; }
/* no floating callback tab on the sign-in page */
.cb-widget { display: none !important; }
.lg-page { display: flex; justify-content: center; padding: 0 16px 56px; margin-top: -78px; position: relative; z-index: 3; background: linear-gradient(180deg, transparent 0, transparent 78px, #f4f7f5 78px); }
.lg-shell { width: 100%; max-width: 940px; display: grid; grid-template-columns: 1fr 1fr; border-radius: 24px; overflow: hidden; background: #fff; box-shadow: 0 30px 60px -30px rgba(20,83,45,.35), 0 2px 8px rgba(20,83,45,.05); border: 1px solid #e3ebe6; }

/* brand panel: the site's deep green with gold accents (same family as the top bar's Book button) */
.lg-side { position: relative; padding: 40px 38px; background: linear-gradient(150deg, #1e7a4c 0%, #1a6b43 55%, #14532d 100%); color: #fff; display: flex; flex-direction: column; gap: 14px; overflow: hidden; isolation: isolate; }
.lg-side::before { content: ""; position: absolute; left: -70px; top: -70px; width: 220px; height: 220px; border-radius: 50%; background: radial-gradient(circle, rgba(227,168,58,.22), transparent 70%); pointer-events: none; z-index: -1; }
.lg-side::after { content: ""; position: absolute; right: -100px; bottom: -100px; width: 300px; height: 300px; border-radius: 50%; border: 1px solid rgba(243,201,107,.22); box-shadow: 0 0 0 38px rgba(255,255,255,.03), 0 0 0 76px rgba(255,255,255,.02); pointer-events: none; z-index: -1; }
.lg-side-tag { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; border-radius: 20px; background: rgba(227,168,58,.16); border: 1px solid rgba(243,201,107,.45); color: #ecc77d; font-size: 12px; font-weight: 800; letter-spacing: .3px; text-transform: uppercase; }
.lg-side .lg-side-h { font-size: 26px; font-weight: 800; margin: 2px 0 0; color: #fff; line-height: 1.2; letter-spacing: -.01em; }
.lg-side-sub { margin: 0; padding: 0; color: rgba(255,255,255,.78); font-size: 15px; line-height: 1.6; }
.lg-side ul { list-style: none; margin: 6px 0 0; padding: 0; display: flex; flex-direction: column; gap: 11px; }
.lg-side li { margin: 0; display: flex; align-items: center; gap: 10px; font-size: 15px; color: rgba(255,255,255,.94); }
.lg-side li::before { content: none; }
.lg-side li i { width: 24px; height: 24px; border-radius: 50%; background: rgba(227,168,58,.18); border: 1px solid rgba(243,201,107,.5); color: #ecc77d; display: inline-flex; align-items: center; justify-content: center; font-size: 12px; flex-shrink: 0; }
.lg-trust { margin-top: auto; padding-top: 18px; border-top: 1px solid rgba(255,255,255,.16); display: flex; flex-direction: column; gap: 6px; font-size: 13px; color: rgba(255,255,255,.75); }
.lg-trust span { display: inline-flex; align-items: center; gap: 7px; }
.lg-trust a { color: #ecc77d !important; font-weight: 700; text-decoration: none !important; }
.lg-trust a:hover { text-decoration: underline !important; }

.lg-card { position: relative; padding: 34px 38px 28px; display: flex; flex-direction: column; }
.lg-card::before { content: ""; position: absolute; left: 38px; right: 38px; top: 0; height: 3px; border-radius: 0 0 3px 3px; background: linear-gradient(90deg, #1e7a4c, #e3a83a); }
.lg-who { display: grid; grid-template-columns: 1fr 1fr; padding: 4px; border-radius: 12px; background: #f1f5f3; border: 1px solid #e3ebe6; margin-bottom: 24px; }
.lg-who button { height: 38px; border: none; border-radius: 9px; background: none; font-size: 13.5px; font-weight: 700; color: #64748b; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; transition: background .15s ease, color .15s ease; }
.lg-who button i { font-size: 13px; }
.lg-who button:hover { color: #14532d; }
.lg-who button.on { background: #fff; color: #14532d; box-shadow: 0 1px 4px rgba(0,0,0,.08), inset 0 -2px 0 #e3a83a; }
.lg-who button:focus-visible, .lg-btn:focus-visible, .lg-ghost:focus-visible, .lg-inbox:focus-visible { outline: 3px solid rgba(227,168,58,.6); outline-offset: 2px; }
.lg-card h2 { font-size: 24px; font-weight: 800; color: #0b1712; margin: 0 0 6px; letter-spacing: -.01em; }
.lg-sub { margin: 0 0 20px; padding: 0; font-size: 14.5px; color: #64748b; line-height: 1.55; }
.lg-sub b { color: #0b1712; overflow-wrap: anywhere; }
.lg-field { display: flex; flex-direction: column; gap: 6px; margin: 0 0 16px; }
.lg-field > span { font-size: 13px; font-weight: 700; color: #334155; }
.lg-input { position: relative; display: block; }
.lg-input > i { position: absolute; left: 15px; top: 50%; transform: translateY(-50%); font-size: 17px; color: #8aa396; pointer-events: none; transition: color .15s ease; }
.lg-input:focus-within > i { color: #1e7a4c; }
.lg-field input[type=email] { height: 52px; border-radius: 12px; border: 1.5px solid #dbe5df !important; background: #f8faf9 !important; padding: 0 14px 0 44px !important; font-size: 16px; color: #0b1712; outline: none; box-shadow: none !important; width: 100%; transition: border-color .15s ease, box-shadow .15s ease, background .15s ease; }
.lg-field input[type=email]:focus { border-color: #1e7a4c !important; background: #fff !important; box-shadow: 0 0 0 3px #dcefe3 !important; }
.lg-field input[type=email][aria-invalid=true] { border-color: #f0a3a3 !important; }
.lg-field .captcha-row { display: flex; align-items: center; gap: 8px; }
.lg-field .captcha-input { height: 48px !important; border-radius: 12px !important; border: 1.5px solid #dbe5df !important; background: #f8faf9 !important; padding: 0 12px !important; flex: 1; min-width: 0; }
.lg-field .captcha-refresh { height: 48px; width: 48px; border-radius: 12px; border: 1.5px solid #dbe5df; background: #fff; display: flex; align-items: center; justify-content: center; cursor: pointer; }
.lg-field .captcha-canvas { border-radius: 10px; }
.lg-btn { width: 100%; height: 52px; border-radius: 12px; border: 1px solid rgba(227,168,58,.55); background: linear-gradient(135deg, #1e7a4c 0%, #14532d 100%); color: #fff; font-size: 16px; font-weight: 800; cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  box-shadow: 0 12px 24px -14px rgba(20,83,45,.9), inset 0 1px 0 rgba(255,255,255,.14); transition: filter .18s ease, transform .12s ease; }
.lg-btn i { font-size: 17px; color: #ecc77d; transition: transform .18s ease; }
.lg-btn:hover:not(:disabled) { filter: brightness(1.08); }
.lg-btn:hover:not(:disabled) i { transform: translateX(3px); }
.lg-btn:active:not(:disabled) { transform: scale(.985); }
.lg-btn:disabled { opacity: .6; cursor: not-allowed; }
@media (prefers-reduced-motion: reduce) { .lg-btn, .lg-btn i { transition: none; } .lg-btn:active:not(:disabled) { transform: none; } }
.lg-err { margin: 0 0 12px; padding: 10px 12px; border-radius: 10px; background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; font-size: 13.5px; }
.lg-ok { margin: 0 0 12px; padding: 10px 12px; border-radius: 10px; background: #eef6f1; border: 1px solid #cfe3d6; color: #14532d; font-size: 13.5px; }
.lg-noacc { margin: 0 0 14px; padding: 12px 14px; border-radius: 12px; background: #fffaf0; border: 1px solid #f0dfba; display: flex; flex-direction: column; gap: 4px; font-size: 14px; color: #5b4a2a; }
.lg-noacc b { color: #14532d; overflow-wrap: anywhere; }
.lg-noacc a { color: #1e7a4c; font-weight: 800; }
.lg-alt { margin: 16px 0 0; padding: 0; text-align: center; font-size: 14px; color: #64748b; }
.lg-alt a { color: #1e7a4c; font-weight: 800; }
.lg-inbox { display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 16px; border-radius: 10px; border: 1.5px solid #cfdcd4; color: #14532d !important; font-weight: 700; font-size: 14px; text-decoration: none !important; margin: -6px 0 18px; }
.lg-otp { margin: 0 0 14px; }
.lg-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px; }
.lg-ghost { height: 44px; border-radius: 11px; border: 1.5px solid #dbe5df; background: #fff; color: #14532d; font-size: 13.5px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.lg-ghost:hover:not(:disabled), .lg-inbox:hover { background: #f0fdf4; border-color: #1e7a4c; }
.lg-ghost:disabled { color: #94a3b8; cursor: not-allowed; }
.lg-privacy { margin: 22px 0 0; padding: 14px 0 0; border-top: 1px solid #eef2f0; display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 12.5px; color: #94a3b8; }
.lg-privacy a { color: #64748b; font-weight: 700; }


@media (max-width: 860px) {
  .lg-page { padding: 0 12px 32px; margin-top: -48px; background: linear-gradient(180deg, transparent 0, transparent 48px, #f4f7f5 48px); }
  .lg-shell { grid-template-columns: 1fr; border-radius: 20px; }
  /* phones: the form comes first; the "why sign in" panel shrinks to a strip under it */
  .lg-card { order: 1; padding: 22px 18px 20px; }
  .lg-side { order: 2; padding: 20px 18px; gap: 10px; }
  .lg-card::before { left: 18px; right: 18px; }
  .lg-side .lg-side-h { font-size: 20px; }
  .lg-side-sub { display: none; }
  .lg-side li { font-size: 14px; }
  .lg-who { margin-bottom: 18px; }
  .lg-card h2 { font-size: 22px; }
}
`;
