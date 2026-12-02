import { useEffect, useRef, useState } from "react";
import { usePublicStats, ratingText } from "../utils/public-stats";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { safeNext } from "../utils/safe-next";
import { isValidMail } from "../utils/validators";
import { registerUrl, verifyOtpUrl } from "../utils/url";
import Footer from "../components/footer";
import MyNavbar from "../components/navbar";
import PhotoHero from "../components/global/photo-hero";
import OtpInput from "../components/global/otp-input";
import { getDecodedToken, setToken } from "../utils/jwt";
import { postData } from "../utils/actions";

// Client sign-up: name + email + mobile → a 6-digit code to the email → signed in.
// Sending the form again for the same email is how the API re-sends the code (it allows one every 30s).
const RESEND_COOLDOWN = 30;

// Keep the 10-digit Indian mobile number out of whatever was typed or pasted.
// "+91 98765 43210" / "098765 43210" used to become "9198765432" (first 10 digits) — a wrong number, silently.
const cleanPhone = (raw) => {
  let d = String(raw || "").replace(/\D/g, "");
  if (d.length > 10 && d.startsWith("91")) d = d.slice(2);
  else if (d.length > 10 && d.startsWith("0")) d = d.replace(/^0+/, "");
  return d.slice(0, 10);
};

const checkFields = ({ name, email, phone }) => {
  const n = name.trim().replace(/\s+/g, " ");
  if (n.length < 3) return { field: "name", msg: "Please enter your full name (at least 3 letters)." };
  if (n.length > 30) return { field: "name", msg: "Please keep your name under 30 characters." };
  if (!isValidMail(email.trim())) return { field: "email", msg: "Please enter a valid email address." };
  if (!/^[6-9]\d{9}$/.test(phone)) return { field: "phone", msg: "Please enter a valid 10-digit mobile number." };
  return null;
};

export default function Register() {
  const ps = usePublicStats();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [badField, setBadField] = useState(""); // name | email | phone — which box to mark red
  const [isTherapistEmail, setIsTherapistEmail] = useState(false);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [otpView, setOtpView] = useState(false);
  const [notice, setNotice] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const submittingRef = useRef(false);
  const next = safeNext(router.query.next);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((p) => (p <= 1 ? 0 : p - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  // already signed in
  useEffect(() => {
    if (!router.isReady) return;
    const data = getDecodedToken();
    if (data) router.replace(data.role === 1 ? "/therapist-dashboard" : next || "/my-dashboard");
  }, [router.isReady]); // eslint-disable-line react-hooks/exhaustive-deps

  // coming from the login page with an email that has no account yet: keep what they typed
  useEffect(() => {
    if (router.isReady && typeof router.query.email === "string" && !email) setEmail(router.query.email);
  }, [router.isReady]); // eslint-disable-line react-hooks/exhaustive-deps

  const clearErr = () => { if (error) setError(""); if (badField) setBadField(""); if (isTherapistEmail) setIsTherapistEmail(false); };

  const sendCode = async (isResend = false) => {
    if (loading || (isResend && cooldown > 0)) return;
    setError(""); setBadField(""); setNotice(""); setIsTherapistEmail(false);
    const bad = checkFields({ name, email, phone });
    if (bad) { setError(bad.msg); setBadField(bad.field); return; }
    try {
      setLoading(true);
      const res = await postData(registerUrl, { name: name.trim().replace(/\s+/g, " "), email: email.trim(), phone });
      if (res.status) {
        setOtp("");
        setOtpView(true);
        setCooldown(RESEND_COOLDOWN);
        setNotice(isResend ? "We've sent a new code." : "");
      } else {
        setError(res.message || "Couldn't create your account. Please try again.");
      }
    } catch (err) {
      const msg = err.response?.data?.message || "";
      if (/registered as therapist/i.test(msg)) { setIsTherapistEmail(true); setBadField("email"); }
      else setError(msg || "Couldn't reach the server. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const verify = async (value) => {
    if (loading || submittingRef.current) return;
    const code = String(value ?? otp).replace(/\D/g, "");
    setError("");
    if (code.length !== 6) { setError("Please enter the 6-digit code."); return; }
    try {
      submittingRef.current = true;
      setLoading(true);
      const res = await postData(verifyOtpUrl, { email: email.trim(), otp: code });
      if (res.status) {
        setToken(res.token);
        router.push(next || "/my-dashboard");
      } else {
        setError(res.message || "That code didn't work. Please try again.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't check the code. Please try again.");
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  const backToForm = () => { setOtpView(false); setOtp(""); setError(""); setNotice(""); };
  const loginHref = `/login${next ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <div>
      <Head>
        <title>Client Sign Up | Choose Your Therapist</title>
        <meta name="description" content="Join Choose Your Therapist today. Register as a client to find verified psychologists, book sessions, and manage your mental health journey." />
        <meta name="keywords" content="Client Registration, Book Therapist India, Start Counseling, Mental Health Support Signup" />
        <link rel="canonical" href="https://www.chooseyourtherapist.in/register" />
        <meta property="og:title" content="Client Registration | Start Your Healing Journey | Choose Your Therapist" />
        <meta property="og:description" content="Register as a client to find verified psychologists and book sessions." />
        <meta property="og:url" content="https://www.chooseyourtherapist.in/register" />
        <meta key="og:type" property="og:type" content="website" />
        <meta key="og:image" property="og:image" content="https://www.chooseyourtherapist.in/api/og/site.jpg?page=home" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Client Registration | Start Your Healing Journey | Choose Your Therapist" />
        <meta name="twitter:description" content="Register today and take the first step towards better mental health." />
        <meta name="twitter:image" content="https://www.chooseyourtherapist.in/api/og/site.jpg?page=home" />
      </Head>

      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <MyNavbar />

      <PhotoHero
        images={["/assets/img/hero/in-therapy-session-1920.webp", "/assets/img/hero/in-consultation-1920.webp", "/assets/img/hero/in-calm-room-1920.webp"]}
        pill={<><i className="feather-heart" aria-hidden="true" /> Your well-being matters</>}
        title={<>Begin your journey to <span>feeling better</span></>}
        lead="Create a free account to find verified psychologists, book sessions and keep everything in one place."
        stats={[{ value: "Verified", label: "psychologists only" }, { value: `${ratingText(ps)} ★`, label: "on Google" }, { value: "Free", label: "to sign up" }]}
      />

      <main className="rg-page">
        <div className="rg-shell phx-overlap">
          {/* left: why sign up (desktop) / a strip under the form (phones) */}
          <aside className="rg-side" aria-label="Why create an account">
            <span className="rg-side-tag"><i className="feather-heart" aria-hidden="true" /> Free for clients</span>
            <h2 className="rg-side-h">Your space to heal</h2>
            <p className="rg-side-sub">One free account for everything on Choose Your Therapist.</p>
            <ul>
              {["Find verified psychologists near you or online", "Book, reschedule and pay in one place", "Your sessions, invoices and notes — private to you"]
                .map((x) => <li key={x}><i className="feather-check" aria-hidden="true" /> {x}</li>)}
            </ul>
            <div className="rg-trust">
              <span><i className="feather-lock" aria-hidden="true" /> Your details stay private</span>
              <span><i className="feather-phone" aria-hidden="true" /> Need help? <a href="tel:+918077757951">+91 80777 57951</a></span>
            </div>
          </aside>

          <section className="rg-card" aria-labelledby="rg-h">
            {/* where you are: details → confirm email */}
            <ol className="rg-steps" aria-label="Sign-up steps">
              <li className={otpView ? "done" : "on"} aria-current={!otpView ? "step" : undefined}>
                <b>{otpView ? <i className="feather-check" aria-hidden="true" /> : "1"}</b> Your details
              </li>
              <li className={otpView ? "on" : ""} aria-current={otpView ? "step" : undefined}><b>2</b> Confirm email</li>
            </ol>

            {otpView ? (
              <>
                <h2 id="rg-h">Check your inbox</h2>
                <p className="rg-sub">We sent a 6-digit code to <b>{email.trim()}</b>. It may take a minute — check Spam or Promotions too.</p>
                <div className="rg-otp">
                  <OtpInput autoFocus value={otp} onChange={(v) => { setOtp(v); if (error) setError(""); }}
                    onComplete={(v) => verify(v)} disabled={loading} error={Boolean(error)} />
                </div>
                {notice && !error && <p className="rg-ok" role="status">{notice}</p>}
                {error && <p className="rg-err" role="alert">{error}</p>}
                <button type="button" className="rg-btn" onClick={() => verify()} disabled={loading}>
                  {loading ? "Checking…" : <>Verify &amp; continue <i className="feather-arrow-right" aria-hidden="true" /></>}
                </button>
                {/* there used to be no way to get a new code here — only "go back" */}
                <div className="rg-row">
                  <button type="button" className="rg-ghost" onClick={() => sendCode(true)} disabled={loading || cooldown > 0}>
                    <i className="feather-refresh-cw" aria-hidden="true" /> {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
                  </button>
                  <button type="button" className="rg-ghost" onClick={backToForm} disabled={loading}>
                    <i className="feather-edit-2" aria-hidden="true" /> Change details
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); sendCode(false); }} noValidate>
                <h2 id="rg-h">Create your account</h2>
                <p className="rg-sub">Takes a minute — we'll send a code to confirm your email.</p>

                <label className="rg-field" htmlFor="rg-name"><span>Full name</span>
                  <span className="rg-input"><i className="feather-user" aria-hidden="true" />
                    <input id="rg-name" name="name" type="text" value={name} maxLength={40}
                      onChange={(e) => { setName(e.target.value); clearErr(); }}
                      placeholder="e.g. Riya Sharma" autoComplete="name" aria-invalid={badField === "name" || undefined} />
                  </span>
                </label>

                <label className="rg-field" htmlFor="rg-email"><span>Email address</span>
                  <span className="rg-input"><i className="feather-mail" aria-hidden="true" />
                    <input id="rg-email" name="email" type="email" inputMode="email" value={email}
                      onChange={(e) => { setEmail(e.target.value); clearErr(); }}
                      placeholder="you@example.com" autoComplete="email" aria-invalid={badField === "email" || undefined} />
                  </span>
                </label>

                <label className="rg-field" htmlFor="rg-phone"><span>Mobile number</span>
                  {/* a <span>, not a <div> — a div inside a label isn't valid HTML */}
                  <span className={`rg-phone${badField === "phone" ? " bad" : ""}`}><em>+91</em>
                    <input id="rg-phone" name="phone" type="tel" inputMode="numeric" value={phone}
                      onChange={(e) => { setPhone(cleanPhone(e.target.value)); clearErr(); }}
                      onPaste={(e) => { e.preventDefault(); setPhone(cleanPhone(e.clipboardData.getData("text"))); clearErr(); }}
                      placeholder="98765 43210" autoComplete="tel-national" aria-invalid={badField === "phone" || undefined} />
                  </span>
                </label>

                {error && <p className="rg-err" role="alert">{error}</p>}
                {isTherapistEmail && (
                  <div className="rg-note" role="alert">
                    <b>{email.trim()} is already a therapist account.</b>
                    <span>Sign in to your practice instead. <Link href="/login?as=therapist">Therapist sign-in →</Link></span>
                  </div>
                )}

                <button type="submit" className="rg-btn" disabled={loading}>
                  {loading ? "Creating…" : <>Create account <i className="feather-arrow-right" aria-hidden="true" /></>}
                </button>
                <p className="rg-terms">By continuing you agree to our <Link href="/terms-conditions">Terms</Link> and <Link href="/privacy-policy">Privacy policy</Link>.</p>
              </form>
            )}

            <div className="rg-links">
              <span>Already have an account? <Link href={loginHref}>Sign in</Link></span>
              <span>Are you a therapist? <Link href="/therapist-registration">Join as a professional</Link></span>
            </div>
            <p className="rg-privacy"><i className="feather-shield" aria-hidden="true" /> We never share your details. <Link href="/privacy-policy">Privacy policy</Link></p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}

const CSS = `
body { background: #f4f7f5; }
.rg-page { padding: 0 16px 56px; background: #f4f7f5; }
.rg-shell { max-width: 940px; margin-left: auto; margin-right: auto; display: grid; grid-template-columns: 1fr 1fr; border-radius: 24px; overflow: hidden; background: #fff; border: 1px solid #e3ebe6; box-shadow: 0 30px 60px -30px rgba(20,83,45,.35), 0 2px 8px rgba(20,83,45,.05); }

/* brand panel: deep green with gold accents — same as the sign-in page */
.rg-side { position: relative; padding: 40px 38px; background: linear-gradient(150deg, #1e7a4c 0%, #1a6b43 55%, #14532d 100%); color: #fff; display: flex; flex-direction: column; gap: 14px; overflow: hidden; isolation: isolate; }
.rg-side::before { content: ""; position: absolute; left: -70px; top: -70px; width: 220px; height: 220px; border-radius: 50%; background: radial-gradient(circle, rgba(227,168,58,.22), transparent 70%); pointer-events: none; z-index: -1; }
.rg-side::after { content: ""; position: absolute; right: -100px; bottom: -100px; width: 300px; height: 300px; border-radius: 50%; border: 1px solid rgba(243,201,107,.22); box-shadow: 0 0 0 38px rgba(255,255,255,.03), 0 0 0 76px rgba(255,255,255,.02); pointer-events: none; z-index: -1; }
.rg-side-tag { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; border-radius: 20px; background: rgba(227,168,58,.16); border: 1px solid rgba(243,201,107,.45); color: #ecc77d; font-size: 12px; font-weight: 800; letter-spacing: .3px; text-transform: uppercase; }
.rg-side .rg-side-h { font-size: 26px; font-weight: 800; margin: 2px 0 0; color: #fff; line-height: 1.2; letter-spacing: -.01em; }
.rg-side-sub { margin: 0; padding: 0; color: rgba(255,255,255,.78); font-size: 15px; line-height: 1.6; }
.rg-side ul { list-style: none; margin: 6px 0 0; padding: 0; display: flex; flex-direction: column; gap: 11px; }
.rg-side li { margin: 0; display: flex; align-items: flex-start; gap: 10px; font-size: 15px; color: rgba(255,255,255,.94); line-height: 1.45; }
.rg-side li::before { content: none; }
.rg-side li i { width: 24px; height: 24px; border-radius: 50%; background: rgba(227,168,58,.18); border: 1px solid rgba(243,201,107,.5); color: #ecc77d; display: inline-flex; align-items: center; justify-content: center; font-size: 12px; flex-shrink: 0; }
.rg-trust { margin-top: auto; padding-top: 18px; border-top: 1px solid rgba(255,255,255,.16); display: flex; flex-direction: column; gap: 6px; font-size: 13px; color: rgba(255,255,255,.75); }
.rg-trust span { display: inline-flex; align-items: center; gap: 7px; }
.rg-trust a { color: #ecc77d !important; font-weight: 700; text-decoration: none !important; }
.rg-trust a:hover { text-decoration: underline !important; }

.rg-card { position: relative; padding: 30px 38px 26px; }
.rg-card::before { content: ""; position: absolute; left: 38px; right: 38px; top: 0; height: 3px; border-radius: 0 0 3px 3px; background: linear-gradient(90deg, #1e7a4c, #e3a83a); }

/* step indicator */
.rg-steps { list-style: none; margin: 0 0 20px; padding: 0; display: flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 700; color: #94a3b8; }
.rg-steps li { margin: 0; display: inline-flex; align-items: center; gap: 7px; }
.rg-steps li::before { content: none; }
.rg-steps li + li::before { content: ""; display: block; width: 26px; height: 2px; border-radius: 2px; background: #dbe5df; margin-right: 3px; }
.rg-steps b { width: 24px; height: 24px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 800; background: #f1f5f3; color: #94a3b8; border: 1.5px solid #dbe5df; }
.rg-steps li.on { color: #14532d; }
.rg-steps li.on b { background: #1e7a4c; color: #fff; border-color: #e3a83a; }
.rg-steps li.done { color: #1e7a4c; }
.rg-steps li.done b { background: #dcf2e4; color: #1e7a4c; border-color: #8cc4a3; }
.rg-steps li.done + li::before { background: linear-gradient(90deg, #8cc4a3, #e3a83a); }

.rg-card h2 { font-size: 24px; font-weight: 800; color: #0b1712; margin: 0 0 6px; letter-spacing: -.01em; }
.rg-sub { margin: 0 0 20px; padding: 0; font-size: 14.5px; color: #64748b; line-height: 1.55; }
/* a long email moves to its own line whole; it only breaks inside if it can't fit a line at all */
.rg-sub b { color: #0b1712; overflow-wrap: anywhere; }
.rg-field { display: flex; flex-direction: column; gap: 6px; margin: 0 0 14px; }
.rg-field > span:first-child { font-size: 13px; font-weight: 700; color: #334155; }
.rg-input { position: relative; display: block; }
.rg-input > i { position: absolute; left: 15px; top: 50%; transform: translateY(-50%); font-size: 17px; color: #8aa396; pointer-events: none; transition: color .15s ease; }
.rg-input:focus-within > i { color: #1e7a4c; }
.rg-field input { height: 50px; border-radius: 12px; border: 1.5px solid #dbe5df !important; background: #f8faf9 !important; padding: 0 14px !important; font-size: 16px; color: #0b1712; outline: none; box-shadow: none !important; width: 100%; transition: border-color .15s ease, box-shadow .15s ease, background .15s ease; }
.rg-input input { padding-left: 44px !important; }
.rg-field input:focus { border-color: #1e7a4c !important; background: #fff !important; box-shadow: 0 0 0 3px #dcefe3 !important; }
.rg-field input[aria-invalid=true] { border-color: #f0a3a3 !important; background: #fff7f7 !important; }
.rg-phone { display: flex; }
.rg-phone em { font-style: normal; display: flex; align-items: center; padding: 0 12px; border: 1.5px solid #dbe5df; border-right: none; border-radius: 12px 0 0 12px; background: #f1f5f3; font-weight: 800; font-size: 14px; color: #14532d; transition: border-color .15s ease; }
.rg-phone:focus-within em { border-color: #1e7a4c; }
.rg-phone.bad em { border-color: #f0a3a3; }
.rg-phone input { border-radius: 0 12px 12px 0 !important; letter-spacing: .3px; }

.rg-btn { width: 100%; height: 52px; border-radius: 12px; border: 1px solid rgba(227,168,58,.55); background: linear-gradient(135deg, #1e7a4c 0%, #14532d 100%); color: #fff; font-size: 16px; font-weight: 800; cursor: pointer; margin-top: 4px;
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  box-shadow: 0 12px 24px -14px rgba(20,83,45,.9), inset 0 1px 0 rgba(255,255,255,.14); transition: filter .18s ease, transform .12s ease; }
.rg-btn i { font-size: 17px; color: #ecc77d; transition: transform .18s ease; }
.rg-btn:hover:not(:disabled) { filter: brightness(1.08); }
.rg-btn:hover:not(:disabled) i { transform: translateX(3px); }
.rg-btn:active:not(:disabled) { transform: scale(.985); }
.rg-btn:disabled { opacity: .6; cursor: not-allowed; }
.rg-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px; }
.rg-ghost { height: 44px; border-radius: 11px; border: 1.5px solid #dbe5df; background: #fff; color: #14532d; font-size: 13.5px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; transition: background .15s ease, border-color .15s ease; }
.rg-ghost:hover:not(:disabled) { background: #f0fdf4; border-color: #1e7a4c; }
.rg-ghost:disabled { color: #94a3b8; cursor: not-allowed; }
.rg-btn:focus-visible, .rg-ghost:focus-visible { outline: 3px solid rgba(227,168,58,.6); outline-offset: 2px; }
.rg-otp { margin: 0 0 14px; }
.rg-err { margin: 0 0 12px; padding: 10px 12px; border-radius: 10px; background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; font-size: 13.5px; }
.rg-ok { margin: 0 0 12px; padding: 10px 12px; border-radius: 10px; background: #eef6f1; border: 1px solid #cfe3d6; color: #14532d; font-size: 13.5px; }
.rg-note { margin: 0 0 14px; padding: 12px 14px; border-radius: 12px; background: #fffaf0; border: 1px solid #f0dfba; display: flex; flex-direction: column; gap: 4px; font-size: 14px; color: #5b4a2a; }
.rg-note b { color: #14532d; overflow-wrap: anywhere; }
.rg-note a { color: #1e7a4c; font-weight: 800; }
.rg-terms { margin: 12px 0 0; padding: 0; text-align: center; font-size: 12.5px; color: #94a3b8; line-height: 1.5; }
.rg-terms a { color: #64748b; font-weight: 700; }
.rg-links { margin-top: 18px; display: flex; flex-direction: column; gap: 6px; align-items: center; font-size: 14px; color: #64748b; text-align: center; }
.rg-links a { color: #1e7a4c; font-weight: 800; }
.rg-privacy { margin: 18px 0 0; padding: 14px 0 0; border-top: 1px solid #eef2f0; display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 12.5px; color: #94a3b8; }
.rg-privacy a { color: #64748b; font-weight: 700; }
@media (prefers-reduced-motion: reduce) { .rg-btn, .rg-btn i { transition: none; } .rg-btn:active:not(:disabled) { transform: none; } }
@media (max-width: 860px) {
  .rg-page { padding: 0 12px 32px; }
  .rg-shell { grid-template-columns: 1fr; border-radius: 20px; }
  .rg-card { order: 1; padding: 22px 18px 18px; }
  .rg-card::before { left: 18px; right: 18px; }
  .rg-side { order: 2; padding: 20px 18px; gap: 10px; }
  .rg-side .rg-side-h { font-size: 20px; }
  .rg-side-sub { display: none; }
  .rg-side li { font-size: 14px; }
  .rg-card h2 { font-size: 22px; }
  .rg-steps { margin-bottom: 16px; }
}
`;
