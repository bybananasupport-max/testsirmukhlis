// Build the Introduction slides (editable) from the final video frameworks.
// Run: NODE_PATH=<dir with pptxgenjs, sharp, jszip> node video/slides/build_intro.js
const path = require("path");
const fs = require("fs");
const pptxgen = require("pptxgenjs");
const sharp = require("sharp");
const JSZip = require("jszip");

const ROOT = path.resolve(__dirname, "..");
const IMG = (f) => path.join(ROOT, "public/img", f);
const ASSET = (f) => path.join(__dirname, "assets", f);
const OUT = path.join(ROOT, "out/Intro_Slides_Amiinul.pptx");
const SKILL = process.env.PPTX_SKILL;

const THEME = {
  name: "Grab Invisible Network",
  headFontFace: "Arial",
  bodyFontFace: "Arial",
  colors: {
    dk1: "040807", lt1: "FFFFFF", dk2: "0C2016", lt2: "8FA69A",
    accent1: "00B14F", accent2: "3BE08A", accent3: "FFC46B", accent4: "FF5B4B",
    accent5: "3D8BFF", accent6: "1C2A23", hlink: "3BE08A", folHlink: "8FA69A",
  },
};
const HEX = { bg: "040807", panel: "0C2016", panel2: "08140E", green: "00B14F", hi: "3BE08A", white: "FFFFFF", mute: "8FA69A", warm: "FFC46B" };

// animation plan, filled while building: slide index -> [{ name, delay(ms), effect }]
const ANIM = {};
const anim = (slideNo, name, delay, effect = "fade") => (ANIM[slideNo] = ANIM[slideNo] || []).push({ name, delay, effect });

// centre-crop an image to the exact box aspect so PowerPoint never stretches it
async function fit(file, w, h, position = "centre") {
  const W = Math.round(w * 300), H = Math.round(h * 300);
  return "image/jpeg;base64," + (await sharp(file).resize(W, H, { fit: "cover", position }).jpeg({ quality: 88 }).toBuffer()).toString("base64");
}

async function png(svgPath, width) {
  return "image/png;base64," + (await sharp(svgPath, { density: 600 }).resize({ width }).png().toBuffer()).toString("base64");
}

(async () => {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
  pres.title = "GRAB — The Invisible Network · Introduction";
  pres.author = "Muhammad Amiinul Mubaarak bin Abdul Ghani";
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  const C = pres.SchemeColor;

  pres.defineSlideMaster({
    title: "DARK_TITLE_ONLY",
    background: { color: HEX.bg },
    objects: [
      { text: { text: "TTS1343 · GRAB — THE INVISIBLE NETWORK · INTRODUCTION", options: { x: 0.6, y: 7.0, w: 8, h: 0.3, fontSize: 10, color: HEX.mute, charSpacing: 2, margin: 0 } } },
    ],
    slideNumber: { x: 12.3, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: HEX.mute, align: "right" },
    placeholders: undefined,
  });
  pres.defineSlideMaster({ title: "DARK_COVER", background: { color: HEX.bg } });

  const logo = await png(IMG("grab_logo_white.svg"), 1600);
  const logoAR = 24 / 9.4;
  const shadow = () => ({ type: "outer", color: "000000", blur: 18, offset: 6, angle: 90, opacity: 0.45 });
  const glow = () => ({ type: "outer", color: HEX.green, blur: 20, offset: 0, angle: 90, opacity: 0.55 });

  /* ---------------- slide 1: cover ---------------- */
  pres.addSection({ title: "Introduction" });
  let s = pres.addSlide({ masterName: "DARK_COVER", sectionTitle: "Introduction" });
  s.addImage({ data: await fit(ASSET("cover_bg.jpg"), 13.333, 7.5), x: 0, y: 0, w: 13.333, h: 7.5, objectName: "cover_bg", transparency: 30 });
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 7.6, h: 7.5, fill: { color: HEX.bg, transparency: 15 }, line: { type: "none" }, objectName: "cover_shade" });
  s.addText("TTS1343 · INTRODUCTION TO INFORMATION SYSTEM", { x: 0.8, y: 1.1, w: 7, h: 0.35, fontSize: 12, color: HEX.hi, charSpacing: 3, margin: 0, isTextBox: true, objectName: "cover_course" });
  s.addImage({ data: logo, x: 0.8, y: 1.7, w: 1.25 * logoAR, h: 1.25, objectName: "cover_logo" });
  s.addText("The Invisible Network", { x: 0.8, y: 3.15, w: 6.6, h: 0.8, fontSize: 40, bold: true, color: HEX.white, margin: 0, isTextBox: true, objectName: "cover_title" });
  s.addText("How information systems help Grab manage its business and make better decisions", { x: 0.8, y: 3.95, w: 6.2, h: 0.8, fontSize: 16, color: HEX.mute, margin: 0, isTextBox: true, objectName: "cover_sub" });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.8, y: 5.15, w: 6.2, h: 1.35, rectRadius: 0.15, fill: { color: HEX.panel, transparency: 5 }, line: { color: HEX.hi, width: 1, transparency: 40 }, objectName: "cover_namecard" });
  s.addText(
    [
      { text: "PREPARED & PRESENTED BY", options: { fontSize: 10, color: HEX.hi, charSpacing: 3, breakLine: true } },
      { text: "Muhammad Amiinul Mubaarak bin Abdul Ghani", options: { fontSize: 18, bold: true, color: HEX.white, breakLine: true } },
      { text: "Student ID: ", options: { fontSize: 15, color: HEX.mute } },
      { text: "ASK261210160", options: { fontSize: 17, bold: true, color: HEX.hi } },
    ],
    { x: 1.05, y: 5.27, w: 5.8, h: 1.12, margin: 0, valign: "middle", paraSpaceAfter: 4, isTextBox: true, objectName: "cover_name" },
  );
  anim(1, "cover_course", 200); anim(1, "cover_logo", 400, "zoom"); anim(1, "cover_title", 900); anim(1, "cover_sub", 1200); anim(1, "cover_namecard", 1600, "fly"); anim(1, "cover_name", 1600, "fly");
  s.addNotes("Assalamualaikum and good day everyone. Have you used Grab to go to class or to order food? Today we will look at the information system behind it. My name is Muhammad Amiinul Mubaarak bin Abdul Ghani (ID: ASK261210160).");

  /* ---------------- slide 2: overview board ---------------- */
  s = pres.addSlide({ masterName: "DARK_TITLE_ONLY", sectionTitle: "Introduction" });
  s.addText("INTRODUCTION · OVERVIEW", { x: 0.6, y: 0.45, w: 6, h: 0.3, fontSize: 11, color: HEX.hi, charSpacing: 3, margin: 0, isTextBox: true, objectName: "ov_kicker" });
  s.addImage({ data: logo, x: 0.6, y: 0.85, w: 0.6 * logoAR, h: 0.6, objectName: "ov_logo" });
  s.addText("Southeast Asia's Super App", { x: 0.6 + 0.6 * logoAR + 0.25, y: 0.83, w: 8, h: 0.65, fontSize: 32, bold: true, color: HEX.white, margin: 0, valign: "middle", isTextBox: true, objectName: "ov_title" });

  const card = async (sl, name, x, y, w, h, opt = {}) => {
    sl.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.14, fill: { color: HEX.panel }, line: { color: HEX.hi, width: 1, transparency: 55 }, shadow: shadow(), objectName: name + "_card" });
    if (opt.side) {
      // image on the left, text on the right
      const iw = opt.side, ih = h - 0.24;
      sl.addImage({ data: await fit(opt.img, iw, ih, opt.pos), x: x + 0.12, y: y + 0.12, w: iw, h: ih, objectName: name + "_img" });
      x = x + iw + 0.12; w = w - iw - 0.12;
      return sl.addText(
        [
          { text: opt.kicker, options: { fontSize: 10, color: HEX.hi, charSpacing: 3, breakLine: true } },
          { text: opt.title, options: { fontSize: opt.titleSize || 22, bold: true, color: HEX.white, breakLine: !!opt.sub } },
          ...(opt.sub ? [{ text: opt.sub, options: { fontSize: 13, color: HEX.mute } }] : []),
        ],
        { x: x + 0.25, y: y + 0.2, w: w - 0.45, h: h - 0.4, margin: 0, valign: "middle", paraSpaceAfter: 4, isTextBox: true, objectName: name + "_text" },
      );
    }
    if (opt.img) sl.addImage({ data: await fit(opt.img, w - 0.24, opt.imgH, opt.pos), x: x + 0.12, y: y + 0.12, w: w - 0.24, h: opt.imgH, objectName: name + "_img" });
    const ty = y + (opt.img ? opt.imgH + 0.22 : h - 1.25);
    sl.addText(
      [
        { text: opt.kicker, options: { fontSize: 10, color: HEX.hi, charSpacing: 3, breakLine: true } },
        { text: opt.title, options: { fontSize: opt.titleSize || 22, bold: true, color: HEX.white, breakLine: !!opt.sub } },
        ...(opt.sub ? [{ text: opt.sub, options: { fontSize: 13, color: HEX.mute } }] : []),
      ],
      { x: x + 0.25, y: ty, w: w - 0.5, h: y + h - ty - 0.15, margin: 0, valign: "top", paraSpaceAfter: 3, isTextBox: true, objectName: name + "_text" },
    );
  };
  // row 1: three cards with visuals; row 2: two wide cards
  const r1 = (i) => 0.6 + i * 4.1;
  await card(s, "ov_ride", r1(0), 1.75, 3.85, 2.55, { img: ASSET("city.jpg"), imgH: 1.3, kicker: "INDUSTRY", title: "Ride-hailing", sub: "Booking a ride with a mobile app" });
  await card(s, "ov_super", r1(1), 1.75, 3.85, 2.55, { img: ASSET("super.jpg"), imgH: 1.3, kicker: "WHAT IS GRAB?", title: "Super App", sub: "A technology company" });
  await card(s, "ov_2012", r1(2), 1.75, 3.85, 2.55, { img: ASSET("y2012.jpg"), imgH: 1.3, pos: "north", kicker: "SINCE 2012", title: "Started as MyTeksi", sub: "Kuala Lumpur, Malaysia" });
  await card(s, "ov_founders", 0.6, 4.5, 6.0, 2.3, { img: IMG("founders.jpg"), side: 2.6, pos: "centre", kicker: "2 FOUNDERS", title: "Anthony Tan & Tan Hooi Ling", sub: "Started Grab together", titleSize: 20 });
  await card(s, "ov_hq", 6.75, 4.5, 5.95, 2.3, { img: ASSET("map.jpg"), side: 2.9, pos: "left", kicker: "TODAY", title: "HQ Singapore · 8 countries", sub: "Across Southeast Asia", titleSize: 20 });
  anim(2, "ov_kicker", 100); anim(2, "ov_logo", 200, "zoom"); anim(2, "ov_title", 300);
  ["ov_ride", "ov_super", "ov_2012", "ov_founders", "ov_hq"].forEach((n, i) => ["_card", "_img", "_text"].forEach((p) => anim(2, n + p, 600 + i * 250, "zoom")));
  s.addNotes("Our group chose Grab from the ride-hailing industry. Ride-hailing means booking a ride with a mobile app. Grab is a technology company and many people call it a super app. Grab started in 2012 in Kuala Lumpur; at that time its name was MyTeksi. It was started by Anthony Tan and Tan Hooi Ling. Today, Grab is based in Singapore and works in eight countries in Southeast Asia.");

  /* ---------------- slide 3: what Grab does ---------------- */
  s = pres.addSlide({ masterName: "DARK_TITLE_ONLY", sectionTitle: "Introduction" });
  s.addText("WHAT GRAB DOES", { x: 0.6, y: 0.45, w: 6, h: 0.3, fontSize: 11, color: HEX.hi, charSpacing: 3, margin: 0, isTextBox: true, objectName: "wd_kicker" });
  s.addText([{ text: "Three", options: { color: HEX.hi } }, { text: " types of service, one app", options: { color: HEX.white } }], { x: 0.6, y: 0.83, w: 10, h: 0.65, fontSize: 32, bold: true, margin: 0, valign: "middle", isTextBox: true, objectName: "wd_title" });
  const svc = [
    ["wd_mob", "01 · MOBILITY", "GrabCar", "Getting people from A to B", IMG("grabcar.jpg")],
    ["wd_del", "02 · DELIVERIES", "GrabFood · GrabMart", "Food and groceries to your door", IMG("grabfood.jpg")],
    ["wd_fin", "03 · FINANCIAL", "GrabPay", "Cashless payment in one app", IMG("grabpay.jpg")],
  ];
  for (const [i, [n, k, t, sub, img]] of svc.entries()) await card(s, n, r1(i), 1.75, 3.85, 2.65, { img, imgH: 1.45, kicker: k, title: t, sub, titleSize: 20 });

  // flow card: data -> information systems -> better decisions (native shapes, editable)
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 4.6, w: 7.35, h: 2.2, rectRadius: 0.14, fill: { color: HEX.panel }, line: { color: HEX.hi, width: 1, transparency: 55 }, shadow: shadow(), objectName: "wd_flow_card" });
  s.addText("EVERY DAY", { x: 0.85, y: 4.75, w: 4, h: 0.3, fontSize: 10, color: HEX.hi, charSpacing: 3, margin: 0, isTextBox: true, objectName: "wd_flow_kicker" });
  const pill = (name, x, w, text, fill, color) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 5.35, w, h: 0.95, rectRadius: 0.12, fill: { color: fill }, line: { color: HEX.hi, width: 1, transparency: 30 }, objectName: name + "_box" });
    s.addText(text, { x, y: 5.35, w, h: 0.95, fontSize: 15, bold: true, color, align: "center", valign: "middle", margin: 0.05, isTextBox: true, objectName: name + "_label" });
  };
  pill("wd_f1", 0.85, 1.95, "Lots of data", HEX.panel2, HEX.white);
  s.addShape(pres.shapes.LINE, { x: 2.85, y: 5.825, w: 0.4, h: 0, line: { color: HEX.hi, width: 2, endArrowType: "triangle" }, objectName: "wd_a1" });
  pill("wd_f2", 3.3, 2.15, "Information Systems", "006B30", HEX.white);
  s.addShape(pres.shapes.LINE, { x: 5.5, y: 5.825, w: 0.4, h: 0, line: { color: HEX.hi, width: 2, endArrowType: "triangle" }, objectName: "wd_a2" });
  pill("wd_f3", 5.95, 1.8, "Better decisions", HEX.green, HEX.white);

  // objective card
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 8.15, y: 4.6, w: 4.55, h: 2.2, rectRadius: 0.14, fill: { color: "0E2A1B" }, line: { color: HEX.hi, width: 1.25, transparency: 20 }, shadow: glow(), objectName: "wd_obj_card" });
  s.addText(
    [
      { text: "PROJECT OBJECTIVE", options: { fontSize: 10, color: HEX.hi, charSpacing: 3, breakLine: true } },
      { text: "To study how ", options: { fontSize: 17, color: HEX.white } },
      { text: "information systems", options: { fontSize: 17, bold: true, color: HEX.hi } },
      { text: " help Grab manage its business and make ", options: { fontSize: 17, color: HEX.white } },
      { text: "better decisions", options: { fontSize: 17, bold: true, color: HEX.hi } },
      { text: ".", options: { fontSize: 17, color: HEX.white } },
    ],
    { x: 8.4, y: 4.75, w: 4.05, h: 1.9, margin: 0, valign: "middle", paraSpaceAfter: 6, isTextBox: true, objectName: "wd_obj_text" },
  );
  anim(3, "wd_kicker", 100); anim(3, "wd_title", 250);
  ["wd_mob", "wd_del", "wd_fin"].forEach((n, i) => ["_card", "_img", "_text"].forEach((p) => anim(3, n + p, 600 + i * 300, "zoom")));
  ["wd_flow_card", "wd_flow_kicker"].forEach((n) => anim(3, n, 1700));
  [["wd_f1_box", 2000], ["wd_f1_label", 2000], ["wd_a1", 2300, "wipe"], ["wd_f2_box", 2500], ["wd_f2_label", 2500], ["wd_a2", 2800, "wipe"], ["wd_f3_box", 3000], ["wd_f3_label", 3000]].forEach(([n, d, e]) => anim(3, n, d, e || "zoom"));
  anim(3, "wd_obj_card", 3500, "fly"); anim(3, "wd_obj_text", 3500, "fly");
  s.addNotes("Grab has three types of service. First, mobility like GrabCar. Second, deliveries like GrabFood and GrabMart. Third, financial services like GrabPay. Every day these services create a lot of data. Information systems help Grab manage this data and make better decisions. The objective of this project is to study how information systems help Grab manage its business and make better decisions. Now, I will pass to my group member for Question 1.");

  await pres.writeFile({ fileName: OUT });
  if (SKILL) await require(path.join(SKILL, "scripts/apply_theme.js")).applyTheme(OUT, THEME);
  await addAnimations(OUT);
  console.log("wrote", OUT);
})();

/* ---------- post-process: entrance animations (auto-play) + fade transition ---------- */
async function addAnimations(file) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  for (const [no, list] of Object.entries(ANIM)) {
    const p = `ppt/slides/slide${no}.xml`;
    let xml = await zip.file(p).async("string");
    const ids = {};
    for (const m of xml.matchAll(/<p:cNvPr id="(\d+)" name="([^"]+)"/g)) ids[m[2]] = m[1];
    let id = 3;
    const effects = list
      .filter((a) => ids[a.name])
      .map((a) => {
        const sp = ids[a.name];
        const set = `<p:set><p:cBhvr><p:cTn id="${++id}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="${sp}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>`;
        let beh, preset, sub = 0;
        if (a.effect === "zoom") {
          preset = 53; sub = 16;
          beh = `<p:anim calcmode="lin" valueType="num"><p:cBhvr><p:cTn id="${++id}" dur="500" fill="hold"/><p:tgtEl><p:spTgt spid="${sp}"/></p:tgtEl><p:attrNameLst><p:attrName>ppt_w</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst><p:tav tm="0"><p:val><p:fltVal val="0"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="#ppt_w"/></p:val></p:tav></p:tavLst></p:anim><p:anim calcmode="lin" valueType="num"><p:cBhvr><p:cTn id="${++id}" dur="500" fill="hold"/><p:tgtEl><p:spTgt spid="${sp}"/></p:tgtEl><p:attrNameLst><p:attrName>ppt_h</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst><p:tav tm="0"><p:val><p:fltVal val="0"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="#ppt_h"/></p:val></p:tav></p:tavLst></p:anim><p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="${++id}" dur="500"/><p:tgtEl><p:spTgt spid="${sp}"/></p:tgtEl></p:cBhvr></p:animEffect>`;
        } else if (a.effect === "fly") {
          preset = 2; sub = 4;
          beh = `<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="${++id}" dur="600" fill="hold"/><p:tgtEl><p:spTgt spid="${sp}"/></p:tgtEl><p:attrNameLst><p:attrName>ppt_y</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst><p:tav tm="0"><p:val><p:strVal val="1+#ppt_h/2"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="#ppt_y"/></p:val></p:tav></p:tavLst></p:anim>`;
        } else if (a.effect === "wipe") {
          preset = 22; sub = 8;
          beh = `<p:animEffect transition="in" filter="wipe(left)"><p:cBhvr><p:cTn id="${++id}" dur="400"/><p:tgtEl><p:spTgt spid="${sp}"/></p:tgtEl></p:cBhvr></p:animEffect>`;
        } else {
          preset = 10;
          beh = `<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="${++id}" dur="500"/><p:tgtEl><p:spTgt spid="${sp}"/></p:tgtEl></p:cBhvr></p:animEffect>`;
        }
        const ctn = ++id;
        return `<p:par><p:cTn id="${ctn}" presetID="${preset}" presetClass="entr" presetSubtype="${sub}" fill="hold" nodeType="withEffect"><p:stCondLst><p:cond delay="${a.delay}"/></p:stCondLst><p:childTnLst>${set}${beh}</p:childTnLst></p:cTn></p:par>`;
      });
    // renumber ids so they are unique and ascending inside the tree
    let n = 3;
    const body = effects.join("").replace(/<p:cTn id="\d+"/g, () => `<p:cTn id="${++n}"`);
    const timing = `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst><p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst><p:par><p:cTn id="${++n}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>${body}</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>`;
    const transition = `<p:transition spd="slow"><p:fade/></p:transition>`;
    xml = xml.replace(/<p:transition[\s\S]*?<\/p:transition>|<p:transition[^>]*\/>/g, "").replace(/<p:timing>[\s\S]*?<\/p:timing>/g, "");
    xml = xml.replace("</p:clrMapOvr>", "</p:clrMapOvr>" + transition + timing);
    if (!xml.includes("<p:timing>")) xml = xml.replace("</p:sld>", transition + timing + "</p:sld>");
    zip.file(p, xml);
  }
  const flat = new JSZip(); // copy files only, so no folder entries end up in the package
  for (const [k, f] of Object.entries(zip.files)) if (!f.dir) flat.file(k, await f.async("nodebuffer"), { createFolders: false });
  fs.writeFileSync(file, await flat.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}
