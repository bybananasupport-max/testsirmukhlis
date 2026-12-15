// Introduction slides (editable), built from the final Intro video framework. No presenter frame.
// Same glass-green look as the Q5 and Conclusion decks, so the three parts join into one deck.
// Run: NODE_PATH=<dir with pptxgenjs, sharp, jszip> PPTX_SKILL=<pptx skill dir> node video/slides/build_intro.js
const path = require("path");
const K = require("./common");
const { HEX, IMG, ASSET } = K;

const OUT = path.join(K.ROOT, "out/Intro_Slides_Amiinul.pptx");

async function addSlides(deck) {
  const { pres, anim } = deck;
  const logo = await K.png(IMG("grab_logo_white.svg"), 1600);
  const logoAR = 24 / 9.4;
  const T = (s, text, o) => s.addText(text, { margin: 0, isTextBox: true, ...o });

  /** Glass card with a picture on top (or on the left with `side`) and kicker / title / sub text. */
  const card = async (s, name, x, y, w, h, opt = {}) => {
    K.glass(deck, s, name + "_card", x, y, w, h);
    const runs = [
      { text: opt.kicker, options: { fontSize: 10, bold: true, color: HEX.hi, charSpacing: 3, breakLine: true } },
      { text: opt.title, options: { fontSize: opt.titleSize || 22, bold: true, color: HEX.text, breakLine: !!opt.sub } },
      ...(opt.sub ? [{ text: opt.sub, options: { fontSize: 14, color: HEX.mute } }] : []),
    ];
    if (opt.side) {
      const iw = opt.side, ih = h - 0.3;
      s.addImage({ data: await K.fit(opt.img, iw, ih, opt.pos), x: x + 0.15, y: y + 0.15, w: iw, h: ih, objectName: name + "_img" });
      T(s, runs, { x: x + iw + 0.45, y: y + 0.2, w: w - iw - 0.7, h: h - 0.4, valign: "middle", paraSpaceAfter: 4, objectName: name + "_text" });
      return;
    }
    s.addImage({ data: await K.fit(opt.img, w - 0.3, opt.imgH, opt.pos), x: x + 0.15, y: y + 0.15, w: w - 0.3, h: opt.imgH, objectName: name + "_img" });
    const ty = y + opt.imgH + 0.3;
    T(s, runs, { x: x + 0.3, y: ty, w: w - 0.6, h: y + h - ty - 0.15, valign: "top", paraSpaceAfter: 3, objectName: name + "_text" });
  };
  const pop = (no, n, d) => ["_card", "_img", "_text"].forEach((p) => anim(no, n + p, d, "zoom"));

  /* ---------------- 1. cover ---------------- */
  pres.addSection({ title: "Introduction" });
  let s = pres.addSlide({ masterName: "GLASS_COVER", sectionTitle: "Introduction" });
  K.pill(deck, s, "cv_kicker", "TTS1343 · Introduction", 0.8, 1.15, { size: 11 });
  s.addImage({ data: logo, x: 0.8, y: 1.7, w: 0.9 * logoAR, h: 0.9, objectName: "cv_logo" });
  T(s, "The Invisible", { x: 0.8, y: 2.85, w: 6.5, h: 0.8, fontSize: 44, bold: true, color: HEX.text, objectName: "cv_title" });
  T(s, "Network", { x: 0.8, y: 3.55, w: 6.5, h: 0.7, fontSize: 44, bold: true, color: HEX.hi, objectName: "cv_title2" });
  T(s, "How information systems help Grab manage its business and make better decisions", { x: 0.8, y: 4.3, w: 6.2, h: 0.65, fontSize: 16, color: HEX.mute, objectName: "cv_sub" });
  K.glass(deck, s, "cv_namecard", 0.8, 5.15, 6.2, 1.45);
  T(s, [
    { text: "PRESENTED BY", options: { fontSize: 10, color: HEX.hi, charSpacing: 3, breakLine: true } },
    { text: "Muhammad Amiinul Mubaarak bin Abdul Ghani", options: { fontSize: 18, bold: true, color: HEX.text, breakLine: true } },
    { text: "Student ID: ", options: { fontSize: 15, color: HEX.mute } },
    { text: "ASK261210160", options: { fontSize: 17, bold: true, color: HEX.hi } },
  ], { x: 1.05, y: 5.25, w: 5.8, h: 1.25, valign: "middle", paraSpaceAfter: 4, objectName: "cv_name" });
  K.glass(deck, s, "cv_art", 7.6, 1.15, 5.1, 5.45, { glow: true });
  // the ride scene from the Intro video: pickup, live route, drop-off and "Driver on the way"
  s.addImage({ data: await K.fit(ASSET("cover_ride.jpg"), 4.8, 3.43), x: 7.75, y: 1.3, w: 4.8, h: 3.43, objectName: "cv_art_img" });
  ["Rides", "Food", "Pay"].forEach((l, i) => {
    K.whiteCard(deck, s, `cv_svc${i}`, 7.75 + i * 1.65, 5.0, 1.5, 1.45);
    T(s, l, { x: 7.75 + i * 1.65, y: 5.0, w: 1.5, h: 1.45, fontSize: 18, bold: true, color: HEX.ink, align: "center", valign: "middle", objectName: `cv_svc${i}_t` });
    anim(1, `cv_svc${i}`, 2100 + i * 200, "zoom"); anim(1, `cv_svc${i}_t`, 2100 + i * 200, "zoom");
  });
  anim(1, "cv_kicker_bg", 100); anim(1, "cv_kicker_t", 100); anim(1, "cv_logo", 300, "zoom");
  anim(1, "cv_title", 700); anim(1, "cv_title2", 950); anim(1, "cv_sub", 1150);
  anim(1, "cv_namecard", 1400, "fly"); anim(1, "cv_name", 1400, "fly"); anim(1, "cv_art", 1700, "zoom"); anim(1, "cv_art_img", 1700, "zoom");
  s.addNotes("Assalamualaikum and good day everyone. Have you used Grab to go to class or to order food? Today we will look at the information system behind it. My name is Muhammad Amiinul Mubaarak bin Abdul Ghani (ID: ASK261210160).");

  /* ---------------- 2. overview board ---------------- */
  s = pres.addSlide({ masterName: "GLASS_TITLE_ONLY", sectionTitle: "Introduction" });
  K.header(deck, s, 2, "Introduction · Overview", [["Southeast Asia's ", 0], ["Super App", 1]]);
  const col = (i) => 0.6 + i * 4.1;
  await card(s, "ov_ride", col(0), 1.75, 3.85, 2.6, { img: ASSET("city.jpg"), imgH: 1.3, kicker: "INDUSTRY", title: "Ride-hailing", sub: "Booking a ride with a mobile app" });
  await card(s, "ov_super", col(1), 1.75, 3.85, 2.6, { img: ASSET("super.jpg"), imgH: 1.3, kicker: "WHAT IS GRAB?", title: "Super App", sub: "A technology company" });
  await card(s, "ov_2012", col(2), 1.75, 3.85, 2.6, { img: ASSET("y2012.jpg"), imgH: 1.3, pos: "north", kicker: "SINCE 2012", title: "Started as MyTeksi", sub: "Kuala Lumpur, Malaysia" });
  await card(s, "ov_founders", 0.6, 4.55, 6.0, 2.25, { img: IMG("founders.jpg"), side: 2.6, kicker: "2 FOUNDERS", title: "Anthony Tan & Tan Hooi Ling", sub: "Started Grab together", titleSize: 20 });
  await card(s, "ov_hq", 6.75, 4.55, 5.95, 2.25, { img: ASSET("map.jpg"), side: 2.9, pos: "left", kicker: "TODAY", title: "HQ Singapore · 8 countries", sub: "Across Southeast Asia", titleSize: 20 });
  ["ov_ride", "ov_super", "ov_2012", "ov_founders", "ov_hq"].forEach((n, i) => pop(2, n, 500 + i * 250));
  s.addNotes("Our group chose Grab from the ride-hailing industry. Ride-hailing means booking a ride with a mobile app. Grab is a technology company and many people call it a super app. Grab started in 2012 in Kuala Lumpur; at that time its name was MyTeksi. It was started by Anthony Tan and Tan Hooi Ling. Today, Grab is based in Singapore and works in eight countries in Southeast Asia.");

  /* ---------------- 3. what Grab does + objective ---------------- */
  s = pres.addSlide({ masterName: "GLASS_TITLE_ONLY", sectionTitle: "Introduction" });
  K.header(deck, s, 3, "What Grab does", [["Three", 1], [" types of service, one app", 0]]);
  const svc = [
    ["wd_mob", "01 · MOBILITY", "GrabCar", "Getting people from A to B", IMG("grabcar.jpg")],
    ["wd_del", "02 · DELIVERIES", "GrabFood · GrabMart", "Food and groceries to your door", IMG("grabfood.jpg")],
    ["wd_fin", "03 · FINANCIAL", "GrabPay", "Cashless payment in one app", IMG("grabpay.jpg")],
  ];
  for (const [i, [n, k, t, sub, img]] of svc.entries()) await card(s, n, col(i), 1.75, 3.85, 2.7, { img, imgH: 1.45, kicker: k, title: t, sub, titleSize: 20 });
  svc.forEach(([n], i) => pop(3, n, 500 + i * 300));

  // flow card: data -> information systems -> better decisions (native shapes, editable)
  K.glass(deck, s, "wd_flow_card", 0.6, 4.65, 7.35, 2.15);
  T(s, "EVERY DAY", { x: 0.9, y: 4.82, w: 4, h: 0.3, fontSize: 10, bold: true, color: HEX.hi, charSpacing: 3, objectName: "wd_flow_kicker" });
  const step = (name, x, w, text, hot) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 5.4, w, h: 0.95, rectRadius: 0.14, fill: { color: hot ? HEX.green : HEX.white }, line: { type: "none" }, shadow: hot ? K.glowShadow() : K.shadow(), objectName: name + "_box" });
    T(s, text, { x, y: 5.4, w, h: 0.95, fontSize: 15, bold: true, color: hot ? "FFFFFF" : HEX.ink, align: "center", valign: "middle", objectName: name + "_label" });
  };
  step("wd_f1", 0.9, 1.9, "Lots of data");
  s.addShape(pres.shapes.LINE, { x: 2.85, y: 5.875, w: 0.4, h: 0, line: { color: HEX.hi, width: 2.5, endArrowType: "triangle" }, objectName: "wd_a1" });
  step("wd_f2", 3.3, 2.15, "Information Systems");
  s.addShape(pres.shapes.LINE, { x: 5.5, y: 5.875, w: 0.4, h: 0, line: { color: HEX.hi, width: 2.5, endArrowType: "triangle" }, objectName: "wd_a2" });
  step("wd_f3", 5.95, 1.75, "Better decisions", true);
  anim(3, "wd_flow_card", 1500); anim(3, "wd_flow_kicker", 1500);
  [["wd_f1_box", 1800], ["wd_f1_label", 1800], ["wd_a1", 2100, "wipe"], ["wd_f2_box", 2300], ["wd_f2_label", 2300], ["wd_a2", 2600, "wipe"], ["wd_f3_box", 2800], ["wd_f3_label", 2800]].forEach(([n, d, e]) => anim(3, n, d, e || "zoom"));

  // objective card
  K.glass(deck, s, "wd_obj_card", 8.15, 4.65, 4.55, 2.15, { glow: true, transparency: 72 });
  T(s, [
    { text: "PROJECT OBJECTIVE", options: { fontSize: 10, bold: true, color: HEX.hi, charSpacing: 3, breakLine: true } },
    { text: "To study how ", options: { fontSize: 17, color: HEX.text } },
    { text: "information systems", options: { fontSize: 17, bold: true, color: HEX.hi } },
    { text: " help Grab manage its business and make ", options: { fontSize: 17, color: HEX.text } },
    { text: "better decisions", options: { fontSize: 17, bold: true, color: HEX.hi } },
    { text: ".", options: { fontSize: 17, color: HEX.text } },
  ], { x: 8.45, y: 4.8, w: 4.0, h: 1.85, valign: "middle", paraSpaceAfter: 6, objectName: "wd_obj_text" });
  anim(3, "wd_obj_card", 3300, "fly"); anim(3, "wd_obj_text", 3300, "fly");
  s.addNotes("Grab has three types of service. First, mobility like GrabCar. Second, deliveries like GrabFood and GrabMart. Third, financial services like GrabPay. Every day these services create a lot of data. Information systems help Grab manage this data and make better decisions. The objective of this project is to study how information systems help Grab manage its business and make better decisions. Now, I will pass to my group member for Question 1.");
}

module.exports = { addSlides, SLIDES: 3 };

if (require.main === module)
  (async () => {
    const deck = K.createDeck({ title: "Grab · The Invisible Network · Introduction", footer: "TTS1343 · GRAB · INTRODUCTION" });
    await K.defineLayouts(deck);
    await addSlides(deck);
    await K.finish(deck, OUT);
  })();
