import React from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import VideocamRoundedIcon from "@mui/icons-material/VideocamRounded";
import CallRoundedIcon from "@mui/icons-material/CallRounded";
import PlaceRoundedIcon from "@mui/icons-material/PlaceRounded";
import AskButton from "../chat/ask-button";
import { bookPath } from "../../utils/therapist-slug";
import { cleanName } from "../../utils/related-therapists";
import { useProfileOffers, OfferChip } from "./profile-offers";
import { useNextSlots } from "./use-next-slots";

/* Desktop booking panel (2026-12-03): sits to the right of the profile and stays in view while you
   scroll — price, fees per service, the next open slots as buttons, Book and Ask. Replaces the header's
   action column and the floating "Book" card. Phones and iPad portrait keep the bottom bar instead. */

const FORMAT = {
  video: { label: "Video", Icon: VideocamRoundedIcon },
  audio: { label: "Voice call", Icon: CallRoundedIcon },
  "in-person": { label: "In-person", Icon: PlaceRoundedIcon },
};
const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

export default function BookingPanel({ pageData }) {
  const router = useRouter();
  const offers = useProfileOffers(pageData?._id);
  const slots = useNextSlots(pageData, 4);
  // fee groups start closed so the Book button stays in view on short laptop screens
  const [openSvc, setOpenSvc] = React.useState(-1);

  const name = cleanName(pageData) || "Therapist";
  const first = name.replace(/^(dr|mr|ms|mrs)\.?\s+/i, "").split(" ")[0];
  const coupon = offers[0]?.code;
  const base = bookPath(pageData);
  const withCoupon = (q = "") => {
    const parts = [q, coupon ? `coupon=${encodeURIComponent(coupon)}` : ""].filter(Boolean);
    return parts.length ? `${base}?${parts.join("&")}` : base;
  };

  const services = (pageData?.fees || [])
    .map((s) => ({ name: s.name, formats: (s.formats || []).filter((f) => Number(f.fee) > 0) }))
    .filter((s) => s.formats.length);
  const all = services.flatMap((s) => s.formats.map((f) => Number(f.fee)));
  const minFee = all.length ? Math.min(...all) : null;

  const book = () => {
    if (typeof window !== "undefined") {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: "book_now_click", therapist_id: pageData._id });
    }
    router.push(withCoupon());
  };

  return (
    <div className="bp" role="region" aria-label={`Book a session with ${name}`}>
      <style dangerouslySetInnerHTML={{ __html: BP_CSS }} />

      <div className="bp-top">
        {minFee != null ? (
          <div className="bp-price"><span>From</span> <b>{inr(minFee)}</b> <small>/ session</small></div>
        ) : (
          <div className="bp-price"><b>Book with {first}</b></div>
        )}
        <div className="bp-sub">60-minute sessions · times in IST</div>
      </div>

      {offers.length > 0 && <div className="bp-offer"><OfferChip offers={offers} bookHref={withCoupon()} onBook={book} /></div>}

      {/* next open slots — each opens the booking page on that slot */}
      <div className="bp-sec">
        <div className="bp-lbl">{slots.length ? "Next available" : "Availability"}</div>
        {slots.length ? (
          <div className="bp-slots">
            {slots.map((s) => (
              <Link key={s.date.toISOString()} href={withCoupon(`at=${encodeURIComponent(s.date.toISOString())}`)} className="bp-slot">
                <span>{s.day}</span><b>{s.time}</b>
              </Link>
            ))}
          </div>
        ) : (
          <p className="bp-none">No open times in the next 2 weeks — send {first} a quick question below.</p>
        )}
      </div>

      {/* fees per service — one open at a time */}
      {services.length > 0 && (
        <div className="bp-sec">
          <div className="bp-lbl">Session fees</div>
          <div className="bp-fees">
            {services.map((s, i) => (
              <div key={s.name} className={`bp-svc${openSvc === i ? " on" : ""}`}>
                <button type="button" className="bp-svc-h" aria-expanded={openSvc === i} onClick={() => setOpenSvc(openSvc === i ? -1 : i)}>
                  <span>{s.name}</span>
                  <small>from {inr(Math.min(...s.formats.map((f) => Number(f.fee))))}</small>
                </button>
                {openSvc === i && (
                  <ul>
                    {s.formats.map((f) => {
                      const k = String(f.type || "").toLowerCase();
                      const { label, Icon } = FORMAT[k] || { label: k || "Session", Icon: VideocamRoundedIcon };
                      return (
                        <li key={f._id || k}>
                          <Link href={withCoupon(`svc=${encodeURIComponent(s.name)}&fmt=${encodeURIComponent(f.type)}`)}>
                            <Icon aria-hidden="true" /><span>{label}</span><b>{inr(f.fee)}</b>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bp-acts">
        {offers.length === 0 && <button type="button" className="bp-book" onClick={book}>Book a Session</button>}
        <AskButton therapistId={pageData._id} name={name} photo={pageData.user?.profile || null} onBook={book} />
      </div>

      <ul className="bp-trust">
        {pageData.verification_status === "approved" && <li>Documents verified</li>}
        <li>Secure payment</li>
        <li>Instant email confirmation</li>
      </ul>
    </div>
  );
}

const BP_CSS = `
.bp { background: #fff; border: 1px solid #e3ebe6; border-radius: 18px; padding: 20px; box-shadow: 0 18px 40px -26px rgba(15,61,36,.45); font-family: inherit; }
.bp-top { padding-bottom: 12px; border-bottom: 1px solid #eef2f0; }
.bp-price { font-size: 14px; color: #5f6f66; font-weight: 600; }
.bp-price b { font-size: 26px; font-weight: 800; color: #0f2a1d; letter-spacing: -.3px; }
.bp-price small { font-size: 13px; color: #8f9c94; font-weight: 600; }
.bp-sub { margin-top: 2px; font-size: 12.5px; color: #8a978f; }
.bp-offer { margin-top: 14px; }
.bp-sec { padding-top: 14px; }
.bp-lbl { font-size: 11.5px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: #4b6b58; margin-bottom: 8px; }
.bp-slots { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.bp-slot { transition: background .15s, border-color .15s, transform .15s, box-shadow .15s; }
.bp-slot:hover { transform: translateY(-2px); box-shadow: 0 8px 16px -10px rgba(15,61,36,.6); }
.bp-slot { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; padding: 8px 11px; border-radius: 10px; border: 1.5px solid #cfe6d8; background: #f6fbf8; color: #14532d !important; text-decoration: none !important; line-height: 1.2; transition: background .15s, border-color .15s; }
.bp-slot span { font-size: 11.5px; font-weight: 700; color: #4b6b58; }
.bp-slot b { font-size: 14px; font-weight: 800; color: #0f3d24; }
.bp-slot:hover { background: #0f3d24; border-color: #0f3d24; }
.bp-slot:hover span, .bp-slot:hover b { color: #fff; }
.bp-none { margin: 0; font-size: 13.5px; color: #5f6f66; line-height: 1.5; }
.bp-fees { border: 1px solid #e4ece7; border-radius: 12px; overflow: hidden; }
.bp-svc + .bp-svc { border-top: 1px solid #eef2f0; }
.bp-svc-h { width: 100%; display: flex; align-items: baseline; justify-content: space-between; gap: 10px; padding: 11px 13px; background: #fff; border: 0; cursor: pointer; font-family: inherit; text-align: left; }
.bp-svc-h span { font-size: 14px; font-weight: 700; color: #0f2a1d; }
.bp-svc-h small { font-size: 12.5px; color: #5f6f66; font-weight: 600; white-space: nowrap; }
.bp-svc.on .bp-svc-h { background: #f6fbf8; }
.bp-svc ul { list-style: none; margin: 0; padding: 2px 0 6px; background: #f6fbf8; }
.bp-svc li a { display: flex; align-items: center; gap: 9px; padding: 7px 13px; color: #2f3d35 !important; text-decoration: none !important; font-size: 13.5px; }
.bp-svc li a:hover { background: #ecfdf3; }
.bp-svc li svg { font-size: 17px; color: #1e7a4c; }
.bp-svc li span { flex: 1; }
.bp-svc li b { font-weight: 800; color: #0f2a1d; font-variant-numeric: tabular-nums; }
.bp-acts { display: grid; gap: 9px; margin-top: 16px; }
.bp-book { width: 100%; height: 48px; border: 0; border-radius: 10px; background: linear-gradient(135deg, #1e7a4c, #0f3d24); color: #fff; font-family: inherit; font-size: 15px; font-weight: 800; cursor: pointer; box-shadow: 0 8px 18px -8px rgba(15,61,36,.6); transition: transform .15s, box-shadow .15s; }
.bp-book:hover { transform: translateY(-1px); box-shadow: 0 12px 22px -10px rgba(15,61,36,.7); }
.bp-acts .ask-q--card { border-radius: 10px; height: 44px; }
.bp-trust { list-style: none; margin: 14px 0 0; padding: 12px 0 0; border-top: 1px solid #eef2f0; display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 14px; }
.bp-trust li { position: relative; padding-left: 16px; font-size: 12px; color: #5b6b62; white-space: nowrap; }
.bp-trust li::before { content: ""; position: absolute; left: 1px; top: 4px; width: 8px; height: 4px; border-left: 2px solid #16a34a; border-bottom: 2px solid #16a34a; transform: rotate(-45deg); }
`;
