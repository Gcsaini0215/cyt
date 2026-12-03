// URLs of the share / search images built from real photos (the images themselves: utils/og-images,
// server-only). Safe to import from pages.
import { therapistSlug } from "./therapist-slug";

export const SITE = "https://www.chooseyourtherapist.in";
const UPLOADS = "https://api.chooseyourtherapist.in/uploads/images";

// the raw upload, with the file name URL-encoded ("WhatsApp Image 2025-09-08 at ….jpg")
export const uploadUrl = (t) => {
  const p = t?.user?.profile || t?.image;
  if (!p || p === "null") return null;
  if (/^https?:\/\//.test(p)) return encodeURI(decodeURI(p));
  return `${UPLOADS}/${encodeURIComponent(p)}`;
};

const version = (t) => {
  const v = Date.parse(t?.user?.updatedAt || t?.updatedAt || "") || 0;
  return v ? `?v=${Math.floor(v / 1000)}` : "";
};

// The photo's version comes from the uploaded file's own name (a new upload = a new uuid name), not from
// updatedAt: the sitemap's therapist list has no user.updatedAt while the profile page does, so the same
// photo got two different ?v= URLs (page vs image sitemap) and a new one on every profile edit (2026-12-02).
// the bare version key ("13dbw74"); /api/therapist-photo checks a request's ?v against it
export const photoVersionKey = (t) => {
  const p = String(t?.user?.profile || t?.image || "");
  if (!p || p === "null") return "";
  let h = 0;
  for (let i = 0; i < p.length; i += 1) h = (h * 31 + p.charCodeAt(i)) >>> 0;
  return h.toString(36);
};
const photoVersion = (t) => {
  const k = photoVersionKey(t);
  return k ? `?v=${k}` : "";
};

// square 800x800 photo on our own domain — the profile's main <img>, schema "image" and the image sitemap
// all use this one URL, so Google sees the same photo on the page and in the sitemap
export const therapistPhotoUrl = (t) => (uploadUrl(t) && therapistSlug(t) ? `${SITE}/api/therapist-photo/${therapistSlug(t)}.jpg${photoVersion(t)}` : null);
// 1200x630 card: photo, name, role, city, rating (og:image)
export const therapistCardUrl = (t) => (therapistSlug(t) ? `${SITE}/api/og/therapist/${therapistSlug(t)}.jpg${version(t)}` : null);
// 1200x630 card with real therapist photos — page: home | directory | city | concern | noida
export const siteCardUrl = (page = "home", params = {}) => {
  const q = Object.entries(params).filter(([, v]) => v).map(([k, v]) => `&${k}=${encodeURIComponent(v)}`).join("");
  return `${SITE}/api/og/site.jpg?page=${page}${q}`;
};
// real photos of the Noida centre (Google Business Profile + the team's own)
export const CENTRE_PHOTOS = [
  `${SITE}/images/centre/cyt-noida-centre-sector-51.jpg`,
  `${SITE}/images/centre/cyt-noida-centre-counselling-room.jpg`,
  `${SITE}/images/centre/cyt-noida-centre-team.jpg`,
  `${SITE}/images/centre/cyt-noida-centre-activity-area.jpg`,
  `${SITE}/images/centre/cyt-noida-centre-therapy-room.jpg`,
];
