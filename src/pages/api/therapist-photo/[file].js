// A therapist's profile photo as a square JPEG on our own domain: /api/therapist-photo/<slug>.jpg?v=<key>
// (the profile's main photo, schema "image" and the image sitemap — see utils/og-images).
//
// ?v= is a key of the uploaded file's name, so a new photo gets a new URL. The therapist list behind this
// route is cached for 10 minutes, though, and the profile page itself is always fresh: right after a
// therapist changed their photo, the page asked for the NEW ?v= and this route answered with the OLD photo
// from the cached list — and browsers kept that wrong answer for a day under the new URL (2026-12-03,
// Shams Tabrez). Now a ?v= the cached list doesn't know re-reads the list first, and an answer that still
// doesn't match is never cached.
import { therapistBySlug, photoJpeg, sendJpeg } from "../../../utils/og-images";
import { photoVersionKey } from "../../../utils/og-urls";

export default async function handler(req, res) {
  try {
    const want = typeof req.query.v === "string" ? req.query.v : "";
    let t = await therapistBySlug(req.query.file);
    if (t && want && photoVersionKey(t) !== want) t = await therapistBySlug(req.query.file, { fresh: true });
    const jpg = t && (await photoJpeg(t));
    if (jpg) {
      if (want && photoVersionKey(t) !== want) {
        // asked for a photo version we can't serve (yet): show the current photo but don't let it stick
        res.setHeader("Content-Type", "image/jpeg");
        res.setHeader("Cache-Control", "no-store");
        return res.status(200).end(jpg);
      }
      return sendJpeg(res, jpg);
    }
  } catch (e) { console.error("therapist-photo:", e?.message); }
  res.setHeader("Cache-Control", "public, max-age=3600");
  return res.redirect(302, "/logo.png");
}
