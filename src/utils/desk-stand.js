// Server-only. The printable desk stand (2026-12-03 redesign, owner): a portrait table tent, wider than before.
//
//   A4 portrait, top to bottom:  glue tab · back face (upside down) · front face · base
//   Cut the solid outline, fold the three dashed lines, tuck the base under and glue the tab: it stands as a
//   triangle with the same face on both sides. Faces are PORTRAIT, 95 x 118 mm (the old ones were 76 mm wide) —
//   about as wide as a two-sided portrait stand can be on one A4: both faces, the base and the tab stack top to bottom.
//
// Each face is drawn at 300 dpi (print quality) with flat, print-safe colours — deep brand greens, a black QR,
// no faint patterns or soft gradients, which printers turn muddy. deskStandPdf() places them on an exact A4 page
// with vector cut/fold lines (prints at 100%, the reason for the PDF: PNGs printed from the browser came out
// scaled and with off colours). deskStandPreview() is a small PNG of the same sheet for the My Link page.
import path from "path";
import sharp from "sharp";
import { jsPDF } from "jspdf";
import { ogText as text, ogEsc as esc } from "./og-images";
import { cleanName, modesOf, languagesOf } from "./related-therapists";

const DPI = 300;
const PX = (mm) => Math.round((mm * DPI) / 25.4);
const FACE_W = 95, FACE_H = 118, BASE_H = 34, TAB_H = 9; // mm
const INK = "#0f2a1d", GREEN = "#0f3d24", MID = "#1e7a4c", GOLD = "#c98f22", GREY = "#4b5a51";

// the home-banner cut-out (person leaning out of a phone) — the stand's picture for every therapist (owner, 2026-12-04)
const CUTOUT = path.join(process.cwd(), "public/images/desk-stand-cutout.webp");
const MINT = "#dff0e5", TICK = "#1d9bf0";

// blue verified badge (same shape as the profile page's tick)
const tickPng = (d) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${d}" height="${d}" viewBox="0 0 24 24"><path fill="${TICK}" d="m23 12-2.44-2.79.34-3.69-3.61-.82-1.89-3.2L12 2.96 8.6 1.5 6.71 4.69 3.1 5.5l.34 3.7L1 12l2.44 2.79-.34 3.7 3.61.82L8.6 22.5l3.4-1.47 3.4 1.46 1.89-3.19 3.61-.82-.34-3.69zm-12.91 4.72-3.8-3.81 1.48-1.48 2.32 2.33 5.85-5.87 1.48 1.48z"/></svg>`)).png().toBuffer();

// a white rounded card
const cardPng = (w, h, r) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${r}" fill="#ffffff"/></svg>`);

/* One face, 95 x 118 mm (portrait) at 300 dpi — design "10 · Mint soft" (owner pick, 2026-12-04):
   mint ground · "#CYT" mark + "BOOK ONLINE" pill · white card: cut-out, name with a blue tick, role, formats ·
   white card: big QR + "Scan to book" · the short link. Flat colours only, so it prints cleanly. */
export async function deskFacePng(t, { qr, link }) {
  const W = PX(FACE_W), H = PX(FACE_H);
  const L = [];
  const name = cleanName(t) || "Your psychologist";
  const role = t?.profile_type || "Psychologist";
  const facts = [modesOf(t), languagesOf(t).slice(0, 2).join(", ")].filter(Boolean).join(" · ");
  const PAD = PX(4.8), GAP = PX(2.6), R = PX(4.8);

  // top row: "#CYT" text mark (no logo image) and a "BOOK ONLINE" pill
  const mark = await text(`<b><span foreground="${GOLD}">#</span>CYT</b>`, { size: PX(5.4), color: GREEN, width: PX(30), lines: 1 });
  L.push({ input: mark.data, left: PAD, top: PAD });
  const pillT = await text("<b>BOOK ONLINE</b>", { size: PX(2.5), color: GREEN, width: PX(30), lines: 1 });
  const pw = pillT.info.width + PX(5.2), ph = pillT.info.height + PX(2);
  const pill = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}"><rect width="${pw}" height="${ph}" rx="${ph / 2}" fill="#ffffff"/></svg>`);
  const pillY = PAD + Math.round((mark.info.height - ph) / 2);
  L.push({ input: pill, left: W - PAD - pw, top: pillY });
  L.push({ input: pillT.data, left: W - PAD - pw + PX(2.6), top: pillY + PX(1) });

  // card 1: name (+ blue tick) / role / formats on the LEFT, the cut-out on the RIGHT (he calls out towards
  // the name); the text block is centred against the cut-out (owner, 2026-12-04)
  const C1Y = PAD + mark.info.height + GAP, CIN = PX(3.6);
  const CUT_H = PX(33), cut = await sharp(CUTOUT).resize({ height: CUT_H, fit: "inside" }).png().toBuffer({ resolveWithObject: true });
  const C1H = CUT_H + CIN * 2;
  L.push({ input: cardPng(W - PAD * 2, C1H, R), left: PAD, top: C1Y });
  L.push({ input: cut.data, left: W - PAD - CIN - cut.info.width, top: C1Y + CIN });
  const TX = PAD + CIN + PX(1), TW = W - PAD - CIN - cut.info.width - PX(2.5) - TX;
  const TK = PX(4.6);
  const nm = await text(`<b>${esc(name)}</b>`, { size: PX(5.2), color: INK, width: TW - TK - PX(1.2), lines: 1 });
  const rl = await text(`<b>${esc(role.toUpperCase())}</b>`, { size: PX(2.75), color: MID, width: TW, lines: 2 });
  const fc = facts ? await text(esc(facts), { size: PX(2.85), color: GREY, width: TW, lines: 2 }) : null;
  const total = nm.info.height + PX(1) + rl.info.height + (fc ? PX(1) + fc.info.height : 0);
  let y = C1Y + Math.round((C1H - total) / 2);
  L.push({ input: nm.data, left: TX, top: y });
  L.push({ input: await tickPng(TK), left: TX + nm.info.width + PX(1.2), top: y + Math.round((nm.info.height - TK) / 2) });
  y += nm.info.height + PX(1);
  L.push({ input: rl.data, left: TX, top: y }); y += rl.info.height;
  if (fc) L.push({ input: fc.data, left: TX, top: y + PX(1) });

  // bottom: the short link
  const short = String(link || "").replace(/^https?:\/\/(www\.)?/, "");
  const lk = await text(`<b>${esc(short)}</b>`, { size: PX(2.95), color: GREEN, width: W - PAD * 2, align: "centre", lines: 1 });
  const LY = H - PAD - lk.info.height;
  L.push({ input: lk.data, left: Math.round((W - lk.info.width) / 2), top: LY });

  // card 2: big QR + "Scan to book", filling the space between card 1 and the link
  const C2Y = C1Y + C1H + GAP, C2H = LY - GAP - C2Y;
  L.push({ input: cardPng(W - PAD * 2, C2H, R), left: PAD, top: C2Y });
  const sc = await text("<b>Scan to book</b>", { size: PX(4.8), color: INK, width: W - PAD * 4, align: "centre", lines: 1 });
  const Q = Math.min(PX(43), C2H - sc.info.height - PX(7));
  const qy = C2Y + Math.round((C2H - (Q + PX(1.6) + sc.info.height)) / 2);
  if (qr) {
    // the backend's QR, made pure black on white for the most reliable scan in print
    const q = await sharp(qr).resize(Q, Q, { kernel: "nearest" }).grayscale().threshold(140).png().toBuffer();
    L.push({ input: q, left: Math.round((W - Q) / 2), top: qy });
  }
  L.push({ input: sc.data, left: Math.round((W - sc.info.width) / 2), top: qy + Q + PX(1.6) });

  const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${MINT}"/></svg>`);
  return sharp(bg).composite(L).png({ compressionLevel: 9 }).toBuffer();
}

// sheet layout in mm (A4 portrait)
const SHEET = (() => {
  const x = (210 - FACE_W) / 2, top = 6;
  return { x, tabY: top, backY: top + TAB_H, frontY: top + TAB_H + FACE_H, baseY: top + TAB_H + FACE_H * 2, endY: top + TAB_H + FACE_H * 2 + BASE_H };
})();

/* The A4 PDF: both faces as 300 dpi images, everything else (outline, folds, labels) as vectors. */
export async function deskStandPdf(t, opts) {
  const front = await deskFacePng(t, opts);
  const back = await sharp(front).rotate(180).png().toBuffer();
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
  const name = cleanName(t) || "Therapist";
  doc.setProperties({ title: `Desk stand — ${name} | Choose Your Therapist`, creator: "Choose Your Therapist" });
  const { x, tabY, backY, frontY, baseY, endY } = SHEET;
  const img = (buf) => `data:image/png;base64,${buf.toString("base64")}`;
  doc.addImage(img(back), "PNG", x, backY, FACE_W, FACE_H, "back", "MEDIUM");
  doc.addImage(img(front), "PNG", x, frontY, FACE_W, FACE_H, "front", "MEDIUM");

  // base + tab tints
  doc.setFillColor(244, 241, 232); doc.rect(x, baseY, FACE_W, BASE_H, "F");
  doc.setFillColor(236, 240, 237);
  doc.lines([[FACE_W - 16, 0], [8, TAB_H], [-FACE_W, 0], [8, -TAB_H]], x + 8, tabY, [1, 1], "F", true);

  // cut outline (solid)
  doc.setDrawColor(40, 52, 46); doc.setLineWidth(0.35); doc.setLineDashPattern([], 0);
  doc.lines([[FACE_W - 16, 0], [8, TAB_H], [0, FACE_H * 2 + BASE_H], [-FACE_W, 0], [0, -(FACE_H * 2 + BASE_H)], [8, -TAB_H]], x + 8, tabY, [1, 1], "S", true);

  // fold lines (dashed) + labels in the side margins
  doc.setLineDashPattern([2.2, 1.6], 0); doc.setLineWidth(0.3); doc.setDrawColor(90, 105, 96);
  doc.setFont("helvetica", "bold"); doc.setFontSize(6.5); doc.setTextColor(110, 122, 115);
  [backY, frontY, baseY].forEach((fy) => {
    doc.line(x, fy, x + FACE_W, fy);
    doc.text("FOLD", x - 1.2, fy + 0.9, { align: "right" });
    doc.text("FOLD", x + FACE_W + 1.2, fy + 0.9);
  });
  doc.setLineDashPattern([], 0);

  // labels on the tab and base
  doc.setFontSize(8); doc.setTextColor(120, 132, 125);
  doc.text("GLUE TAB", 105, tabY + TAB_H / 2 + 1.2, { align: "center", angle: 180 });
  doc.setFontSize(9); doc.setTextColor(140, 128, 100);
  doc.text("BASE  ·  tuck under and glue the tab here", 105, baseY + BASE_H / 2, { align: "center" });

  // instructions under the sheet
  doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(75, 90, 81);
  doc.text("Print on A4 at 100% (\"Actual size\"), ideally on 250–300 gsm card.  Cut the solid outline · fold the dashed lines · tuck the base under and glue the tab.",
    105, endY + 4.5, { align: "center", maxWidth: 196 });
  doc.setFontSize(7); doc.setTextColor(140, 150, 144);
  doc.text("Choose Your Therapist  ·  desk stand", 105, 294, { align: "center" });

  return Buffer.from(doc.output("arraybuffer"));
}

/* A small PNG of the same sheet (about 124 dpi) for the preview on the My Link page. */
export async function deskStandPreview(t, opts) {
  const S = 124 / 25.4, p = (mm) => Math.round(mm * S);
  const SW = p(210), SH = p(297);
  const front = await deskFacePng(t, opts);
  const fw = p(FACE_W), fh = p(FACE_H);
  const fr = await sharp(front).resize(fw, fh).png().toBuffer();
  const bk = await sharp(fr).rotate(180).png().toBuffer();
  const { x, tabY, backY, frontY, baseY } = SHEET;
  const lines = Buffer.from(`<svg width="${SW}" height="${SH}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${SW}" height="${SH}" fill="#ffffff"/>
    <polygon points="${p(x + 8)},${p(tabY)} ${p(x + FACE_W - 8)},${p(tabY)} ${p(x + FACE_W)},${p(backY)} ${p(x)},${p(backY)}" fill="#eceeed"/>
    <rect x="${p(x)}" y="${p(baseY)}" width="${fw}" height="${p(BASE_H)}" fill="#f4f1e8"/>
  </svg>`);
  const over = Buffer.from(`<svg width="${SW}" height="${SH}" xmlns="http://www.w3.org/2000/svg">
    <path d="M${p(x + 8)} ${p(tabY)} H${p(x + FACE_W - 8)} L${p(x + FACE_W)} ${p(backY)} V${p(baseY + BASE_H)} H${p(x)} V${p(backY)} Z" fill="none" stroke="#28342e" stroke-width="1.4"/>
    ${[backY, frontY, baseY].map((fy) => `<line x1="${p(x)}" y1="${p(fy)}" x2="${p(x + FACE_W)}" y2="${p(fy)}" stroke="#5a6960" stroke-width="1.2" stroke-dasharray="7 5"/>`).join("")}
  </svg>`);
  return sharp(lines).composite([{ input: bk, left: p(x), top: p(backY) }, { input: fr, left: p(x), top: p(frontY) }, { input: over, left: 0, top: 0 }]).png().toBuffer();
}

