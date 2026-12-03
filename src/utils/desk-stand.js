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
const MINT = "#dff0e5", ARCH = "#c3e2cc", TICK = "#1d9bf0";
// female psychologists get a woman leaning out of a phone in the same format as the man (owner approved,
// 2026-12-04; generated in Canva, background keyed out)
const CUTOUT_F = path.join(process.cwd(), "public/images/desk-stand-cutout-female.webp");
const SCRIPT_FONT = path.join(process.cwd(), "public/fonts/cert/GreatVibes-Regular.ttf");
const isFemale = (t) => String(t?.user?.gender || t?.gender || "").toLowerCase().startsWith("f");

// the stand's picture at a given height: the man or the woman leaning out of a phone
const cutCache = new Map();
async function cutoutFor(t, h) {
  const key = `${isFemale(t) ? "f" : "m"}${h}`;
  if (cutCache.has(key)) return cutCache.get(key);
  let out;
  out = await sharp(isFemale(t) ? CUTOUT_F : CUTOUT).resize({ height: h, fit: "inside" }).png().toBuffer({ resolveWithObject: true });
  cutCache.set(key, out);
  return out;
}

// a line in the gold script face (Great Vibes) — for "to book"
async function scriptText(str, size, color) {
  return sharp({ text: { text: `<span foreground="${color}">${esc(str)}</span>`, font: `Great Vibes ${size}`, fontfile: SCRIPT_FONT, rgba: true, dpi: 72 } })
    .png().toBuffer({ resolveWithObject: true });
}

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

  // bottom: the short link
  const short = String(link || "").replace(/^https?:\/\/(www\.)?/, "");
  const lk = await text(`<b>${esc(short)}</b>`, { size: PX(2.95), color: GREEN, width: W - PAD * 2, align: "centre", lines: 1 });
  const LY = H - PAD - lk.info.height;
  L.push({ input: lk.data, left: Math.round((W - lk.info.width) / 2), top: LY });

  // ONE card (owner, 2026-12-04): name + tick, role, formats centred on top, a hairline, then QR + "Scan to book".
  // It is laid out from the bottom up so the picture above gets every millimetre that is left.
  const CW = W - PAD * 2, CIN = PX(3.6), TW = CW - CIN * 2, TK = PX(4.4);
  const nm = await text(`<b>${esc(name)}</b>`, { size: PX(5.1), color: INK, width: TW - TK - PX(1.2), lines: 1 });
  const rl = await text(`<b>${esc(role.toUpperCase())}</b>`, { size: PX(2.7), color: MID, width: TW, align: "centre", lines: 1 });
  const fc = facts ? await text(esc(facts), { size: PX(2.8), color: GREY, width: TW, align: "centre", lines: 1 }) : null;
  // even rhythm: name, then role and formats as one tight pair, same space above and below the hairline
  const G1 = PX(1.6), G2 = PX(1.1);
  const headH = nm.info.height + G1 + rl.info.height + (fc ? G2 + fc.info.height : 0);
  const Q = PX(30), DIV = PX(3);
  const CH = CIN + headH + DIV * 2 + Q + PX(3.6);
  const CY = LY - GAP - CH;

  // arch window + cut-out, made as big as the space allows; the card is drawn over its lower part,
  // so the person rises from behind the card
  const AY = PAD + mark.info.height + GAP;
  const AW = PX(68), AH = CY - AY + PX(6), AX = Math.round((W - AW) / 2);
  L.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${AW}" height="${AH}"><path d="M0 ${AW / 2} A ${AW / 2} ${AW / 2} 0 0 1 ${AW} ${AW / 2} V ${AH} H 0 Z" fill="${ARCH}"/></svg>`), left: AX, top: AY });
  const cutTop = AY - PX(3), CUT_H = CY + PX(9) - cutTop, cut = await cutoutFor(t, CUT_H);
  L.push({ input: cut.data, left: Math.round((W - cut.info.width) / 2) + PX(1.5), top: cutTop });

  L.push({ input: cardPng(CW, CH, R), left: PAD, top: CY });
  let y = CY + CIN;
  const nameRow = nm.info.width + PX(1.2) + TK, nx = Math.round((W - nameRow) / 2);
  L.push({ input: nm.data, left: nx, top: y });
  L.push({ input: await tickPng(TK), left: nx + nm.info.width + PX(1.2), top: y + Math.round((nm.info.height - TK) / 2) });
  y += nm.info.height + G1;
  L.push({ input: rl.data, left: Math.round((W - rl.info.width) / 2), top: y }); y += rl.info.height;
  if (fc) { L.push({ input: fc.data, left: Math.round((W - fc.info.width) / 2), top: y + G2 }); y += G2 + fc.info.height; }
  y += DIV;
  const hw = CW - CIN * 2;
  L.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${hw}" height="${PX(0.3)}"><rect width="${hw}" height="${PX(0.3)}" fill="#dbe9df"/></svg>`), left: PAD + CIN, top: y });
  y += DIV;

  // QR left, "Scan" bold + "to book" in gold script + arrow on the right
  const qx = PAD + PX(4), qy = y;
  if (qr) {
    // the backend's QR, made pure black on white for the most reliable scan in print
    const q = await sharp(qr).resize(Q, Q, { kernel: "nearest" }).grayscale().threshold(140).png().toBuffer();
    L.push({ input: q, left: qx, top: qy });
  }
  const SX = qx + Q + PX(8), SW = W - PAD - PX(2.5) - SX;
  const first = name.replace(/^(dr|mr|ms|mrs)\.?\s+/i, "").split(" ")[0];
  const s1 = await text("<b>Scan</b>", { size: PX(5.6), color: INK, width: SW, lines: 1 });
  const s2 = await scriptText("to book", PX(8.6), GOLD);
  const sh = await text(`a session with ${esc(first)}`, { size: PX(2.7), color: GREY, width: SW, lines: 2 });
  const block = s1.info.height - PX(0.8) + s2.info.height + PX(0.8) + sh.info.height;
  const sy = qy + Math.round((Q - block) / 2);
  L.push({ input: s1.data, left: SX, top: sy });
  L.push({ input: s2.data, left: SX + PX(0.5), top: sy + s1.info.height - PX(0.8) });
  L.push({ input: sh.data, left: SX, top: sy + s1.info.height - PX(0.8) + s2.info.height + PX(0.8) });
  const aw = PX(7), ah = PX(9);
  const arrow = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${aw}" height="${ah}" viewBox="0 0 70 90">
    <path d="M64 12 C 40 8, 14 22, 14 62" fill="none" stroke="${GOLD}" stroke-width="6" stroke-linecap="round"/>
    <path d="M2 50 L14 70 L28 52" fill="none" stroke="${GOLD}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
  L.push({ input: arrow, left: qx + Q + PX(0.8), top: sy + PX(0.5) });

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

