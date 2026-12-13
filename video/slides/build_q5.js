// Question 5 slides (editable), built from the final Q5 video framework. No presenter frame.
// Run: NODE_PATH=<dir with pptxgenjs, sharp, jszip> PPTX_SKILL=<pptx skill dir> node video/slides/build_q5.js
const path = require("path");
const K = require("./common");
const { HEX, IMG, ASSET } = K;
const data = require("../src/data/q5.json");

const OUT = path.join(K.ROOT, "out/Q5_Slides_Amiinul.pptx");
const say = (...ids) => ids.map((id) => data.sentences.find((s) => s.id === id).text).join(" ");

async function addSlides(deck) {
  const { pres, anim } = deck;
  const logo = await K.png(IMG("grab_logo_white.svg"), 1600);
  const logoAR = 24 / 9.4;
  const T = (s, text, o) => s.addText(text, { margin: 0, isTextBox: true, ...o });
  const foot = (s, text) => T(s, text, { x: 0.6, y: 6.66, w: 12, h: 0.25, fontSize: 9, color: HEX.mute, objectName: "footnote" });

  /* ---------------- 1. cover ---------------- */
  pres.addSection({ title: "Question 5" });
  let s = pres.addSlide({ masterName: "GLASS_COVER", sectionTitle: "Question 5" });
  K.pill(deck, s, "cv_kicker", "Question 5", 0.8, 1.15, { size: 11 });
  s.addImage({ data: logo, x: 0.8, y: 1.7, w: 0.9 * logoAR, h: 0.9, objectName: "cv_logo" });
  T(s, "Integrated Systems", { x: 0.8, y: 2.85, w: 7, h: 0.8, fontSize: 44, bold: true, color: HEX.text, objectName: "cv_title" });
  T(s, "& Strategic Decisions", { x: 0.8, y: 3.6, w: 7, h: 0.6, fontSize: 30, bold: true, color: HEX.hi, objectName: "cv_title2" });
  T(s, "How ERP, HRM, CRM and SCM work together at Grab", { x: 0.8, y: 4.3, w: 6.6, h: 0.4, fontSize: 16, color: HEX.mute, objectName: "cv_sub" });
  K.glass(deck, s, "cv_namecard", 0.8, 5.05, 6.2, 1.45);
  T(s, [
    { text: "PRESENTED BY", options: { fontSize: 10, color: HEX.hi, charSpacing: 3, breakLine: true } },
    { text: "Muhammad Amiinul Mubaarak bin Abdul Ghani", options: { fontSize: 18, bold: true, color: HEX.text, breakLine: true } },
    { text: "Student ID: ", options: { fontSize: 15, color: HEX.mute } },
    { text: "ASK261210160", options: { fontSize: 17, bold: true, color: HEX.hi } },
  ], { x: 1.05, y: 5.15, w: 5.8, h: 1.25, valign: "middle", paraSpaceAfter: 4, objectName: "cv_name" });
  const SYS = [
    ["erp", "ERP", "Enterprise Resource Planning", "coins"],
    ["hrm", "HRM", "Human Resource Management", "people"],
    ["crm", "CRM", "Customer Relationship Management", "heart"],
    ["scm", "SCM", "Supply Chain Management", "truck"],
  ];
  for (const [i, [id, acr, full, ic]] of SYS.entries()) {
    const x = 7.9 + (i % 2) * 2.45, y = 1.5 + Math.floor(i / 2) * 2.35;
    K.glass(deck, s, `cv_${id}`, x, y, 2.3, 2.15);
    s.addImage({ data: await K.icon(ic), x: x + 0.25, y: y + 0.25, w: 0.55, h: 0.55, objectName: `cv_${id}_icon` });
    T(s, [{ text: acr, options: { fontSize: 28, bold: true, color: HEX.text, breakLine: true } }, { text: full, options: { fontSize: 11, color: HEX.mute } }], { x: x + 0.25, y: y + 1.0, w: 1.9, h: 1.0, valign: "top", objectName: `cv_${id}_text` });
    ["", "_icon", "_text"].forEach((p) => anim(1, `cv_${id}${p}`, 1800 + i * 200, "zoom"));
  }
  ["cv_kicker_bg", "cv_kicker_t"].forEach((n) => anim(1, n, 100));
  anim(1, "cv_logo", 300, "zoom"); anim(1, "cv_title", 700); anim(1, "cv_title2", 950); anim(1, "cv_sub", 1150);
  anim(1, "cv_namecard", 1400, "fly"); anim(1, "cv_name", 1400, "fly");
  s.addNotes(say("hello", "present", "about"));

  /* ---------------- 2. integrated systems ---------------- */
  s = pres.addSlide({ masterName: "GLASS_TITLE_ONLY", sectionTitle: "Question 5" });
  K.header(deck, s, 2, "Integrated systems", [["Four", 1], [" systems, one Grab", 0]]);
  const hub = { x: 3.85, y: 4.3 };
  const nodes = [["erp", "ERP", "MONEY", hub.x, 2.35], ["hrm", "HRM", "PEOPLE", 6.15, hub.y], ["crm", "CRM", "CUSTOMERS", hub.x, 6.15], ["scm", "SCM", "ORDERS & DELIVERY", 1.6, hub.y]];
  nodes.forEach(([id, , , x, y], i) => {
    // from the hub's edge to the node's edge, so no line runs under a label
    const vert = x === hub.x;
    const before = vert ? y < hub.y : x < hub.x; // node sits above / left of the hub
    const lo = before ? (vert ? y + 0.45 : x + 1.0) : vert ? hub.y + 0.85 : hub.x + 0.85;
    const hi = before ? (vert ? hub.y - 0.85 : hub.x - 0.85) : vert ? y - 0.45 : x - 1.0;
    const pos = vert ? { x, y: lo, w: 0, h: hi - lo } : { x: lo, y, w: hi - lo, h: 0 };
    s.addShape(pres.shapes.LINE, { ...pos, line: { color: HEX.hi, width: 2.5 }, objectName: `ln_${id}` });
    anim(2, `ln_${id}`, 1100 + i * 150, "wipe");
  });
  s.addShape(pres.shapes.OVAL, { x: hub.x - 0.85, y: hub.y - 0.85, w: 1.7, h: 1.7, fill: { color: HEX.green }, line: { color: HEX.glassLine, width: 1.5, transparency: 30 }, shadow: K.glowShadow(), objectName: "hub" });
  s.addImage({ data: logo, x: hub.x - 0.55, y: hub.y - 0.33, w: 1.1, h: 1.1 / logoAR, objectName: "hub_logo" });
  T(s, "CONNECTED", { x: hub.x - 0.8, y: hub.y + 0.15, w: 1.6, h: 0.25, fontSize: 9, bold: true, color: "DFFFEE", charSpacing: 3, align: "center", objectName: "hub_label" });
  for (const [i, [id, acr, sub, x, y]] of nodes.entries()) {
    K.glass(deck, s, `nd_${id}`, x - 1.0, y - 0.45, 2.0, 0.9, { transparency: 70 });
    T(s, [{ text: acr, options: { fontSize: 22, bold: true, color: HEX.text, breakLine: true } }, { text: sub, options: { fontSize: 9, bold: true, color: HEX.hi, charSpacing: 2 } }], { x: x - 1.0, y: y - 0.45, w: 2.0, h: 0.9, align: "center", valign: "middle", objectName: `nd_${id}_t` });
    anim(2, `nd_${id}`, 400 + i * 150, "zoom"); anim(2, `nd_${id}_t`, 400 + i * 150, "zoom");
  }
  ["hub", "hub_logo", "hub_label"].forEach((n) => anim(2, n, 1000, "zoom"));
  const rows = [
    ["INTEGRATED =", "Systems are connected", false],
    ["THEY", "Share important information", false],
    ["MANAGERS", "See the whole business and make better long-term decisions", true],
  ];
  rows.forEach(([k, t, gold], i) => {
    const y = [1.9, 3.3, 4.7][i], h = gold ? 1.85 : 1.25;
    K.glass(deck, s, `rw${i}`, 7.6, y, 5.1, h, { glow: gold });
    T(s, [{ text: k, options: { fontSize: 10, bold: true, color: HEX.hi, charSpacing: 3, breakLine: true } }, { text: t, options: { fontSize: 18, bold: true, color: HEX.text } }], { x: 7.9, y: y + 0.15, w: 4.6, h: gold ? 0.95 : 0.95, valign: gold ? "top" : "middle", paraSpaceAfter: 4, objectName: `rw${i}_t` });
    anim(2, `rw${i}`, 1800 + i * 400, "fly"); anim(2, `rw${i}_t`, 1800 + i * 400, "fly");
  });
  K.pill(deck, s, "rw_gold", "= Strategic decision", 7.9, 5.95, { size: 12, fill: HEX.warm, color: HEX.warmInk });
  anim(2, "rw_gold_bg", 3200, "zoom"); anim(2, "rw_gold_t", 3200, "zoom");
  s.addNotes(say("integrated", "share", "whole", "longterm", "strategic"));

  /* ---------------- 3. ERP ---------------- */
  s = pres.addSlide({ masterName: "GLASS_TITLE_ONLY", sectionTitle: "Question 5" });
  K.header(deck, s, 3, "ERP · Enterprise Resource Planning", [["ERP manages ", 0], ["money", 1]]);
  T(s, "Revenue  ·  Expenses  ·  Costs", { x: 0.6, y: 1.5, w: 8, h: 0.35, fontSize: 15, bold: true, color: HEX.hi, objectName: "erp_chips" });
  K.whiteCard(deck, s, "erp_rev_card", 0.6, 2.0, 6.6, 4.55);
  const axis = { catAxisLabelColor: HEX.ink2, valAxisLabelColor: HEX.ink2, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", titleFontFace: "+mn-lt", dataLabelFontFace: "+mn-lt", catAxisLabelFontSize: 12, valAxisLabelFontSize: 10, valGridLine: { color: "E1EAE5", size: 0.75 }, catGridLine: { style: "none" }, showLegend: false, showTitle: true, titleColor: HEX.ink, titleFontSize: 14, showValue: true, dataLabelColor: HEX.ink, dataLabelFontSize: 12, dataLabelFontBold: true };
  s.addChart(pres.charts.BAR, [{ name: "Revenue (US$ million)", labels: ["2021", "2022", "2023", "2024", "2025"], values: [675, 1433, 2359, 2797, 3369] }], {
    x: 0.75, y: 2.1, w: 6.3, h: 4.35, barDir: "col", chartColors: [HEX.green], barGapWidthPct: 55, title: "Grab revenue (US$ million)", dataLabelPosition: "outEnd", dataLabelFormatCode: "#,##0", valAxisMaxVal: 4000, valAxisLabelFormatCode: "#,##0", objectName: "erp_rev_chart", ...axis,
  });
  K.whiteCard(deck, s, "erp_seg_card", 7.4, 2.0, 5.3, 2.75);
  s.addChart(pres.charts.BAR, [{ name: "2025 revenue (US$ million)", labels: ["Deliveries", "Mobility", "Financial services"], values: [1800, 1219, 347] }], {
    x: 7.5, y: 2.08, w: 5.1, h: 2.6, barDir: "bar", chartColors: ["00B14F"], barGapWidthPct: 45, title: "Revenue by segment, 2025 (US$ million)", dataLabelPosition: "outEnd", dataLabelFormatCode: '"$"#,##0"M"', catAxisOrientation: "maxMin", valAxisHidden: true, valAxisMaxVal: 2300, objectName: "erp_seg_chart", ...axis, valGridLine: { style: "none" },
  });
  K.glass(deck, s, "erp_dec", 7.4, 4.9, 5.3, 1.65, { glow: true });
  K.pill(deck, s, "erp_dec_pill", "Manager decision", 7.65, 5.07);
  s.addImage({ data: await K.icon("trend"), x: 7.65, y: 5.5, w: 0.6, h: 0.6, objectName: "erp_dec_icon" });
  T(s, "Compare each business, then choose where to invest", { x: 8.4, y: 5.42, w: 4.1, h: 0.85, fontSize: 17, bold: true, color: HEX.text, valign: "middle", objectName: "erp_dec_t" });
  foot(s, "Source: Grab full-year results 2021–2025 (company filings). Charts redrawn.");
  anim(3, "erp_chips", 300); anim(3, "erp_rev_card", 600, "zoom"); anim(3, "erp_rev_chart", 700, "wipe");
  anim(3, "erp_seg_card", 1300, "zoom"); anim(3, "erp_seg_chart", 1400, "wipe");
  ["erp_dec", "erp_dec_pill_bg", "erp_dec_pill_t", "erp_dec_icon", "erp_dec_t"].forEach((n) => anim(3, n, 2100, "fly"));
  anim(3, "footnote", 2400);
  s.addNotes(say("erp", "erpdef", "money", "perf", "invest"));

  /* ---------------- 4. HRM ---------------- */
  s = pres.addSlide({ masterName: "GLASS_TITLE_ONLY", sectionTitle: "Question 5" });
  K.header(deck, s, 4, "HRM · Human Resource Management", [["Workday:", 1], [" one view of employees", 0]]);
  T(s, "HR  ·  Recruiting  ·  Learning  ·  Time tracking", { x: 0.6, y: 1.5, w: 8, h: 0.35, fontSize: 15, bold: true, color: HEX.hi, objectName: "hrm_chips" });
  K.whiteCard(deck, s, "hrm_wd_card", 0.6, 2.0, 6.9, 4.55);
  s.addImage({ data: await K.fit(IMG("workday_workforce.jpg"), 6.7, 4.35, "north"), x: 0.7, y: 2.1, w: 6.7, h: 4.35, objectName: "hrm_wd_img" });
  s.addImage({ data: await K.fit(ASSET("q5_map.jpg"), 3.0, 2.3), x: 7.7, y: 2.0, w: 3.0, h: 2.3, objectName: "hrm_map" });
  K.glass(deck, s, "hrm_stat", 10.85, 2.0, 1.85, 2.3);
  T(s, [{ text: "8", options: { fontSize: 40, bold: true, color: HEX.hi, breakLine: true } }, { text: "countries,", options: { fontSize: 13, bold: true, color: HEX.text, breakLine: true } }, { text: "one HR view", options: { fontSize: 13, bold: true, color: HEX.text } }], { x: 10.95, y: 2.1, w: 1.65, h: 2.1, align: "center", valign: "middle", objectName: "hrm_stat_t" });
  K.glass(deck, s, "hrm_plan", 7.7, 4.5, 5.0, 2.05, { glow: true });
  K.pill(deck, s, "hrm_plan_pill", "Workforce planning", 7.95, 4.7);
  s.addImage({ data: await K.icon("people"), x: 7.95, y: 5.25, w: 0.75, h: 0.75, objectName: "hrm_plan_icon" });
  T(s, "Managers plan how many workers Grab needs to grow", { x: 8.9, y: 5.1, w: 3.6, h: 1.1, fontSize: 18, bold: true, color: HEX.text, valign: "middle", objectName: "hrm_plan_t" });
  foot(s, "Example dashboard: Workday HCM product screenshot (not Grab data). Map: Grab's eight markets.");
  anim(4, "hrm_chips", 300); anim(4, "hrm_wd_card", 600, "zoom"); anim(4, "hrm_wd_img", 700, "zoom");
  anim(4, "hrm_map", 1300, "zoom"); anim(4, "hrm_stat", 1500, "zoom"); anim(4, "hrm_stat_t", 1500, "zoom");
  ["hrm_plan", "hrm_plan_pill_bg", "hrm_plan_pill_t", "hrm_plan_icon", "hrm_plan_t"].forEach((n) => anim(4, n, 2100, "fly"));
  anim(4, "footnote", 2400);
  s.addNotes(say("hrm", "hrmdef", "workday", "oneview", "workers"));

  /* ---------------- 5. CRM ---------------- */
  s = pres.addSlide({ masterName: "GLASS_TITLE_ONLY", sectionTitle: "Question 5" });
  K.header(deck, s, 5, "CRM · Customer Relationship Management", [["Customer ", 0], ["data platform", 1]]);
  T(s, "Understand likes  ·  Right promotion  ·  Better marketing", { x: 0.6, y: 1.5, w: 9, h: 0.35, fontSize: 15, bold: true, color: HEX.hi, objectName: "crm_chips" });
  K.whiteCard(deck, s, "crm_cdp_card", 0.6, 2.0, 7.4, 4.55);
  T(s, [{ text: "Grab customer data platform", options: { fontSize: 14, bold: true, color: HEX.ink, breakLine: true } }, { text: "How Grab personalises the app in real time", options: { fontSize: 11, color: HEX.ink2 } }], { x: 0.85, y: 2.12, w: 7, h: 0.55, objectName: "crm_cdp_title" });
  s.addImage({ data: await K.contain(IMG("crm_cdp.jpg"), 7.1, 3.7), x: 0.75, y: 2.75, w: 7.1, h: 3.7, objectName: "crm_cdp_img" });
  K.whiteCard(deck, s, "crm_user", 8.2, 2.0, 4.5, 2.65);
  s.addShape(pres.shapes.OVAL, { x: 8.45, y: 2.22, w: 0.6, h: 0.6, fill: { color: HEX.green }, line: { type: "none" }, objectName: "crm_avatar" });
  T(s, [{ text: "User #2041", options: { fontSize: 16, bold: true, color: HEX.ink, breakLine: true } }, { text: "Kuala Lumpur", options: { fontSize: 11, color: HEX.ink2 } }], { x: 9.2, y: 2.2, w: 3.3, h: 0.65, valign: "middle", objectName: "crm_user_t" });
  T(s, "LIKES", { x: 8.45, y: 3.0, w: 2, h: 0.25, fontSize: 10, bold: true, color: HEX.green, charSpacing: 3, objectName: "crm_likes_k" });
  ["GrabFood", "Bubble tea", "Late-night orders", "GrabCar to campus"].forEach((l, i) => {
    const x = 8.45 + (i % 2) * 2.05, y = 3.35 + Math.floor(i / 2) * 0.6;
    const hot = i === 1;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 1.95, h: 0.5, rectRadius: 0.1, fill: { color: hot ? HEX.green : "E0F2E8" }, line: { type: "none" }, objectName: `crm_like${i}` });
    T(s, l, { x, y, w: 1.95, h: 0.5, fontSize: 12, bold: true, color: hot ? "FFFFFF" : HEX.ink, align: "center", valign: "middle", objectName: `crm_like${i}_t` });
    anim(5, `crm_like${i}`, 1700 + i * 150, "zoom"); anim(5, `crm_like${i}_t`, 1700 + i * 150, "zoom");
  });
  K.glass(deck, s, "crm_promo", 8.2, 4.85, 4.5, 1.7, { glow: true });
  K.pill(deck, s, "crm_promo_pill", "Right promo, right user", 8.45, 5.02);
  T(s, [{ text: "“20% off bubble tea tonight”", options: { fontSize: 17, bold: true, color: HEX.text, breakLine: true } }, { text: "→ Managers plan better marketing", options: { fontSize: 13, bold: true, color: HEX.hi } }], { x: 8.45, y: 5.45, w: 4.1, h: 0.95, valign: "middle", paraSpaceAfter: 4, objectName: "crm_promo_t" });
  foot(s, "Diagram: Grab Tech blog (customer data platform). User profile and promotion are illustrations.");
  anim(5, "crm_chips", 300); ["crm_cdp_card", "crm_cdp_title", "crm_cdp_img"].forEach((n) => anim(5, n, 600, "zoom"));
  ["crm_user", "crm_avatar", "crm_user_t", "crm_likes_k"].forEach((n) => anim(5, n, 1300, "zoom"));
  ["crm_promo", "crm_promo_pill_bg", "crm_promo_pill_t", "crm_promo_t"].forEach((n) => anim(5, n, 2500, "fly"));
  anim(5, "footnote", 2800);
  s.addNotes(say("crm", "crmdef", "cdp", "likes", "promo", "mkt"));

  /* ---------------- 6. SCM ---------------- */
  s = pres.addSlide({ masterName: "GLASS_TITLE_ONLY", sectionTitle: "Question 5" });
  K.header(deck, s, 6, "SCM · Supply Chain Management", [["Orders, merchants & ", 0], ["delivery", 1]]);
  const parts = [["Orders", "receipt"], ["Merchants", "store"], ["Delivery partners", "bike"]];
  for (const [i, [l, ic]] of parts.entries()) {
    const y = 1.75 + i * 1.62;
    K.whiteCard(deck, s, `scm_p${i}`, 0.6, y, 3.6, 1.42);
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.85, y: y + 0.31, w: 0.8, h: 0.8, rectRadius: 0.14, fill: { color: "E0F2E8" }, line: { type: "none" }, objectName: `scm_p${i}_ib` });
    s.addImage({ data: await K.icon(ic, "#00A24A"), x: 0.97, y: y + 0.43, w: 0.56, h: 0.56, objectName: `scm_p${i}_icon` });
    T(s, l, { x: 1.85, y, w: 2.25, h: 1.42, fontSize: 20, bold: true, color: HEX.ink, valign: "middle", objectName: `scm_p${i}_t` });
    ["", "_ib", "_icon", "_t"].forEach((p) => anim(6, `scm_p${i}${p}`, 400 + i * 250, "zoom"));
  }
  K.whiteCard(deck, s, "scm_m1", 4.45, 1.75, 1.6, 2.8);
  s.addImage({ data: await K.contain(IMG("merchant_orders.jpg"), 1.5, 2.7), x: 4.5, y: 1.8, w: 1.5, h: 2.7, objectName: "scm_m1_img" });
  K.whiteCard(deck, s, "scm_m2", 6.25, 1.75, 1.6, 2.8);
  s.addImage({ data: await K.contain(IMG("merchant_insights.jpg"), 1.5, 2.7), x: 6.3, y: 1.8, w: 1.5, h: 2.7, objectName: "scm_m2_img" });
  K.glass(deck, s, "scm_mc", 4.45, 4.75, 3.4, 1.8);
  T(s, [
    { text: "GRABMERCHANT APP", options: { fontSize: 10, bold: true, color: HEX.hi, charSpacing: 2, breakLine: true } },
    { text: "Accept and track orders", options: { fontSize: 13, bold: true, color: HEX.text, bullet: true, breakLine: true } },
    { text: "See daily sales", options: { fontSize: 13, bold: true, color: HEX.text, bullet: true, breakLine: true } },
    { text: "Get tips to grow", options: { fontSize: 13, bold: true, color: HEX.text, bullet: true } },
  ], { x: 4.65, y: 4.88, w: 3.1, h: 1.55, valign: "middle", paraSpaceAfter: 3, objectName: "scm_mc_t" });
  s.addImage({ data: await K.fit(ASSET("q5_city.jpg"), 4.6, 3.1), x: 8.1, y: 1.75, w: 4.6, h: 3.1, objectName: "scm_city" });
  K.glass(deck, s, "scm_fc", 8.1, 5.0, 4.6, 1.55, { glow: true });
  K.pill(deck, s, "scm_fc_pill", "Demand forecast", 8.35, 5.17, { fill: HEX.warm, color: HEX.warmInk });
  T(s, "Drivers go to busy areas; Grab plans where to grow next", { x: 8.35, y: 5.58, w: 4.2, h: 0.85, fontSize: 15, bold: true, color: HEX.text, valign: "middle", objectName: "scm_fc_t" });
  foot(s, "Screens: GrabMerchant app (Grab public materials). City view: illustration from the video.");
  ["scm_m1", "scm_m1_img"].forEach((n) => anim(6, n, 1300, "zoom")); ["scm_m2", "scm_m2_img"].forEach((n) => anim(6, n, 1500, "zoom"));
  ["scm_mc", "scm_mc_t"].forEach((n) => anim(6, n, 1800, "fly"));
  anim(6, "scm_city", 2300, "zoom"); ["scm_fc", "scm_fc_pill_bg", "scm_fc_pill_t", "scm_fc_t"].forEach((n) => anim(6, n, 2700, "fly"));
  anim(6, "footnote", 3000);
  s.addNotes(say("scm", "scmdef", "includes", "merchant", "forecast", "busy"));

  /* ---------------- 7. how they work together ---------------- */
  s = pres.addSlide({ masterName: "GLASS_TITLE_ONLY", sectionTitle: "Question 5" });
  K.header(deck, s, 7, "A simple example", [["How the systems ", 0], ["work together", 1]]);
  const steps = [
    ["Step 1", "Integrated data", "link", [["Customer", "CRM"], ["Order & delivery", "SCM"], ["Payment", "ERP"], ["Workforce", "HRM"]]],
    ["Step 2", "Information", "target", [["Demand"], ["Costs"], ["Staff needs"], ["Strategic decisions", null, true]]],
    ["Step 3", "Competitive advantage", "trophy", [["Lower costs"], ["Better service"], ["Faster response"]]],
  ];
  for (const [i, [k, title, ic, list]] of steps.entries()) {
    const x = 0.6 + i * 4.125, y = 1.75, w = 3.85;
    K.glass(deck, s, `st${i}`, x, y, w, 4.85);
    K.pill(deck, s, `st${i}_pill`, k, x + w / 2 - 0.5, y + 0.25, { w: 1.0, size: 11 });
    s.addImage({ data: await K.icon(ic), x: x + w / 2 - 0.3, y: y + 0.75, w: 0.6, h: 0.6, objectName: `st${i}_icon` });
    T(s, title, { x: x + 0.2, y: y + 1.45, w: w - 0.4, h: 0.5, fontSize: 21, bold: true, color: HEX.text, align: "center", valign: "middle", objectName: `st${i}_title` });
    ["", "_pill_bg", "_pill_t", "_icon", "_title"].forEach((p) => anim(7, `st${i}${p}`, 400 + i * 1200, "zoom"));
    list.forEach(([a, tag, gold], j) => {
      const ry = y + 2.15 + j * 0.62;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.25, y: ry, w: w - 0.5, h: 0.5, rectRadius: 0.1, fill: { color: gold ? HEX.warm : "062C18", transparency: gold ? 0 : 35 }, line: { color: HEX.glassLine, width: 0.75, transparency: 70 }, objectName: `st${i}_r${j}` });
      T(s, a, { x: x + 0.45, y: ry, w: w - 1.6, h: 0.5, fontSize: 13, bold: true, color: gold ? HEX.warmInk : HEX.text, valign: "middle", align: tag ? "left" : "center", objectName: `st${i}_r${j}_t` });
      if (tag) T(s, tag, { x: x + w - 1.15, y: ry + 0.1, w: 0.7, h: 0.3, fontSize: 10, bold: true, color: HEX.pillInk, fill: { color: HEX.pill }, align: "center", valign: "middle", objectName: `st${i}_r${j}_tag` });
      ["", "_t", "_tag"].forEach((p) => anim(7, `st${i}_r${j}${p}`, 800 + i * 1200 + j * 180, "fly"));
    });
  }
  s.addNotes(say("example", "step1", "flow", "hrmdata", "step2", "combine", "forex", "step3", "better"));

  /* ---------------- 8. summary ---------------- */
  s = pres.addSlide({ masterName: "GLASS_COVER", sectionTitle: "Question 5" });
  s.addImage({ data: logo, x: 6.667 - 0.85 * logoAR / 2, y: 1.2, w: 0.85 * logoAR, h: 0.85, objectName: "sm_logo" });
  K.pill(deck, s, "sm_kicker", "Question 5 · Summary", 6.667 - 1.2, 2.3, { w: 2.4 });
  T(s, [{ text: "This is how integrated systems help Grab ", options: { color: HEX.text } }, { text: "compete", options: { color: HEX.hi } }, { text: ".", options: { color: HEX.text } }], { x: 1.2, y: 2.85, w: 10.9, h: 1.3, fontSize: 36, bold: true, align: "center", valign: "middle", objectName: "sm_title" });
  const chain = ["Integrated systems", "Strategic decisions", "Competitive advantage"];
  chain.forEach((l, i) => {
    const x = 1.27 + i * 3.8, last = i === 2;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 4.6, w: 3.2, h: 0.85, rectRadius: 0.16, fill: { color: last ? HEX.green : HEX.white }, line: { type: "none" }, shadow: last ? K.glowShadow() : K.shadow(), objectName: `sm_c${i}` });
    T(s, l, { x, y: 4.6, w: 3.2, h: 0.85, fontSize: 17, bold: true, color: last ? "FFFFFF" : HEX.ink, align: "center", valign: "middle", objectName: `sm_c${i}_t` });
    anim(8, `sm_c${i}`, 1200 + i * 450, "zoom"); anim(8, `sm_c${i}_t`, 1200 + i * 450, "zoom");
    if (i < 2) {
      s.addShape(pres.shapes.LINE, { x: x + 3.25, y: 5.025, w: 0.5, h: 0, line: { color: HEX.hi, width: 2.5, endArrowType: "triangle" }, objectName: `sm_a${i}` });
      anim(8, `sm_a${i}`, 1450 + i * 450, "wipe");
    }
  });
  T(s, "NEXT · CONCLUSION", { x: 4.67, y: 6.2, w: 4, h: 0.3, fontSize: 11, color: HEX.mute, charSpacing: 4, align: "center", objectName: "sm_next" });
  anim(8, "sm_logo", 100, "zoom"); anim(8, "sm_kicker_bg", 300); anim(8, "sm_kicker_t", 300); anim(8, "sm_title", 600); anim(8, "sm_next", 2800);
  s.addNotes(say("compete"));

}

module.exports = { addSlides, SLIDES: 8 };

if (require.main === module)
  (async () => {
    const deck = K.createDeck({ title: "Grab · Question 5 · Integrated Systems & Strategic Decisions", footer: "TTS1343 · GRAB · QUESTION 5 · INTEGRATED SYSTEMS" });
    await K.defineLayouts(deck);
    await addSlides(deck);
    await K.finish(deck, OUT);
  })();
