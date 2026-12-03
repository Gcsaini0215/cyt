// Printable fold-up desk stand for a therapist (wide table tent on A4 — see utils/desk-stand):
//   /api/my-tent/<handle>.pdf[?dl=1]   the print file: exact A4, 300 dpi faces, vector cut/fold lines
//   /api/my-tent/<handle>.png[?dl=1]   a small preview of the same sheet (My Link page)
import { qrPng } from "../my-qr/[file]";
import { getSlugMaps } from "../../../utils/therapist-slug-maps";
import { resolveHandle, linkUrl } from "../../../utils/my-link";
import { deskStandPdf, deskStandPreview } from "../../../utils/desk-stand";

export default async function handler(req, res) {
  const m = /^([a-z0-9-]{2,90})\.(png|pdf)$/.exec(String(req.query.file || ""));
  if (!m) return res.status(404).send("Not found");
  try {
    let maps = await getSlugMaps();
    let id = resolveHandle(m[1], maps);
    if (!id) { maps = await getSlugMaps(true); id = resolveHandle(m[1], maps); }
    if (!id) return res.status(404).send("Not found");
    const t = maps.list.find((x) => String(x._id) === id);
    const opts = { qr: await qrPng(linkUrl(m[1], "qr")), link: linkUrl(m[1]), approved: t?.verification_status === "approved" };
    const pdf = m[2] === "pdf";
    const out = pdf ? await deskStandPdf(t, opts) : await deskStandPreview(t, opts);
    res.setHeader("Content-Type", pdf ? "application/pdf" : "image/png");
    res.setHeader("Cache-Control", "public, max-age=3600");
    if (req.query.dl) res.setHeader("Content-Disposition", `attachment; filename="CYT-desk-stand-${m[1]}.${m[2]}"`);
    else if (pdf) res.setHeader("Content-Disposition", `inline; filename="CYT-desk-stand-${m[1]}.pdf"`);
    return res.status(200).end(out);
  } catch (e) {
    console.error("my-tent:", e?.message);
    return res.status(500).send("Couldn't make the desk stand");
  }
}
