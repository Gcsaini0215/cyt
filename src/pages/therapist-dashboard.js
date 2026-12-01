import CurrencyRupeeRoundedIcon from "@mui/icons-material/CurrencyRupeeRounded";
import PersonAddAlt1RoundedIcon from "@mui/icons-material/PersonAddAlt1Rounded";
import React from "react";
import Link from "next/link";
import MainLayout from "../components/therapists/main-layout";
import {
  GetMyWorkshopBooking,
  GetDashboardDataUrl,
  getAccountDetailsUrl,
  defaultProfile,
  imagePath,
  GetMyReviewsUrl,
  SetDashboardSinceUrl,
} from "../utils/url";
import { fetchById, postData } from "../utils/actions";
import useTherapistStore from "../store/therapistStore";
import { useTimingsTodo } from "../components/therapists/dashboard/AvailabilityNudge";
import { useAddonStep } from "../components/therapists/nav-extras";
import PerformanceChart from "../components/therapists/dashboard/PerformanceChart";
import ProfileInsights, { ProfileViewsSpot } from "../components/therapists/dashboard/profile-insights";
import { GrowthStyles, GrowthGoal, GrowthBadge, GrowthDemand } from "../components/therapists/dashboard/grow-practice";
import { TodayBar, KpiCard, KpiHead, NextSessionSlider, TodoCard, OV_CSS } from "../components/therapists/dashboard/overview-parts";
import { TeamBanner, useActionTodos } from "../components/therapists/team-inbox";
import { fetchBookingsShared } from "../utils/bookings-shared";
import { joinSession } from "../utils/join-session";
import { googleStatusUrl } from "../utils/url";
import { toast } from "react-toastify";
import RescheduleDialog from "../components/therapists/reschedule-dialog";
import { Box, Typography, Avatar, Skeleton, CircularProgress } from "@mui/material";

import AccountBalanceWalletRoundedIcon from "@mui/icons-material/AccountBalanceWalletRounded";
import TrendingUpRoundedIcon from "@mui/icons-material/TrendingUpRounded";
import TrendingDownRoundedIcon from "@mui/icons-material/TrendingDownRounded";
import EventRepeatRoundedIcon from "@mui/icons-material/EventRepeatRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import TaskAltRoundedIcon from "@mui/icons-material/TaskAltRounded";
import InsightsRoundedIcon from "@mui/icons-material/InsightsRounded";
import EventAvailableRoundedIcon from "@mui/icons-material/EventAvailableRounded";
import WorkspacePremiumRoundedIcon from "@mui/icons-material/WorkspacePremiumRounded";
import StarRateRoundedIcon from "@mui/icons-material/StarRateRounded";
import RateReviewRoundedIcon from "@mui/icons-material/RateReviewRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import VideocamRoundedIcon from "@mui/icons-material/VideocamRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import RadioButtonUncheckedRoundedIcon from "@mui/icons-material/RadioButtonUncheckedRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import { usePager, Pager } from "../components/therapists/pager";
import { usePopupTurn } from "../utils/popup-queue";
import { earningOf } from "../utils/earning";
import InstallAppPopup from "../components/global/install-app-popup";
import ReflectPrompt from "../components/therapists/reflection/reflect-prompt";
import SupervisionCard from "../components/therapists/dashboard/supervision-card";
import { ReflectionCard } from "../components/therapists/reflection/reflection-journal";
import { MessagesWidget } from "../components/chat/chat-app";

/* ══════════════════════════════════════════════════════════════════
   DESIGN TOKENS — one green system, tweak here to restyle everything
════════════════════════════════════════════════════════════════════ */
// client photo: a full URL as is, an uploaded file name under /uploads/images, else none
// (initials show instead — a bare file name or "null" used to break the image)
const clientPhoto = (c) => {
  const p = String(c?.photo || c?.profile || "").trim();
  if (!p || /^(null|undefined)$/i.test(p)) return "";
  return /^(https?:|data:)/.test(p) ? p : `${imagePath}/${p}`;
};

const DASH_CSS = `
/* ═══ iPhone-widget look for the whole home (same feel as the app-icon bottom bar) ═══ */
.ov-dc { background: #fff; border-radius: 22px; box-shadow: 0 1px 2px rgba(0,0,0,.04), 0 10px 26px -18px rgba(15,23,42,.28); overflow: hidden; display: flex; flex-direction: column; min-width: 0; }
.ov-dc-h { display: flex; align-items: center; gap: 10px; padding: 14px 16px 10px; }
.ov-dc-ic { flex: none; width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; color: #fff; background: linear-gradient(160deg, var(--t1), var(--t2)); box-shadow: 0 6px 12px -6px var(--t2), inset 0 1px 0 rgba(255,255,255,.35); }
.ov-dc-ic svg { font-size: 19px; }
.ov-dc-t { flex: 1; min-width: 0; }
.ov-dc-t h3 { margin: 0; font-size: 16px; font-weight: 800; letter-spacing: -.01em; color: #1c1c1e; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ov-dc-t small { display: block; font-size: 12px; color: #8e8e93; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ov-dc-b { flex: 1; padding: 4px 16px 16px; min-width: 0; }
.ov-dc-b.flush { padding: 0 0 6px; }
.ov :is(.ov-card, .ov-kpi, .gp-card, .pi, .pvs) { border: 0 !important; border-radius: 22px !important; box-shadow: 0 1px 2px rgba(0,0,0,.04), 0 10px 26px -18px rgba(15,23,42,.28) !important; }
.ov .ov-sec-h, .ov .gp-title { font-size: 20px; letter-spacing: -.02em; color: #1c1c1e; margin: 14px 2px 10px; }
.ov :is(.ov-top, .ov-motivate, .ov-main-grid, .ov-insight-grid) { gap: 12px; margin-bottom: 12px; }
.ov-main-grid > div { gap: 12px !important; }
@media (max-width: 767px) {
  .ov :is(.ov-top, .ov-motivate, .ov-main-grid, .ov-insight-grid) { gap: 10px; margin-bottom: 10px; }
  .ov-main-grid > div { gap: 10px !important; }
  .ov-dc, .ov :is(.ov-card, .ov-kpi, .gp-card, .pi, .pvs) { border-radius: 20px !important; }
  .ov-dc-h { padding: 12px 14px 8px; }
  .ov-dc-b { padding: 2px 14px 14px; }
  .ov-dc-ic { width: 30px; height: 30px; border-radius: 9px; } .ov-dc-ic svg { font-size: 17px; }
  .ov-dc-t h3 { font-size: 15px; }
}

/* one column system for the whole page: a wide left area + a right column of 360px (300px on small laptops),
   the same as the Next session / To-do row above — so every right-hand card lines up */
.ov-motivate, .ov-main-grid, .ov-insight-grid { display: grid; gap: 14px; align-items: stretch; margin-bottom: 14px; }
.ov-motivate { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 360px; }
.ov-main-grid, .ov-insight-grid { grid-template-columns: minmax(0, 1fr) 360px; }
.ov-insight-grid:not(:has(> :nth-child(2))) { grid-template-columns: minmax(0, 1fr); }
.ov-motivate > *, .ov-main-grid > *, .ov-insight-grid > * { min-width: 0; }
/* equal heights: each column's last card takes up the spare space, so no gaps under short columns */
.ov-main-grid > div { display: flex; flex-direction: column; gap: 14px; }
.ov-main-grid > div > :last-child { flex: 1 1 auto; }
.ov-insight-grid > * { height: 100%; box-sizing: border-box; }
.ov-insight-grid .gp-dm { display: flex; flex-direction: column; }
.ov-insight-grid .gp-dm .gp-gap { margin-top: auto; }
.ov-insight-grid .gp-dm .gp-heat { margin-bottom: 4px; }
.ov .pi { margin-bottom: 14px; }
.ov-sec-h { margin: 12px 0 10px; font-size: 17px; font-weight: 800; color: #13261c; }
.ov-motivate .gp-card { display: flex; flex-direction: column; }
.ov-motivate .gp-goal-body, .ov-motivate .gp-goal-set { flex: 1; display: flex; flex-direction: column; justify-content: center; }
.ov-motivate .gp-goal-body { flex-direction: row; align-items: center; }
.ov-motivate .gp-badge-top { margin-bottom: 8px; }
.ov-motivate .gp-badge-top p { font-size: 12.5px; }
.ov-motivate .gp-medal { width: 36px; height: 36px; font-size: 18px; }
.ov-motivate .gp-checks { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.ov-motivate .gp-checks li { padding: 6px 8px; font-size: 11.5px; gap: 6px; line-height: 1.3; }
.ov-motivate .gp-checks li i { width: 16px; height: 16px; font-size: 10px; }
.ov-motivate .gp-checks li em { display: none; }
@media (min-width: 900px) and (max-width: 1199px) {
  .ov-motivate { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 300px; }
  .ov-main-grid, .ov-insight-grid { grid-template-columns: minmax(0, 1fr) 300px; }
  .ov-motivate .gp-checks { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 899px) {
  .ov-main-grid, .ov-insight-grid { grid-template-columns: minmax(0, 1fr); }
  .ov-motivate { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ov-motivate > :last-child { grid-column: 1 / -1; }
  .ov-main-grid > div > :last-child { flex: none; }
}
@media (max-width: 640px) { .ov-motivate { grid-template-columns: minmax(0, 1fr); } }

/* ═══ Apple look (2026-11-17): matches the app-icon menu — big clean titles, white cards, colourful app tiles,
   iOS-style lists, the calendar's "today" circle. Only looks change; nothing moves or does anything new. ═══ */
.ov { --ap-ink: #1c1c1e; --ap-2: #6e6e73; --ap-3: #8e8e93; --ap-line: rgba(60,60,67,.12); --ap-green: #1e8a4f; --ap-fill: #f2f4f3; }
/* greeting: a large title, like iOS */
.ov .ov-hello { font-size: clamp(24px, 2.6vw, 32px); font-weight: 800; letter-spacing: -.03em; color: var(--ap-ink); }
.ov .ov-hello-name { color: var(--ap-green); }
.ov .ov-today-line { font-size: 14.5px; color: var(--ap-2); margin-top: 4px; }
.ov .ov-today-line b { color: var(--ap-ink); }
.ov .ov-refresh { height: 32px; padding: 0 12px; border-radius: 999px; background: #fff; color: var(--ap-2); font-size: 12.5px; font-weight: 600; box-shadow: 0 1px 2px rgba(0,0,0,.06); }
.ov .ov-refresh:hover { color: var(--ap-green); }
.ov .ov-since { font-size: 12.5px; color: var(--ap-3); }
.ov .ov-since button { color: var(--ap-green); text-decoration: none; font-weight: 700; }
.ov .ov-listing { height: 30px; padding: 0 12px; border: 0; font-weight: 700; }

/* every card: white, round, a soft shadow — no coloured edges */
.ov :is(.ov-card, .ov-kpi, .ov-dc, .gp-card, .pi, .pvs) { border-radius: 22px !important; }
.ov .ov-card-h { margin-bottom: 14px; }
.ov .ov-card-h b, .ov-dc-t h3 { font-size: 17px; font-weight: 700; letter-spacing: -.02em; color: var(--ap-ink); }
.ov .ov-card-h a { font-size: 13.5px; font-weight: 600; color: var(--ap-green); }
.ov-dc-t small { font-size: 12.5px; color: var(--ap-3); }
.ov-dc-h > a > div { font-size: 13.5px !important; font-weight: 600 !important; color: var(--ap-green) !important; }
.ov-dc-ic { width: 36px; height: 36px; border-radius: 11px; }
.ov .ov-sec-h { font-size: 22px; font-weight: 800; letter-spacing: -.03em; color: var(--ap-ink); margin: 22px 4px 12px; }

/* numbers: each card gets its app tile — Earnings green (Payouts), Sessions orange (Appointments),
   New clients purple, Rating yellow (Reviews) — and a big, plain number */
.ov .ov-kpis .ov-kpi::before { display: none; }
.ov .ov-kpis .ov-kpi { padding: 18px 20px 14px; gap: 6px; background: #fff; }
.ov .ov-kpi-ic { width: 36px; height: 36px; border-radius: 11px; color: #fff !important; background: linear-gradient(160deg, var(--k1), var(--k2)) !important;
  box-shadow: 0 6px 12px -7px var(--k2), inset 0 1px 0 rgba(255,255,255,.35); }
.ov .ov-kpi-ic svg { font-size: 20px; color: #fff; }
.ov .ov-kpi.green { --k1: #4fd38b; --k2: #12804a; --kc: #1e9e44; --kc-b: #c6ead3; }
.ov .ov-kpi.teal { --ov-teal: #f5922a; --k1: #ffc65a; --k2: #f07b12; --kc: #0a6cff; --kc-b: #f6d8b8; }
.ov .ov-kpi.gold { --ov-gold: #12857a; --k1: #5fc9b5; --k2: #12857a; --kc: #0a8fa3; --kc-b: #e6f6f2; }
.ov .ov-kpi.amber { --k1: #ffd66b; --k2: #e09a12; --kc: #d97a00; --kc-b: #f3e0b0; } /* phones/iPad colour the title: same colour as the tile */
.ov .ov-kpis .ov-kpi-label { font-size: 14px; font-weight: 600; color: var(--ap-ink); letter-spacing: -.01em; }
.ov .ov-kpis .ov-kpi-val { font-size: clamp(26px, 2.6vw, 34px); font-weight: 800; letter-spacing: -.035em; color: var(--ap-ink); }
.ov .ov-top.no-next .ov-kpi-val { font-size: clamp(28px, 2.8vw, 36px); }
.ov .ov-kpi-cap, .ov .ov-top.no-next .ov-kpi-cap { text-transform: none; letter-spacing: 0; font-size: 12.5px; font-weight: 500; color: var(--ap-3); }
.ov .ov-kpi-hint { font-size: 13px; font-weight: 600; color: var(--ap-green); }
.ov .ov-trend { font-weight: 700; }

/* To-do: an iOS list — hairline rows, a small status dot, the action as a soft pill */
.ov .ov-todo ul { gap: 0; }
.ov .ov-todo li { position: relative; justify-content: flex-start; padding: 12px 2px 12px 18px; border: 0; border-radius: 0; background: none !important; font-size: 14px; color: var(--ap-ink); }
.ov .ov-todo li + li { box-shadow: inset 0 1px 0 var(--ap-line); }
.ov .ov-todo li::before { content: ""; position: absolute; left: 2px; top: 50%; width: 8px; height: 8px; margin-top: -4px; border-radius: 50%; background: #c7c7cc; }
.ov .ov-todo li.warn::before { background: #ff9f0a; }
.ov .ov-todo li.bad::before { background: #ff3b30; }
.ov .ov-todo li.done::before { display: none; }
.ov .ov-todo li.done { padding-left: 2px; color: var(--ap-green); }
.ov .ov-todo li > :first-child { flex: 1; min-width: 0; }
.ov .ov-todo li a, .ov .ov-todo-acts { margin-left: auto; }
.ov .ov-todo li a { display: inline-flex; align-items: center; height: 28px; padding: 0 12px; border-radius: 999px; background: #e9f5ee; color: #14532d; font-size: 12.5px; font-weight: 700; }
.ov .ov-todo li a:hover { background: #d7efe0; }
.ov .ov-todo-acts button { border: 0; border-radius: 999px; background: #e9f5ee; height: 28px; padding: 0 12px; font-weight: 700; }
.ov .ov-pct { font-size: 13px; font-weight: 700; color: var(--ap-green); }
.ov .ov-bar { height: 6px; background: #e5e5ea; margin: -6px 0 6px; }
.ov .ov-bar i { background: linear-gradient(90deg, #34c759, #1e8a4f); }

/* the week: soft day tiles, and today's date in a green circle like the iOS calendar */
.ov .ov-week-row { gap: 10px; }
.ov .ov-day { gap: 4px; padding: 12px 4px 10px; border: 0; border-radius: 16px; background: var(--ap-fill); color: var(--ap-2); transition: background .15s; }
.ov a.ov-day:hover { background: #e9f5ee; }
.ov .ov-day span { font-size: 12px; font-weight: 600; color: var(--ap-3); }
.ov .ov-day b { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; font-size: 19px; font-weight: 700; color: var(--ap-ink); }
.ov .ov-day em { font-size: 11.5px; color: #aeaeb2; }
.ov .ov-day.has { background: #e9f5ee; } .ov .ov-day.has em { color: var(--ap-green); font-weight: 700; }
.ov .ov-day.today { border: 0; box-shadow: none; background: #fff; box-shadow: inset 0 0 0 1.5px #cfe8d9; }
.ov .ov-day.today span { color: var(--ap-green); font-weight: 800; }
.ov .ov-day.today b { background: var(--ap-green); color: #fff; }

/* controls: iOS segmented switch and rounded buttons */
.ov .ov-seg { background: #e9ebea; }
.ov .ov-seg button.on { color: var(--ap-ink); box-shadow: 0 1px 3px rgba(0,0,0,.12), 0 1px 1px rgba(0,0,0,.04); }
.ov .ov-btn { border-radius: 12px; }
.ov .ov-card.ov-next.hero { border-radius: 22px !important; }
/* no empty space inside cards (2026-11-17): each card is as tall as what it holds */
.ov .ov-main-grid { align-items: start; }
.ov .ov-main-grid > div > :last-child { flex: none; }
/* a number card with no graph yet keeps its link at the bottom, so the card never looks half-empty */
.ov .ov-kpi-hint { margin-top: auto; padding-top: 8px; }
.ov .ov-kpi > :is(.ov-spark-wrap, .ov-bars-wrap, .ov-stars-wrap) ~ .ov-kpi-hint { margin-top: 0; }
/* greeting folds away after a few seconds (TodayBar) */
.ov .ov-today { max-height: 220px; overflow: hidden; transition: max-height .55s cubic-bezier(.4,0,.2,1), opacity .35s ease, margin .55s cubic-bezier(.4,0,.2,1); }
.ov .ov-today.gone { max-height: 0; opacity: 0; margin-bottom: 0; pointer-events: none; }
@media (prefers-reduced-motion: reduce) { .ov .ov-today { transition: none; } }
/* "Your numbers  [All time | This month]" above the number cards on every size (it was phones only) */
.ov .ov-kpi-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 0 2px -2px; }
.ov .ov-kpi-head b { font-size: 17px; font-weight: 700; letter-spacing: -.02em; color: var(--ap-ink); }
.ov .ov-top { grid-template-areas: "next todo" "kpihead todo" "kpis todo"; grid-template-rows: auto auto 1fr; }
.ov .ov-top.no-next { grid-template-areas: "kpihead todo" "kpis todo"; grid-template-rows: auto 1fr; }
@media (max-width: 899px) {
  .ov .ov-top { grid-template-areas: "next" "kpihead" "kpis" "todo"; grid-template-rows: none; }
  .ov .ov-top.no-next { grid-template-areas: "kpihead" "kpis" "todo"; }
}

/* main area as rows that line up; a pair is as tall as its taller card and the shorter one stays its own height */
.ov .ov-main-grid.ov-rows { align-items: start; }
.ov .ov-main-grid.ov-rows > div { display: block; min-width: 0; }
.ov .ov-main-grid.ov-rows > div:empty { display: none; }
.ov .ov-main-grid.ov-rows > div > * { margin: 0; }
.ov .ov-rows .gp-dm { height: auto; }
@media (max-width: 899px) {
  /* phones / iPad portrait: one column, in the old order */
  .ov .ov-main-grid.ov-rows { display: flex; flex-direction: column; }
  .ov .ov-c-week { order: 1; } .ov .ov-c-up { order: 2; } .ov .ov-c-fu { order: 3; } .ov .ov-c-rev { order: 4; } .ov .ov-c-inv { order: 5; } .ov .ov-c-dem { order: 6; }
}
/* goal / badge / profile views row: with only two cards they share the full width (no empty third slot) */
.ov .ov-motivate:not(:has(> :nth-child(3))) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
@media (max-width: 899px) { .ov .ov-motivate:not(:has(> :nth-child(3))) > :last-child { grid-column: auto; } }
@media (max-width: 640px) { .ov .ov-motivate:not(:has(> :nth-child(3))) { grid-template-columns: minmax(0, 1fr); } }
/* main area (no week strip): Upcoming full width, then reviews | invoices of equal height */
.ov .ov-main-grid.ov-stack { display: flex; flex-direction: column; align-items: stretch; gap: 12px; } /* full width, never shrink to content */
/* narrower screens (iPad Pro portrait, small laptops): the Next session details go under the client, not beside */
@media (max-width: 1199px) { .ov .ov-next.hero .ov-next-grid { grid-template-columns: minmax(0, 1fr); } }
.ov .ov-main-grid.ov-stack > * { margin: 0; }
.ov .ov-pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; align-items: stretch; }
.ov .ov-pair > * { margin: 0; min-width: 0; }
@media (max-width: 760px) { .ov .ov-pair { grid-template-columns: minmax(0, 1fr); } }
/* main area: two columns that end level */
.ov .ov-main-grid.ov-cols { align-items: stretch; }
.ov .ov-main-grid.ov-cols > .ov-col { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.ov .ov-main-grid.ov-cols > .ov-col > * { margin: 0; flex: none; }
.ov .ov-main-grid.ov-cols > .ov-col > :last-child { flex: 1 1 auto; }
@media (max-width: 899px) {
  .ov .ov-main-grid.ov-cols { display: flex; flex-direction: column; gap: 12px; }
  .ov .ov-main-grid.ov-cols > .ov-col > :last-child { flex: none; }
}
/* To-do never makes the left side taller: on wide screens it is as tall as the cards beside it and scrolls inside */
@media (min-width: 900px) {
  .ov .ov-top > .ov-todo { height: 0; min-height: 100%; display: flex; flex-direction: column; overflow: hidden; }
  .ov .ov-top > .ov-todo ul { flex: 1; min-height: 0; overflow-y: auto; scrollbar-width: thin; padding-right: 2px; }
  /* four number cards in one row: the short names, so nothing is cut off */
  .ov .ov-top:not(.no-next) .ov-kpi-label .full { display: none; }
  .ov .ov-top:not(.no-next) .ov-kpi-label .short { display: inline; }
  /* not enough room for the name and the ▲/▼ badge on one line: the badge drops below, the name stays whole */
  .ov .ov-top:not(.no-next) .ov-kpi-top { flex-wrap: wrap; row-gap: 6px; }
  .ov .ov-top:not(.no-next) .ov-kpi-label { overflow: visible; }
}

/* ── Next session: an iPad widget — white, a soft green glow, a Calendar-style date tile, an iOS details list ── */
.ov .ov-card.ov-next.hero { background: radial-gradient(120% 90% at 0% 0%, #e4f6eb 0%, rgba(228,246,235,0) 55%), #fff; border: 0 !important;
  box-shadow: 0 1px 2px rgba(0,0,0,.04), 0 14px 32px -20px rgba(15,23,42,.3) !important; padding: 18px 20px; gap: 14px; }
.ov .ov-card.ov-next.hero.live { background: radial-gradient(120% 90% at 0% 0%, #d3f2df 0%, rgba(211,242,223,0) 60%), #fff;
  box-shadow: 0 0 0 2px #34c759, 0 0 0 7px rgba(52,199,89,.16), 0 14px 32px -20px rgba(15,23,42,.3) !important; }
.ov .ov-next.hero .ov-next-k { font-size: 15px; font-weight: 700; letter-spacing: -.01em; text-transform: none; color: var(--ap-ink); gap: 10px; }
.ov .ov-next.hero .ov-next-k span { background: #e3f4e9; border: 0; color: #14532d; font-size: 12.5px; font-weight: 700; padding: 4px 10px; }
.ov .ov-next.hero.live .ov-next-k span { background: #34c759; color: #fff; }
.ov .ov-next.hero .ov-mode { display: inline-flex; align-items: center; gap: 5px; height: 30px; padding: 0 12px; border: 0; border-radius: 999px; background: #f2f4f3; color: var(--ap-ink); font-size: 12.5px; font-weight: 600; }
.ov .ov-next.hero .ov-mode svg { font-size: 17px; color: #12857a; }
.ov .ov-next.hero .ov-mode.ip svg { color: #f07b12; }
.ov .ov-next.hero .ov-next-nav { background: #f2f4f3; border: 0; padding: 3px; }
.ov .ov-next.hero .ov-next-nav button { color: var(--ap-ink); }
.ov .ov-next.hero .ov-next-nav button:hover { background: #fff; }
.ov .ov-next.hero .ov-next-nav b { color: var(--ap-ink); }
.ov .ov-next.hero .ov-next-nav b i { color: var(--ap-3); }
.ov .ov-next-dots button { background: #d6dcd8; }
.ov .ov-next-dots button.on { background: var(--ap-green); }

.ov .ov-next.hero .ov-next-row { gap: 14px; }
.ov .ov-next-cal { flex: none; width: 58px; height: 62px; border-radius: 14px; background: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; overflow: hidden;
  box-shadow: 0 1px 2px rgba(0,0,0,.06), 0 6px 14px -8px rgba(15,23,42,.3), inset 0 0 0 1px rgba(60,60,67,.08); }
.ov .ov-next-cal span { font-size: 11px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; color: #ff3b30; line-height: 1; }
.ov .ov-next-cal b { font-size: 28px; font-weight: 700; letter-spacing: -.03em; color: var(--ap-ink); line-height: 1.05; margin-top: 3px; }
.ov .ov-next.hero .ov-next-av { width: 48px; height: 48px; border-radius: 50%; box-shadow: 0 0 0 2px #fff, 0 4px 10px -4px rgba(15,23,42,.35); }
.ov .ov-next.hero .ov-next-av.ini { background: linear-gradient(160deg, #55d273, #1c9c43); }
.ov .ov-next.hero .ov-next-av.ini b { font-size: 16px; }
.ov .ov-next.hero .ov-next-name { font-size: 20px; font-weight: 700; letter-spacing: -.02em; color: var(--ap-ink); }
.ov .ov-next.hero .ov-next-sub { font-size: 13.5px; color: var(--ap-2); margin-top: 1px; }
.ov .ov-next.hero .ov-next-contact { gap: 6px; margin-top: 8px; flex-wrap: wrap; }
.ov .ov-next.hero .ov-next-contact a, .ov .ov-next.hero .ov-inv-link { display: inline-flex; align-items: center; height: 26px; padding: 0 11px; border-radius: 999px; background: #f2f4f3;
  color: var(--ap-ink); font-size: 12px; font-weight: 600; text-decoration: none; }
.ov .ov-next.hero .ov-next-contact a:hover, .ov .ov-next.hero .ov-inv-link:hover { background: #e3f4e9; color: #14532d; text-decoration: none; }

/* buttons: one filled green, the rest tinted — rounded like iPadOS */
.ov .ov-next.hero .ov-btn { height: 40px; padding: 0 16px; border-radius: 12px; font-size: 13.5px; font-weight: 700; border: 0; box-shadow: none; }
.ov .ov-next.hero .ov-next-btns > :first-child { background: var(--ap-green); color: #fff !important; box-shadow: 0 8px 16px -10px rgba(30,138,79,.8); }
.ov .ov-next.hero .ov-next-btns > :first-child:hover { background: #17713f; }
.ov .ov-next.hero .ov-next-btns > :first-child.gold { background: #34c759; color: #fff !important; }
.ov .ov-next.hero .ov-next-btns > :not(:first-child), .ov .ov-next.hero .ov-next-rbtns .ov-btn { background: #e3f4e9; color: #14532d !important; }
.ov .ov-next.hero .ov-next-btns > :not(:first-child):hover, .ov .ov-next.hero .ov-next-rbtns .ov-btn:hover { background: #d2ecdb; }
.ov .ov-next.hero .ov-btn.ov-opens { background: #f2f4f3 !important; color: var(--ap-2) !important; box-shadow: none !important; }

/* details: an iOS grouped list — label on the left, value on the right */
.ov .ov-next.hero .ov-next-right { background: #f6f7f7; border: 0; border-radius: 16px; padding: 4px 14px; gap: 0; align-items: stretch; }
.ov .ov-next.hero .ov-next-dl { display: flex; flex-direction: column; gap: 0; }
.ov .ov-next.hero .ov-next-dl div { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 9px 0; }
.ov .ov-next.hero .ov-next-dl div + div { box-shadow: inset 0 1px 0 var(--ap-line); }
.ov .ov-next.hero .ov-next-dl dt { font-size: 13px; font-weight: 500; letter-spacing: 0; text-transform: none; color: var(--ap-2); flex: none; }
.ov .ov-next.hero .ov-next-dl dd { margin: 0; font-size: 13.5px; font-weight: 600; color: var(--ap-ink); text-align: right; min-width: 0; }
.ov .ov-next.hero .ov-next-notes { padding: 9px 0; box-shadow: inset 0 1px 0 var(--ap-line); font-size: 13px; color: var(--ap-2); }
.ov .ov-next.hero .ov-next-notes b { color: var(--ap-ink); font-weight: 600; }
.ov .ov-next.hero .ov-next-right .ov-next-assess, .ov .ov-next.hero .ov-next-rbtns { padding: 9px 0; box-shadow: inset 0 1px 0 var(--ap-line); }
.ov .ov-next.hero .ov-next-assess > span:first-child { font-size: 13px; font-weight: 500; letter-spacing: 0; text-transform: none; color: var(--ap-2); }
@media (max-width: 767px) {
  .ov .ov-next-cal { display: none; }
  .ov .ov-card.ov-next.hero { padding: 14px 16px; }
  .ov .ov-next.hero .ov-next-btns > :first-child { height: 46px; border-radius: 14px; font-size: 14.5px; }
  .ov .ov-next.hero .ov-next-btns > :not(:first-child) { height: 40px; }
}
/* ── Next session in brand green with gold, so it stands out (2026-11-18) ── */
.ov .ov-card.ov-next.hero { background: radial-gradient(120% 120% at 100% 0%, rgba(245,197,66,.22) 0%, rgba(245,197,66,0) 45%), linear-gradient(140deg, #0b3d24 0%, #14532d 45%, #1e7a4c 100%) !important;
  box-shadow: 0 18px 36px -20px rgba(11,61,36,.75) !important; color: #fff; }
.ov .ov-card.ov-next.hero.live { box-shadow: 0 0 0 2px #f5c542, 0 0 0 7px rgba(245,197,66,.25), 0 18px 36px -20px rgba(11,61,36,.75) !important; }
.ov .ov-next.hero .ov-next-k { color: #fff; }
.ov .ov-next.hero .ov-next-k span, .ov .ov-next.hero.live .ov-next-k span { background: #f5c542; color: #3d2a00; }
.ov .ov-next.hero .ov-mode, .ov .ov-next.hero .ov-next-nav { background: rgba(255,255,255,.14); color: #fff; }
.ov .ov-next.hero .ov-mode svg, .ov .ov-next.hero .ov-mode.ip svg { color: #f5c542; }
.ov .ov-next.hero .ov-next-nav button, .ov .ov-next.hero .ov-next-nav b { color: #fff; }
.ov .ov-next.hero .ov-next-nav b i { color: rgba(255,255,255,.6); }
.ov .ov-next.hero .ov-next-nav button:hover { background: rgba(255,255,255,.16); }
.ov .ov-next-cal { box-shadow: 0 8px 18px -10px rgba(0,0,0,.55); }
.ov .ov-next-cal span { color: #c2410c; }
.ov .ov-next.hero .ov-next-av { box-shadow: 0 0 0 2px #f5c542; }
.ov .ov-next.hero .ov-next-av.ini { background: linear-gradient(160deg, #ffcc4d, #ff9500); }
.ov .ov-next.hero .ov-next-av.ini b { color: #3d2a00; }
.ov .ov-next.hero .ov-next-name { color: #fff; }
.ov .ov-next.hero .ov-next-sub { color: rgba(255,255,255,.75); }
.ov .ov-next.hero .ov-next-contact a, .ov .ov-next.hero .ov-inv-link { background: rgba(255,255,255,.14); color: #fff; }
.ov .ov-next.hero .ov-next-contact a:hover, .ov .ov-next.hero .ov-inv-link:hover { background: rgba(255,255,255,.24); color: #fff; }
.ov .ov-next.hero .ov-next-btns > :first-child, .ov .ov-next.hero .ov-next-btns > :first-child.gold { background: #f5c542; color: #3d2a00 !important; box-shadow: 0 10px 20px -10px rgba(245,197,66,.9); }
.ov .ov-next.hero .ov-next-btns > :first-child:hover { background: #ffd35c; }
.ov .ov-next.hero .ov-next-btns > :not(:first-child), .ov .ov-next.hero .ov-next-rbtns .ov-btn { background: rgba(255,255,255,.14); color: #fff !important; }
.ov .ov-next.hero .ov-next-btns > :not(:first-child):hover, .ov .ov-next.hero .ov-next-rbtns .ov-btn:hover { background: rgba(255,255,255,.24); }
.ov .ov-next.hero .ov-btn.ov-opens { background: rgba(255,255,255,.12) !important; color: rgba(255,255,255,.85) !important; }
.ov .ov-next.hero .ov-next-right { background: rgba(255,255,255,.1); box-shadow: inset 0 0 0 1px rgba(255,255,255,.12); }
.ov .ov-next.hero .ov-next-dl div + div, .ov .ov-next.hero .ov-next-notes, .ov .ov-next.hero .ov-next-right .ov-next-assess, .ov .ov-next.hero .ov-next-rbtns { box-shadow: inset 0 1px 0 rgba(255,255,255,.14); }
.ov .ov-next.hero .ov-next-dl dt, .ov .ov-next.hero .ov-next-assess > span:first-child { color: rgba(255,255,255,.65); }
.ov .ov-next.hero .ov-next-dl dd { color: #fff; }
.ov .ov-next.hero .ov-next-notes { color: rgba(255,255,255,.8); }
.ov .ov-next.hero .ov-next-notes b { color: #f5c542; }
.ov .ov-next-dots button.on { background: #c9962c; }

/* ── Next session v3 (2026-11-18): richer green, clear details, "New booking", a visible slide ── */
.ov .ov-card.ov-next.hero { background: radial-gradient(120% 120% at 100% 0%, rgba(245,197,66,.26) 0%, rgba(245,197,66,0) 42%), linear-gradient(140deg, #08341f 0%, #11532f 40%, #1b7a47 100%) !important; }
.ov .ov-next-cal { width: 64px; height: 68px; }
.ov .ov-next-cal b { font-size: 30px; }
.ov .ov-next.hero .ov-next-name { font-size: 22px; }
.ov .ov-next.hero .ov-next-sub { color: rgba(255,255,255,.9); font-size: 14px; font-weight: 600; }
.ov-new-tag { font-style: normal; font-size: 11.5px; font-weight: 800; letter-spacing: .02em; padding: 3px 9px; border-radius: 999px; background: #fff; color: #b45309; box-shadow: 0 0 0 0 rgba(255,255,255,.6); animation: ovNewPulse 1.8s ease-out 2; }
@keyframes ovNewPulse { 0% { box-shadow: 0 0 0 0 rgba(255,255,255,.55); } 100% { box-shadow: 0 0 0 10px rgba(255,255,255,0); } }
/* details: brighter labels, white values, a clear list */
.ov .ov-next.hero .ov-next-right { background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.16); padding: 2px 16px; }
.ov .ov-next.hero .ov-next-dl div { padding: 8px 0; }
.ov .ov-next.hero .ov-next-dl dt { color: #cfe9da; font-size: 13px; font-weight: 600; }
.ov .ov-next.hero .ov-next-dl dd { color: #fff; font-size: 14px; font-weight: 700; }
.ov .ov-next.hero .ov-next-notes { color: #fff; font-size: 13.5px; padding: 9px 0 10px; }
/* moving between sessions: the new card slides in from that side and the counter pops */
.ov .ov-next-slider[data-dir="1"] > .ov-next { animation: ovSlideNext .42s cubic-bezier(.2,.9,.3,1); }
.ov .ov-next-slider[data-dir="-1"] > .ov-next { animation: ovSlidePrev .42s cubic-bezier(.2,.9,.3,1); }
@keyframes ovSlideNext { from { opacity: 0; transform: translateX(48px) scale(.985); } to { opacity: 1; transform: none; } }
@keyframes ovSlidePrev { from { opacity: 0; transform: translateX(-48px) scale(.985); } to { opacity: 1; transform: none; } }
.ov .ov-next-slider:not([data-dir="0"]) .ov-next-nav b { display: inline-block; animation: ovPop .45s cubic-bezier(.34,1.56,.64,1); }
@keyframes ovPop { 0% { transform: scale(.6); } 100% { transform: scale(1); } }
.ov .ov-next-dots { gap: 6px; padding-top: 10px; }
.ov .ov-next-dots button { width: 8px; height: 8px; }
.ov .ov-next-dots button.on { width: 22px; background: #c9962c; }
/* richer emerald with depth: gold glow top-right, soft light bottom-left */
.ov .ov-card.ov-next.hero { background:
    radial-gradient(90% 120% at 100% 0%, rgba(246,201,86,.30) 0%, rgba(246,201,86,0) 45%),
    radial-gradient(70% 90% at 0% 100%, rgba(110,231,183,.22) 0%, rgba(110,231,183,0) 55%),
    linear-gradient(135deg, #04301c 0%, #0a5232 38%, #0f7343 72%, #179a58 100%) !important;
  box-shadow: 0 1px 0 rgba(255,255,255,.12) inset, 0 22px 40px -22px rgba(4,48,28,.85) !important; }
/* buttons with feel: the main one in shiny gold, the others glassy; they lift on hover and press in on click */
.ov .ov-next.hero .ov-btn { transition: transform .15s ease, box-shadow .15s ease, background .15s ease, filter .15s ease; }
.ov .ov-next.hero .ov-next-btns > :first-child, .ov .ov-next.hero .ov-next-btns > :first-child.gold {
  background: linear-gradient(180deg, #ffe28a 0%, #f5c542 45%, #e0a92a 100%); color: #3a2600 !important; font-weight: 800;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.75), inset 0 -2px 0 rgba(150,95,0,.25), 0 10px 22px -10px rgba(245,197,66,.95), 0 2px 4px rgba(0,0,0,.18); }
.ov .ov-next.hero .ov-next-btns > :first-child:hover { background: linear-gradient(180deg, #ffe9a3 0%, #f8cf55 45%, #e8b232 100%); transform: translateY(-1px);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.8), inset 0 -2px 0 rgba(150,95,0,.25), 0 14px 26px -10px rgba(245,197,66,1), 0 3px 6px rgba(0,0,0,.2); }
.ov .ov-next.hero .ov-next-btns > :first-child:active { transform: translateY(1px) scale(.98); box-shadow: inset 0 2px 4px rgba(150,95,0,.35), 0 4px 10px -6px rgba(245,197,66,.9); }
.ov .ov-next.hero .ov-next-btns > :first-child svg { color: #3a2600; }
.ov .ov-next.hero .ov-next-btns > :not(:first-child), .ov .ov-next.hero .ov-next-rbtns .ov-btn {
  background: rgba(255,255,255,.12); color: #fff !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.28), inset 0 1px 0 rgba(255,255,255,.18); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
.ov .ov-next.hero .ov-next-btns > :not(:first-child):hover, .ov .ov-next.hero .ov-next-rbtns .ov-btn:hover { background: rgba(255,255,255,.22); transform: translateY(-1px); }
.ov .ov-next.hero .ov-next-btns > :not(:first-child):active, .ov .ov-next.hero .ov-next-rbtns .ov-btn:active { transform: translateY(1px) scale(.98); background: rgba(255,255,255,.1); }
.ov .ov-next.hero .ov-next-btns > :not(:first-child) svg { color: #f5c542; }
.ov .ov-next.hero .ov-next-contact a, .ov .ov-next.hero .ov-inv-link { box-shadow: inset 0 0 0 1px rgba(255,255,255,.22); transition: background .15s ease, transform .15s ease; }
.ov .ov-next.hero .ov-next-contact a:active, .ov .ov-next.hero .ov-inv-link:active { transform: scale(.96); }
@media (prefers-reduced-motion: reduce) { .ov .ov-next.hero .ov-btn { transition: none; } .ov .ov-next.hero .ov-btn:hover, .ov .ov-next.hero .ov-btn:active { transform: none; } }
@media (prefers-reduced-motion: reduce) { .ov .ov-next-slider > .ov-next, .ov-new-tag, .ov .ov-next-nav b { animation: none !important; } }
/* details as iPad tiles: white cards with colourful app icons, so the card isn't green on green */
.ov .ov-next.hero .ov-next-right { background: none !important; box-shadow: none !important; padding: 0 !important; border: 0 !important; gap: 8px; }
.ov-nd-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; width: 100%; }
.ov-nd { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 9px 11px; border-radius: 14px; background: rgba(255,255,255,.97);
  box-shadow: 0 1px 2px rgba(0,0,0,.08), 0 8px 18px -12px rgba(0,0,0,.45); }
.ov-nd.note { grid-column: 1 / -1; align-items: flex-start; }
.ov-nd-ic { flex: none; width: 32px; height: 32px; border-radius: 10px; display: grid; place-items: center; color: #fff; font-style: normal; }
.ov-nd-ic svg { font-size: 18px; color: #fff; }
.ov-nd > span { display: flex; flex-direction: column; min-width: 0; }
.ov-nd small { font-size: 11.5px; font-weight: 600; color: #8e8e93; line-height: 1.2; }
.ov-nd b { font-size: 13.5px; font-weight: 700; color: #1c1c1e; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ov-nd.note b { white-space: normal; font-weight: 600; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.ov .ov-next.hero .ov-next-right .ov-next-assess, .ov .ov-next.hero .ov-next-rbtns { box-shadow: none; padding: 2px 0 0; }
@media (max-width: 520px) { .ov-nd-grid { grid-template-columns: minmax(0, 1fr); } }
/* longer values (e.g. "Individual Therapy · In-Person") wrap to two lines instead of being cut */
.ov-nd b { white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
/* "Start from …" (in person, before the start window) / "Join opens at …": a gold-outlined pill, not a dull grey box */
.ov .ov-next.hero .ov-btn.ov-opens { background: rgba(245,197,66,.14) !important; color: #ffeaa8 !important; font-weight: 600;
  box-shadow: inset 0 0 0 1.5px rgba(245,197,66,.6) !important; transform: none !important; cursor: default; }
.ov .ov-next.hero .ov-btn.ov-opens svg { color: #f5c542 !important; }
.ov .ov-next.hero .ov-btn.ov-opens b { color: #fff; font-weight: 800; }
/* Reschedule: a clean white button with green text and a gold icon */
.ov .ov-next.hero .ov-next-btns > :not(:first-child):not(.ov-opens) { background: #fff; color: #0b5232 !important; font-weight: 800;
  box-shadow: inset 0 -2px 0 rgba(11,82,50,.12), 0 8px 16px -10px rgba(0,0,0,.55); -webkit-backdrop-filter: none; backdrop-filter: none; }
.ov .ov-next.hero .ov-next-btns > :not(:first-child):not(.ov-opens):hover { background: #f1fbf5; }
.ov .ov-next.hero .ov-next-btns > :not(:first-child):not(.ov-opens) svg { color: #c9962c; }
/* Call / WhatsApp / Invoice: white pills, each with its own coloured icon */
.ov .ov-next.hero .ov-next-contact { gap: 8px; margin-top: 10px; }
.ov .ov-next.hero .ov-pill { display: inline-flex; align-items: center; gap: 7px; height: 32px; padding: 0 13px 0 4px; border: 0; border-radius: 999px; background: #fff !important;
  color: #1c1c1e !important; font-size: 12.5px; font-weight: 700; text-decoration: none !important; cursor: pointer; font-family: inherit;
  box-shadow: 0 6px 14px -8px rgba(0,0,0,.55) !important; transition: transform .15s ease, box-shadow .15s ease; }
.ov .ov-next.hero .ov-pill:hover { transform: translateY(-1px); box-shadow: 0 10px 18px -8px rgba(0,0,0,.6) !important; background: #fff !important; color: #1c1c1e !important; }
.ov .ov-next.hero .ov-pill:active { transform: scale(.96); }
.ov .ov-next.hero .ov-pill i { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; color: #fff; font-style: normal; }
.ov .ov-next.hero .ov-pill i svg { font-size: 14px; color: #fff; }
.ov .ov-next.hero .ov-pill.call i { background: linear-gradient(160deg, #5ab0ff, #0a6cff); }
.ov .ov-next.hero .ov-pill.wa i { background: linear-gradient(160deg, #55d273, #1c9c43); }
.ov .ov-next.hero .ov-pill.inv i { background: linear-gradient(160deg, #ffcc4d, #ff9500); }
@media (prefers-reduced-motion: reduce) { .ov .ov-next.hero .ov-pill { transition: none; } }
/* Invoice: up in the header, and clearly a button */
.ov .ov-next.hero .ov-next-k { flex-wrap: wrap; row-gap: 6px; }
.ov .ov-inv-btn { display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 8px 0 7px; border: 0; border-radius: 999px; background: #fff; color: #1c1c1e;
  font: inherit; font-size: 12px; font-weight: 800; letter-spacing: 0; text-transform: none; cursor: pointer; box-shadow: 0 4px 10px -6px rgba(0,0,0,.6), inset 0 -1.5px 0 rgba(0,0,0,.08);
  transition: transform .15s ease, box-shadow .15s ease, background .15s ease; }
.ov .ov-inv-btn svg { font-size: 15px; color: #f07b12; }
.ov .ov-inv-btn span { font-size: 15px; line-height: 1; color: #8e8e93; margin-left: 1px; transition: transform .15s ease; }
.ov .ov-inv-btn:hover { background: #fff7ec; transform: translateY(-1px); box-shadow: 0 8px 14px -6px rgba(0,0,0,.6); }
.ov .ov-inv-btn:hover span { transform: translateX(2px); color: #f07b12; }
.ov .ov-inv-btn:active { transform: scale(.96); }
.ov .ov-inv-btn:focus-visible { outline: 2px solid #f5c542; outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .ov .ov-inv-btn, .ov .ov-inv-btn span { transition: none; } }
/* ═══ Next session: "Clinic Blue & Green" (owner's pick, 2026-11-18) — white card, calm blue, green Start ═══ */
.ov .ov-card.ov-next.hero { background: #fff !important; color: #1c1c1e; border: 1px solid rgba(60,60,67,.12) !important;
  box-shadow: 0 1px 2px rgba(0,0,0,.05), 0 18px 38px -26px rgba(16,40,28,.45) !important; padding: 18px 20px; }
.ov .ov-card.ov-next.hero.live { box-shadow: 0 0 0 2px #34c759, 0 0 0 7px rgba(52,199,89,.16), 0 18px 38px -26px rgba(16,40,28,.45) !important; }
.ov .ov-next.hero .ov-next-k { color: #1c1c1e; }
.ov .ov-next.hero .ov-next-k > span { background: #e6f6f2; color: #0f766e; border: 0; }
.ov .ov-next.hero.live .ov-next-k > span { background: #34c759; color: #fff; }
.ov .ov-next.hero .ov-new-tag { background: #fff1e0; color: #b45309; box-shadow: none; animation: none; }
.ov .ov-inv-btn { border: 1px solid rgba(60,60,67,.14); box-shadow: 0 3px 8px -5px rgba(0,0,0,.3); }
.ov .ov-inv-btn span { background: none !important; padding: 0 !important; border-radius: 0 !important; color: #8e8e93; }
.ov .ov-next.hero .ov-mode, .ov .ov-next.hero .ov-next-nav { background: #f2f4f3; color: #1c1c1e; box-shadow: none; }
.ov .ov-next.hero .ov-mode svg { color: #12857a; } .ov .ov-next.hero .ov-mode.ip svg { color: #e5532a; }
.ov .ov-next.hero .ov-next-nav button, .ov .ov-next.hero .ov-next-nav b { color: #1c1c1e; }
.ov .ov-next.hero .ov-next-nav b i { color: #8e8e93; }
.ov .ov-next.hero .ov-next-nav button:hover { background: #fff; }
.ov .ov-next-cal { box-shadow: 0 0 0 1px rgba(60,60,67,.12), 0 8px 16px -10px rgba(0,0,0,.35); }
.ov .ov-next-cal span { color: #12857a; }
.ov .ov-next.hero .ov-next-name { color: #1c1c1e; }
.ov .ov-next.hero .ov-next-sub { color: #6e6e73; }
.ov .ov-next.hero .ov-pill { background: #f2f4f3 !important; box-shadow: 0 0 0 1px rgba(60,60,67,.1) !important; }
.ov .ov-next.hero .ov-pill:hover { background: #e9eef3 !important; box-shadow: 0 0 0 1px rgba(60,60,67,.14) !important; }
/* buttons: green Start / Join, calm blue Reschedule and "Start from / Join opens" */
.ov .ov-next.hero .ov-next-btns > :first-child, .ov .ov-next.hero .ov-next-btns > :first-child.gold {
  background: linear-gradient(180deg, #2fb36a, #1e8a4f 55%, #17763f); color: #fff !important; text-shadow: none;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.45), 0 10px 20px -11px rgba(23,118,63,.8); }
.ov .ov-next.hero .ov-next-btns > :first-child:hover { background: linear-gradient(180deg, #34c172, #1f9455 55%, #17763f); }
.ov .ov-next.hero .ov-next-btns > :first-child svg { color: #fff; }
.ov .ov-next.hero.live .ov-next-btns > :first-child { background: linear-gradient(180deg, #3ddc84, #22b562 55%, #17963f); }
.ov .ov-next.hero .ov-next-btns > :not(:first-child):not(.ov-opens), .ov .ov-next.hero .ov-next-rbtns .ov-btn { background: #e6f6f2; color: #0f766e !important; box-shadow: none; }
.ov .ov-next.hero .ov-next-btns > :not(:first-child):not(.ov-opens):hover { background: #e6f6f2; }
.ov .ov-next.hero .ov-next-btns > :not(:first-child):not(.ov-opens) svg { color: #0f766e; }
.ov .ov-next.hero .ov-btn.ov-opens { background: #e6f6f2 !important; color: #0f766e !important; box-shadow: inset 0 0 0 1.5px rgba(10,91,211,.3) !important; }
.ov .ov-next.hero .ov-btn.ov-opens svg { color: #12857a !important; } .ov .ov-next.hero .ov-btn.ov-opens b { color: #0f766e; }
/* details tiles: light blue-grey, no shadow */
.ov-nd { background: #f5f8fc; box-shadow: none; }
.ov-nd small { color: #8e8e93; } .ov-nd b { color: #1c1c1e; }
.ov .ov-next-dots button { background: #d6dcd8; } .ov .ov-next-dots button.on { background: #1e8a4f; }
/* "Session details": only on phones and iPad, where the details are folded */
.ov-more { display: none; align-items: center; justify-content: space-between; gap: 8px; width: 100%; height: 40px; padding: 0 14px; border: 0; border-radius: 13px;
  background: #f2f4f3; color: #1c1c1e; font: inherit; font-size: 13.5px; font-weight: 700; cursor: pointer; }
.ov-more svg { width: 18px; height: 18px; fill: currentColor; transition: transform .2s ease; }
.ov-next.more-open .ov-more svg { transform: rotate(180deg); }
.ov-more:focus-visible { outline: 2px solid #1e8a4f; outline-offset: 2px; }
@media (max-width: 900px), (min-width: 768px) and (max-width: 1400px) and (hover: none) and (pointer: coarse) {
  .ov .ov-next.hero .ov-next-grid { grid-template-columns: minmax(0, 1fr); }
  .ov-more { display: inline-flex; }
  .ov .ov-next.hero:not(.more-open) .ov-next-right { display: none !important; }
  .ov .ov-next.hero.more-open .ov-next-right { display: flex !important; }
}
/* iPad width: client on the left, buttons on the right, details bar below */
@media (min-width: 600px) and (max-width: 1400px) and (hover: none) and (pointer: coarse), (min-width: 600px) and (max-width: 900px) {
  .ov .ov-next.hero .ov-next-left { flex-direction: row; flex-wrap: wrap; align-items: center; justify-content: space-between; }
  .ov .ov-next.hero .ov-next-left > .ov-next-row { flex: 1 1 320px; }
  .ov .ov-next.hero .ov-next-left > .ov-next-btns { flex: 0 0 auto; display: flex; }
  .ov .ov-next.hero .ov-next-left > .ov-more, .ov .ov-next.hero .ov-next-left > .ov-next-assess { flex: 1 1 100%; }
}
@media (prefers-reduced-motion: reduce) { .ov-more svg { transition: none; } }
/* an odd tile left alone in the last row takes the full width, so no gap beside it */
.ov-nd-grid > .ov-nd:not(.note):nth-child(odd):nth-last-child(2), .ov-nd-grid > .ov-nd:not(.note):nth-child(odd):last-child { grid-column: 1 / -1; }
/* phones: the 1/5 counter sits at the right of the "Next session" line; the chips wrap under the title */
@media (max-width: 767px) {
  .ov .ov-next.hero .ov-next-top { flex-wrap: nowrap; align-items: flex-start; }
  .ov .ov-next.hero .ov-next-top > .ov-next-k { flex: 1 1 auto; min-width: 0; }
  .ov .ov-next.hero .ov-next-top > .ov-next-tr { flex: none; margin-left: auto; }
}
/* phones: Call / WhatsApp / mode / Invoice move into "Session details" (2026-11-18) */
.ov-nd-acts { display: none; flex-wrap: wrap; align-items: center; gap: 8px; width: 100%; }
@media (max-width: 767px) {
  .ov-nd-acts { display: flex; }
  .ov .ov-next.hero .ov-next-row .ov-next-contact, .ov .ov-next.hero .ov-next-top .ov-mode, .ov .ov-next.hero .ov-next-k .ov-inv-btn { display: none !important; }
  .ov .ov-next.hero.more-open .ov-next-right { gap: 10px; }
}
/* Quick actions (in the To-do spot when nothing is left to do) */
.ov .ov-quick .ov-pct { color: #15803d; background: #e3f4e9; border-radius: 999px; padding: 3px 10px; font-size: 12px; }
.ov-quick-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0; flex: 1; min-height: 0; overflow-y: auto; }
.ov-quick-it { display: flex; align-items: center; gap: 12px; padding: 10px 2px; text-decoration: none !important; color: #1c1c1e; border-radius: 12px; transition: background .12s ease; }
.ov-quick-it + .ov-quick-it { box-shadow: inset 0 1px 0 rgba(60,60,67,.1); border-radius: 0; }
.ov-quick-it:hover { background: #f6faf7; }
.ov-quick-it > i { flex: none; width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; color: #fff; font-size: 16px; font-style: normal; }
.ov-quick-it > span { display: flex; flex-direction: column; min-width: 0; flex: 1; }
.ov-quick-it b { font-size: 14px; font-weight: 600; color: #1c1c1e; }
.ov-quick-it small { font-size: 12px; color: #8e8e93; }
.ov-quick-it::after { content: "›"; color: #c7c7cc; font-size: 20px; line-height: 1; }
@media (max-width: 899px) { .ov-quick-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 14px; } .ov-quick-it + .ov-quick-it { box-shadow: none; } .ov-quick-it { box-shadow: inset 0 -1px 0 rgba(60,60,67,.1); border-radius: 0; } }
@media (max-width: 420px) { .ov-quick-grid { grid-template-columns: minmax(0, 1fr); } }
@media (prefers-reduced-motion: reduce) { .ov-quick-it { transition: none; } }
/* more green on the Next session card (2026-11-18): waiting pill and Reschedule in green tones; blue stays in the time chip and date */
.ov .ov-next.hero .ov-btn.ov-opens { background: #eef8f2 !important; color: #14532d !important; box-shadow: inset 0 0 0 1.5px rgba(30,138,79,.45) !important; }
.ov .ov-next.hero .ov-btn.ov-opens svg { color: #1e8a4f !important; } .ov .ov-next.hero .ov-btn.ov-opens b { color: #14532d; }
.ov .ov-next.hero .ov-next-btns > :not(:first-child):not(.ov-opens), .ov .ov-next.hero .ov-next-rbtns .ov-btn { background: #e3f4e9; color: #14532d !important; }
.ov .ov-next.hero .ov-next-btns > :not(:first-child):not(.ov-opens):hover, .ov .ov-next.hero .ov-next-rbtns .ov-btn:hover { background: #d2ecdb; }
.ov .ov-next.hero .ov-next-btns > :not(:first-child):not(.ov-opens) svg { color: #1e8a4f; }
/* detail values on one line; a very long one ends in an ellipsis instead of breaking mid-word */
.ov-nd b { display: block; -webkit-line-clamp: unset; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; overflow-wrap: normal; word-break: normal; }
.ov-nd.note b { display: -webkit-box; -webkit-line-clamp: 3; overflow: hidden; }
/* date tile like the iPhone Calendar icon: a coloured top strip with the weekday, a big dark day number */
.ov .ov-next-cal { width: 64px; height: 70px; justify-content: flex-start; padding: 0; border-radius: 16px; background: #fff; overflow: hidden;
  box-shadow: 0 0 0 1px rgba(60,60,67,.14), 0 10px 20px -10px rgba(15,23,42,.45); }
.ov .ov-next-cal span { display: block; width: 100%; text-align: center; padding: 5px 0 4px; background: linear-gradient(180deg, #5fc9b5, #0f766e); color: #fff; font-size: 11.5px; font-weight: 800; letter-spacing: .08em; line-height: 1.1; }
.ov .ov-next-cal b { flex: 1; display: grid; place-items: center; font-size: 32px; font-weight: 800; letter-spacing: -.04em; color: #1c1c1e; line-height: 1; margin: 0; }
/* desktop too: the iPad landscape layout — client on the left, buttons on the right, details folded under "Session details" */
@media (min-width: 600px) {
  .ov .ov-next.hero .ov-next-grid { grid-template-columns: minmax(0, 1fr); }
  .ov-more { display: inline-flex; }
  .ov .ov-next.hero:not(.more-open) .ov-next-right { display: none !important; }
  .ov .ov-next.hero.more-open .ov-next-right { display: flex !important; }
  .ov .ov-next.hero .ov-next-left { flex-direction: row; flex-wrap: wrap; align-items: center; justify-content: space-between; }
  .ov .ov-next.hero .ov-next-left > .ov-next-row { flex: 1 1 320px; }
  .ov .ov-next.hero .ov-next-left > .ov-next-btns { flex: 0 0 auto; display: flex; }
  .ov .ov-next.hero .ov-next-left > .ov-more, .ov .ov-next.hero .ov-next-left > .ov-next-assess { flex: 1 1 100%; }
  .ov .ov-next.hero.more-open .ov-nd-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (min-width: 600px) and (max-width: 1100px) { .ov .ov-next.hero.more-open .ov-nd-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
/* wide screens, details open: age, service and you-earn share one row (no lone full-width tile) */
@media (min-width: 1101px) { .ov .ov-next.hero.more-open .ov-nd-grid > .ov-nd:not(.note) { grid-column: auto; } }
/* phones: the same Calendar date tile, a little smaller */
@media (max-width: 767px) {
  .ov .ov-next-cal { display: flex; width: 54px; height: 60px; border-radius: 14px; }
  .ov .ov-next-cal span { font-size: 10.5px; padding: 4px 0 3px; }
  .ov .ov-next-cal b { font-size: 27px; }
}
/* header strip in WhatsApp green (owner pick "Tinted header strip", 2026-11-18): the top row sits on the strip, the card stays white */
.ov .ov-card.ov-next.hero { padding-top: 0; }
.ov .ov-next.hero .ov-next-top { margin: 0 -20px 4px; padding: 12px 20px; background: linear-gradient(90deg, #1faa52, #159447); border-radius: 0; box-shadow: inset 0 -1px 0 rgba(0,0,0,.08); }
.ov .ov-next.hero .ov-next-k { color: #fff; text-shadow: 0 1px 1px rgba(0,60,25,.25); }
.ov .ov-next.hero .ov-next-k > span { background: #fff; color: #128c4b; text-shadow: none; }
.ov .ov-next.hero .ov-new-tag { background: #fff; color: #b45309; text-shadow: none; }
.ov .ov-next.hero .ov-inv-btn { border-color: transparent; text-shadow: none; }
.ov .ov-next.hero .ov-next-top .ov-mode, .ov .ov-next.hero .ov-next-top .ov-next-nav { background: rgba(255,255,255,.22); color: #fff; }
.ov .ov-next.hero .ov-next-top .ov-mode svg { color: #fff !important; }
.ov .ov-next.hero .ov-next-top .ov-next-nav button, .ov .ov-next.hero .ov-next-top .ov-next-nav b { color: #fff; }
.ov .ov-next.hero .ov-next-top .ov-next-nav b i { color: rgba(255,255,255,.75); }
.ov .ov-next.hero .ov-next-top .ov-next-nav button:hover { background: rgba(255,255,255,.2); }
.ov .ov-next.hero.live .ov-next-k > span { background: #fff; color: #128c4b; }
@media (max-width: 767px) { .ov .ov-next.hero .ov-next-top { margin: 0 -16px 4px; padding: 12px 16px; } }
/* buttons that look like buttons (2026-11-18): Reschedule solid green; "Start from / Join opens" a raised white button */
.ov .ov-next.hero .ov-next-btns > :not(:first-child):not(.ov-opens), .ov .ov-next.hero .ov-next-rbtns .ov-btn {
  background: linear-gradient(180deg, #16994a, #0b6b32) !important; color: #fff !important; font-weight: 800;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0,70,30,.25), 0 8px 16px -9px rgba(11,107,50,.9) !important; }
.ov .ov-next.hero .ov-next-btns > :not(:first-child):not(.ov-opens):hover { background: linear-gradient(180deg, #18a651, #0c7837) !important; }
.ov .ov-next.hero .ov-next-btns > :not(:first-child):not(.ov-opens) svg { color: #fff !important; }
.ov .ov-next.hero .ov-btn.ov-opens { background: #fff !important; color: #128c4b !important; font-weight: 800;
  box-shadow: inset 0 0 0 1.5px #1fb855, inset 0 -2px 0 rgba(18,140,75,.12), 0 6px 14px -8px rgba(0,0,0,.35) !important; }
.ov .ov-next.hero .ov-btn.ov-opens svg { color: #1fb855 !important; } .ov .ov-next.hero .ov-btn.ov-opens b { color: #0b5a2f; }
/* gold start (2026-11-18): "Start from / Join opens" has a gold outline; once the session can start, the button is solid gold */
.ov .ov-next.hero .ov-btn.ov-opens { color: #8a5d06 !important; box-shadow: inset 0 0 0 1.5px #e0a92a, inset 0 -2px 0 rgba(138,93,6,.12), 0 6px 14px -8px rgba(0,0,0,.3) !important; }
.ov .ov-next.hero .ov-btn.ov-opens svg { color: #e0a92a !important; } .ov .ov-next.hero .ov-btn.ov-opens b { color: #6b4708; }
.ov .ov-next.hero .ov-next-btns > :first-child:not(.ov-opens), .ov .ov-next.hero .ov-next-btns > :first-child.gold:not(.ov-opens) {
  background: linear-gradient(180deg, #ffe28a, #f5c542 45%, #e0a92a) !important; color: #3a2600 !important; font-weight: 800;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.7), inset 0 -2px 0 rgba(150,95,0,.25), 0 10px 20px -10px rgba(224,169,42,.95) !important; }
.ov .ov-next.hero .ov-next-btns > :first-child:not(.ov-opens):hover { background: linear-gradient(180deg, #ffe9a3, #f8cf55 45%, #e8b232) !important; }
.ov .ov-next.hero .ov-next-btns > :first-child:not(.ov-opens) svg { color: #3a2600 !important; }
.ov-count { font-variant-numeric: tabular-nums; letter-spacing: .01em; }
/* chips on the green strip: white glass with white text; "New booking" in soft gold so it stands out */
.ov .ov-next.hero .ov-next-k > span, .ov .ov-next.hero.live .ov-next-k > span { background: rgba(255,255,255,.22); color: #fff; box-shadow: inset 0 0 0 1px rgba(255,255,255,.28); }
.ov .ov-next.hero .ov-new-tag { background: #ffe08a; color: #5b3a00; }
.ov .ov-next.hero .ov-inv-btn { background: rgba(255,255,255,.22); color: #fff; box-shadow: inset 0 0 0 1px rgba(255,255,255,.28); }
.ov .ov-next.hero .ov-inv-btn svg { color: #ffe08a; }
.ov .ov-next.hero .ov-inv-btn span { color: rgba(255,255,255,.85) !important; }
.ov .ov-next.hero .ov-inv-btn:hover { background: rgba(255,255,255,.32); }
.ov .ov-next.hero .ov-inv-btn:hover span { color: #ffe08a !important; }
/* strip chips in the same colours as the live card (owner, 2026-11-18): light blue date, peach New booking,
   white Invoice / mode / counter with coloured icons */
.ov .ov-next.hero .ov-next-k > span, .ov .ov-next.hero.live .ov-next-k > span { background: #e6f6f2; color: #0f766e; box-shadow: none; }
.ov .ov-next.hero .ov-new-tag { background: #fff1e0; color: #b45309; }
.ov .ov-next.hero .ov-inv-btn { background: #fff; color: #1c1c1e; box-shadow: 0 3px 8px -5px rgba(0,0,0,.35); }
.ov .ov-next.hero .ov-inv-btn svg { color: #f07b12; }
.ov .ov-next.hero .ov-inv-btn span { color: #8e8e93 !important; }
.ov .ov-next.hero .ov-inv-btn:hover { background: #fff7ec; } .ov .ov-next.hero .ov-inv-btn:hover span { color: #f07b12 !important; }
.ov .ov-next.hero .ov-next-top .ov-mode, .ov .ov-next.hero .ov-next-top .ov-next-nav { background: #fff; color: #1c1c1e; }
.ov .ov-next.hero .ov-next-top .ov-mode svg { color: #12857a !important; } .ov .ov-next.hero .ov-next-top .ov-mode.ip svg { color: #e5532a !important; }
.ov .ov-next.hero .ov-next-top .ov-next-nav button, .ov .ov-next.hero .ov-next-top .ov-next-nav b { color: #1c1c1e; }
.ov .ov-next.hero .ov-next-top .ov-next-nav b i { color: #8e8e93; }
.ov .ov-next.hero .ov-next-top .ov-next-nav button:hover { background: #f2f4f3; }
/* Your numbers: shorter cards (2026-11-19) — less padding, a smaller number, slimmer charts */
.ov .ov-kpis .ov-kpi { padding: 12px 16px 10px !important; gap: 4px !important; }
.ov .ov-kpis .ov-kpi-val, .ov .ov-top.no-next .ov-kpi-val { font-size: clamp(22px, 2vw, 26px) !important; margin: 0; }
.ov .ov-kpi-ic { width: 30px; height: 30px; border-radius: 9px; } .ov .ov-kpi-ic svg { font-size: 17px; }
.ov .ov-kpi .ov-spark, .ov .ov-top.no-next .ov-spark { height: 30px !important; }
.ov .ov-kpi .ov-bars, .ov .ov-top.no-next .ov-bars { height: 30px !important; gap: 5px; }
.ov .ov-kpi .ov-stars, .ov .ov-top.no-next .ov-stars { font-size: 18px !important; margin: 2px 0 !important; gap: 3px; }
.ov .ov-kpi .ov-axis, .ov .ov-top.no-next .ov-axis { margin-top: 4px; }
.ov .ov-kpi .ov-mbar em { display: none !important; }
.ov .ov-kpi-cap, .ov .ov-top.no-next .ov-kpi-cap { display: none !important; }
.ov .ov-kpi-hint { padding-top: 4px; font-size: 12.5px; }
@media (max-width: 767px) {
  .ov .ov-kpis .ov-kpi { padding: 11px 12px 9px !important; }
  .ov .ov-kpis .ov-kpi-val { font-size: 21px !important; }
  .ov .ov-kpi .ov-spark, .ov .ov-kpi .ov-bars { height: 26px !important; }
  .ov .ov-kpi .ov-axis { display: none !important; }
  .ov .ov-kpi .ov-stars { font-size: 16px !important; }
}
/* "Your numbers  [All time | This month]": a slim line that sits in the slider-dots row, so no extra gap under Next session */
.ov .ov-kpi-head b { font-size: 15px; }
.ov .ov-kpi-head .ov-seg { padding: 2px; }
.ov .ov-kpi-head .ov-seg button { height: 26px; padding: 0 10px; font-size: 12px; }
@media (min-width: 768px) { .ov .ov-top:not(.no-next) .ov-kpi-head { margin-top: -16px; position: relative; z-index: 1; } }
@media (max-width: 767px) { .ov .ov-next-dots { padding-top: 6px; } .ov .ov-top:not(.no-next) .ov-kpi-head { margin-top: -6px; } }
/* phones, inside Session details: two even columns — Call | WhatsApp, then In person | Invoice */
@media (max-width: 767px) {
  .ov-nd-acts { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .ov-nd-acts > * { width: 100%; justify-content: center; min-width: 0; }
  .ov .ov-next.hero .ov-nd-acts .ov-mode, .ov .ov-next.hero .ov-nd-acts .ov-inv-btn { height: 32px; justify-content: center; }
}
/* a "PAID" stamp next to the client name (phones), like a rubber stamp */
.ov-paid-stamp { display: none; }
@media (max-width: 767px) {
  .ov .ov-next.hero .ov-next-name { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .ov .ov-next.hero .ov-next-nm { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ov-paid-stamp { display: inline-block; flex: none; transform: rotate(-8deg); padding: 1px 8px; border: 2px solid #16a34a; border-radius: 6px; color: #16a34a;
    font-size: 11px; font-weight: 900; letter-spacing: .14em; text-transform: uppercase; line-height: 1.4; background: rgba(22,163,74,.07); opacity: .9;
    box-shadow: inset 0 0 0 1px rgba(22,163,74,.25); }
}
/* the green strip sits flush with the card's edges: same rounding as the card top, full bleed on phones (card padding is 20px there) */
.ov .ov-next.hero .ov-next-top { border-radius: 21px 21px 0 0; }
@media (max-width: 767px) { .ov .ov-next.hero .ov-next-top { margin: 0 -20px 4px !important; padding: 12px 20px !important; } }
/* label is a <b> now: keep the old look */
.ov .ov-next-k .ov-next-lbl { font: inherit; color: inherit; }
.ov-nt-full { font-style: normal; }
/* phones: date pill + "New · 7 h ago" on one line with the 1/5 switcher (label hidden only while the New tag shows) */
@media (max-width: 767px) {
  .ov .ov-next.hero .ov-next-top { align-items: center !important; }
  .ov .ov-next.hero .ov-next-k { flex-wrap: nowrap !important; gap: 6px; white-space: nowrap; overflow: hidden; }
  .ov .ov-next.hero .ov-next-k.has-new .ov-next-lbl, .ov .ov-next.hero .ov-nt-full { display: none; }
  .ov .ov-next.hero .ov-next-k > span { flex: none; }
  .ov .ov-next.hero .ov-new-tag { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; padding: 3px 8px; }
}
@media (prefers-reduced-motion: reduce) { .ov .ov-day { transition: none; } }
/* "Your numbers" line: it is pulled up into the slider-dots row only when there IS a slider. With a single
   session there are no dots, and the pull-up made it overlap the card (iPad landscape, owner 2026-11-23). */
.ov .ov-top:not(.no-next):not(:has(.ov-next-slider)) .ov-kpi-head { margin-top: 12px !important; }
/* light gold Next session card (owner, 2026-11-21): the green strip stays, the body turns a soft warm gold */
.ov .ov-card.ov-next.hero { background: linear-gradient(180deg, #fffaf0 0%, #fdf3dc 100%) !important; border: 1px solid #f0dfb4 !important;
  box-shadow: 0 1px 2px rgba(120,80,10,.06), 0 18px 38px -26px rgba(120,80,10,.45) !important; }
.ov .ov-card.ov-next.hero.live { box-shadow: 0 0 0 2px #34c759, 0 0 0 7px rgba(52,199,89,.16), 0 18px 38px -26px rgba(120,80,10,.45) !important; }
.ov .ov-next.hero .ov-nd { background: rgba(255,255,255,.72); box-shadow: inset 0 0 0 1px rgba(214,178,98,.28); }
.ov .ov-next.hero .ov-pill, .ov .ov-next.hero .ov-more { background: rgba(255,255,255,.78) !important; box-shadow: 0 0 0 1px rgba(214,178,98,.3) !important; }
.ov .ov-next.hero .ov-pill:hover { background: #fff !important; }
.ov .ov-next.hero .ov-next-sub { color: #7a6a4f; }
`

/* ── CYT brand layer (2026-12-02): forest green + warm gold on cream, the same palette as the website and the emails.
   Sits last, so it only re-colours and re-shapes; the layout rules above stay as they are. ── */
const BRAND_CSS = `
.ov { --ap-ink: #0b1712; --ap-2: #4b5a52; --ap-3: #7c8a83; --ap-line: #ece9e0; --ap-fill: #f4f1e9; --ap-green: #14532d;
  --ov-green: #14532d; --ov-teal: #0a6cff; --ov-gold: #0a9fb5; --ov-amber: #c98a1c; --cyt-gold: #e3a83a; color: var(--ap-ink); }

/* cards: white on cream, a warm hairline, one soft shadow */
.ov .ov-dc, .ov .ov-card, .ov .ov-kpis .ov-kpi { border: 1px solid #e8e5dc; border-radius: 20px;
  box-shadow: 0 1px 2px rgba(11,23,18,.04), 0 14px 30px -24px rgba(15,61,36,.35); }
.ov .ov-dc-ic, .ov .ov-kpi-ic { box-shadow: 0 6px 12px -7px var(--t2, var(--k2)), inset 0 1px 0 rgba(255,255,255,.3); }

/* greeting: a compact dark-green band that stays in view */
.ov .ov-today { position: relative; overflow: hidden; max-height: 260px; align-items: center; padding: 18px 22px; margin-bottom: 16px; border-radius: 22px; color: #fff;
  background: radial-gradient(120% 140% at 100% 0%, rgba(227,168,58,.22) 0%, rgba(227,168,58,0) 45%), linear-gradient(135deg, #27ad4f 0%, #178c3c 100%);
  box-shadow: 0 18px 36px -26px rgba(15,61,36,.75); }
.ov .ov-today::after { content: ""; position: absolute; right: -40px; bottom: -60px; width: 220px; height: 220px; border-radius: 50%; border: 28px solid rgba(255,255,255,.04); pointer-events: none; }
.ov .ov-today-date { display: inline-flex; align-items: center; height: 24px; padding: 0 11px; border-radius: 999px; background: #ffd36b; color: #3d2a00;
  font-size: 11.5px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; margin-bottom: 8px; box-shadow: 0 4px 10px -6px rgba(0,0,0,.35); }
/* folded: one slim line — "Good morning, Meera · 2 sessions today"; tap to open again */
.ov .ov-today { transition: max-height .6s cubic-bezier(.4,0,.2,1), opacity .4s ease, margin .6s cubic-bezier(.4,0,.2,1), padding .6s cubic-bezier(.4,0,.2,1); }
.ov .ov-today.gone { max-height: 0; opacity: 0; margin-bottom: 0; padding-top: 0; padding-bottom: 0; box-shadow: none; pointer-events: none; }
.ov .ov-today-mini { display: none; }
.ov .ov-today.mini { cursor: pointer; padding: 10px 18px; border-radius: 16px; }
.ov .ov-today.mini .ov-today-main { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.ov .ov-today.mini .ov-today-date, .ov .ov-today.mini .ov-today-line, .ov .ov-today.mini .ov-today-side, .ov .ov-today.mini .ov-refresh-ic, .ov .ov-today.mini::after { display: none !important; }
.ov .ov-today.mini .ov-hello { font-size: 17px; }
.ov .ov-today.mini .ov-today-mini { display: inline; font-size: 13.5px; font-weight: 600; color: rgba(255,255,255,.85); }
.ov .ov-today.mini .ov-today-mini::before { content: "· "; }
@media (prefers-reduced-motion: reduce) { .ov .ov-today { transition: none; } }
.ov .ov-hello { color: #fff; font-size: clamp(22px, 2.4vw, 28px); }
.ov .ov-hello-name { color: #fff3c2; }
.ov .ov-today .ov-hello, .ov .ov-today .ov-today-line, .ov .ov-today .ov-today-mini { text-shadow: 0 1px 2px rgba(0,70,20,.28); } /* white on iPhone green stays readable */
.ov .ov-today-line { color: rgba(255,255,255,.78); }
.ov .ov-today-line b { color: #fff; }
.ov .ov-today-side { position: relative; z-index: 1; }
.ov .ov-refresh { background: rgba(255,255,255,.1); color: #fff; box-shadow: inset 0 0 0 1px rgba(255,255,255,.16); }
.ov .ov-refresh:hover { background: rgba(255,255,255,.18); color: #fff; }
.ov .ov-refresh-ic { background: rgba(255,255,255,.12); border-color: rgba(255,255,255,.2); color: #fff; }
.ov .ov-since { color: rgba(255,255,255,.7); }
.ov .ov-since button { color: #f6d58f; }
.ov .ov-listing.ok { background: rgba(134,239,172,.16); color: #bbf7d0; }
.ov .ov-listing.warn { background: rgba(227,168,58,.2); color: #fde3a7; }
.ov .ov-listing.off { background: rgba(248,113,113,.2); color: #fecaca; }

/* numbers: brand tiles — earnings green, sessions deep green, new clients sage, rating gold */
.ov .ov-kpi.green { --k1: #55d273; --k2: #1c9c43; --kc: #1e9e44; --kc-b: #cfe3d6; }
.ov .ov-kpi.teal { --ov-teal: #0a6cff; --k1: #5ab0ff; --k2: #0a6cff; --kc: #0a6cff; --kc-b: #cfe3d6; }
.ov .ov-kpi.gold { --ov-gold: #0a9fb5; --k1: #5ee0e6; --k2: #0a9fb5; --kc: #0a8fa3; --kc-b: #d6e8dd; }
.ov .ov-kpi.amber { --k1: #ffcc4d; --k2: #ff9500; --kc: #d97a00; --kc-b: #f1dfb6; }
.ov .ov-kpis .ov-kpi { border-top: 1px solid #e8e5dc; background: #fff; }
.ov .ov-kpi-hint, .ov .ov-pct, .ov .ov-card-h a, .ov-dc-h > a > div { color: #14532d !important; }

/* to-do: gold for "soon", clay for "needs you", a green bar */
.ov .ov-todo li.warn::before { background: var(--cyt-gold); }
.ov .ov-todo li.bad::before { background: #c2410c; }
.ov .ov-todo li a, .ov .ov-todo-acts button { background: #eef5ef; color: #14532d; }
.ov .ov-todo li a:hover { background: #dcebdf; }
.ov .ov-bar { background: #ece9e0; }
.ov .ov-bar i { background: linear-gradient(90deg, #55d273, #1c9c43); }
.ov .ov-seg { background: #ece9e0; }
.ov .ov-seg button.on { color: #14532d; }

/* section titles: a small gold rule in front */
.ov .ov-sec-h { display: flex; align-items: center; gap: 10px; font-size: 20px; margin: 26px 2px 12px; }
.ov .ov-sec-h::before { content: ""; width: 22px; height: 3px; border-radius: 3px; background: var(--cyt-gold); }

/* supervision + reflection: one under the other, below the insights */
.ov .ov-care { display: grid; gap: 14px; grid-template-columns: minmax(0, 1fr); }
.ov .ov-care > * { margin: 0 !important; min-width: 0; }

/* phones: the band is shorter and keeps the date and the day's line */
@media (max-width: 640px) {
  .ov .ov-today { padding: 14px 16px; border-radius: 18px; margin-bottom: 12px; }
  .ov .ov-today-date { font-size: 10.5px; }
  .ov .ov-hello { font-size: 20px; }
  .ov .ov-sec-h { font-size: 18px; margin-top: 20px; }
}
/* next session: the header strip in brand green (was WhatsApp green), countdown pill in gold */
.ov .ov-next.hero .ov-next-top { background: linear-gradient(90deg, #27ad4f, #19933f); }
.ov .ov-next.hero .ov-next-k > span, .ov .ov-next.hero.live .ov-next-k > span { background: #f6d58f !important; color: #3d2a00 !important; }
.ov .ov-next.hero .ov-next-top .ov-mode, .ov .ov-next.hero .ov-next-top .ov-mode svg { color: #14532d !important; }
.ov .ov-next-cal span { background: linear-gradient(180deg, #27ad4f, #19933f) !important; color: #f6d58f !important; }
.ov .ov-next.hero .ov-btn.ghost:not(.ov-opens):not(.ov-assess-btn) { background: linear-gradient(180deg, #27ad4f, #19933f) !important; border-color: #19933f !important; color: #fff !important; }

/* reflection: warm gold instead of violet */
.ov .rjc { background: #fff; border: 1px solid #e8e5dc; box-shadow: 0 1px 2px rgba(11,23,18,.04), 0 14px 30px -24px rgba(15,61,36,.35); }
.ov .rjc:hover { border-color: #e3c47c; }
.ov .rjc-ic { background: linear-gradient(160deg, #ffcc4d, #ff9500); box-shadow: 0 10px 18px -10px #c98a1c; }
.ov .rjc em { color: #14532d; }
/* ── boxes (2026-12-02): one card language for every section ── */
.ov .ov-dc-h { padding: 16px 18px 14px; gap: 12px; border-bottom: 1px solid #f0ede5; }
.ov .ov-dc-ic { width: 38px; height: 38px; border-radius: 12px; }
.ov .ov-dc-t h3 { font-size: 16.5px; font-weight: 800; letter-spacing: -.02em; color: #0b1712; margin: 0; }
.ov .ov-dc-t small { display: block; margin-top: 1px; font-size: 12.5px; color: #7c8a83; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ov .ov-dc-t { flex: 1; min-width: 0; }
.ov .ov-dc-b { padding: 14px 18px 18px; }
.ov .ov-dc-b.flush { padding: 4px 0 8px; }
.ov .ov-cardlink { flex: none; display: inline-flex; align-items: center; gap: 4px; height: 30px; padding: 0 12px; border-radius: 999px; background: #eef5ef;
  color: #14532d; font-size: 12.5px; font-weight: 700; text-decoration: none; transition: background .15s; }
.ov .ov-cardlink:hover { background: #dcebdf; }
.ov .ov-cardlink svg { font-size: 15px; }

/* upcoming sessions: date tile · photo · name + time + mode · countdown */
.ov .ov-srow { display: flex; align-items: center; gap: 12px; margin: 0 18px; padding: 12px 0; transition: background .15s; }
.ov .ov-srow + .ov-srow { border-top: 1px solid #f0ede5; }
.ov .ov-sdate { flex: none; width: 46px; overflow: hidden; border-radius: 12px; background: #fff; text-align: center; box-shadow: 0 0 0 1px #e8e5dc, 0 4px 10px -8px rgba(10,108,255,.5); }
.ov .ov-sdate i { display: block; padding: 3px 0 2px; font-style: normal; font-size: 10px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: #fff; background: #209b46; }
.ov .ov-sdate b { display: block; padding: 3px 0 4px; font-size: 18px; font-weight: 800; color: #0b1712; line-height: 1.1; }
.ov .ov-sav { width: 40px !important; height: 40px !important; flex: none; background: #efe6e5 !important; box-shadow: 0 0 0 2px #fff, 0 0 0 3px #e8e5dc; }
.ov .ov-sav img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ov .ov-smain { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.ov .ov-smain b { font-size: 14.5px; font-weight: 700; color: #0b1712; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ov .ov-smain small { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: #4b5a52; font-weight: 500; }
.ov .ov-smain em { font-style: normal; font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: #eef5ef; color: #14532d; }
.ov .ov-smain em.off { background: #f6efe0; color: #8a5a0c; }
.ov .ov-suntil { flex: none; font-size: 12px; font-weight: 700; color: #7c8a83; padding: 5px 10px; border-radius: 999px; background: #f4f1e9; white-space: nowrap; }
.ov .ov-srow.soon .ov-suntil { background: #f6d58f; color: #3d2a00; }

/* reviews: a gold summary, then each review as a quote */
.ov .ov-rv-sum { display: flex; align-items: center; gap: 14px; padding: 14px 16px; border-radius: 16px; background: linear-gradient(135deg, #fbf1d9, #fdf8ec); box-shadow: inset 0 0 0 1px #f0dfb4; margin-bottom: 6px; }
.ov .ov-rv-sum > b { font-size: 36px; font-weight: 800; letter-spacing: -.03em; color: #0b1712; line-height: 1; }
.ov .ov-rv-sum small { display: block; margin-top: 3px; font-size: 12.5px; color: #7a6a4f; }
.ov .ov-rv-stars { display: inline-flex; }
.ov .ov-rv-stars svg { font-size: 15px; color: #e8e2d2; }
.ov .ov-rv-stars.big svg { font-size: 20px; }
.ov .ov-rv-stars svg.on { color: #e3a83a; }
.ov .ov-rv-item { display: flex; gap: 12px; margin: 0; padding: 14px 2px 2px; }
.ov .ov-rv-item + .ov-rv-item { margin-top: 12px; border-top: 1px solid #f0ede5; }
.ov .ov-rv-av { flex: none; width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; background: #eef5ef; color: #14532d; font-weight: 800; font-size: 14px; }
.ov .ov-rv-item > div:last-child { min-width: 0; flex: 1; }
.ov .ov-rv-who { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ov .ov-rv-who b { font-size: 14px; color: #0b1712; }
.ov .ov-rv-txt { margin: 4px 0 0; font-size: 13.5px; line-height: 1.5; color: #4b5a52; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ov .ov-rv-pg { margin: 12px -18px -18px; }

/* invoices: initial · client + invoice no. · your share */
.ov .ov-irow { display: flex; align-items: center; gap: 12px; margin: 0 18px; padding: 12px 0; }
.ov .ov-irow + .ov-irow { border-top: 1px solid #f0ede5; }
.ov .ov-iav { flex: none; width: 38px; height: 38px; border-radius: 12px; display: grid; place-items: center; font-weight: 800; font-size: 15px; color: #14532d; background: linear-gradient(160deg, #eef5ef, #dcebdf); }
.ov .ov-imain { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.ov .ov-imain b { font-size: 14px; font-weight: 700; color: #0b1712; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ov .ov-imain small { font-size: 12px; color: #7c8a83; }
.ov .ov-iamt { flex: none; text-align: right; display: flex; flex-direction: column; gap: 2px; }
.ov .ov-iamt b { font-size: 15px; font-weight: 800; color: #14532d; }
.ov .ov-iamt small { font-size: 11.5px; color: #7c8a83; }

/* load error strip */
.ov .ov-loaderr { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin: 0 0 14px; padding: 12px 16px; border-radius: 16px;
  background: #fff4ec; border: 1px solid #f6d3bd; color: #8a3a12; font-size: 13.5px; font-weight: 600; }
.ov .ov-loaderr button { border: 0; height: 34px; padding: 0 14px; border-radius: 999px; background: #e8622c; color: #fff; font: inherit; font-weight: 700; cursor: pointer; }
.ov .ov-loaderr button:disabled { opacity: .6; }
.ov .ov-todo-wait { display: grid; place-items: center; min-height: 140px; color: #7c8a83; font-size: 13.5px; }

/* empty lists */
.ov .ov-empty { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 34px 16px; text-align: center; }
.ov .ov-empty span { width: 54px; height: 54px; border-radius: 50%; display: grid; place-items: center; background: #f4f1e9; color: #9fb3a7; }
.ov .ov-empty span svg { font-size: 28px; }
.ov .ov-empty p { margin: 0; font-size: 13.5px; font-weight: 600; color: #7c8a83; }

/* numbers: a faint wash of each card's colour at the foot */
.ov .ov-kpis .ov-kpi { background: linear-gradient(180deg, #fff 58%, color-mix(in srgb, var(--kc-b, #e8e5dc) 45%, #fff) 100%); }

/* messages: same card language */
.ov .chw { background: #fff; border: 1px solid #e8e5dc; border-radius: 20px; box-shadow: 0 1px 2px rgba(11,23,18,.04), 0 14px 30px -24px rgba(15,61,36,.35); padding: 0; overflow: hidden; }
.ov .chw-h { margin: 0; padding: 16px 18px 14px; border-bottom: 1px solid #f0ede5; gap: 12px; }
.ov .chw-h b { font-size: 16.5px; font-weight: 800; color: #0b1712; }
.ov .chw-ic { width: 38px; height: 38px; border-radius: 12px; display: grid; place-items: center; font-size: 0 !important; background: linear-gradient(160deg, #55d273, #1c9c43) !important; box-shadow: 0 6px 12px -7px #14532d; }
.ov .chw-ic::before { content: ""; width: 20px; height: 20px; background: #fff;
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM6 9h12v2H6zm8 5H6v-2h8zm4-6H6V6h12z'/%3E%3C/svg%3E") center/contain no-repeat;
          mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM6 9h12v2H6zm8 5H6v-2h8zm4-6H6V6h12z'/%3E%3C/svg%3E") center/contain no-repeat; }
.ov .chw-all { margin-left: auto; display: inline-flex; align-items: center; height: 30px; padding: 0 12px; border-radius: 999px; background: #eef5ef; color: #14532d !important; font-size: 12.5px; font-weight: 700; text-decoration: none; }
.ov .chw-muted { margin: 0; padding: 16px 18px 18px; font-size: 13.5px; color: #7c8a83; }
.ov .chw ul { padding: 6px 10px 10px; }

/* performance: the chart sits inside the card without a second frame */
.ov .ov-insight-grid .ov-dc-b.flush > div { border: 0 !important; box-shadow: none !important; border-radius: 0 !important; }
.ov .ov-compare { padding: 10px 18px 0; font-size: 13px; color: #4b5a52; }

@media (max-width: 640px) {
  .ov .ov-dc-h { padding: 14px 14px 12px; }
  .ov .ov-dc-b { padding: 12px 14px 14px; }
  .ov .ov-srow, .ov .ov-irow { margin: 0 14px; padding: 11px 0; gap: 10px; }
  .ov .ov-sdate { width: 42px; }
  .ov .ov-sav { width: 36px !important; height: 36px !important; }
  .ov .ov-rv-pg { margin: 12px -14px -14px; }
}
`;

const UI = {
  page: "#f8faf9",
  text: "#0b1712",
  muted: "#5b6b7c",
  faint: "#8a978f",
  line: "#eef2f0",
  cardBorder: "1px solid #e4ece7",
  cardRadius: 12,
  cardShadow: "0 1px 2px rgba(15,23,42,.04), 0 10px 26px rgba(15,23,42,.06)",
  green: {
    d900: "#0f3d24",
    d800: "#134e2b",
    main: "#14532d",
    mid: "#1f9d57",
    bright: "#22c55e",
    light: "#4ade80",
    bg: "#f0fdf4",
    tint: "#e7f6ec",
  },
  gold: "#b8860b",
  goldBg: "#fffbeb",
  danger: "#dc2626",
};

/* ── data helpers ─────────────────────────────────────────────── */
function getNum(v) {
  if (v === null || v === undefined || v === "") return 0;
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (typeof v === "object" && v.$numberDecimal !== undefined)
    return parseFloat(v.$numberDecimal) || 0;
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}
const inr = (v) => "₹" + Math.round(getNum(v)).toLocaleString("en-IN");

function safeDate(d) {
  const dt = new Date(d);
  return isNaN(dt.getTime()) ? null : dt;
}
function fmtDate(d) {
  const dt = safeDate(d);
  return dt
    ? dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })
    : "—";
}
function fmtTime(d) {
  const dt = safeDate(d);
  return dt
    ? dt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" })
    : "—";
}
function fmtShortDate(d) {
  const dt = safeDate(d);
  return dt ? dt.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }) : "—";
}
function timeUntil(dateStr) {
  const dt = safeDate(dateStr);
  if (!dt) return "";
  const diff = dt - new Date();
  if (diff <= 0) return "Now";
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (h > 48) return `${Math.floor(h / 24)}d`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

/* ── animated count-up (respects reduced-motion) ─────────────── */
function useCountUp(end, duration = 1200) {
  const [count, setCount] = React.useState(0);
  const raf = React.useRef(null);
  React.useEffect(() => {
    cancelAnimationFrame(raf.current);
    const target = Number.isFinite(end) ? end : 0;
    if (!target) {
      setCount(0);
      return;
    }
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setCount(target);
      return;
    }
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min((now - t0) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setCount(Math.floor(eased * target));
      if (p < 1) raf.current = requestAnimationFrame(step);
      else setCount(target);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [end, duration]);
  return count;
}

// to-do wording for each missing profile item
const TODO_LABEL = { "Basic info": "Complete your basic info", "Profile photo": "Add a profile photo", "Availability set": "Set your availability", "Fee configured": "Set your session fees", "Payment details": "Add payout (bank / UPI) details", "Google Meet": "Connect Google Calendar for automatic Meet links" };

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/* ══════════════════════════════════════════════════════════════════
   REUSABLE PIECES
════════════════════════════════════════════════════════════════════ */

/** Card shell — every dashboard widget sits in one of these. Styled like an iPhone widget (DASH_CSS .ov-dc):
    a coloured app-icon tile (tone), a short title, an optional one-line sub, and the action on the right. */
const TONES = { green: ["#55d273", "#1c9c43"], blue: ["#5ab0ff", "#0a6cff"], orange: ["#ffcc4d", "#ff9500"], purple: ["#ffcc4d", "#ff9500"], pink: ["#ff8a9a", "#ff2d55"], teal: ["#5ee0e6", "#0a9fb5"] };
function DashCard({ icon: Icon, title, sub, action, disablePad = false, children, tone = "green" }) {
  const [a, b] = TONES[tone] || TONES.green;
  return (
    <section className="ov-dc" style={{ "--t1": a, "--t2": b }}>
      {title && (
        <div className="ov-dc-h">
          {Icon && <span className="ov-dc-ic" aria-hidden="true"><Icon /></span>}
          <div className="ov-dc-t"><h3>{title}</h3>{sub && <small>{sub}</small>}</div>
          {action}
        </div>
      )}
      <div className={`ov-dc-b${disablePad ? " flush" : ""}`}>{children}</div>
    </section>
  );
}

/** "View all →" link used in card headers: a small brand pill. */
function CardLink({ href, label = "View all" }) {
  return (
    <Link href={href} className="ov-cardlink">
      {label}<ArrowForwardRoundedIcon />
    </Link>
  );
}

/** KPI stat card. */
function StatCard({ icon: Icon, label, value, isCurrency, accent = UI.green.main, accentDark = UI.green.d900, loading, trend, trendUp }) {
  const counted = useCountUp(loading ? 0 : getNum(value));
  const display = loading ? null : isCurrency ? `₹${counted.toLocaleString("en-IN")}` : String(counted);

  return (
    <Box
      sx={{
        borderRadius: `${UI.cardRadius}px`,
        background: "#fff",
        border: UI.cardBorder,
        overflow: "hidden",
        boxShadow: UI.cardShadow,
        transition: "transform .22s cubic-bezier(.2,.8,.2,1), box-shadow .22s ease",
        "&:hover": { transform: "translateY(-4px)", boxShadow: `0 8px 16px rgba(15,23,42,.06), 0 22px 40px ${accent}28` },
      }}
    >
      <Box sx={{ height: 3, background: accent }} />
      <Box sx={{ p: { xs: "12px 13px 13px", md: "14px 16px 15px" } }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.25 }}>
          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: "9px",
              background: `linear-gradient(135deg, ${accent}, ${accentDark})`,
              boxShadow: `0 4px 10px -3px ${accent}66`,
              display: "grid",
              placeItems: "center",
            }}
          >
            <Icon sx={{ fontSize: 17, color: "#fff", filter: "drop-shadow(0 1px 1px rgba(0,0,0,.18))" }} />
          </Box>
          {trend && !loading && (
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.3,
                background: trendUp !== false ? UI.green.bg : "#fef2f2",
                border: `1px solid ${trendUp !== false ? "#bbf7d0" : "#fecaca"}`,
                borderRadius: "5px",
                px: 0.7,
                py: 0.3,
              }}
            >
              {trendUp !== false ? (
                <TrendingUpRoundedIcon sx={{ fontSize: 10, color: "#16a34a" }} />
              ) : (
                <TrendingDownRoundedIcon sx={{ fontSize: 10, color: UI.danger }} />
              )}
              <Typography sx={{ fontSize: "8.5px", fontWeight: 800, color: trendUp !== false ? "#16a34a" : UI.danger }}>
                {trend}
              </Typography>
            </Box>
          )}
        </Box>
        {loading ? (
          <Skeleton width={72} height={24} sx={{ borderRadius: "4px", mb: 0.5 }} />
        ) : (
          <Typography
            sx={{
              fontWeight: 800,
              color: UI.text,
              fontSize: { xs: "17px", md: "19px" },
              lineHeight: 1,
              letterSpacing: "-0.4px",
              mb: 0.5,
            }}
          >
            {display}
          </Typography>
        )}
        <Typography sx={{ color: UI.muted, fontSize: "9.5px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.5px" }}>
          {label}
        </Typography>
      </Box>
    </Box>
  );
}

/** One session row — used for the upcoming list. */
// illustrated avatar for clients without a photo (2026-11-19, owner's pick): female / male art, neutral when gender is unknown
const AV_ART = { f: "/images/avatars/client-female.webp", m: "/images/avatars/client-male.webp", n: "/images/avatars/client-neutral.svg" };
function genderKey(g) {
  const v = String(g || "").trim().toLowerCase();
  if (/^(f|female|woman|girl|lady)$/.test(v)) return "f";
  if (/^(m|male|man|boy)$/.test(v)) return "m";
  return "n";
}

function SessionRow({ s, last }) {
  const gk = genderKey(s.raw?.client?.gender || s.raw?.gender);
  const until = timeUntil(s.date);
  const soon = until === "Now" || (until && /^\d+m$/.test(until));
  const dt = safeDate(s.date);
  const wd = dt ? dt.toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" }) : "";
  const day = dt ? dt.toLocaleDateString("en-IN", { day: "numeric", timeZone: "Asia/Kolkata" }) : "—";
  const offline = /offline|in.?person/i.test(s.badge || "");
  return (
    <div className={`ov-srow${last ? " last" : ""}${soon ? " soon" : ""}`}>
      <span className="ov-sdate"><i>{wd}</i><b>{day}</b></span>
      <Avatar src={s.imgSrc || undefined} alt={s.name} className="ov-sav">
        <img src={AV_ART[gk]} alt="" width="40" height="40" loading="lazy" />
      </Avatar>
      <span className="ov-smain">
        <b>{s.name}</b>
        <small>{fmtTime(s.date)}<em className={offline ? "off" : ""}>{s.badge || "Online"}</em></small>
      </span>
      {until && <span className="ov-suntil">{until === "Now" ? "Now" : `in ${until}`}</span>}
    </div>
  );
}

/** Empty-state block for lists. */
function EmptyState({ icon: Icon, text }) {
  return (
    <div className="ov-empty">
      <span><Icon /></span>
      <p>{text}</p>
    </div>
  );
}

/** Profile-strength ring + checklist. */
function ProfileStrength({ pct, checks }) {
  return (
    <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 2, alignItems: "center" }}>
      <Box sx={{ position: "relative", width: 92, height: 92, flexShrink: 0 }}>
        <CircularProgress
          variant="determinate"
          value={100}
          size={92}
          thickness={4}
          sx={{ color: UI.green.tint, position: "absolute", left: 0 }}
        />
        <CircularProgress
          variant="determinate"
          value={pct}
          size={92}
          thickness={4}
          sx={{ color: UI.green.mid, position: "absolute", left: 0, "& .MuiCircularProgress-circle": { strokeLinecap: "round" } }}
        />
        <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
          <Typography sx={{ fontSize: "20px", fontWeight: 800, color: UI.green.d800, lineHeight: 1 }}>{pct}%</Typography>
        </Box>
      </Box>
      <Box sx={{ flex: 1, width: "100%" }}>
        {checks.map((c) => (
          <Box key={c.label} sx={{ display: "flex", alignItems: "center", gap: 1, py: 0.5 }}>
            {c.done ? (
              <CheckCircleRoundedIcon sx={{ fontSize: 16, color: UI.green.mid }} />
            ) : (
              <RadioButtonUncheckedRoundedIcon sx={{ fontSize: 16, color: "#d6d3c9" }} />
            )}
            <Typography
              sx={{ fontSize: "12px", fontWeight: 600, color: c.done ? UI.muted : UI.text, flex: 1 }}
            >
              {c.label}
            </Typography>
            {!c.done && (
              <Link href={c.href || "/settings"} style={{ textDecoration: "none" }}>
                <Typography sx={{ fontSize: "10.5px", fontWeight: 800, color: UI.green.main }}>Add</Typography>
              </Link>
            )}
          </Box>
        ))}
      </Box>
    </Box>
  );
}

/** Reviews summary + a couple of recent ones. */
function ReviewsBlock({ reviews }) {
  const pg = usePager(reviews, 2);
  if (!reviews.length) return <EmptyState icon={RateReviewRoundedIcon} text="No reviews yet" />;
  const avg = reviews.reduce((x, r) => x + (r.rating || 0), 0) / reviews.length;
  const stars = (n, cls) => <span className={cls}>{[1, 2, 3, 4, 5].map((i) => <StarRateRoundedIcon key={i} className={i <= Math.round(n) ? "on" : ""} />)}</span>;
  return (
    <div className="ov-rv">
      <div className="ov-rv-sum">
        <b>{avg.toFixed(1)}</b>
        <div>{stars(avg, "ov-rv-stars big")}<small>{reviews.length} review{reviews.length > 1 ? "s" : ""} from your clients</small></div>
      </div>
      {pg.items.map((r, i) => (
        <div key={r._id || i} className="ov-rv-item">
          <span className="ov-rv-av">{(r.name || "C").charAt(0).toUpperCase()}</span>
          <div>
            <div className="ov-rv-who"><b>{r.name || "Client"}</b>{stars(r.rating, "ov-rv-stars")}</div>
            <p className="ov-rv-txt">{r.description}</p>
          </div>
        </div>
      ))}
      {pg.pages > 1 && <div className="ov-rv-pg"><Pager pg={pg} compact /></div>}
    </div>
  );
}

// A session stays "next"/"upcoming" until an hour after its start time; older
// bookings that were simply never marked Completed are history, not upcoming.
const SESSION_WINDOW_MS = 60 * 60 * 1000;

/** Dashboard header — greeting, today at a glance, and the next session's Join. */
// Time-of-day greeting. Needs a real clock: this page is pre-rendered at
// build time, so computing it during SSR froze the build hour into the HTML
// and the browser's hydration (e.g. "afternoon" vs "morning") mismatched.
// Until the client clock is set, show a neutral greeting.
function greetingFor(d) {
  if (!d) return "Welcome back";
  const h = Number(d.toLocaleString("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Kolkata" }));
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

const HDR = {
  bg: `radial-gradient(120% 140% at 100% 0%, rgba(74,222,128,.22) 0%, transparent 55%), linear-gradient(135deg, ${UI.green.d900} 0%, ${UI.green.d800} 55%, #17663a 100%)`,
  gold: "#f2c94c",
  soft: "rgba(255,255,255,.72)",
  faint: "rgba(255,255,255,.5)",
  glass: "rgba(255,255,255,.09)",
  glassLine: "rgba(255,255,255,.16)",
};

function HeaderChip({ icon: Icon, label, value }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexShrink: 0, background: HDR.glass, border: `1px solid ${HDR.glassLine}`, borderRadius: "12px", px: 1.25, py: 0.9, backdropFilter: "blur(6px)" }}>
      <Box sx={{ width: 30, height: 30, borderRadius: "9px", background: "rgba(242,201,76,.16)", color: HDR.gold, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon sx={{ fontSize: 17 }} />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontSize: "10px", fontWeight: 700, color: HDR.faint, textTransform: "uppercase", letterSpacing: ".6px", lineHeight: 1.2, whiteSpace: "nowrap" }}>{label}</Typography>
        <Typography sx={{ fontSize: "15px", fontWeight: 800, color: "#fff", lineHeight: 1.3, whiteSpace: "nowrap" }}>{value}</Typography>
      </Box>
    </Box>
  );
}

function SincePicker({ since, saving, onChange }) {
  return since ? (
    <>
      <Typography sx={{ fontSize: "12px", color: HDR.soft, fontWeight: 600 }}>
        Overview since {fmtShortDate(since)} {safeDate(since)?.getFullYear()}
      </Typography>
      <Box component="button" type="button" disabled={saving} onClick={() => onChange(null)}
        sx={{ border: 0, background: "none", p: 0, fontSize: "12px", fontWeight: 700, color: HDR.gold, cursor: "pointer", textDecoration: "underline" }}>
        Show all-time
      </Box>
    </>
  ) : (
    <Box component="button" type="button" disabled={saving} onClick={() => onChange("month")}
      sx={{ border: `1px solid ${HDR.glassLine}`, background: HDR.glass, color: "#fff", borderRadius: "9px", px: 1.25, py: 0.7, fontSize: "12px", fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 0.5, "&:hover": { background: "rgba(255,255,255,.16)" } }}>
      <RefreshRoundedIcon sx={{ fontSize: 15 }} /> Start fresh from this month
    </Box>
  );
}

function DashHeader({
  name, firstName, avatarSrc, verified, profileId, clockTime,
  todaySessions, todayRevenue, nextSession, refreshing, lastRefreshed, onRefresh,
  loading, since, savingSince, onChangeSince,
}) {
  const until = nextSession ? timeUntil(nextSession.date) : "";
  // Join goes gold from 10 min before start (and while the session runs).
  const joinLive = !!nextSession && (until === "Now" || (/^\d+m$/.test(until) && parseInt(until, 10) <= 10));
  const dateLabel = clockTime
    ? clockTime.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" })
    : "";
  const todayLine = todaySessions > 0
    ? `${todaySessions} session${todaySessions > 1 ? "s" : ""} today`
    : "No sessions today";
  const nextLine = nextSession
    ? `Next: ${nextSession.name} · ${fmtShortDate(nextSession.date)}, ${fmtTime(nextSession.date)}`
    : "";

  return (
    <Box sx={{ position: "relative", overflow: "hidden", background: HDR.bg, borderRadius: `${UI.cardRadius + 4}px`, boxShadow: "0 18px 40px -22px rgba(15,61,36,.55)", mb: { xs: 1.5, md: 2 }, p: { xs: 2, sm: 2.5, md: 3 }, color: "#fff" }}>
      {/* soft decorative rings */}
      <Box sx={{ position: "absolute", top: -70, right: -50, width: 220, height: 220, borderRadius: "50%", border: "1px solid rgba(255,255,255,.08)", pointerEvents: "none" }} />
      <Box sx={{ position: "absolute", top: -30, right: 40, width: 120, height: 120, borderRadius: "50%", background: "rgba(255,255,255,.04)", pointerEvents: "none" }} />
      <Box sx={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 3, background: `linear-gradient(90deg, transparent, ${HDR.gold}, transparent)`, opacity: 0.55, pointerEvents: "none" }} />

      {/* row 1 — who + today, Join on the right (full width below on phones) */}
      <Box sx={{ position: "relative", display: "flex", alignItems: { xs: "flex-start", sm: "center" }, gap: { xs: 1.5, md: 2 }, flexWrap: { xs: "wrap", sm: "nowrap" } }}>
        <Box sx={{ position: "relative", width: { xs: 52, md: 62 }, height: { xs: 52, md: 62 }, flexShrink: 0 }}>
          <Box component="img" src={avatarSrc} alt={name}
            onError={(e) => { e.target.onerror = null; e.target.src = defaultProfile; }}
            sx={{ width: "100%", height: "100%", borderRadius: "14px", objectFit: "cover", display: "block", border: "2px solid rgba(242,201,76,.7)" }} />
          <Box sx={{ position: "absolute", bottom: -3, right: -3, width: 14, height: 14, borderRadius: "50%", background: UI.green.light, border: `2.5px solid ${UI.green.d900}` }} />
        </Box>

        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography sx={{ fontSize: "11.5px", fontWeight: 600, color: HDR.faint, mb: 0.3, letterSpacing: ".2px" }}>{dateLabel}</Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.9, flexWrap: "wrap" }}>
            <Typography component="h1" sx={{ fontSize: { xs: 19, sm: 21, md: 25 }, fontWeight: 800, color: "#fff", lineHeight: 1.2, m: 0 }}>
              {greetingFor(clockTime)}, {firstName}
            </Typography>
            {verified && (
              <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.4, background: "rgba(242,201,76,.16)", color: HDR.gold, border: "1px solid rgba(242,201,76,.35)", borderRadius: "999px", px: 0.9, py: 0.2, fontSize: "10.5px", fontWeight: 800 }}>
                <CheckCircleRoundedIcon sx={{ fontSize: 13 }} /> Verified
              </Box>
            )}
          </Box>
          <Typography sx={{ fontSize: { xs: 12.5, md: 13.5 }, color: HDR.soft, fontWeight: 600, mt: 0.5 }}>
            {loading ? "Loading your day…" : (
              <>
                {todayLine}
                {nextLine && (
                  <Box component="span" sx={{ display: { xs: "block", sm: "inline" } }}>
                    <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}> · </Box>
                    {nextLine}
                  </Box>
                )}
              </>
            )}
          </Typography>
        </Box>

        <Box sx={{ display: "flex", flexDirection: "column", alignItems: { xs: "stretch", sm: "flex-end" }, gap: 0.9, flexShrink: 0, width: { xs: "100%", sm: "auto" } }}>
          <Link href="/appointments" style={{ textDecoration: "none" }}>
            <Box sx={{
              display: "flex", alignItems: "center", justifyContent: "center", gap: 0.75,
              borderRadius: "11px", px: 2.25, py: 1.15, fontSize: "13px", fontWeight: 800, whiteSpace: "nowrap",
              transition: "transform .15s, background .2s",
              "&:hover": { transform: "translateY(-1px)" },
              ...(joinLive
                ? { background: HDR.gold, color: UI.green.d900, boxShadow: "0 0 0 4px rgba(242,201,76,.25)" }
                : { background: "#fff", color: UI.green.d800, boxShadow: "0 8px 18px -10px rgba(0,0,0,.45)" }),
            }}>
              {nextSession ? <VideocamRoundedIcon sx={{ fontSize: 18 }} /> : <EventAvailableRoundedIcon sx={{ fontSize: 18 }} />}
              {nextSession ? (joinLive ? "Join session" : `Next in ${until}`) : "View schedule"}
            </Box>
          </Link>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: { xs: "space-between", sm: "flex-end" }, gap: 1.5 }}>
            <Box component="button" type="button" onClick={onRefresh} disabled={refreshing}
              sx={{ border: 0, background: "none", p: 0, display: "inline-flex", alignItems: "center", gap: 0.5, fontSize: "11px", fontWeight: 600, color: HDR.faint, cursor: "pointer", "&:hover": { color: "#fff" } }}>
              {refreshing ? <CircularProgress size={11} sx={{ color: HDR.faint }} /> : <RefreshRoundedIcon sx={{ fontSize: 14 }} />}
              {lastRefreshed ? `Updated ${lastRefreshed.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" })}` : "Loading…"}
            </Box>
            {profileId && (
              <Link href={`/view-profile/${profileId}`} target="_blank" style={{ textDecoration: "none" }}>
                <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.4, fontSize: "11px", fontWeight: 800, color: HDR.gold }}>
                  Public profile <OpenInNewRoundedIcon sx={{ fontSize: 12 }} />
                </Box>
              </Link>
            )}
          </Box>
        </Box>
      </Box>

      {/* row 2 — today at a glance (chips scroll sideways on phones) + overview period */}
      <Box sx={{ position: "relative", mt: { xs: 1.75, md: 2.25 }, display: "flex", alignItems: "center", gap: 1 }}>
        <Box sx={{ display: "flex", gap: 1, overflowX: "auto", flex: 1, minWidth: 0, scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}>
          <HeaderChip icon={EventRepeatRoundedIcon} label="Today's sessions" value={loading ? "—" : todaySessions} />
          <HeaderChip icon={PaymentsRoundedIcon} label="Today's earnings" value={loading ? "—" : `₹${Number(todayRevenue || 0).toLocaleString("en-IN")}`} />
          <HeaderChip icon={ScheduleRoundedIcon} label="Next session" value={loading ? "—" : nextSession ? (until === "Now" ? "Now" : `in ${until}`) : "None"} />
        </Box>
        {!loading && (
          <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 1, flexShrink: 0 }}>
            <SincePicker since={since} saving={savingSince} onChange={onChangeSince} />
          </Box>
        )}
      </Box>
      {!loading && (
        <Box sx={{ position: "relative", display: { xs: "flex", md: "none" }, justifyContent: "flex-end", alignItems: "center", gap: 1, mt: 1.25 }}>
          <SincePicker since={since} saving={savingSince} onChange={onChangeSince} />
        </Box>
      )}
    </Box>
  );
}

/* ══════════════════════════════════════════════════════════════════
   WELCOME OVERLAY (first visit)
════════════════════════════════════════════════════════════════════ */
function WelcomeOverlay({ name, leaving, onDismiss }) {
  return (
    <Box
      className="tw-welcome"
      sx={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        animation: `${leaving ? "wOut" : "wIn"} 0.5s ease forwards`,
        "@keyframes wIn": { from: { opacity: 0 }, to: { opacity: 1 } },
        "@keyframes wOut": { from: { opacity: 1 }, to: { opacity: 0 } },
      }}
    >
      <Box sx={{ position: "absolute", inset: 0, background: `linear-gradient(140deg,#041610 0%,#0c3520 30%,#145e2e 65%,#1a7540 100%)` }} />
      <Box sx={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(rgba(255,255,255,0.05) 1px,transparent 1px)", backgroundSize: "22px 22px" }} />
      <Box sx={{ position: "relative", textAlign: "center", px: { xs: 3, md: 6 }, maxWidth: 560 }}>
        <Typography sx={{ fontSize: { xs: "10px", md: "11px" }, fontWeight: 800, color: "rgba(255,255,255,0.3)", letterSpacing: "3px", textTransform: "uppercase", mb: { xs: 3, md: 4 }, animation: "wUp 0.5s ease 0.2s both", "@keyframes wUp": { from: { opacity: 0, transform: "translateY(14px)" }, to: { opacity: 1, transform: "none" } } }}>
          Choose Your Therapist
        </Typography>
        <Typography sx={{ fontSize: { xs: "1rem", md: "1.2rem" }, fontWeight: 400, color: "rgba(255,255,255,0.45)", mb: 0.5, animation: "wUp 0.5s ease 0.5s both" }}>
          Welcome,
        </Typography>
        <Typography sx={{ fontSize: { xs: "3rem", md: "4.5rem" }, fontWeight: 900, color: "#fff", lineHeight: 1, letterSpacing: { xs: "-1.5px", md: "-3px" }, mb: { xs: 2, md: 2.5 }, animation: "wScale 0.65s cubic-bezier(.34,1.56,.64,1) 0.75s both", "@keyframes wScale": { from: { opacity: 0, transform: "scale(0.82)" }, to: { opacity: 1, transform: "scale(1)" } } }}>
          {name}
        </Typography>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1, mb: { xs: 4, md: 5 }, animation: "wUp 0.5s ease 1.25s both" }}>
          <Box sx={{ width: 8, height: 8, borderRadius: "50%", background: "#e3a83a", boxShadow: "0 0 0 4px rgba(212,175,55,0.22)" }} />
          <Typography sx={{ fontSize: { xs: "13px", md: "14px" }, color: "rgba(255,255,255,0.45)", fontWeight: 500 }}>
            Your dashboard is ready
          </Typography>
        </Box>
        <Box onClick={onDismiss} sx={{ display: "inline-flex", alignItems: "center", gap: 1.5, background: "rgba(212,175,55,0.14)", border: "1.5px solid rgba(212,175,55,0.4)", borderRadius: "8px", px: { xs: 3.5, md: 5 }, py: { xs: 1.5, md: 1.8 }, cursor: "pointer", transition: "all .2s", animation: "wUp 0.5s ease 1.55s both", "&:hover": { background: "rgba(212,175,55,0.22)", transform: "scale(1.04)" } }}>
          <Typography sx={{ fontSize: { xs: "14px", md: "16px" }, fontWeight: 700, color: "#fff" }}>Enter Dashboard</Typography>
          <Typography sx={{ fontSize: { xs: "16px", md: "18px" }, color: "#e3a83a" }}>→</Typography>
        </Box>
      </Box>
    </Box>
  );
}

/* ══════════════════════════════════════════════════════════════════
   MAIN PAGE
════════════════════════════════════════════════════════════════════ */
// To-do line for each step of buying the Clinical Assessments add-on (none once active)
const ADDON_TODO = {
  details: ["⭐ Offer clinical assessments to your clients (PHQ-9, GAD-7…) — earn on every report", "Get it"],
  rejected: ["Clinical Assessments: CYT sent your details back — please update them", "Update"],
  review: ["Clinical Assessments: your details are waiting for CYT approval", "View"],
  consent: ["✓ Clinical Assessments approved — sign the informed consent", "Sign"],
  payment: ["Clinical Assessments: last step — pay to activate", "Pay"],
};

export default function TherapistDashboard() {
  const [mounted, setMounted] = React.useState(false);
  // first-ever visit: a short welcome — first in the popup queue (utils/popup-queue.js)
  const [wantWelcome, setWantWelcome] = React.useState(false);
  const showWelcome = usePopupTurn("welcome", wantWelcome);
  const [welcLeaving, setWelcLeaving] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [nextLoading, setNextLoading] = React.useState(true); // bookings arrive before the totals
  const [doneBookings, setDoneBookings] = React.useState(null); // → "reflect on this session?" popup
  const [refreshing, setRefreshing] = React.useState(false);
  const [lastRefreshed, setLastRefreshed] = React.useState(null);
  // "Couldn't load": the bookings call failed. A failed auto-refresh keeps what's on screen (2026-12-02 bug fix:
  // one network blip used to wipe the page to "No upcoming sessions · ₹0" for a minute)
  const [loadErr, setLoadErr] = React.useState(false);
  const hasDataRef = React.useRef(false);
  const [clockTime, setClockTime] = React.useState(null);

  const [stats, setStats] = React.useState({
    totalEarnings: 0, monthEarnings: 0, upcoming: 0, totalClients: 0,
    todayClients: 0, todaySessions: 0, todayRevenue: 0, pendingCount: 0, completedCount: 0,
    completionRate: 0, monthGrowth: null, monthGrowthUp: true,
    monthSessions: 0, lastMonthSessions: 0, newClients: 0,
  });
  const [weeklyData, setWeeklyData] = React.useState([]);
  const [monthlyData, setMonthlyData] = React.useState([]);
  const [upcomingSessions, setUpcomingSessions] = React.useState([]);
  const [nextSession, setNextSession] = React.useState(null);
  const [invoices, setInvoices] = React.useState([]);
  const [myReviews, setMyReviews] = React.useState([]);
  const upPg = usePager(upcomingSessions, 4); // 4 on Home, the rest on Appointments (View all)
  const invPg = usePager(invoices, 3); // the latest 3 on Home (View all has the rest), so the row with Upcoming stays level
  // Overview "start fresh" date (server-side, per therapist); null = all-time.
  const [since, setSince] = React.useState(null);
  const [savingSince, setSavingSince] = React.useState(false);

  const { therapistInfo, paymentStore, setMultiplePaymentStore } = useTherapistStore();
  // saved bank / UPI details: the store only fills them when Settings → Payments is opened,
  // so load them here too (otherwise a refresh shows "Add payout details" even when saved)
  const [payoutLoaded, setPayoutLoaded] = React.useState(false);
  React.useEffect(() => {
    let alive = true;
    fetchById(getAccountDetailsUrl)
      .then((r) => { if (alive && r?.data && Object.keys(r.data).length) setMultiplePaymentStore(r.data); })
      .catch(() => {})
      .finally(() => alive && setPayoutLoaded(true));
    return () => { alive = false; };
  }, [setMultiplePaymentStore]);

  React.useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined" && !localStorage.getItem("cyt_th_welcomed")) setWantWelcome(true);
    setClockTime(new Date());
    const iv = setInterval(() => setClockTime(new Date()), 60000);
    return () => clearInterval(iv);
  }, []);

  const load = React.useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      // bookings first: the Next session card and the week strip only need them
      const bookingsP = fetchBookingsShared(isRefresh ? 0 : 15000);
      const othersP = Promise.allSettled([
        fetchById(GetMyWorkshopBooking),
        fetchById(GetDashboardDataUrl),
        fetchById(`${GetMyReviewsUrl}?limit=200`), // all of them, so the average is right
      ]);
      const [bookingsRes] = await Promise.allSettled([bookingsP]);
      if (!isRefresh && bookingsRes.status === "fulfilled" && bookingsRes.value?.status) {
        const t0 = Date.now();
        const early = (bookingsRes.value.data || [])
          .filter((b) => b.status !== "Completed" && b.status !== "Cancelled")
          .filter((b) => { const d = safeDate(b.booking_date); return d && d.getTime() >= t0 - SESSION_WINDOW_MS; })
          .sort((a, b) => new Date(a.booking_date) - new Date(b.booking_date))
          .map((b) => ({ id: b._id, name: b.client?.name || "Unknown", date: b.booking_date, badge: b.format || b.mode || "Online", imgSrc: clientPhoto(b.client), meet: b.meet_link || "", status: b.status, raw: b }));
        setUpcomingSessions(early);
        setNextSession(early[0] || null);
      }
      setNextLoading(false);
      if (bookingsRes.status === "fulfilled" && bookingsRes.value?.status) setDoneBookings((bookingsRes.value.data || []).filter((b) => b.status === "Completed"));
      const [workshopRes, dashRes, reviewsRes] = await othersP;
      const bookingsOk = bookingsRes.status === "fulfilled" && !!bookingsRes.value?.status;
      if (!bookingsOk) {
        setLoadErr(true); // keep the last good numbers (if any) and say so
        return;
      }
      setLoadErr(false);
      const bookingsData = bookingsRes.status === "fulfilled" ? bookingsRes.value : {};
      const workshopData = workshopRes.status === "fulfilled" ? workshopRes.value : {};
      const dashResData = dashRes.status === "fulfilled" ? dashRes.value : {};
      const reviewsData = reviewsRes.status === "fulfilled" ? reviewsRes.value : {};

      if (reviewsData?.status) setMyReviews(reviewsData.data || []); // a failed reviews call keeps the last list
      const dashData = dashResData?.status ? dashResData.data || {} : { since: undefined };
      // Overview only counts from the therapist's "start fresh" date, if set —
      // records themselves are untouched (appointments page shows everything).
      const sinceDate = safeDate(dashData.since);
      if (dashResData?.status) setSince(dashData.since || null);
      const inRange = (d) => !sinceDate || (d && d >= sinceDate);
      const bookings = (bookingsData?.status ? bookingsData.data || [] : [])
        .filter((b) => inRange(safeDate(b.booking_date)));
      const workshops = (workshopData?.status ? workshopData.data || [] : [])
        .filter((w) => inRange(safeDate(w.createdAt || w.created_at || w.date)));

      const now = new Date();
      const todayStr = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" })).toDateString();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

      const totalEarnings = getNum(dashData.revenue);
      const totalClients = Number(dashData.client) || 0;

      let monthEarnings = 0, lastMonthEarnings = 0, todayRevenue = 0;
      // the trend compares like with like: this month so far vs the same number of days last month
      const lastMonthSameDay = new Date(lastMonthStart.getTime() + (now - monthStart));
      let lastMonthToDate = 0, lastMonthSessionsToDate = 0;
      let completedCount = 0, pendingCount = 0, monthSessions = 0, lastMonthSessions = 0;
      const firstSeen = new Map(); // client id -> first booking date
      const todayClientIds = new Set();
      let todaySessions = 0;

      bookings.forEach((b) => {
        const bStatus = b.status || "New";
        const bd = safeDate(b.booking_date);
        const amt = earningOf(b); // your share (70% to start, more with achievements)
        if (bd) {
          if (bd >= monthStart) monthEarnings += amt;
          else if (bd >= lastMonthStart) { lastMonthEarnings += amt; if (bd < lastMonthSameDay) lastMonthToDate += amt; }
          if (bStatus !== "Cancelled") {
            if (bd >= monthStart) monthSessions++;
            else if (bd >= lastMonthStart) { lastMonthSessions++; if (bd < lastMonthSameDay) lastMonthSessionsToDate++; }
          }
          const cid = b.client?._id ? b.client._id.toString() : null;
          if (cid && (!firstSeen.has(cid) || bd < firstSeen.get(cid))) firstSeen.set(cid, bd);
          if (bd.toDateString() === todayStr) {
            if (bStatus !== "Cancelled") todaySessions++;
            todayRevenue += amt;
            if (b.client?._id) todayClientIds.add(b.client._id.toString());
          }
        }
        if (bStatus === "Completed") completedCount++;
        else if (bStatus === "New" || bStatus === "Started") pendingCount++;
      });

      workshops.forEach((w) => {
        const amt = getNum(w.transaction?.amount || w.amount);
        const wd = safeDate(w.createdAt || w.created_at || w.date);
        if (wd) {
          if (wd >= monthStart) monthEarnings += amt;
          else if (wd >= lastMonthStart) { lastMonthEarnings += amt; if (wd < lastMonthSameDay) lastMonthToDate += amt; }
          if (wd.toDateString() === todayStr) todayRevenue += amt;
        }
      });

      const totalBk = bookings.filter((b) => b.status !== "Cancelled").length;
      const completionRate = totalBk > 0 ? Math.round((completedCount / totalBk) * 100) : 0;

      const toMap = (b) => ({
        id: b._id,
        name: b.client?.name || "Unknown",
        date: b.booking_date,
        badge: b.format || b.mode || "Online",
        imgSrc: clientPhoto(b.client),
        meet: b.meet_link || "",
        status: b.status,
        raw: b, // the full booking: the Next session card shows its details and receipt
      });

      const upcomingList = bookings
        .filter((b) => b.status !== "Completed" && b.status !== "Cancelled")
        .filter((b) => {
          const d = safeDate(b.booking_date);
          return d && d.getTime() >= now.getTime() - SESSION_WINDOW_MS;
        })
        .sort((a, b) => new Date(a.booking_date) - new Date(b.booking_date))
        .map(toMap);

      // weekly (last 7 days)
      const weekMap = {};
      DAY_NAMES.forEach((d) => (weekMap[d] = { name: d, sessions: 0, revenue: 0 }));
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - 6);
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(now);
      weekEnd.setHours(23, 59, 59, 999);
      bookings.forEach((b) => {
        const d = safeDate(b.booking_date);
        if (d && d >= weekStart && d <= weekEnd) { // upcoming sessions no longer land on last week's days
          const k = DAY_NAMES[d.getDay()];
          weekMap[k].sessions++;
          weekMap[k].revenue += earningOf(b);
        }
      });
      const weeklyChart = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(now);
        d.setDate(now.getDate() - (6 - i));
        return weekMap[DAY_NAMES[d.getDay()]];
      });

      // monthly (last 6 months)
      const monthlyMap = new Map();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        monthlyMap.set(`${d.getFullYear()}-${d.getMonth()}`, { name: MONTH_NAMES[d.getMonth()], sessions: 0, revenue: 0, clients: 0 });
      }
      bookings.forEach((b) => {
        const d = safeDate(b.booking_date);
        if (!d) return;
        const key = `${d.getFullYear()}-${d.getMonth()}`;
        if (monthlyMap.has(key)) {
          const e = monthlyMap.get(key);
          e.sessions++;
          e.revenue += earningOf(b);
        }
      });

      // first-ever booking month of each client → new clients per month
      firstSeen.forEach((d) => { const e = monthlyMap.get(`${d.getFullYear()}-${d.getMonth()}`); if (e) e.clients++; });

      const inv = bookings
        .filter((b) => b.transaction?.amount || b.amount)
        .sort((a, b) => new Date(b.booking_date) - new Date(a.booking_date))
        .slice(0, 30)
        .map((b) => ({
          id: b._id,
          invoice_id: b.transaction?.transaction_id?.slice(-8) || b._id?.slice(-8),
          client_name: b.client?.name || "Unknown",
          booking_date: fmtDate(b.booking_date),
          amount: b.client_paid ?? (b.transaction?.amount || b.amount), // what the client paid
          earn: earningOf(b), // your share of it
          status: b.transaction?.status?.name || "Success",
        }))
        .sort((a, b) => (a.status === "Success") - (b.status === "Success"));

      let monthGrowth = null;
      if (lastMonthToDate > 0) {
        const pct = Math.round(((monthEarnings - lastMonthToDate) / lastMonthToDate) * 100);
        monthGrowth = `${pct > 0 ? "+" : ""}${Math.abs(pct) > 999 ? (pct > 0 ? ">999" : "<-999") : pct}%`;
      }

      setStats({
        totalEarnings: Math.round(totalEarnings),
        monthEarnings: Math.round(monthEarnings),
        upcoming: upcomingList.length,
        totalClients,
        todayClients: todayClientIds.size,
        todaySessions,
        todayRevenue: Math.round(todayRevenue),
        pendingCount,
        completedCount,
        completionRate,
        monthGrowth,
        monthGrowthUp: monthEarnings >= lastMonthToDate,
        lastMonthEarnings: Math.round(lastMonthEarnings),
        monthSessions,
        lastMonthSessions,
        lastMonthSessionsToDate,
        newClients: [...firstSeen.values()].filter((d) => d >= monthStart).length,
      });
      setUpcomingSessions(upcomingList);
      setNextSession(upcomingList[0] || null);
      setWeeklyData(weeklyChart);
      setMonthlyData(Array.from(monthlyMap.values()));
      setInvoices(inv);
      setLastRefreshed(new Date());
      hasDataRef.current = true;
    } catch (e) {
      setLoadErr(true);
      console.error("Dashboard error:", e);
    } finally {
      setLoading(false);
      setNextLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);
  React.useEffect(() => {
    const iv = setInterval(() => load(true), 60000);
    return () => clearInterval(iv);
  }, [load]);

  const changeSince = React.useCallback(async (mode) => {
    const msg = mode === "month"
      ? "Start the overview fresh from the 1st of this month?\n\nOlder bookings stay in Appointments and Invoices — they just stop counting here."
      : "Show all-time numbers in the overview again?";
    if (!window.confirm(msg)) return;
    setSavingSince(true);
    try {
      await postData(SetDashboardSinceUrl, { since: mode });
      await load(true);
    } catch (e) {
      window.alert("Couldn't update the overview. Please try again.");
    } finally {
      setSavingSince(false);
    }
  }, [load]);

  const dismissWelcome = React.useCallback(() => {
    setWelcLeaving(true);
    setTimeout(() => {
      try { localStorage.setItem("cyt_th_welcomed", "1"); } catch (e) {}
      setWantWelcome(false);
      setWelcLeaving(false);
    }, 500);
  }, []);
  React.useEffect(() => {
    if (!showWelcome) return;
    const t = setTimeout(dismissWelcome, 4000);
    return () => clearTimeout(t);
  }, [showWelcome, dismissWelcome]);

  // Google Calendar / Meet connection: null until loaded (don't nag before we know)
  const [gStatus, setGStatus] = React.useState(null);
  React.useEffect(() => {
    fetchById(googleStatusUrl).then((r) => setGStatus(r?.data || { configured: false })).catch(() => setGStatus({ configured: false }));
  }, []);
  const gConnected = !!gStatus?.connected;
  const profileChecks = React.useMemo(() => {
    const t = therapistInfo;
    return [
      { label: "Basic info", done: !!(t?.user?.name && t?.user?.phone) },
      { label: "Profile photo", done: !!t?.user?.profile },
      { label: "Availability set", done: (t?.availabilities?.length || 0) > 0, href: "/my-schedule?tab=availability" },
      { label: "Fee configured", done: t?.fees?.some((f) => f.formats?.some((fmt) => fmt.fee)), href: "/my-schedule?tab=fees" },
      // until the saved details have loaded, don't nag
      { label: "Payment details", done: !payoutLoaded || !!(paymentStore?.ac_number || paymentStore?.upi), href: "/settings?tab=payments" },
      // counts towards the progress once Google is set up on the server; done when the calendar is connected
      ...(gStatus?.configured || gConnected ? [{ label: "Google Meet", done: gConnected, href: "/settings?tab=account", cta: "Connect" }] : []),
    ];
  }, [therapistInfo, paymentStore, payoutLoaded, gStatus, gConnected]);
  const completionPct = Math.round((profileChecks.filter((c) => c.done).length / profileChecks.length) * 100);

  const firstName = (therapistInfo?.user?.name || "").split(/\s+/).find((w) => w && !/^(dr|mr|mrs|ms|miss|prof)\.?$/i.test(w)) || "Therapist";
  const avatarSrc = therapistInfo?.user?.profile ? `${imagePath}/${therapistInfo.user.profile}` : defaultProfile;

  // rating, listing status and the to-do list for the new overview
  const actionTodos = useActionTodos(); // requests from the CYT team
  const timingsTodo = useTimingsTodo(therapistInfo); // weekly "are your timings right?" (was a popup)
  const addonStep = useAddonStep(); // Clinical Assessments add-on: where they are in buying it (live)
  const [rescheduling, setRescheduling] = React.useState(null);
  // a new booking popped up in the top bar → refresh the numbers now
  React.useEffect(() => {
    const onNew = () => load(true);
    window.addEventListener("cyt:new-booking", onNew);
    window.addEventListener("cyt:therapist-bookings", onNew); // client joined, cancelled, completed…
    return () => { window.removeEventListener("cyt:new-booking", onNew); window.removeEventListener("cyt:therapist-bookings", onNew); };
  }, [load]);
  const ratingAvg = myReviews.length ? (myReviews.reduce((a, r) => a + (Number(r.rating) || 0), 0) / myReviews.length).toFixed(1) : "—";
  const listing = (() => {
    const t = therapistInfo;
    if (!t) return null;
    const exp = safeDate(t.subscription_expires_at);
    const live = t.show_to_page === 1 || t.show_to_page === true;
    if (exp) {
      const days = Math.ceil((exp - Date.now()) / 86400000);
      if (days < 0) return { label: "Listing expired", tone: "off", title: `Expired ${fmtShortDate(exp)}` };
      return { label: `Listing · ${days} day${days === 1 ? "" : "s"} left`, tone: days <= 7 ? "warn" : "ok", title: `Active till ${fmtDate(exp)}` };
    }
    return live ? { label: "Free · live", tone: "ok", title: "Your profile is live" } : { label: "Not live yet", tone: "warn", title: "Choose a package to go live" };
  })();
  const sessionPct = stats.lastMonthSessionsToDate > 0 ? Math.round(((stats.monthSessions - stats.lastMonthSessionsToDate) / stats.lastMonthSessionsToDate) * 100) : null;
  const sessionTrend = sessionPct === null ? undefined : `${sessionPct > 0 ? "+" : ""}${Math.abs(sessionPct) > 999 ? (sessionPct > 0 ? ">999" : "<-999") : sessionPct}%`;
  const noData = loading || (loadErr && !hasDataRef.current); // first load failed: show "—", not false zeros
  const todoItems = [
    ...actionTodos,
    ...(timingsTodo ? [timingsTodo] : []),
    ...(ADDON_TODO[addonStep] ? [{ key: "addon", href: "/therapist-questionnaires?buy=1", label: ADDON_TODO[addonStep][0], cta: ADDON_TODO[addonStep][1] }] : []),
    ...profileChecks.filter((c) => !c.done).map((c) => ({ label: TODO_LABEL[c.label] || c.label, href: c.href || "/settings", cta: c.cta || "Add", tone: "warn" })),
    ...(listing && (listing.tone === "warn" || listing.tone === "off") ? [{ label: listing.tone === "off" ? "Your listing has expired — renew to stay visible" : listing.label === "Not live yet" ? "Choose a package to go live" : `Listing ends soon (${listing.label.replace("Listing · ", "")})`, href: "/therapist-registration?packages=1", cta: "Renew", tone: listing.tone === "off" ? "bad" : "warn" }] : []),
    ...invoices.filter((i) => i.status && i.status !== "Success").slice(0, 2).map((i) => ({ label: `Payment pending · ${i.client_name}`, href: "/therapists/invoices", cta: "View", tone: "bad" })),
    ...(myReviews.length === 0 ? [{ label: "Ask your clients for a review", href: `/view-profile/${therapistInfo?._id || ""}`, cta: "Profile" }] : []),
    ...(gConnected ? [{ key: "gmeet-ok", label: "Google Calendar connected — Meet links are created automatically", tone: "done" }] : []),
  ];

  const statCards = [
    { icon: AccountBalanceWalletRoundedIcon, label: "Total Earnings", value: stats.totalEarnings, isCurrency: true, accent: "#16a34a", accentDark: "#0f3d24" },
    { icon: TrendingUpRoundedIcon, label: "This Month", value: stats.monthEarnings, isCurrency: true, accent: "#0ea5a3", accentDark: "#0f5c5a", trend: stats.monthGrowth, trendUp: stats.monthGrowthUp },
    { icon: EventRepeatRoundedIcon, label: "Upcoming", value: stats.upcoming, accent: "#f59e0b", accentDark: "#b45309" },
    { icon: GroupsRoundedIcon, label: "Total Clients", value: stats.totalClients, accent: "#12857a", accentDark: "#0f766e" },
    { icon: PaymentsRoundedIcon, label: "Today's Revenue", value: stats.todayRevenue, isCurrency: true, accent: "#059669", accentDark: "#065f46" },
    { icon: TaskAltRoundedIcon, label: "Sessions Done", value: stats.completedCount, accent: "#22c55e", accentDark: "#15803d", trend: stats.completionRate > 0 ? `${stats.completionRate}%` : undefined, trendUp: true },
  ];

  return (
    <MainLayout>
      <InstallAppPopup who="therapist" />
      <ReflectPrompt bookings={doneBookings} />
      {showWelcome && <WelcomeOverlay name={firstName} leaving={welcLeaving} onDismiss={dismissWelcome} />}

      <Box sx={{ pb: 6 }}>
        <style dangerouslySetInnerHTML={{ __html: OV_CSS + DASH_CSS + BRAND_CSS }} />
        <div className="ov">
          {/* 1 — slim today bar */}
          <TodayBar
            firstName={firstName}
            now={clockTime}
            todaySessions={stats.todaySessions}
            nextSession={nextSession}
            loading={loading}
            refreshing={refreshing}
            lastRefreshed={lastRefreshed}
            onRefresh={() => load(true)}
            since={since}
            savingSince={savingSince}
            onChangeSince={changeSince}
            listing={listing}
          />

          <RescheduleDialog booking={rescheduling} onClose={() => setRescheduling(null)}
            onDone={(_, msg) => { toast.success(msg || "Session rescheduled"); load(true); }} />

          {loadErr && (
            <div className="ov-loaderr" role="alert">
              <span>{hasDataRef.current ? "Couldn't refresh — showing what loaded last." : "Couldn't load your dashboard. Check your connection and try again."}</span>
              <button type="button" onClick={() => load(true)} disabled={refreshing}>{refreshing ? "Trying…" : "Try again"}</button>
            </div>
          )}

          {/* notice from the CYT team (newest unread) */}
          <TeamBanner />

          {/* 2–5 — next session + to-do, then four KPIs (phones: next → KPIs → to-do) */}
          {/* the Next session card shows only when a booking is coming up (no empty "No sessions booked yet" card) */}
          <div className={`ov-top${!nextLoading && !nextSession ? " no-next" : ""}`}>
            {(nextLoading || nextSession) && <NextSessionSlider sessions={upcomingSessions} loading={nextLoading} therapist={therapistInfo} onJoin={(x) => joinSession(x.id, x.meet).catch((e) => toast.error(e.message))} onReschedule={(x) => setRescheduling(x)} onChanged={() => load(true)} />}
            {therapistInfo?.user ? <TodoCard items={todoItems} pct={completionPct} /> : <div className="ov-card ov-todo ov-todo-wait">To-do loads with your profile…</div>}
            <KpiHead since={since} savingSince={savingSince} onChangeSince={changeSince} />
            <div className="ov-kpis">
              <KpiCard label="Your earnings · month" short="Earnings" value={stats.monthEarnings} isCurrency trend={stats.monthGrowth} trendUp={stats.monthGrowthUp} spark={monthlyData.map((m) => m.revenue)} labels={monthlyData.map((m) => m.name)} caption="Your share · last 6 months" href="/therapists/payouts" tone="green" loading={noData} Icon={CurrencyRupeeRoundedIcon} hint="Your share · Payouts" />
              <KpiCard label="Sessions · month" short="Sessions" value={stats.monthSessions} trend={sessionTrend} trendUp={stats.monthSessions >= (stats.lastMonthSessionsToDate || 0)} spark={monthlyData.map((m) => m.sessions)} labels={monthlyData.map((m) => m.name)} caption="Sessions per month" href="/appointments" tone="teal" loading={noData} Icon={EventAvailableRoundedIcon} hint="Sessions" chart="bars" />
              <KpiCard label="New clients" value={stats.newClients} spark={monthlyData.map((m) => m.clients || 0)} labels={monthlyData.map((m) => m.name)} caption="First-time clients per month" href="/appointments" tone="gold" loading={noData} Icon={PersonAddAlt1RoundedIcon} hint="Clients" />
              <KpiCard label={`Rating (${myReviews.length})`} value={ratingAvg === "—" ? "—" : `${ratingAvg} ★`} href="/therapists/reviews" tone="amber" loading={noData} Icon={StarRateRoundedIcon} hint={myReviews.length ? "Reviews" : "Ask clients for a review"} chart="stars" rating={ratingAvg === "—" ? 0 : Number(ratingAvg)} count={myReviews.length} caption="Average client rating" />
            </div>
          </div>

          <GrowthStyles />
          {/* motivation row — goal progress, people finding the profile, the Top-therapist badge */}
          <div className="ov-motivate">
            <GrowthGoal monthEarnings={stats.monthEarnings} monthSessions={stats.monthSessions} />
            <ProfileViewsSpot />
            <GrowthBadge />
          </div>

          <div className="ov-main-grid ov-stack">
            {/* 2026-11-18: no "Next 7 days" strip. Upcoming sessions on its own full row (nothing beside it to
                leave empty), then reviews | invoices side by side, as tall as each other */}
            <DashCard icon={EventAvailableRoundedIcon} tone="blue" title="Upcoming sessions" sub={`${upcomingSessions.length} scheduled`} action={<CardLink href="/appointments" />} disablePad>
                {loading ? (
                  <Box sx={{ p: 2 }}>{[1, 2, 3].map((i) => <Skeleton key={i} height={44} sx={{ mb: 1 }} />)}</Box>
                ) : upcomingSessions.length ? (
                  <>
                    {upPg.items.map((x, i, arr) => <SessionRow key={x.id} s={x} last={i === arr.length - 1} />)}
                    <Pager pg={upPg} compact />
                  </>
                ) : (
                  <EmptyState icon={EventAvailableRoundedIcon} text={noData && loadErr ? "Couldn't load your sessions" : "No upcoming sessions"} />
                )}
              </DashCard>
            <div className="ov-pair">
              <DashCard icon={StarRateRoundedIcon} tone="orange" title="Client reviews" action={myReviews.length > 2 ? <CardLink href="/therapists/reviews" /> : null}>
                <ReviewsBlock reviews={myReviews} />
              </DashCard>
              <DashCard icon={PaymentsRoundedIcon} tone="green" title="Recent invoices" sub="Your share of what the client paid" action={<CardLink href="/therapists/invoices" />} disablePad>
                {loading ? (
                  <Box sx={{ p: 2 }}>{[1, 2, 3].map((i) => <Skeleton key={i} height={38} sx={{ mb: 1 }} />)}</Box>
                ) : invoices.length ? (
                  <>{invPg.items.map((inv) => (
                    <div key={inv.id} className="ov-irow">
                      <span className="ov-iav">{inv.client_name?.charAt(0)?.toUpperCase()}</span>
                      <span className="ov-imain">
                        <b>{inv.client_name}{inv.status && inv.status !== "Success" && <span className="ov-tag-pending">Pending</span>}</b>
                        <small>#{inv.invoice_id} · {inv.booking_date}</small>
                      </span>
                      <span className="ov-iamt">
                        <b>{inr(inv.earn)}</b>
                        <small>{getNum(inv.amount) > 0 ? `of ${inr(inv.amount)}` : "your share"}</small>
                      </span>
                    </div>
                  ))}
                  <Pager pg={invPg} compact />
                  </>
                ) : (
                  <EmptyState icon={PaymentsRoundedIcon} text="No invoices yet" />
                )}
              </DashCard>
            </div>
          </div>

          <div className="ov-msgs"><MessagesWidget role="therapist" /></div>

          {/* ── insights: how the profile and the practice are doing ── */}
          <h2 className="ov-sec-h">Insights</h2>
          <ProfileInsights />
          <div className="ov-insight-grid">
            <DashCard icon={InsightsRoundedIcon} tone="purple" title="Performance" sub="Your earnings & sessions trend" disablePad>
              {stats.monthGrowth && (
                <div className="ov-compare">This month vs the same days last month: <b className={stats.monthGrowthUp ? "up" : "down"}>{stats.monthGrowth}</b> earnings · {stats.monthSessions} vs {stats.lastMonthSessionsToDate} sessions</div>
              )}
              {mounted ? (
                <PerformanceChart weeklyData={weeklyData} monthlyData={monthlyData} />
              ) : (
                <Box sx={{ p: 2 }}><Skeleton variant="rounded" height={220} /></Box>
              )}
            </DashCard>
            <GrowthDemand />
          </div>

          {/* ── supervision and reflection: lower down, so they no longer push the day's work off the first screen ── */}
          <h2 className="ov-sec-h">Your practice</h2>
          <div className="ov-care">
            <SupervisionCard />
            <ReflectionCard />
          </div>
        </div>
      </Box>
    </MainLayout>
  );
}
