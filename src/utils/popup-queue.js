import { useEffect, useState } from "react";

/* One popup at a time, in a fixed order — instead of each popup only checking "is another one open right now?"
   (which made them show one after another as soon as the previous one closed).

   Rules
   1. The cookie card comes first: nothing here opens until the visitor has made a cookie choice.
   2. At most ONE popup per visit (page load). Everything else waits for a later visit.
   3. Order when several want to show: welcome (first ever visit) → reflection on a session that just ended
      → what's new → install the app.
   4. "Nice to know" popups (what's new, install the app) also wait 12 hours after any popup was last shown,
      so someone who opens the dashboard many times a day isn't greeted by a card every time.
   5. A popup the person caused right now (e.g. the reflection card after pressing End session) is "urgent":
      it opens straight away if nothing else is open, whatever the rules above say.

   Use:  const myTurn = usePopupTurn("whats-new", wantsToShow);  …render only when myTurn…
         releasePopup("whats-new") when it closes. */

const ORDER = ["welcome", "reflect", "whats-new", "install"];
const NICE_TO_KNOW = new Set(["whats-new", "install"]);
const QUIET_MS = 12 * 60 * 60 * 1000;
const SETTLE_MS = 1500; // let every popup on the page say whether it wants to show before one is picked
const LAST_KEY = "cyt_popup_last";
const CONSENT_KEY = "cookie_consent_v2";

const state = {
  wants: new Set(), // ids that would like to show
  urgent: new Set(),
  open: null, // id on screen now
  shownThisVisit: false,
  startedAt: 0,
  timer: 0,
};
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

const read = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const consentGiven = () => { const v = read(CONSENT_KEY); return v === null ? false : true; };
const quietUntil = () => Number(read(LAST_KEY) || 0) + QUIET_MS;

function pick() {
  state.timer = 0;
  if (state.open || typeof window === "undefined") return;
  // urgent first: shown at once if the screen is free
  const urgent = ORDER.find((id) => state.urgent.has(id));
  if (urgent) return grant(urgent);
  if (state.shownThisVisit) return;
  if (!consentGiven()) return; // asked again when the cookie choice is made (cyt:consent)
  const wait = SETTLE_MS - (Date.now() - state.startedAt);
  if (wait > 0) { state.timer = setTimeout(pick, wait); return; }
  const quiet = Date.now() < quietUntil();
  const id = ORDER.find((x) => state.wants.has(x) && !(quiet && NICE_TO_KNOW.has(x)));
  if (id) grant(id);
}

function grant(id) {
  state.open = id;
  state.shownThisVisit = true;
  state.urgent.delete(id);
  try { localStorage.setItem(LAST_KEY, String(Date.now())); } catch (e) { /* storage blocked */ }
  emit();
}

function schedule() {
  if (!state.timer) state.timer = setTimeout(pick, 0);
}

if (typeof window !== "undefined") {
  state.startedAt = Date.now();
  window.addEventListener("cyt:consent", schedule);
  window.addEventListener("storage", (e) => { if (e.key === CONSENT_KEY) schedule(); });
}

/** Ask for a turn. Returns true while this popup may be on screen. */
export function usePopupTurn(id, wantsToShow, { urgent = false } = {}) {
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force((n) => n + 1);
    listeners.add(fn);
    return () => listeners.delete(fn);
  }, []);
  useEffect(() => {
    if (!wantsToShow) {
      state.wants.delete(id);
      state.urgent.delete(id);
      if (state.open === id) { state.open = null; emit(); }
      return undefined;
    }
    state.wants.add(id);
    if (urgent) state.urgent.add(id);
    schedule();
    return () => {
      state.wants.delete(id);
      state.urgent.delete(id);
      if (state.open === id) { state.open = null; emit(); }
    };
  }, [id, wantsToShow, urgent]);
  return !!wantsToShow && state.open === id;
}

/** Call when the popup closes. The next one waits for a later visit (unless it is urgent). */
export function releasePopup(id) {
  state.wants.delete(id);
  if (state.open === id) {
    state.open = null;
    emit();
    if (state.urgent.size) schedule();
  }
}
