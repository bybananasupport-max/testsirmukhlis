// Conclusion slides (editable), built from the final Conclusion video framework. No presenter frame.
// Run: NODE_PATH=<dir with pptxgenjs, sharp, jszip> PPTX_SKILL=<pptx skill dir> node video/slides/build_concl.js
const path = require("path");
const K = require("./common");
const { HEX, IMG } = K;
const data = require("../src/data/concl.json");

const OUT = path.join(K.ROOT, "out/Conclusion_Slides_Amiinul.pptx");
const say = (...ids) => ids.map((id) => data.sentences.find((s) => s.id === id).text).join(" ");

async function addSlides(deck) {
  const { pres, anim } = deck;
  const logo = await K.png(IMG("grab_logo_white.svg"), 1600);
  const logoAR = 24 / 9.4;
  const T = (s, text, o) => s.addText(text, { margin: 0, isTextBox: true, ...o });
  const CX = 13.333 / 2;

  /* ---------------- 1. cover ---------------- */
  pres.addSection({ title: "Conclusion" });
  let s = pres.addSlide({ masterName: "GLASS_COVER", sectionTitle: "Conclusion" });
  K.pill(deck, s, "cv_kicker", "Chapter · Conclusion", CX - 1.25, 1.35, { w: 2.5, size: 11 });
  T(s, "Conclusion", { x: 1, y: 1.95, w: 11.33, h: 1.4, fontSize: 72, bold: true, color: HEX.text, align: "center", valign: "middle", objectName: "cv_title" });
  s.addShape(pres.shapes.LINE, { x: CX - 2.0, y: 3.45, w: 4.0, h: 0, line: { color: HEX.hi, width: 3 }, objectName: "cv_line" });
  s.addImage({ data: logo, x: CX - 0.6 * logoAR / 2, y: 3.7, w: 0.6 * logoAR, h: 0.6, objectName: "cv_logo" });
  T(s, "Five important things we learned about Grab", { x: 1, y: 4.5, w: 11.33, h: 0.45, fontSize: 18, color: HEX.mute, align: "center", objectName: "cv_sub" });
  K.glass(deck, s, "cv_namecard", CX - 3.1, 5.3, 6.2, 1.2);
  T(s, [
    { text: "Muhammad Amiinul Mubaarak bin Abdul Ghani", options: { fontSize: 18, bold: true, color: HEX.text, breakLine: true } },
    { text: "Student ID: ", options: { fontSize: 15, color: HEX.mute } },
    { text: "ASK261210160", options: { fontSize: 17, bold: true, color: HEX.hi } },
  ], { x: CX - 2.9, y: 5.35, w: 5.8, h: 1.1, align: "center", valign: "middle", paraSpaceAfter: 4, objectName: "cv_name" });
  anim(1, "cv_kicker_bg", 100); anim(1, "cv_kicker_t", 100); anim(1, "cv_title", 300, "zoom"); anim(1, "cv_line", 800, "wipe");
  anim(1, "cv_logo", 1000, "zoom"); anim(1, "cv_sub", 1300); anim(1, "cv_namecard", 1600, "fly"); anim(1, "cv_name", 1600, "fly");
  s.addNotes(say("lead"));

  /* ---------------- 2. five lessons ---------------- */
  s = pres.addSlide({ masterName: "GLASS_TITLE_ONLY", sectionTitle: "Conclusion" });
  K.header(deck, s, 2, "Conclusion · What we learned", [["Five", 1], [" important things", 0]]);
  const L = [
    ["Q1", "IT infrastructure", "Supports Grab's daily work", "server"],
    ["Q2", "Internet & security", "Connects users and protects their information", "wifi"],
    ["Q3", "MIS", "Helps management, operational and technical decisions", "layers"],
    ["Q4", "DSS & BI", "Help managers make decisions with data", "chart"],
    ["Q5", "Integrated systems", "Help Grab grow and stay competitive", "link"],
  ];
  for (const [i, [q, title, sub, ic]] of L.entries()) {
    const w = 2.3, x = 0.6 + i * 2.45, y = 1.75;
    K.glass(deck, s, `ls${i}`, x, y, w, 4.3, { glow: i === 4 });
    K.pill(deck, s, `ls${i}_pill`, q, x + w / 2 - 0.35, y + 0.3, { w: 0.7, size: 11 });
    s.addShape(pres.shapes.OVAL, { x: x + w / 2 - 0.55, y: y + 0.95, w: 1.1, h: 1.1, fill: { color: "FFFFFF", transparency: 85 }, line: { color: HEX.glassLine, width: 1, transparency: 50 }, objectName: `ls${i}_ring` });
    s.addImage({ data: await K.icon(ic), x: x + w / 2 - 0.3, y: y + 1.2, w: 0.6, h: 0.6, objectName: `ls${i}_icon` });
    T(s, [{ text: title, options: { fontSize: 20, bold: true, color: HEX.text, breakLine: true } }, { text: sub, options: { fontSize: 15, color: "DDF5E8" } }], { x: x + 0.18, y: y + 2.35, w: w - 0.36, h: 1.8, align: "center", valign: "top", paraSpaceAfter: 8, objectName: `ls${i}_t` });
    ["", "_pill_bg", "_pill_t", "_ring", "_icon", "_t"].forEach((p) => anim(2, `ls${i}${p}`, 500 + i * 450, "zoom"));
  }
  s.addNotes(say("p1", "p2", "p3", "p4", "p5"));

  /* ---------------- 3. runs on information ---------------- */
  s = pres.addSlide({ masterName: "GLASS_TITLE_ONLY", sectionTitle: "Conclusion" });
  K.header(deck, s, 3, "To close", [["Grab is not just an app. It runs on ", 0], ["information", 1], [".", 0]]);
  const c = { x: 6.667, y: 4.25 };
  const DATA = ["Rides", "Food orders", "Payments", "Merchants", "Drivers", "Maps", "Promotions", "Users"];
  DATA.forEach((d, i) => {
    const a = (i / DATA.length) * Math.PI * 2 - Math.PI / 2;
    const x = c.x + Math.cos(a) * 4.3, y = c.y + Math.sin(a) * 2.3;
    // connector from chip towards the phone (stops at the phone's edge)
    const ex = c.x + Math.cos(a) * 1.05, ey = c.y + Math.sin(a) * 1.05;
    const sx = c.x + Math.cos(a) * 3.3, sy = c.y + Math.sin(a) * 1.8;
    s.addShape(pres.shapes.LINE, { x: Math.min(sx, ex), y: Math.min(sy, ey), w: Math.abs(sx - ex), h: Math.abs(sy - ey), flipH: (sx < ex) !== (sy < ey), line: { color: HEX.hi, width: 1.5, transparency: 25 }, objectName: `dl${i}` });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x - 0.95, y: y - 0.27, w: 1.9, h: 0.54, rectRadius: 0.27, fill: { color: HEX.white }, line: { type: "none" }, shadow: K.shadow(), objectName: `dc${i}` });
    T(s, d, { x: x - 0.95, y: y - 0.27, w: 1.9, h: 0.54, fontSize: 13, bold: true, color: HEX.ink, align: "center", valign: "middle", objectName: `dc${i}_t` });
    anim(3, `dl${i}`, 1400 + i * 120, "wipe"); anim(3, `dc${i}`, 1400 + i * 120, "zoom"); anim(3, `dc${i}_t`, 1400 + i * 120, "zoom");
  });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: c.x - 0.82, y: c.y - 1.6, w: 1.64, h: 3.2, rectRadius: 0.26, fill: { color: "101714" }, line: { color: HEX.glassLine, width: 1, transparency: 60 }, shadow: K.glowShadow(), objectName: "ph_body" });
  s.addImage({ data: await K.fit(IMG("app_home.png"), 1.48, 3.04, "north"), x: c.x - 0.74, y: c.y - 1.52, w: 1.48, h: 3.04, objectName: "ph_screen" });
  anim(3, "ph_body", 600, "zoom"); anim(3, "ph_screen", 600, "zoom");
  s.addNotes(say("close", "runs"));

  /* ---------------- 4. good information systems ---------------- */
  s = pres.addSlide({ masterName: "GLASS_TITLE_ONLY", sectionTitle: "Conclusion" });
  K.header(deck, s, 4, "With good information systems", [["Grab can do ", 0], ["more", 1]]);
  const G = [["Better decisions", "target"], ["Better service", "star"], ["Keep growing", "trend"]];
  for (const [i, [l, ic]] of G.entries()) {
    const x = 0.6 + i * 4.125, y = 1.9, w = 3.85, hot = i === 2;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 4.4, rectRadius: 0.16, fill: { color: hot ? HEX.green : HEX.white }, line: { type: "none" }, shadow: hot ? K.glowShadow() : K.shadow(), objectName: `gd${i}` });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.4, y: y + 0.45, w: 1.1, h: 1.1, rectRadius: 0.2, fill: { color: hot ? "FFFFFF" : "E0F2E8", transparency: hot ? 80 : 0 }, line: { type: "none" }, objectName: `gd${i}_ib` });
    s.addImage({ data: await K.icon(ic, hot ? "#FFFFFF" : "#00A24A"), x: x + 0.6, y: y + 0.65, w: 0.7, h: 0.7, objectName: `gd${i}_icon` });
    T(s, l, { x: x + 0.4, y: y + 1.9, w: w - 0.8, h: 1.5, fontSize: 32, bold: true, color: hot ? "FFFFFF" : HEX.ink, valign: "top", objectName: `gd${i}_t` });
    T(s, `0${i + 1}`, { x: x + 0.4, y: y + 3.65, w: 1, h: 0.35, fontSize: 14, color: hot ? "DDF5E8" : HEX.ink2, objectName: `gd${i}_n` });
    ["", "_ib", "_icon", "_t", "_n"].forEach((p) => anim(4, `gd${i}${p}`, 600 + i * 600, "fly"));
  }
  s.addNotes(say("good"));

  /* ---------------- 5. thank you + credits ---------------- */
  s = pres.addSlide({ masterName: "GLASS_COVER", sectionTitle: "Conclusion" });
  s.addImage({ data: logo, x: 0.8, y: 1.2, w: 0.9 * logoAR, h: 0.9, objectName: "ty_logo" });
  T(s, "Thank you for watching", { x: 0.8, y: 2.4, w: 6.5, h: 0.9, fontSize: 36, bold: true, color: HEX.text, objectName: "ty_title" });
  T(s, [
    { text: "Assalamualaikum", options: { fontSize: 30, bold: true, color: HEX.hi, breakLine: true } },
    { text: "warahmatullahi wabarakatuh", options: { fontSize: 18, color: HEX.mute } },
  ], { x: 0.8, y: 3.25, w: 6.5, h: 1.05, valign: "top", objectName: "ty_salam" });
  K.glass(deck, s, "ty_namecard", 0.8, 4.6, 6.0, 1.3);
  T(s, [
    { text: "INTRODUCTION · QUESTION 5 · CONCLUSION", options: { fontSize: 10, color: HEX.hi, charSpacing: 2, breakLine: true } },
    { text: "Muhammad Amiinul Mubaarak bin Abdul Ghani", options: { fontSize: 17, bold: true, color: HEX.text, breakLine: true } },
    { text: "ASK261210160", options: { fontSize: 16, bold: true, color: HEX.hi } },
  ], { x: 1.05, y: 4.68, w: 5.6, h: 1.15, valign: "middle", paraSpaceAfter: 3, objectName: "ty_name" });
  K.glass(deck, s, "cr_card", 7.6, 1.6, 4.95, 3.9);
  const block = (k, lines) => [
    { text: k, options: { fontSize: 10, bold: true, color: HEX.hi, charSpacing: 3, breakLine: true, paraSpaceBefore: 10 } },
    ...lines.map((l, i) => ({ text: l, options: { fontSize: 14, color: HEX.text, breakLine: true } })),
  ];
  T(s, [
    ...block("COURSE", ["TTS1343 · Introduction to Information System"]),
    ...block("PROJECT", ["Grab · The Invisible Network"]),
    ...block("SOURCES", ["Grab full-year results 2021–2025", "Grab Tech blog · Grab press releases", "GrabMerchant app · Workday HCM (examples)"]),
    ...block("MADE WITH", ["Remotion · ffmpeg · Whisper"]),
  ], { x: 7.9, y: 1.7, w: 4.4, h: 3.7, valign: "middle", objectName: "cr_text" });
  anim(5, "ty_logo", 100, "zoom"); anim(5, "ty_title", 400); anim(5, "ty_salam", 900);
  anim(5, "ty_namecard", 1300, "fly"); anim(5, "ty_name", 1300, "fly"); anim(5, "cr_card", 1800, "fly"); anim(5, "cr_text", 1800, "fly");
  s.addNotes(say("thanks", "salam"));

}

module.exports = { addSlides, SLIDES: 5 };

if (require.main === module)
  (async () => {
    const deck = K.createDeck({ title: "Grab · Conclusion", footer: "TTS1343 · GRAB · CONCLUSION" });
    await K.defineLayouts(deck);
    await addSlides(deck);
    await K.finish(deck, OUT);
  })();
