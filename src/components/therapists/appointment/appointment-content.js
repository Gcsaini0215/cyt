import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import ReflectPrompt from "../reflection/reflect-prompt";
import { toast } from "react-toastify";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import StopRoundedIcon from "@mui/icons-material/StopRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import CallRoundedIcon from "@mui/icons-material/CallRounded";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import MailOutlineRoundedIcon from "@mui/icons-material/MailOutlineRounded";
import VideocamRoundedIcon from "@mui/icons-material/VideocamRounded";
import PersonPinCircleRoundedIcon from "@mui/icons-material/PersonPinCircleRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import ViewAgendaRoundedIcon from "@mui/icons-material/ViewAgendaRounded";
import TableRowsRoundedIcon from "@mui/icons-material/TableRowsRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import PrintRoundedIcon from "@mui/icons-material/PrintRounded";
import PsychologyAltRoundedIcon from "@mui/icons-material/PsychologyAltRounded";
import FamilyRestroomRoundedIcon from "@mui/icons-material/FamilyRestroomRounded";
import AttachFileRoundedIcon from "@mui/icons-material/AttachFileRounded";
import NotificationsActiveRoundedIcon from "@mui/icons-material/NotificationsActiveRounded";
import TodayRoundedIcon from "@mui/icons-material/TodayRounded";
import EventAvailableRoundedIcon from "@mui/icons-material/EventAvailableRounded";
import PlayCircleRoundedIcon from "@mui/icons-material/PlayCircleRounded";
import TaskAltRoundedIcon from "@mui/icons-material/TaskAltRounded";
import { postData, fetchData } from "../../../utils/actions";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import { startSessionNowUrl, EndSessionUrl, getBookings, imagePath } from "../../../utils/url";
import { joinSession } from "../../../utils/join-session";
import RescheduleDialog from "../reschedule-dialog";
import EventRepeatRoundedIcon from "@mui/icons-material/EventRepeatRounded";
import { sessionWindow, opensAtText } from "../../../utils/session-window";
import { SESSION_STATUS } from "../../../utils/constant";
import SessionTicket from "../../client/session-ticket";
import { withNoidaCharges, hasNoidaInvoice } from "../../../utils/noida-booking";
import useTherapistStore from "../../../store/therapistStore";
import { usePager, Pager } from "../pager";
import { useAssessmentMap, AssessmentChips, sessionSplit } from "../booking-assessments";
import { isInPerson, InPersonStartDialog } from "../inperson-start";

/* Therapist "Appointments": every booking with what the client told us at booking time
   (who the session is for, age, gender, concern, contact), grouped by day, with the
   Start (PIN) / End session flow, invoice and a live new-booking alert. */

const TZ = "Asia/Kolkata";
const ST = {
  [SESSION_STATUS.NEW]: { key: "new", label: "Upcoming" },
  [SESSION_STATUS.STARTED]: { key: "live", label: "In session" },
  [SESSION_STATUS.COMPLETED]: { key: "done", label: "Completed" },
  [SESSION_STATUS.CANCELED]: { key: "cancel", label: "Cancelled" },
};
const stOf = (s) => ST[s] || ST[SESSION_STATUS.NEW];
// a session still "New" an hour after its time isn't upcoming any more: it's waiting to be marked completed
const DUE = { key: "due", label: "To complete" };
const stFor = (a, now) => { const d = a?.booking_date ? new Date(a.booking_date).getTime() : 0; return a?.status === SESSION_STATUS.NEW && d && d < (now instanceof Date ? now.getTime() : Date.now()) - 60 * 60000 ? DUE : stOf(a?.status); };

const safeDate = (d) => { const x = d ? new Date(d) : null; return x && !isNaN(x) ? x : null; };
const istKey = (d) => d.toLocaleDateString("en-CA", { timeZone: TZ });
const fmtTime = (d) => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ });
const fmtDay = (d) => d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: TZ });
const fmtFull = (d) => d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: TZ });
const num = (v) => Number(v?.$numberDecimal ?? v) || 0;
const inr = (v) => `₹${num(v).toLocaleString("en-IN")}`;
const initials = (name) => {
  const p = String(name || "").trim().split(/\s+/);
  return ((p[0]?.[0] || "C") + (p[1]?.[0] || "")).toUpperCase();
};
const digits = (p) => String(p || "").replace(/\D/g, "");
const waLink = (p) => { const d = digits(p); return d ? `https://wa.me/${d.length === 10 ? "91" + d : d}` : ""; };
const cleanText = (v) => (v && v !== "null" && v !== "undefined" ? String(v).trim() : "");

// uploaded photos only — the stock "default" avatar URL looks worse than initials
const photoOf = (c) => {
  const v = cleanText(c?.profile);
  if (!v || /^https?:\/\//i.test(v)) return "";
  return `${imagePath}/${v}`;
};

// who the session is for, as entered at booking time
function personOf(a) {
  const forOther = /other/i.test(a.whom || "") && cleanText(a.cname);
  const age = Number(a.age) || (!forOther ? Number(a.client_age) || Number(a.client?.age) || null : null);
  return {
    name: forOther ? cleanText(a.cname) : cleanText(a.client?.name) || "Client",
    age: age || null,
    gender: !forOther ? cleanText(a.client?.gender) : "",
    forOther: !!forOther,
    relation: cleanText(a.relation_with_client),
    bookedBy: cleanText(a.client?.name),
    phone: cleanText(a.client?.phone),
    email: cleanText(a.client?.email),
    photo: !forOther ? photoOf(a.client) : "",
  };
}

const isOnline = (f) => !/offline|in[- ]?person|clinic/i.test(String(f || ""));

// the CYT team moved this session to you from another therapist (admin → Client 360 → Replace therapist)
const assignedOf = (a) => (Array.isArray(a.reassignments) && a.reassignments.length ? a.reassignments[a.reassignments.length - 1] : null);

function dayLabel(d, now) {
  const k = istKey(d);
  if (k === istKey(now)) return "Today";
  if (k === istKey(new Date(now.getTime() + 864e5))) return "Tomorrow";
  if (k === istKey(new Date(now.getTime() - 864e5))) return "Yesterday";
  return fmtDay(d);
}

function relTime(d, now) {
  const m = Math.round((d - now) / 60000);
  if (m > 0 && m < 60) return `in ${m} min`;
  if (m >= 60 && m < 24 * 60) return `in ${Math.floor(m / 60)}h ${m % 60 ? `${m % 60}m` : ""}`.trim();
  return "";
}

const FILTERS = [
  { key: "all", label: "All" },
  { key: "today", label: "Today" },
  { key: "upcoming", label: "Upcoming" },
  { key: "live", label: "In session" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
];

const AppointmentsContent = ({ appointments: initialAppointments, onRefresh }) => {
  const [appointments, setAppointments] = useState(initialAppointments || []);
  const [selected, setSelected] = useState(null);
  const [detailTab, setDetailTab] = useState("details");
  const [busyId, setBusyId] = useState("");
  const [rescheduling, setRescheduling] = useState(null);
  const [endingId, setEndingId] = useState("");
  const [isRinging, setIsRinging] = useState(false);
  const [newCount, setNewCount] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [view, setView] = useState("cards");
  const [now, setNow] = useState(() => new Date());
  const { therapistInfo } = useTherapistStore();
  const audioRef = useRef(null);
  const listRef = useRef(appointments);

  useEffect(() => { setAppointments(initialAppointments || []); }, [initialAppointments]);
  useEffect(() => { listRef.current = appointments; }, [appointments]);
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t); }, []);

  // new-booking sound (browsers need one tap before audio may play)
  useEffect(() => {
    const audio = new Audio("/notification.mp3");
    audio.loop = true;
    audio.preload = "auto";
    audioRef.current = audio;
    const unlock = () => {
      setSoundOn(true);
      audio.play().then(() => { audio.pause(); audio.currentTime = 0; }).catch(() => {});
      window.removeEventListener("click", unlock);
      window.removeEventListener("touchstart", unlock);
    };
    window.addEventListener("click", unlock);
    window.addEventListener("touchstart", unlock);
    return () => {
      audio.pause();
      window.removeEventListener("click", unlock);
      window.removeEventListener("touchstart", unlock);
    };
  }, []);

  const stopRinging = useCallback(() => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.currentTime = 0; }
    setIsRinging(false);
    setNewCount(0);
  }, []);
  useEffect(() => {
    if (!isRinging) return undefined;
    const t = setTimeout(stopRinging, 60000);
    return () => clearTimeout(t);
  }, [isRinging, stopRinging]);

  // Keeps itself current — no Refresh button: the whole list is re-read when a live notification
  // arrives (new booking, client joined, cancelled, completed), when the tab comes back into view,
  // and every 15s while visible. New bookings ring; changed ones (status, time) just update.
  useEffect(() => {
    let inFlight = false;
    const sync = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const r = await fetchData(getBookings);
        if (r?.status && Array.isArray(r.data)) {
          const known = new Set(listRef.current.map((a) => a._id));
          const fresh = r.data.filter((a) => !known.has(a._id));
          setAppointments(r.data);
          setSelected((s) => (s ? r.data.find((x) => x._id === s._id) || null : s)); // open drawer shows the latest too (closes if the booking was removed)
          if (fresh.length && known.size) {
            setNewCount((c) => c + fresh.length);
            setIsRinging(true);
            audioRef.current?.play().catch(() => setSoundOn(false));
            toast.success(`🔔 ${fresh.length} new booking${fresh.length > 1 ? "s" : ""}!`, { position: "top-right", autoClose: 10000 });
          }
        }
      } catch (e) { /* next tick retries */ }
      inFlight = false;
    };
    const iv = setInterval(() => { if (!document.hidden) sync(); }, 15000);
    const onVisible = () => { if (!document.hidden) sync(); };
    window.addEventListener("cyt:therapist-bookings", sync);
    document.addEventListener("visibilitychange", onVisible);
    return () => { clearInterval(iv); window.removeEventListener("cyt:therapist-bookings", sync); document.removeEventListener("visibilitychange", onVisible); };
  }, []);

  /* ── counts, filtering, grouping ── */
  const todayKey = istKey(now);
  const rows = useMemo(() => appointments.map((a) => ({ a, d: safeDate(a.booking_date), p: personOf(a) })), [appointments]);
  const isUpcoming = (r) => r.a.status === SESSION_STATUS.NEW && r.d && r.d.getTime() > now.getTime() - 60 * 60000;
  const counts = useMemo(() => ({
    all: rows.length,
    today: rows.filter((r) => r.d && istKey(r.d) === todayKey && r.a.status !== SESSION_STATUS.CANCELED).length,
    upcoming: rows.filter(isUpcoming).length,
    live: rows.filter((r) => r.a.status === SESSION_STATUS.STARTED).length,
    completed: rows.filter((r) => r.a.status === SESSION_STATUS.COMPLETED).length,
    cancelled: rows.filter((r) => r.a.status === SESSION_STATUS.CANCELED).length,
  }), [rows, todayKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    const sd = digits(s);
    return rows.filter((r) => {
      if (s) {
        const hay = [r.p.name, r.p.bookedBy, r.p.email, r.a.notes, r.a.service, r.a._id].join(" ").toLowerCase();
        if (!hay.includes(s) && !(sd.length >= 4 && digits(r.p.phone).includes(sd))) return false;
      }
      switch (filter) {
        case "today": return r.d && istKey(r.d) === todayKey && r.a.status !== SESSION_STATUS.CANCELED;
        case "upcoming": return isUpcoming(r);
        case "live": return r.a.status === SESSION_STATUS.STARTED;
        case "completed": return r.a.status === SESSION_STATUS.COMPLETED;
        case "cancelled": return r.a.status === SESSION_STATUS.CANCELED;
        default: return true;
      }
    });
  }, [rows, q, filter, todayKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // live first, then upcoming soonest-first, then past newest-first — in day groups
  const groups = useMemo(() => {
    const t = now.getTime();
    const live = shown.filter((r) => r.a.status === SESSION_STATUS.STARTED);
    const future = shown.filter((r) => r.a.status !== SESSION_STATUS.STARTED && r.d && r.d.getTime() >= t - 60 * 60000).sort((x, y) => x.d - y.d);
    const past = shown.filter((r) => r.a.status !== SESSION_STATUS.STARTED && (!r.d || r.d.getTime() < t - 60 * 60000)).sort((x, y) => (y.d || 0) - (x.d || 0));
    const out = [];
    if (live.length) out.push({ key: "live", title: "In session now", items: live });
    if (future.length) out.push({ key: "next", title: "Upcoming", items: future });
    if (past.length) out.push({ key: "past", title: "Past", items: past, past: true });
    return out;
  }, [shown, now]);

  // pages over the whole ordered list; each page keeps its section headings (with full counts)
  const ordered = useMemo(() => groups.flatMap((g) => g.items.map((r) => ({ ...r, gk: g.key }))), [groups]);
  const pg = usePager(ordered, 12, `${filter}|${q}|${view}`);
  const pageGroups = groups
    .map((g) => ({ ...g, total: g.items.length, items: pg.items.filter((r) => r.gk === g.key) }))
    .filter((g) => g.items.length);

  /* ── session actions ── */
  const markStarted = (id) => {
    setAppointments((prev) => prev.map((x) => (x._id === id ? { ...x, status: SESSION_STATUS.STARTED, session_started_at: x.session_started_at || new Date().toISOString() } : x)));
    setSelected((s) => (s && s._id === id ? { ...s, status: SESSION_STATUS.STARTED } : s));
  };
  // one tap — no PIN (unlocks 15 min before the slot)
  const startNow = async (a) => {
    setBusyId(a._id);
    try {
      const r = await postData(startSessionNowUrl, { bookingId: a._id });
      if (r.status) { toast.success(r.message || "Session started"); markStarted(a._id); }
      else toast.error(r.message || "Couldn't start the session");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Couldn't start the session");
    }
    setBusyId("");
  };
  // open the Google Meet; the session starts by itself once the client has joined too
  const join = async (a) => {
    try {
      const d = await joinSession(a._id, a.meet_link);
      if (d?.meet_link && !a.meet_link) {
        setAppointments((prev) => prev.map((x) => (x._id === a._id ? { ...x, meet_link: d.meet_link } : x)));
        setSelected((s) => (s && s._id === a._id ? { ...s, meet_link: d.meet_link } : s));
      }
      if (d?.status === SESSION_STATUS.STARTED) markStarted(a._id);
      else if (d) toast.info("Opened Meet — the session starts automatically when your client joins.");
    } catch (e) {
      toast.error(e.message, { autoClose: 7000 });
      if (/connect your google/i.test(e.message)) setTimeout(() => { if (window.confirm("Open Settings to connect Google now?")) window.location.href = "/settings?tab=account"; }, 300);
    }
  };
  const endSession = async (a, mark = false) => {
    if (!window.confirm(mark ? `Mark the session with ${personOf(a).name} as completed? Do this only if the session took place.` : `End the session with ${personOf(a).name}?`)) return;
    setEndingId(a._id);
    try {
      const r = await postData(EndSessionUrl, { bookingId: a._id });
      if (r.status) {
        toast.success(r.message || "Session completed");
        setAppointments((prev) => prev.map((x) => (x._id === a._id ? { ...x, status: SESSION_STATUS.COMPLETED, session_completed_at: new Date().toISOString() } : x)));
        setSelected((s) => (s && s._id === a._id ? { ...s, status: SESSION_STATUS.COMPLETED } : s));
        // a moment to reflect, privately (components/therapists/reflection/reflect-prompt.js)
        window.dispatchEvent(new CustomEvent("cyt:session-done", { detail: { id: a._id, name: personOf(a).name, date: a.booking_date } }));
      } else toast.error(r.message || "Couldn't end the session");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Couldn't end the session");
    }
    setEndingId("");
  };
  const [receipt, setReceipt] = useState(null); // booking whose receipt is open
  const [ipStart, setIpStart] = useState(null); // in-person booking being started with the client's code
  const printInvoice = (a) => setReceipt(a);
  const amap = useAssessmentMap(); // clinical assessments booked with each session

  // details drawer: Esc closes, page behind doesn't scroll
  useEffect(() => {
    if (!selected) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setSelected(null); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [selected]);
  const open = (a, tab = "details") => { setSelected(a); setDetailTab(tab); };

  const SessionButton = ({ a, big }) => {
    // in person: Start emails the client a code; the session starts once it's entered (from 1 h before)
    if (isInPerson(a) && a.status === SESSION_STATUS.NEW) {
      const at = new Date(a.booking_date).getTime();
      const t = now instanceof Date ? now.getTime() : Date.now();
      if (t < at - 60 * 60 * 1000) return <button type="button" className={`apx-btn soft${big ? " big" : ""}`} disabled title="You can start from 1 hour before"><PlayArrowRoundedIcon /> Start at {opensAtText(new Date(at - 60 * 60 * 1000))}</button>;
      if (t > at + 12 * 60 * 60 * 1000) return <button type="button" className={`apx-btn done${big ? " big" : ""}`} disabled={endingId === a._id} onClick={(e) => { e.stopPropagation(); endSession(a, true); }}><CheckCircleRoundedIcon /> {endingId === a._id ? "Saving…" : "Mark completed"}</button>;
      return <button type="button" className={`apx-btn primary${big ? " big" : ""}`} onClick={(e) => { e.stopPropagation(); setIpStart(a); }}><PlayArrowRoundedIcon /> Start<span className="apx-lg"> session</span></button>;
    }
    const hasMeet = !!a.meet_link || isOnline(a.format);
    const w = sessionWindow(a.booking_date, now);
    if (a.status === SESSION_STATUS.NEW && w.before) {
      return <button type="button" className={`apx-btn soft${big ? " big" : ""}`} disabled title={`Opens 15 minutes before the session`}>{hasMeet ? <VideocamRoundedIcon /> : <PlayArrowRoundedIcon />} {hasMeet ? "Join" : "Start"} at {opensAtText(w.opens)}</button>;
    }
    if (a.status === SESSION_STATUS.NEW && w.after) {
      return <button type="button" className={`apx-btn done${big ? " big" : ""}`} disabled={endingId === a._id} onClick={(e) => { e.stopPropagation(); endSession(a, true); }}><CheckCircleRoundedIcon /> {endingId === a._id ? "Saving…" : "Mark completed"}</button>;
    }
    if (a.status === SESSION_STATUS.NEW) {
      return hasMeet
        ? <button type="button" className={`apx-btn primary${big ? " big" : ""}`} onClick={(e) => { e.stopPropagation(); join(a); }}><VideocamRoundedIcon /> Join<span className="apx-lg"> Meet</span></button>
        : <button type="button" className={`apx-btn primary${big ? " big" : ""}`} disabled={busyId === a._id} onClick={(e) => { e.stopPropagation(); startNow(a); }}><PlayArrowRoundedIcon /> {busyId === a._id ? "Starting…" : <>Start<span className="apx-lg"> session</span></>}</button>;
    }
    if (a.status === SESSION_STATUS.STARTED) {
      return (
        <>
          {hasMeet && w.open && <button type="button" className={`apx-btn soft${big ? " big" : ""}`} onClick={(e) => { e.stopPropagation(); join(a); }}><VideocamRoundedIcon /> Meet</button>}
          <button type="button" className={`apx-btn danger${big ? " big" : ""}`} disabled={endingId === a._id} onClick={(e) => { e.stopPropagation(); endSession(a); }}><StopRoundedIcon /> {endingId === a._id ? "Ending…" : <>End<span className="apx-lg"> session</span></>}</button>
        </>
      );
    }
    return null;
  };

  useEffect(() => {
    if (!selected) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape") setSelected(null); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [selected]);

  return (
    <div className="apx">
      <style dangerouslySetInnerHTML={{ __html: APX_CSS }} />
      <ReflectPrompt />
      {ipStart && <InPersonStartDialog booking={ipStart} clientName={personOf(ipStart).name} onClose={() => setIpStart(null)} onStarted={() => { toast.success("Session started"); markStarted(ipStart._id); }} />}

      {isRinging && (
        <div className="apx-ring" role="alert">
          <NotificationsActiveRoundedIcon />
          <div><b>{newCount > 1 ? `${newCount} new bookings` : "New booking!"}</b><span>A client just booked a session with you</span></div>
          <button type="button" onClick={() => { stopRinging(); setFilter("upcoming"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>View</button>
          <button type="button" className="x" onClick={stopRinging} aria-label="Dismiss"><CloseRoundedIcon /></button>
        </div>
      )}

      <div className="apx-head">
        <div>
          <h1>Appointments</h1>
          <p>Every booking with what your client shared — tap one for full details.</p>
        </div>
        <div className="apx-head-acts">
          {!soundOn && (
            <button type="button" className="apx-btn soft" onClick={() => setSoundOn(true)} title="Play a sound when a new booking arrives">
              <NotificationsActiveRoundedIcon /> Turn on alerts
            </button>
          )}
          <div className="apx-seg hide-sm" role="group" aria-label="View">
            <button type="button" className={view === "cards" ? "on" : ""} onClick={() => setView("cards")}><ViewAgendaRoundedIcon /> Cards</button>
            <button type="button" className={view === "list" ? "on" : ""} onClick={() => setView("list")}><TableRowsRoundedIcon /> List</button>
          </div>
        </div>
      </div>

      <div className="apx-stats">
        {[
          { k: "today", label: "Today", tone: "green", sub: "sessions today", Icon: TodayRoundedIcon },
          { k: "upcoming", label: "Upcoming", tone: "teal", sub: "booked ahead", Icon: EventAvailableRoundedIcon },
          { k: "live", label: "In session", tone: "gold", sub: "running now", Icon: PlayCircleRoundedIcon },
          { k: "completed", label: "Completed", tone: "slate", sub: "all time", Icon: TaskAltRoundedIcon },
        ].map((s) => (
          <button key={s.k} type="button" className={`apx-stat ${s.tone}${filter === s.k ? " on" : ""}`} onClick={() => setFilter(filter === s.k ? "all" : s.k)}>
            <i className="apx-stat-ic" aria-hidden="true"><s.Icon /></i><span>{s.label}</span><b>{counts[s.k]}</b><small>{s.sub}</small>
          </button>
        ))}
      </div>

      <div className="apx-bar">
        <div className="apx-filters" role="tablist" aria-label="Filter appointments">
          {FILTERS.map((f) => (
            <button key={f.key} type="button" role="tab" aria-selected={filter === f.key} className={filter === f.key ? "on" : ""} onClick={() => setFilter(f.key)}>
              {f.label}<i>{counts[f.key]}</i>
            </button>
          ))}
        </div>
        <label className="apx-search">
          <SearchRoundedIcon />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, concern…" aria-label="Search appointments" />
        </label>
      </div>

      {!shown.length ? (
        <div className="apx-empty">
          <b>No appointments here</b>
          <p>{q || filter !== "all" ? "Try another filter or search." : "New bookings will show up here."}</p>
          {(q || filter !== "all") && <button type="button" className="apx-btn soft" onClick={() => { setQ(""); setFilter("all"); }}>Clear filters</button>}
        </div>
      ) : view === "list" ? (
        <div className="apx-table-wrap hide-sm">
          <table className="apx-table">
            <thead><tr><th>When</th><th>Client</th><th>Age / gender</th><th>Service</th><th>Concern</th><th>Status</th><th /></tr></thead>
            <tbody>
              {pg.items.map(({ a, d, p }) => {
                const st = stFor(a, now);
                return (
                  <tr key={a._id} onClick={() => open(a)}>
                    <td className="when">{d ? <><b>{fmtTime(d)}</b><span>{fmtDay(d)}</span></> : "—"}</td>
                    <td><b>{p.name}</b>{p.forOther && <span className="sub">for {p.relation || "someone"} · by {p.bookedBy}</span>}</td>
                    <td>{[p.age ? `${p.age} yrs` : "", p.gender].filter(Boolean).join(" · ") || "—"}</td>
                    <td>{a.service || "—"}<span className="sub">{a.format || "Online"}{a.source === "noida" ? " · CYT Noida" : ""}{assignedOf(a) ? " · Assigned by CYT" : ""}</span>{a.assessments?.length > 0 && <div style={{ marginTop: 4 }}><AssessmentChips b={a} map={amap} compact /></div>}</td>
                    <td className="concern">{cleanText(a.notes) || "—"}</td>
                    <td><span className={`apx-st ${st.key}`}>{st.label}</span></td>
                    <td className="acts" onClick={(e) => e.stopPropagation()}><SessionButton a={a} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        pageGroups.map((g) => (
          <section key={g.key} className={`apx-group${g.past ? " past" : ""}`}>
            <h2 className={g.key === "live" ? "live" : ""}>{g.title}<span>{g.total}</span></h2>
            <div className="apx-grid">
              {g.items.map(({ a, d, p }) => {
                const st = stFor(a, now);
                const soon = d && a.status === SESSION_STATUS.NEW ? relTime(d, now) : "";
                const concern = cleanText(a.notes);
                return (
                  <article key={a._id} className={`apx-card ${st.key}`} onClick={() => open(a)} tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter") open(a); }}>
                    <div className="apx-time">
                      <b>{d ? fmtTime(d) : "—"}</b>
                      <span>{d ? dayLabel(d, now) : ""}</span>
                      {soon && <em>{soon}</em>}
                    </div>
                    <div className="apx-main">
                      <div className="apx-who">
                        {/* phones: an iPhone-Calendar-style date tile in place of the tall time column (2026-12-02) */}
                        <span className={`apx-cal ${st.key}`} aria-hidden="true">
                          <i>{d ? d.toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" }) : ""}</i>
                          <b>{d ? d.toLocaleDateString("en-IN", { day: "numeric", timeZone: "Asia/Kolkata" }) : "—"}</b>
                        </span>
                        <div className="apx-av">{p.photo ? <img src={p.photo} alt="" /> : initials(p.name)}</div>
                        <div className="apx-who-txt">
                          <b>{p.name}</b>
                          <span className="apx-when-line">{d ? `${fmtTime(d)} · ${dayLabel(d, now)}` : ""}{soon && <em>{soon}</em>}</span>
                          <span>
                            {[p.age ? `${p.age} yrs` : "", p.gender].filter(Boolean).join(" · ") || "Age not shared"}
                            {p.forOther && <> · <FamilyRestroomRoundedIcon /> {p.relation || "Family"}</>}
                          </span>
                        </div>
                        <span className={`apx-st ${st.key}`}>{st.label}</span>
                      </div>
                      <div className="apx-chips">
                        <span className={`apx-st apx-st-inline ${st.key}`}>{st.label}</span>
                        {a.source === "noida" && <span style={{ background: "#fdf3dc", color: "#8a5a00", fontWeight: 700, border: "1px solid #f1d58f" }}>CYT Noida</span>}
                        {assignedOf(a) && <span className="assigned" title={`Moved to you from ${assignedOf(a).fromName}`}>Assigned by CYT</span>}
                        {a.service && <span>{a.service}</span>}
                        <span>{/offline|in-person|person/i.test(a.format || "") ? <PersonPinCircleRoundedIcon /> : <VideocamRoundedIcon />}{a.format || "Online"}</span>
                        {cleanText(a.session_type) && <span>{a.session_type}</span>}
                        {p.forOther && p.bookedBy && <span className="by">Booked by {p.bookedBy}</span>}
                      </div>
                      {a.assessments?.length > 0 && <div className="apx-assess"><AssessmentChips b={a} map={amap} /></div>}
                      {concern && <p className="apx-concern"><PsychologyAltRoundedIcon /> {concern}</p>}
                      <div className="apx-acts" onClick={(e) => e.stopPropagation()}>
                        <SessionButton a={a} />
                        {waLink(p.phone) && <a className="apx-btn icon wa" href={waLink(p.phone)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp client" title="WhatsApp"><WhatsAppIcon /></a>}
                        {p.phone && <a className="apx-btn icon" href={`tel:${p.phone}`} aria-label="Call client" title="Call"><CallRoundedIcon /></a>}
                        <button type="button" className="apx-btn soft" onClick={() => open(a)}>Details</button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))
      )}
      {shown.length > 0 && <Pager pg={pg} noun="sessions" />}

      {selected && (() => {
        const a = withNoidaCharges(selected);
        const p = personOf(a);
        const d = safeDate(a.booking_date);
        const st = stFor(a, now);
        const amount = a.transaction?.amount ?? a.amount;
        const payName = a.transaction?.status?.name || a.payment_status || "";
        const paidOk = /success|paid|complete/i.test(payName);
        const paidAt = safeDate(a.transaction?.createdAt);
        const started = safeDate(a.session_started_at);
        const completed = safeDate(a.session_completed_at);
        const file = cleanText(a.file);
        // rendered on <body>, centred on every screen — so no parent layout can push it down the page (2026-12-02)
        return createPortal(
          <div className="apx apx-pop">
            <div className="apx-overlay" onClick={() => setSelected(null)} />
            <aside className="apx-drawer" role="dialog" aria-modal="true" aria-label={`Appointment with ${p.name}`}>
              <div className="apx-dr-head">
                <div className="apx-av lg">{p.photo ? <img src={p.photo} alt="" /> : initials(p.name)}</div>
                <div className="apx-dr-who">
                  <b>{p.name}</b>
                  <span>{[p.age ? `${p.age} yrs` : "", p.gender, a.service].filter(Boolean).join(" · ")}</span>
                </div>
                <span className={`apx-st ${st.key}`}>{st.label}</span>
                <button type="button" className="apx-x" onClick={() => setSelected(null)} aria-label="Close"><CloseRoundedIcon /></button>
              </div>
              <div className="apx-dr-tabs">
                <button type="button" className={detailTab === "details" ? "on" : ""} onClick={() => setDetailTab("details")}>Details</button>
                {(a.source !== "noida" || hasNoidaInvoice(a)) && <button type="button" className={detailTab === "invoice" ? "on" : ""} onClick={() => setDetailTab("invoice")}>Invoice</button>}
              </div>

              <div className="apx-dr-body">
                {detailTab === "details" ? (
                  <>
                    <div className="apx-when">
                      <div><span>Date</span><b>{d ? fmtFull(d) : "—"}</b></div>
                      <div><span>Time</span><b>{d ? fmtTime(d) : "—"}</b></div>
                      <div><span>Mode</span><b>{a.format || "Online"}</b></div>
                      {a.source === "noida" && <div><span>Where</span><b>CYT Noida Centre, Sector 51</b></div>}
                    </div>

                    {assignedOf(a) && (
                      <section className="apx-sec apx-assigned">
                        <h3>How this client came to you</h3>
                        <p>
                          The CYT team moved this session to you on <b>{fmtFull(new Date(assignedOf(a).at))}</b>
                          {assignedOf(a).fromName ? <> — it was booked with <b>{assignedOf(a).fromName}</b></> : null}.
                          {assignedOf(a).reason ? <> Reason: {assignedOf(a).reason}.</> : null}
                        </p>
                        {a.reassignments.length > 1 && <p className="apx-assigned-more">This session has been moved {a.reassignments.length} times.</p>}
                      </section>
                    )}

                    <section className="apx-sec">
                      <h3>Client</h3>
                      <dl>
                        <div><dt>Name</dt><dd>{p.name}</dd></div>
                        <div><dt>Age</dt><dd>{p.age ? `${p.age} years` : "Not shared"}</dd></div>
                        {p.gender && <div><dt>Gender</dt><dd>{p.gender}</dd></div>}
                        <div><dt>Session for</dt><dd>{p.forOther ? `Someone else${p.relation ? ` (${p.relation})` : ""}` : "Themselves"}</dd></div>
                        {p.forOther && <div><dt>Booked by</dt><dd>{p.bookedBy || "—"}</dd></div>}
                      </dl>
                      <div className="apx-contact">
                        {p.phone && <a href={`tel:${p.phone}`} className="apx-btn soft"><CallRoundedIcon /> {p.phone}</a>}
                        {waLink(p.phone) && <a href={waLink(p.phone)} target="_blank" rel="noopener noreferrer" className="apx-btn soft wa"><WhatsAppIcon /> WhatsApp</a>}
                        {p.email && <a href={`mailto:${p.email}`} className="apx-btn soft"><MailOutlineRoundedIcon /> {p.email}</a>}
                      </div>
                    </section>

                    <section className="apx-sec">
                      <h3>What they shared</h3>
                      <p className="apx-note">{cleanText(a.notes) || "No concern was written at booking."}</p>
                      {file && /^https?:\/\//i.test(file) && (
                        <a href={file} target="_blank" rel="noopener noreferrer" className="apx-btn soft"><AttachFileRoundedIcon /> Attached file</a>
                      )}
                    </section>

                    <section className="apx-sec">
                      <h3>Session</h3>
                      <dl>
                        <div><dt>Service</dt><dd>{a.service || "—"}</dd></div>
                        {cleanText(a.session_type) && <div><dt>Session type</dt><dd>{a.session_type}</dd></div>}
                        <div><dt>Status</dt><dd>{st.label}</dd></div>
                        {started && <div><dt>Started</dt><dd>{fmtTime(started)}</dd></div>}
                        {completed && <div><dt>Ended</dt><dd>{fmtTime(completed)}</dd></div>}
                        <div><dt>Booking ID</dt><dd className="mono">#{String(a._id).slice(-8)}</dd></div>
                        {a.assessments?.length > 0 && <div style={{ gridColumn: "1 / -1" }}><dt>Clinical assessment</dt><dd style={{ whiteSpace: "normal" }}><AssessmentChips b={a} map={amap} /></dd></div>}
                        {a.meet_link && <div style={{ gridColumn: "1 / -1" }}><dt>Google Meet</dt><dd><a href={a.meet_link} target="_blank" rel="noopener noreferrer" className="mono" style={{ color: "#14532d" }}>{a.meet_link.replace("https://", "")}</a></dd></div>}
                        {a.meet_link && a.status === SESSION_STATUS.NEW && <div style={{ gridColumn: "1 / -1" }}><dt>Joined</dt><dd>{a.client_joined_at ? "Client ✓" : "Client —"} · {a.therapist_joined_at ? "You ✓" : "You —"}</dd></div>}
                      </dl>
                    </section>

                    <section className="apx-sec">
                      <h3>Payment</h3>
                      <dl>
                        <div><dt>{a.source === "noida" ? "Client paid" : "Amount"}</dt><dd>{amount != null && amount !== "" ? inr(amount) : "—"}</dd></div>
                        {a.therapist_share != null && a.status !== SESSION_STATUS.CANCELED && !a.noida_legacy && <div><dt>You earn ({a.share_pct || 70}%{a.share_projected ? " today" : ""})</dt><dd style={{ color: "#14532d", fontWeight: 800 }}>{inr(a.therapist_share)}</dd></div>}
                        {a.platform_share != null && a.status !== SESSION_STATUS.CANCELED && !a.noida_legacy && <div><dt>CYT ({100 - (a.share_pct || 70)}%)</dt><dd>{inr(a.platform_share)}</dd></div>}
                        {a.source === "noida" && num(a.noida_fee) > 0 && <div><dt>Session fee</dt><dd>{inr(num(amount) - num(a.noida_fee))}</dd></div>}
                        {a.source === "noida" && num(a.noida_fee) > 0 && <div><dt>Platform fee</dt><dd>{inr(a.noida_fee)}</dd></div>}
                        {a.source === "noida" && num(a.noida_discount) > 0 && <div><dt>Discount</dt><dd>− {inr(a.noida_discount)}</dd></div>}
                        {a.assessments?.length > 0 && (() => { const sp = sessionSplit(a, amount); return <>
                          <div><dt>Session fee</dt><dd>{inr(sp.session)}</dd></div>
                          {sp.lines.map((l) => <div key={l.short}><dt>{l.short} assessment</dt><dd>{inr(l.fee)}</dd></div>)}
                        </>; })()}
                        <div><dt>Status</dt><dd><span className={`apx-pay ${paidOk ? "ok" : "warn"}`}>{payName || "—"}</span></dd></div>
                        {a.transaction?.payment_method && <div><dt>Method</dt><dd>{a.transaction.payment_method}</dd></div>}
                        {paidAt && <div><dt>Paid on</dt><dd>{fmtDay(paidAt)}, {fmtTime(paidAt)}</dd></div>}
                        {a.transaction?.transaction_id && <div><dt>Transaction</dt><dd className="mono">{a.transaction.transaction_id}</dd></div>}
                      </dl>
                      {a.source === "noida" && <p style={{ margin: "10px 0 0", fontSize: 12.5, color: "#5d6d64", lineHeight: 1.5 }}>{a.noida_legacy ? "An earlier CYT Noida session, kept here as a record — it was settled before payouts." : "Booked at the CYT Noida centre — the client paid CYT; your share comes to you as a payout once the session is done. To change the time, ask the Noida desk."}</p>}
                    </section>
                  </>
                ) : (
                  <div className="apx-inv">
                    <div className="apx-inv-top">
                      <div><b>Choose Your Therapist</b><span>Session invoice</span></div>
                      <div className="r"><span>Invoice</span><b className="mono">#{(a.transaction?.transaction_id || String(a._id)).slice(-8)}</b></div>
                    </div>
                    <dl>
                      <div><dt>Billed to</dt><dd>{p.bookedBy || p.name}</dd></div>
                      <div><dt>Date</dt><dd>{d ? `${fmtDay(d)}, ${fmtTime(d)}` : "—"}</dd></div>
                      <div><dt>{a.service || "Session"} · {a.format || "Online"}</dt><dd>{inr(sessionSplit(a, amount).session)}</dd></div>
                      {sessionSplit(a, amount).lines.map((l) => <div key={l.short}><dt>{l.short} clinical assessment</dt><dd>{inr(l.fee)}</dd></div>)}
                    </dl>
                    <div className="apx-inv-total"><span>Total</span><b>{inr(amount)}</b></div>
                    <div className="apx-inv-acts">
                      <button type="button" className="apx-btn primary big" onClick={() => printInvoice(a)}><DownloadRoundedIcon /> Download PDF</button>
                      <button type="button" className="apx-btn soft big" onClick={() => printInvoice(a)}><PrintRoundedIcon /> Print</button>
                    </div>
                  </div>
                )}
              </div>

              {detailTab === "details" && (
                <div className="apx-dr-foot">
                  <SessionButton a={a} big />
                  {a.status === SESSION_STATUS.NEW && a.source !== "noida" && (
                    <button type="button" className="apx-btn soft big" onClick={() => setRescheduling({ id: a._id, name: p.name, date: a.booking_date, meet: !!a.meet_link })}>
                      <EventRepeatRoundedIcon /> Reschedule
                    </button>
                  )}
                  {(a.source !== "noida" || hasNoidaInvoice(a)) && <button type="button" className="apx-btn soft big" onClick={() => setDetailTab("invoice")}><ReceiptLongRoundedIcon /> Invoice</button>}
                </div>
              )}
            </aside>
          </div>,
          document.body
        );
      })()}

      <RescheduleDialog booking={rescheduling} onClose={() => setRescheduling(null)}
        onDone={(when, msg) => {
          toast.success(msg || "Session rescheduled");
          const id = rescheduling?.id;
          setAppointments((prev) => prev.map((x) => (x._id === id ? { ...x, booking_date: when, therapist_joined_at: null, client_joined_at: null } : x)));
          setSelected((s) => (s && s._id === id ? { ...s, booking_date: when } : s));
        }} />
      {receipt && <SessionTicket b={receipt} therapist={therapistInfo} onClose={() => setReceipt(null)} />}
    </div>
  );
};

export default AppointmentsContent;

const APX_CSS = `
.apx { --g: #14532d; --g-dk: #0f3d24; --g-bg: #e7f6ec; --line: #e4ece7; --ink: #0b1712; --mut: #5d6d64; --faint: #8a978f; --gold: #c9962c;
  font-family: Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: var(--ink); max-width: 1240px; margin: 0 auto; padding-bottom: 24px; }
.apx *, .apx *::before, .apx *::after { box-sizing: border-box; }
.apx svg { font-size: 18px; }
.apx .spin { animation: apxSpin 1s linear infinite; } @keyframes apxSpin { to { transform: rotate(360deg); } }

.apx-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
.apx-head h1 { font-size: 24px; font-weight: 800; margin: 0; letter-spacing: -.3px; font-family: inherit; color: var(--ink); }
.apx-head p { font-size: 13.5px; color: var(--mut); margin: 3px 0 0; }
.apx-head-acts { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }

.apx-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 38px; padding: 0 14px; border-radius: 10px; border: 1px solid transparent;
  font-size: 13px; font-weight: 700; cursor: pointer; text-decoration: none !important; white-space: nowrap; font-family: inherit; transition: background .15s, border-color .15s, color .15s; }
.apx-btn.primary { background: linear-gradient(135deg, #14532d, #16a34a); color: #fff !important; box-shadow: 0 6px 14px -8px rgba(22,101,52,.7); }
.apx-btn.primary:hover { filter: brightness(1.06); }
.apx-btn.danger { background: #b91c1c; color: #fff !important; }
.apx-btn.danger:hover { background: #991b1b; }
.apx-btn.soft { background: #fff; color: var(--g) !important; border-color: #cfe3d6; }
.apx-btn.soft:hover { background: var(--g-bg); }
.apx-btn.icon { width: 38px; padding: 0; background: #f1f6f3; color: var(--g) !important; }
.apx-btn.icon:hover { background: var(--g-bg); }
.apx-btn.wa { color: #15803d !important; }
.apx-btn.big { height: 44px; font-size: 14px; flex: 1; }
.apx-btn:disabled { opacity: .6; cursor: default; }

.apx-seg { display: inline-flex; background: #fff; border: 1px solid var(--line); border-radius: 11px; padding: 3px; gap: 2px; }
.apx-seg button { display: inline-flex; align-items: center; gap: 5px; height: 32px; padding: 0 11px; border: 0; border-radius: 8px; background: none; color: var(--mut); font-size: 12.5px; font-weight: 700; cursor: pointer; font-family: inherit; }
.apx-seg button.on { background: var(--g-bg); color: var(--g); }
.apx-seg svg { font-size: 16px; }

.apx-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 14px; }
.apx-stat { text-align: left; display: flex; flex-direction: column; gap: 2px; padding: 13px 15px 11px; border-radius: 16px; border: 1px solid var(--line); border-top: 3px solid; cursor: pointer; font-family: inherit; transition: transform .15s, box-shadow .15s; }
.apx-stat:hover { transform: translateY(-1px); box-shadow: 0 10px 22px -16px rgba(15,23,42,.35); }
.apx-stat span { font-size: 12.5px; font-weight: 700; color: var(--mut); }
.apx-stat b { font-size: 26px; font-weight: 800; line-height: 1.1; letter-spacing: -.3px; }
.apx-stat small { font-size: 11.5px; color: var(--faint); }
.apx-stat.green { background: linear-gradient(165deg, #e6f7ec, #fff 62%); border-color: #cdebd7; border-top-color: #16a34a; } .apx-stat.green b { color: #14532d; }
.apx-stat.teal { background: linear-gradient(165deg, #e2f6f3, #fff 62%); border-color: #c8ebe5; border-top-color: #0d9488; } .apx-stat.teal b { color: #0f766e; }
.apx-stat.gold { background: linear-gradient(165deg, #fbf3e2, #fff 62%); border-color: #eedfbd; border-top-color: #c9962c; } .apx-stat.gold b { color: #92651a; }
.apx-stat.slate { background: linear-gradient(165deg, #f3f1ea, #fff 62%); border-color: #dde4ec; border-top-color: #5d6d64; } .apx-stat.slate b { color: #2e3d35; }
.apx-stat.on { box-shadow: 0 0 0 2px #14532d; }

.apx-bar { position: sticky; top: var(--tn-h, 56px); z-index: 15; display: flex; gap: 10px; align-items: center; margin: 0 -4px 14px; padding: 8px 4px; background: #f1f6f2; }
.apx-filters { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; flex: 1; min-width: 0; }
.apx-filters::-webkit-scrollbar { display: none; }
.apx-filters button { flex: 0 0 auto; display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 13px; border-radius: 999px; border: 1px solid var(--line); background: #fff; color: var(--mut); font-size: 13px; font-weight: 700; cursor: pointer; font-family: inherit; }
.apx-filters button i { font-style: normal; font-size: 11px; font-weight: 800; background: #eef2f0; color: var(--mut); border-radius: 999px; padding: 0 7px; line-height: 18px; }
.apx-filters button.on { background: var(--g-dk); border-color: var(--g-dk); color: #fff; }
.apx-filters button.on i { background: rgba(255,255,255,.2); color: #fff; }
.apx-search { display: flex; align-items: center; gap: 6px; height: 38px; width: 280px; flex-shrink: 0; background: #fff; border: 1px solid var(--line); border-radius: 11px; padding: 0 12px; color: var(--faint); margin: 0; }
.apx-search:focus-within { border-color: #a7d7b8; box-shadow: 0 0 0 3px rgba(22,101,52,.1); }
.apx-search input { border: 0 !important; outline: none; flex: 1; min-width: 0; height: 100%; font-size: 14px; background: transparent; color: var(--ink); font-family: inherit; padding: 0; box-shadow: none !important; }

.apx-group { margin-bottom: 18px; }
.apx-group h2 { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 800; letter-spacing: .4px; text-transform: uppercase; color: var(--g); margin: 0 0 10px; font-family: inherit; }
.apx-group h2 span { font-size: 11px; background: var(--g-bg); color: var(--g); border-radius: 999px; padding: 1px 8px; letter-spacing: 0; }
.apx-group h2.live { color: #b45309; } .apx-group h2.live span { background: #fef3c7; color: #b45309; }
.apx-group.past h2 { color: var(--mut); } .apx-group.past h2 span { background: #eef2f0; color: var(--mut); }
.apx-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
@media (min-width: 1000px) { .apx-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

.apx-card { display: flex; background: #fff; border: 1px solid var(--line); border-radius: 16px; overflow: hidden; cursor: pointer; transition: box-shadow .15s, transform .15s, border-color .15s; min-width: 0; }
.apx-card:hover { box-shadow: 0 14px 30px -20px rgba(15,61,36,.45); border-color: #c6e2cf; transform: translateY(-1px); }
.apx-card:focus-visible { outline: 2px solid var(--g); outline-offset: 2px; }
.apx-time { width: 96px; flex-shrink: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 12px 6px; text-align: center;
  background: linear-gradient(180deg, #14532d, #14532d); color: #fff; }
.apx-time b { font-size: 15px; font-weight: 800; white-space: nowrap; }
.apx-time span { font-size: 11px; opacity: .8; }
.apx-time em { font-style: normal; font-size: 10.5px; font-weight: 800; background: #f5c542; color: #3d2a00; border-radius: 999px; padding: 1px 7px; margin-top: 4px; white-space: nowrap; }
.apx-card.live .apx-time { background: linear-gradient(180deg, #b45309, #d97706); }
.apx-card.done .apx-time { background: linear-gradient(180deg, #4b5a52, #5d6d64); }
.apx-card.cancel .apx-time { background: linear-gradient(180deg, #991b1b, #b91c1c); }
.apx-main { flex: 1; min-width: 0; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
.apx-who { display: flex; align-items: center; gap: 10px; min-width: 0; }
.apx-av { width: 38px; height: 38px; border-radius: 12px; background: var(--g-bg); color: var(--g); display: grid; place-items: center; font-size: 13px; font-weight: 800; flex-shrink: 0; overflow: hidden; }
.apx-av img { width: 100%; height: 100%; object-fit: cover; }
.apx-av.lg { width: 48px; height: 48px; font-size: 16px; border-radius: 14px; }
.apx-who-txt { flex: 1; min-width: 0; }
.apx-who-txt b { display: block; font-size: 15px; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.apx-who-txt span { display: flex; align-items: center; gap: 4px; font-size: 12.5px; color: var(--mut); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.apx-who-txt span svg { font-size: 15px; color: var(--gold); }
.apx-st { flex-shrink: 0; font-size: 11px; font-weight: 800; border-radius: 999px; padding: 3px 10px; white-space: nowrap; }
.apx-st.new { background: #e6f6f2; color: #0f766e; } .apx-st.live { background: #fef3c7; color: #b45309; }
.apx-st.done { background: #e7f6ec; color: #14532d; } .apx-st.cancel { background: #fee2e2; color: #b91c1c; }
.apx-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.apx-chips span { display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; font-weight: 600; color: #2e3d35; background: #f3f6f4; border-radius: 8px; padding: 3px 8px; }
.apx-chips span svg { font-size: 14px; color: var(--g); }
.apx-chips span.by { background: #fbf3e2; color: #92651a; }
.apx-chips span.assigned { background: #e0ab45; color: #3b2606; font-weight: 700; }
.apx-assigned { background: #fff8e8; border: 1px solid #f0d9a4; border-radius: 12px; padding: 12px 14px; }
.apx-assigned p { margin: 0; font-size: 13.5px; line-height: 1.55; color: #4b3a12; }
.apx-assigned .apx-assigned-more { margin-top: 6px; font-size: 12px; color: #8a6a2a; }
.apx-assess { margin: 2px 0 6px; }
.apx-concern { display: flex; gap: 6px; margin: 0; font-size: 13px; color: #4b5a52; line-height: 1.45; background: #f8faf9; border-left: 3px solid #a7d7b8; border-radius: 0 8px 8px 0; padding: 6px 10px;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.apx-concern svg { font-size: 15px; color: var(--g); vertical-align: -3px; margin-right: 2px; }
.apx-acts { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 2px; }
.apx-acts .apx-btn.primary, .apx-acts .apx-btn.danger { flex: 1; min-width: 130px; }

.apx-empty { text-align: center; background: #fff; border: 1px dashed #cfe3d6; border-radius: 16px; padding: 36px 16px; color: var(--mut); }
.apx-empty b { display: block; font-size: 16px; color: var(--ink); margin-bottom: 4px; }
.apx-empty p { margin: 0 0 12px; font-size: 13.5px; }

.apx-table-wrap { background: #fff; border: 1px solid var(--line); border-radius: 16px; overflow-x: auto; }
.apx-table { width: 100%; border-collapse: collapse; min-width: 880px; font-size: 13px; }
.apx-table th { text-align: left; font-size: 11px; font-weight: 800; letter-spacing: .5px; text-transform: uppercase; color: #fff; background: var(--g-dk); padding: 11px 14px; white-space: nowrap; }
.apx-table td { padding: 11px 14px; border-top: 1px solid #eef2f0; vertical-align: middle; color: #2e3d35; }
.apx-table tr:hover td { background: #f6faf7; cursor: pointer; }
.apx-table td b { display: block; color: var(--ink); font-weight: 700; }
.apx-table td .sub, .apx-table td.when span { display: block; font-size: 11.5px; color: var(--faint); }
.apx-table td.concern { max-width: 260px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.apx-table td.acts .apx-btn { height: 32px; font-size: 12px; }

.apx-overlay { position: fixed; inset: 0; z-index: 1299; background: rgba(15,32,25,.45); animation: apxFade .18s ease; }
@keyframes apxFade { from { opacity: 0; } to { opacity: 1; } }
.apx-drawer { position: fixed; top: 0; right: 0; bottom: 0; width: min(520px, 100vw); z-index: 1300; background: #f6f9f7; display: flex; flex-direction: column;
  box-shadow: -24px 0 60px -24px rgba(4,30,16,.45); animation: apxSlide .26s cubic-bezier(.2,.9,.3,1); font-family: Inter, system-ui, sans-serif; }
@keyframes apxSlide { from { transform: translateX(100%); } to { transform: none; } }
.apx-dr-head { display: flex; align-items: center; gap: 12px; padding: 16px 18px; background: linear-gradient(90deg, #0b3320, #14532d); color: #fff; }
.apx-dr-head .apx-av { background: rgba(255,255,255,.16); color: #fff; }
.apx-dr-who { flex: 1; min-width: 0; }
.apx-dr-who b { display: block; font-size: 17px; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.apx-dr-who span { display: block; font-size: 12.5px; color: #bbf7d0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.apx-x { width: 36px; height: 36px; border-radius: 10px; border: 1px solid rgba(255,255,255,.25); background: rgba(255,255,255,.12); color: #fff; display: grid; place-items: center; cursor: pointer; flex-shrink: 0; }
.apx-dr-tabs { display: flex; gap: 4px; padding: 8px 14px 0; background: #fff; border-bottom: 1px solid var(--line); }
.apx-dr-tabs button { height: 40px; padding: 0 14px; border: 0; background: none; font-size: 13.5px; font-weight: 700; color: var(--mut); border-bottom: 2.5px solid transparent; cursor: pointer; font-family: inherit; }
.apx-dr-tabs button.on { color: var(--g); border-bottom-color: var(--gold); }
.apx-dr-body { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 12px; overscroll-behavior: contain; }
.apx-when { display: grid; grid-template-columns: 1.6fr 1fr 1fr; gap: 8px; }
.apx-when > div { background: #fff; border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; min-width: 0; }
.apx-when span { display: block; font-size: 11px; font-weight: 700; color: var(--faint); text-transform: uppercase; letter-spacing: .4px; }
.apx-when b { display: block; font-size: 13.5px; font-weight: 800; margin-top: 2px; }
.apx-sec { background: #fff; border: 1px solid var(--line); border-radius: 14px; padding: 12px 14px; }
.apx-sec h3 { font-size: 12px; font-weight: 800; letter-spacing: .5px; text-transform: uppercase; color: var(--g); margin: 0 0 8px; font-family: inherit; }
.apx-sec dl { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 14px; margin: 0; }
.apx-sec dt { font-size: 11.5px; font-weight: 600; color: var(--faint); }
.apx-sec dd { margin: 1px 0 0; font-size: 14px; font-weight: 700; color: var(--ink); word-break: break-word; }
.apx-sec .mono, .apx .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12.5px; }
.apx-contact { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.apx-contact .apx-btn { height: 36px; font-size: 12.5px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
.apx-note { margin: 0 0 8px; font-size: 14px; line-height: 1.6; color: #2e3d35; white-space: pre-wrap; background: #f8faf9; border-left: 3px solid #a7d7b8; border-radius: 0 10px 10px 0; padding: 10px 12px; }
.apx-pay { font-size: 12px; font-weight: 800; border-radius: 999px; padding: 2px 10px; }
.apx-pay.ok { background: #e7f6ec; color: #14532d; } .apx-pay.warn { background: #fef3c7; color: #b45309; }
.apx-dr-foot { display: flex; gap: 8px; padding: 12px 14px calc(12px + env(safe-area-inset-bottom, 0px)); background: #fff; border-top: 1px solid var(--line); }
.apx-inv { background: #fff; border: 1px solid var(--line); border-radius: 14px; padding: 16px; }
.apx-inv-top { display: flex; justify-content: space-between; gap: 10px; padding-bottom: 12px; border-bottom: 1px dashed #d6e0da; margin-bottom: 12px; }
.apx-inv-top b { display: block; font-size: 15px; color: var(--g-dk); } .apx-inv-top span { display: block; font-size: 11.5px; color: var(--faint); }
.apx-inv-top .r { text-align: right; }
.apx-inv dl { margin: 0; display: grid; gap: 8px; }
.apx-inv dl > div { display: flex; justify-content: space-between; gap: 10px; font-size: 13.5px; }
.apx-inv dt { color: var(--mut); } .apx-inv dd { margin: 0; font-weight: 700; }
.apx-inv-total { display: flex; justify-content: space-between; margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--line); font-size: 16px; font-weight: 800; }
.apx-inv-total b { color: var(--g); }
.apx-inv-acts { display: flex; gap: 8px; margin-top: 16px; }

.apx-ring { position: fixed; top: calc(var(--tn-h, 56px) + 10px); left: 50%; transform: translateX(-50%); z-index: 1400; width: min(520px, calc(100vw - 24px));
  display: flex; align-items: center; gap: 12px; background: #0f3d24; color: #fff; border: 1px solid var(--gold); border-radius: 14px; padding: 12px 12px 12px 14px;
  box-shadow: 0 16px 40px -14px rgba(4,30,16,.6); animation: apxDrop .35s cubic-bezier(.34,1.56,.64,1); font-family: Inter, system-ui, sans-serif; }
@keyframes apxDrop { from { transform: translate(-50%, -30px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
.apx-ring > svg { font-size: 26px; color: #f5c542; flex-shrink: 0; }
.apx-ring div { flex: 1; min-width: 0; } .apx-ring b { display: block; font-size: 14.5px; } .apx-ring span { display: block; font-size: 12px; opacity: .75; }
.apx-ring button { height: 34px; padding: 0 14px; border-radius: 9px; border: 0; background: #f5c542; color: #3d2a00; font-weight: 800; font-size: 13px; cursor: pointer; font-family: inherit; }
.apx-ring button.x { width: 34px; padding: 0; background: rgba(255,255,255,.12); color: #fff; display: grid; place-items: center; }

.apx-chips .apx-st-inline { display: none; }
.apx-missed { display: inline-flex; align-items: center; height: 32px; padding: 0 10px; border-radius: 9px; background: #f3f1ea; color: #5d6d64; font-size: 12px; font-weight: 700; }
@media (max-width: 767px) {
  .hide-sm { display: none !important; }
  .apx-head h1 { font-size: 20px; }
  .apx-head p { font-size: 12.5px; }
  .apx-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .apx-stat { padding: 11px 12px 9px; } .apx-stat b { font-size: 22px; }
  .apx-bar { flex-direction: column; align-items: stretch; margin: 0 -16px 12px; padding: 8px 16px; }
  .apx-search { width: 100%; }
  .apx-search input { font-size: 16px; }
  .apx-time { width: 76px; } .apx-time b { font-size: 13.5px; }
  .apx-main { padding: 10px 12px; }
  .apx-acts .apx-btn.soft { flex: 1; }
  .apx-sec dl { grid-template-columns: 1fr 1fr; }
  .apx-when { grid-template-columns: 1fr 1fr; } .apx-when > div:first-child { grid-column: 1 / -1; }
  .apx-ring { top: calc(var(--tn-h, 56px) + 6px); }
}
@media (prefers-reduced-motion: reduce) { .apx-drawer, .apx-overlay, .apx-ring, .apx .spin { animation: none; } }

/* -- lighter, compact cards: colour only as an accent -- */
.apx-card { border-radius: 14px; border-left: 3px solid #0f766e; box-shadow: 0 1px 2px rgba(15,23,42,.04); }
.apx-card.live { border-left-color: #d97706; } .apx-card.done { border-left-color: #8a978f; } .apx-card.cancel { border-left-color: #dc2626; }
.apx-card:hover { box-shadow: 0 10px 24px -18px rgba(15,23,42,.35); border-color: #d6e3da; }
.apx-time, .apx-card.live .apx-time, .apx-card.done .apx-time, .apx-card.cancel .apx-time {
  width: 78px; background: #f6f8f7; color: #0b1712; border-right: 1px solid #edf1ee; padding: 10px 4px; }
.apx-time b { font-size: 13.5px; }
.apx-time span { font-size: 11px; color: #5d6d64; opacity: 1; }
.apx-time em { background: #fef3c7; color: #92400e; font-size: 10px; }
.apx-main { padding: 10px 12px; gap: 6px; }
.apx-av { width: 32px; height: 32px; border-radius: 10px; font-size: 11.5px; background: #f1f5f3; color: #2e3d35; }
.apx-who-txt b { font-size: 14px; }
.apx-who-txt span { font-size: 12px; }
.apx-st { font-size: 10.5px; padding: 2px 8px; }
.apx-chips span { font-size: 11px; padding: 2px 7px; background: #f4f6f5; }
.apx-chips span svg { font-size: 13px; color: #5d6d64; }
.apx-concern { font-size: 12.5px; background: none; border-left: 2px solid #e8e5dc; padding: 2px 0 2px 8px; color: #4b5a52; }
.apx-concern svg { color: #8a978f; }
.apx-acts .apx-btn { height: 32px; font-size: 12.5px; border-radius: 9px; }
.apx-acts .apx-btn.icon { width: 32px; background: #f6f8f7; color: #4b5a52 !important; }
.apx-acts .apx-btn.icon.wa { color: #16a34a !important; }
.apx-acts .apx-btn.primary { background: #14532d; box-shadow: none; }
.apx-acts .apx-btn.primary, .apx-acts .apx-btn.danger { min-width: 120px; }
.apx-acts .apx-btn.soft { border-color: #e8e5dc; color: #2e3d35 !important; }
.apx-group h2 { font-size: 12px; color: #2e3d35; }
.apx-group h2 span { background: #eef2f0; color: #4b5a52; }
@media (max-width: 767px) {
  .apx-time { width: 68px; }
  /* the session button (Join / Start / End / "Join at …") gets its own full-width line,
     WhatsApp · Call · Details share the next one — a single line used to cut "Details" off */
  .apx-acts { flex-wrap: wrap; }
  .apx-acts .apx-lg { display: none; }
  .apx-acts .apx-btn.primary, .apx-acts .apx-btn.danger { flex: 1; min-width: 0; }
  .apx-acts .apx-btn.soft { flex: 1 1 auto; padding: 0 12px; white-space: nowrap; }
  .apx-acts .apx-btn.icon { flex: 0 0 32px; }
  .apx-acts > :first-child:not(.icon) { flex: 1 1 100%; justify-content: center; } /* after .soft so it wins */
}

/* ═══ Apple / iPad look (2026-11-17): same feel as the dashboard and the app-icon menu ═══ */
.apx { --ap-ink: #1c1c1e; --ap-2: #6e6e73; --ap-3: #8e8e93; --ap-line: rgba(60,60,67,.12); --ap-green: #1e8a4f; --ap-fill: #f2f4f3; color: var(--ap-ink); }
.apx .apx-head { align-items: center; margin-bottom: 18px; }
.apx .apx-head h1 { font-size: clamp(26px, 2.6vw, 32px); font-weight: 800; letter-spacing: -.03em; color: var(--ap-ink); }
.apx .apx-head p { font-size: 14.5px; color: var(--ap-2); margin-top: 4px; }

/* buttons: rounded, tinted */
.apx .apx-btn { border-radius: 12px; border: 0; font-weight: 600; }
.apx .apx-btn.primary { background: var(--ap-green); box-shadow: 0 8px 16px -10px rgba(30,138,79,.8); }
.apx .apx-btn.primary:hover { background: #17713f; filter: none; }
.apx .apx-btn.danger { background: #ff3b30; } .apx .apx-btn.danger:hover { background: #e0352b; }
.apx .apx-btn.soft { background: #e3f4e9; color: #14532d !important; border: 0; }
.apx .apx-btn.soft:hover { background: #d2ecdb; }
.apx .apx-btn.icon { border-radius: 50%; background: var(--ap-fill); color: var(--ap-ink) !important; }
.apx .apx-btn.icon:hover { background: #e3f4e9; }
.apx .apx-btn.icon.wa { color: #16a34a !important; }
.apx .apx-seg { background: #e9ebea; border: 0; border-radius: 999px; padding: 3px; }
.apx .apx-seg button { border-radius: 999px; color: var(--ap-2); font-weight: 600; }
.apx .apx-seg button.on { background: #fff; color: var(--ap-ink); box-shadow: 0 1px 3px rgba(0,0,0,.12); }

/* the four numbers: white cards with an app tile, like the dashboard */
.apx .apx-stats { gap: 12px; margin-bottom: 18px; }
.apx .apx-stat { position: relative; display: grid; grid-template-columns: auto 1fr; grid-template-areas: "ic label" "num num" "sub sub"; align-items: center; column-gap: 10px; row-gap: 4px;
  padding: 16px 18px 14px; border: 0 !important; border-radius: 20px; background: #fff !important; box-shadow: 0 1px 2px rgba(0,0,0,.04), 0 10px 26px -18px rgba(15,23,42,.28); }
.apx .apx-stat:hover { transform: translateY(-1px); box-shadow: 0 1px 2px rgba(0,0,0,.04), 0 16px 30px -18px rgba(15,23,42,.35); }
.apx .apx-stat-ic { grid-area: ic; width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; color: #fff; font-style: normal;
  background: linear-gradient(160deg, var(--k1), var(--k2)); box-shadow: 0 6px 12px -7px var(--k2), inset 0 1px 0 rgba(255,255,255,.35); }
.apx .apx-stat-ic svg { font-size: 19px; color: #fff; }
.apx .apx-stat span { grid-area: label; font-size: 14px; font-weight: 600; color: var(--ap-ink); }
.apx .apx-stat b { grid-area: num; font-size: clamp(26px, 2.4vw, 32px); font-weight: 800; letter-spacing: -.03em; color: var(--ap-ink) !important; margin-top: 6px; }
.apx .apx-stat small { grid-area: sub; font-size: 12.5px; color: var(--ap-3); }
.apx .apx-stat.green { --k1: #5fc9b5; --k2: #0f766e; }
.apx .apx-stat.teal { --k1: #ffc65a; --k2: #f07b12; }
.apx .apx-stat.gold { --k1: #4fd38b; --k2: #12804a; }
.apx .apx-stat.slate { --k1: #5fc9b5; --k2: #0f766e; }
.apx .apx-stat.on { box-shadow: 0 0 0 2px var(--ap-green), 0 10px 26px -18px rgba(15,23,42,.28); }

/* filter pills + search, on the page colour */
.apx .apx-bar { background: #f2f4f3; margin-bottom: 16px; }
.apx .apx-filters button { border: 0; background: #fff; color: var(--ap-ink); font-weight: 600; box-shadow: 0 1px 2px rgba(0,0,0,.06); }
.apx .apx-filters button:hover { background: #e9f5ee; }
.apx .apx-filters button i { background: var(--ap-fill); color: var(--ap-2); font-weight: 700; }
.apx .apx-filters button.on { background: var(--ap-ink); color: #fff; }
.apx .apx-filters button.on i { background: rgba(255,255,255,.2); color: #fff; }
.apx .apx-search { border: 0; border-radius: 999px; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.06); color: var(--ap-3); }
.apx .apx-search:focus-within { box-shadow: 0 0 0 3px rgba(30,138,79,.18); }

/* section titles like iOS: "Upcoming 2" */
.apx .apx-group { margin-bottom: 22px; }
.apx .apx-group h2 { font-size: 20px; font-weight: 800; letter-spacing: -.02em; text-transform: none; color: var(--ap-ink); margin: 0 4px 12px; }
.apx .apx-group h2 span { font-size: 13px; font-weight: 700; background: #e3e6e4; color: var(--ap-2); padding: 1px 9px; }
.apx .apx-group h2.live { color: #c2570c; } .apx .apx-group h2.live span { background: #ffedd5; color: #c2570c; }
.apx .apx-group.past h2 { color: var(--ap-2); }

/* session cards: white and round; the time sits in its own little tile, like a calendar entry */
.apx .apx-card { border: 0; border-radius: 20px; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.04), 0 10px 26px -18px rgba(15,23,42,.28); padding: 10px; gap: 4px; }
.apx .apx-card:hover { transform: translateY(-1px); box-shadow: 0 1px 2px rgba(0,0,0,.04), 0 18px 34px -20px rgba(15,23,42,.38); }
.apx .apx-time, .apx .apx-card.live .apx-time, .apx .apx-card.done .apx-time, .apx .apx-card.cancel .apx-time {
  width: 84px; border: 0; border-radius: 14px; background: #e6f6f2; color: var(--ap-ink); padding: 10px 4px; }
.apx .apx-card.live .apx-time { background: #fff4e5; }
.apx .apx-card.done .apx-time { background: var(--ap-fill); }
.apx .apx-card.cancel .apx-time { background: #fff0ef; }
.apx .apx-time b { font-size: 15px; font-weight: 700; letter-spacing: -.01em; }
.apx .apx-time span { font-size: 11.5px; color: var(--ap-2); }
.apx .apx-time em { background: #fff; color: #c2570c; font-weight: 700; }
.apx .apx-main { padding: 6px 8px 4px 10px; gap: 8px; }
.apx .apx-av { width: 38px; height: 38px; border-radius: 50%; background: linear-gradient(160deg, #55d273, #1c9c43); color: #fff; font-size: 12.5px; font-weight: 700; }
.apx .apx-card.done .apx-av, .apx .apx-card.cancel .apx-av { background: linear-gradient(160deg, #b98cff, #7d4ed8); }
.apx .apx-who-txt b { font-size: 15.5px; font-weight: 700; letter-spacing: -.01em; }
.apx .apx-who-txt span { font-size: 12.5px; color: var(--ap-3); }
.apx .apx-st { font-size: 11.5px; font-weight: 700; padding: 3px 10px; }
.apx .apx-st.new { background: #e6f6f2; color: #0f766e; } .apx .apx-st.live { background: #ffedd5; color: #c2570c; }
.apx .apx-st.done { background: #e3f4e9; color: #15803d; } .apx .apx-st.cancel { background: #ffe4e2; color: #d92d20; }
.apx .apx-chips span { border-radius: 999px; background: var(--ap-fill); color: var(--ap-ink); font-weight: 600; padding: 3px 10px; }
.apx .apx-chips span svg { color: #12857a; }
.apx .apx-concern { border-left: 0; padding: 0; color: var(--ap-2); font-size: 13px; }
.apx .apx-concern svg { color: #12857a; }
.apx .apx-acts .apx-btn { height: 36px; border-radius: 12px; }
.apx .apx-acts .apx-btn.icon { width: 36px; border-radius: 50%; }
.apx .apx-acts .apx-btn.soft { color: #14532d !important; }
.apx .apx-missed { border-radius: 12px; background: var(--ap-fill); color: var(--ap-2); font-weight: 600; }

/* list view: a clean white table, no dark header */
.apx .apx-table-wrap { border: 0; border-radius: 20px; box-shadow: 0 1px 2px rgba(0,0,0,.04), 0 10px 26px -18px rgba(15,23,42,.28); }
.apx .apx-table th { background: #fff; color: var(--ap-3); font-size: 12px; font-weight: 600; letter-spacing: 0; text-transform: none; border-bottom: 1px solid var(--ap-line); padding: 14px; }
.apx .apx-table td { border-top: 0; box-shadow: inset 0 1px 0 var(--ap-line); }
.apx .apx-table tr:first-child td { box-shadow: none; }
.apx .apx-table tr:hover td { background: #f6faf7; }

.apx .apx-empty { border: 0; border-radius: 20px; box-shadow: 0 1px 2px rgba(0,0,0,.04), 0 10px 26px -18px rgba(15,23,42,.28); }

/* details drawer: an iPad sheet — light header, inset grouped sections */
.apx .apx-drawer { background: #f2f4f3; }
.apx .apx-dr-head { background: #fff; color: var(--ap-ink); border-bottom: 1px solid var(--ap-line); }
.apx .apx-dr-head .apx-av { background: linear-gradient(160deg, #55d273, #1c9c43); color: #fff; border-radius: 50%; }
.apx .apx-dr-who b { font-size: 19px; font-weight: 700; letter-spacing: -.02em; }
.apx .apx-dr-who span { color: var(--ap-2); }
.apx .apx-x { border: 0; border-radius: 50%; background: var(--ap-fill); color: var(--ap-ink); }
.apx .apx-dr-tabs { background: #fff; border-bottom: 1px solid var(--ap-line); }
.apx .apx-dr-tabs button { font-weight: 600; color: var(--ap-2); }
.apx .apx-dr-tabs button.on { color: var(--ap-ink); border-bottom-color: var(--ap-green); }
.apx .apx-when > div, .apx .apx-sec, .apx .apx-inv { border: 0; border-radius: 16px; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.04); }
.apx .apx-when span { font-size: 12px; font-weight: 500; letter-spacing: 0; text-transform: none; color: var(--ap-3); }
.apx .apx-sec h3 { font-size: 13px; font-weight: 600; letter-spacing: 0; text-transform: none; color: var(--ap-3); }
.apx .apx-sec dt { font-weight: 500; color: var(--ap-3); }
.apx .apx-sec dd { font-weight: 600; }
.apx .apx-note { border-left: 0; border-radius: 12px; background: var(--ap-fill); }
.apx .apx-dr-foot { border-top: 1px solid var(--ap-line); }
.apx .apx-ring { border-radius: 18px; border: 0; background: #1c1c1e; }

@media (max-width: 767px) {
  .apx .apx-head h1 { display: none; }
  .apx .apx-stat { padding: 12px 14px 11px; border-radius: 18px; }
  .apx .apx-stat-ic { width: 30px; height: 30px; border-radius: 9px; } .apx .apx-stat-ic svg { font-size: 17px; }
  .apx .apx-stat b { font-size: 24px; margin-top: 2px; }
  .apx .apx-time, .apx .apx-card.live .apx-time, .apx .apx-card.done .apx-time, .apx .apx-card.cancel .apx-time { width: 70px; }
  .apx .apx-card { padding: 8px; }
  .apx .apx-bar { margin: 0 -16px 14px; padding: 8px 16px; }
}

/* sessions whose time has passed but were never started (2026-11-20): "To complete" + Mark completed */
.apx-st.due { background: #fff1e0 !important; color: #b45309 !important; }
.apx-card.due { border-color: #fbd9a8; }
.apx-btn.done { background: #e3f4e9; color: #14532d; border: 1px solid #b9e2c8; }
.apx-btn.done:hover { background: #d2ecdb; }

/* ── phones (2026-12-02): cards lose the tall time column — an iPhone-Calendar date tile sits by the name and the
   time goes on one line under it; Details opens as a sheet from the bottom that fits the screen ── */
.apx-cal, .apx-when-line { display: none; }
@media (max-width: 640px) {
  .apx .apx-card .apx-time { display: none; }
  .apx .apx-card { padding: 12px; }
  .apx .apx-who { gap: 10px; align-items: center; }
  .apx .apx-who .apx-av { display: none; }
  .apx-cal { display: block; flex: none; width: 48px; overflow: hidden; border-radius: 12px; background: #fff; text-align: center;
    box-shadow: 0 0 0 1px #e8e5dc, 0 4px 10px -6px rgba(0,0,0,.28); }
  .apx-cal i { display: block; padding: 3px 0 2px; font-style: normal; font-size: 10px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: #fff; background: #ff3b30; }
  .apx-cal.done i { background: #8e8e93; } .apx-cal.cancel i { background: #c7c7cc; } .apx-cal.live i { background: #ff9500; }
  .apx-cal b { display: block; padding: 2px 0 4px; font-size: 20px; font-weight: 700; color: #1c1c1e; line-height: 1.15; }
  .apx-when-line { display: flex !important; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 13px !important; font-weight: 600; color: #1c1c1e !important; }
  .apx-when-line em { font-style: normal; font-size: 11px; font-weight: 700; padding: 1px 8px; border-radius: 999px; background: #fff4e5; color: #c2570c; }
  .apx .apx-who-txt > span:not(.apx-when-line) { font-size: 12px; }
  .apx .apx-acts { display: flex; flex-wrap: nowrap; gap: 8px; }
  .apx .apx-acts > * { min-width: 0; }
  .apx .apx-acts > :first-child { flex: 1 1 auto; }

  /* Details: a bottom sheet, full width, rounded top, at most 92% of the screen */
  .apx .apx-drawer { top: auto; left: 0; right: 0; width: 100%; max-height: 92vh; max-height: 92dvh; border-radius: 22px 22px 0 0;
    box-shadow: 0 -18px 50px -20px rgba(4,30,16,.5); animation: apxUp .28s cubic-bezier(.2,.9,.3,1); }
  .apx .apx-drawer::before { content: ""; display: block; width: 40px; height: 5px; border-radius: 3px; background: #d1d1d6; margin: 8px auto 0; flex: none; }
  .apx .apx-dr-body { overflow-x: hidden; }
  .apx .apx-dr-foot { display: flex; gap: 8px; padding: 10px 12px calc(10px + env(safe-area-inset-bottom, 0px)); }
  .apx .apx-dr-foot > :first-child { flex-grow: 1.45 !important; }
  .apx .apx-dr-foot > * { flex: 1 1 0; min-width: 0; justify-content: center; padding-left: 8px !important; padding-right: 8px !important; font-size: 13px !important; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
}
@keyframes apxUp { from { transform: translateY(100%); } to { transform: none; } }
@media (prefers-reduced-motion: reduce) { .apx .apx-drawer { animation: none !important; } }

/* Details: a centred card on every screen — phone, iPad and desktop — never full screen, never a side panel (2026-12-02) */
.apx.apx-pop { position: static; padding: 0; margin: 0; max-width: none; background: none; }
.apx.apx-pop .apx-overlay { z-index: 1399; background: rgba(11,23,18,.5); -webkit-backdrop-filter: blur(3px); backdrop-filter: blur(3px); }
.apx.apx-pop .apx-drawer { top: 50%; left: 50%; right: auto; bottom: auto; width: min(560px, calc(100vw - 32px)); max-height: min(86vh, 780px); max-height: min(86dvh, 780px);
  transform: translate(-50%, -50%); border-radius: 24px; overflow: hidden; z-index: 1400; box-shadow: 0 30px 80px -30px rgba(4,30,16,.6); animation: apxPop .22s cubic-bezier(.2,.9,.3,1); }
.apx.apx-pop .apx-drawer::before { display: none; }
.apx.apx-pop .apx-dr-body { overflow-y: auto; overflow-x: hidden; min-height: 0; }
@keyframes apxPop { from { opacity: 0; transform: translate(-50%, -48%) scale(.97); } to { opacity: 1; transform: translate(-50%, -50%); } }
@media (max-width: 640px) {
  .apx.apx-pop .apx-drawer { width: calc(100vw - 24px); max-height: 84vh; max-height: 84dvh; border-radius: 22px; }
}
@media (prefers-reduced-motion: reduce) { .apx.apx-pop .apx-drawer { animation: none; } }
`;
