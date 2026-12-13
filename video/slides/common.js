// Shared helpers for the Q5 and Conclusion decks: glass-green look, icons, entrance animations.
const path = require("path");
const fs = require("fs");
const pptxgen = require("pptxgenjs");
const sharp = require("sharp");
const JSZip = require("jszip");

const ROOT = path.resolve(__dirname, "..");
const IMG = (f) => path.join(ROOT, "public/img", f);
const ASSET = (f) => path.join(__dirname, "assets", f);
const SKILL = process.env.PPTX_SKILL;

const THEME = {
  name: "Grab Glass",
  headFontFace: "Arial",
  bodyFontFace: "Arial",
  colors: {
    dk1: "0B1A12", lt1: "FFFFFF", dk2: "0C2016", lt2: "F5FAF7",
    accent1: "00A24A", accent2: "3BE08A", accent3: "F5A54A", accent4: "4A5D53",
    accent5: "8FA69A", accent6: "1C2A23", hlink: "3BE08A", folHlink: "8FA69A",
  },
};
const HEX = {
  bg: "04100A", glass: "8CF0BE", glassLine: "C3FFDE", white: "F5FAF7", ink: "0B1A12", ink2: "4A5D53",
  green: "00A24A", hi: "3BE08A", pill: "4EE39A", pillInk: "03301A", warm: "F5A54A", warmInk: "2A1703", mute: "A9C2B5", text: "FFFFFF",
};

/** Centre-crop an image to the box aspect so PowerPoint never stretches it. */
async function fit(file, w, h, position = "centre") {
  const W = Math.round(w * 300), H = Math.round(h * 300);
  return "image/jpeg;base64," + (await sharp(file).resize(W, H, { fit: "cover", position }).jpeg({ quality: 88 }).toBuffer()).toString("base64");
}
/** Letterbox an image into the box (white bars), for screenshots that must stay whole. */
async function contain(file, w, h, bg = "#ffffff") {
  const W = Math.round(w * 300), H = Math.round(h * 300);
  return "image/jpeg;base64," + (await sharp(file).resize(W, H, { fit: "contain", background: bg }).flatten({ background: bg }).jpeg({ quality: 88 }).toBuffer()).toString("base64");
}
async function png(svgPath, width) {
  return "image/png;base64," + (await sharp(svgPath, { density: 600 }).resize({ width }).png().toBuffer()).toString("base64");
}

/** Dark green background with glows and bokeh, so the glass cards have something to sit on. */
async function background() {
  const orbs = [
    [1500, 260, 380, 0.35], [1250, 820, 300, 0.22], [300, 900, 260, 0.16], [900, 120, 220, 0.14], [1780, 640, 200, 0.2],
  ]
    .map(([x, y, r, a]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#o)" opacity="${a * 2.4}"/>`)
    .join("");
  const grid = Array.from({ length: 13 }, (_, i) => `<line x1="${i * 160}" y1="700" x2="${960 + (i * 160 - 960) * 2.2}" y2="1080" stroke="#1c4a33" stroke-width="1.5" opacity="0.5"/>`).join("") +
    Array.from({ length: 5 }, (_, i) => `<line x1="0" y1="${720 + i * i * 22}" x2="1920" y2="${720 + i * i * 22}" stroke="#1c4a33" stroke-width="1.5" opacity="0.5"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080">
    <defs>
      <radialGradient id="g" cx="62%" cy="42%" r="70%"><stop offset="0" stop-color="#0f5a33"/><stop offset="0.45" stop-color="#072616"/><stop offset="1" stop-color="#030a06"/></radialGradient>
      <radialGradient id="o"><stop offset="0" stop-color="#3be08a" stop-opacity="0.5"/><stop offset="0.5" stop-color="#00b14f" stop-opacity="0.15"/><stop offset="1" stop-color="#00b14f" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1920" height="1080" fill="url(#g)"/>${grid}${orbs}
  </svg>`;
  return "image/jpeg;base64," + (await sharp(Buffer.from(svg)).jpeg({ quality: 90 }).toBuffer()).toString("base64");
}

/* ---------- icons (same line icons as the video), rasterised at any colour ---------- */
const ICON = {
  coins: '<ellipse cx="20" cy="14" rx="13" ry="5"/><path d="M7 14 V24 C7 27 13 29 20 29 C27 29 33 27 33 24 V14"/><path d="M15 31 V36 C15 39 21 41 28 41 C35 41 41 39 41 36 V26 C41 23 37 21 33 21"/>',
  people: '<circle cx="17" cy="16" r="6"/><path d="M6 38 C6 29 11 25 17 25 C23 25 28 29 28 38"/><circle cx="33" cy="18" r="5"/><path d="M30 26 C37 26 42 30 42 38"/>',
  heart: '<path d="M24 40 C10 30 5 23 5 16 C5 10 10 6 15 6 C19 6 22 8 24 12 C26 8 29 6 33 6 C38 6 43 10 43 16 C43 23 38 30 24 40 Z"/>',
  truck: '<path d="M3 12 H29 V33 H3 Z M29 19 H38 L45 26 V33 H29"/><circle cx="12" cy="36" r="4"/><circle cx="37" cy="36" r="4"/>',
  receipt: '<path d="M10 4 H38 V44 L33 40 L28 44 L24 40 L19 44 L14 40 L10 44 Z"/><path d="M16 15 H32 M16 23 H32 M16 31 H26"/>',
  store: '<path d="M6 18 L10 7 H38 L42 18"/><path d="M6 18 C6 22 9 24 12 24 C15 24 18 22 18 18 C18 22 21 24 24 24 C27 24 30 22 30 18 C30 22 33 24 36 24 C39 24 42 22 42 18"/><path d="M9 24 V41 H39 V24"/><path d="M20 41 V31 H28 V41"/>',
  bike: '<circle cx="10" cy="33" r="7"/><circle cx="38" cy="33" r="7"/><path d="M10 33 L19 17 H30 L38 33 M19 17 L24 33 H30"/><path d="M27 10 H34"/>',
  link: '<circle cx="10" cy="24" r="5"/><circle cx="38" cy="10" r="5"/><circle cx="38" cy="38" r="5"/><path d="M15 22 L33 12 M15 26 L33 36 M38 15 V33"/>',
  target: '<circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="10"/><circle cx="24" cy="24" r="3"/>',
  trophy: '<path d="M14 6 H34 V18 C34 25 29 29 24 29 C19 29 14 25 14 18 Z"/><path d="M14 10 H6 C6 18 10 21 14 21 M34 10 H42 C42 18 38 21 34 21"/><path d="M24 29 V36 M16 42 H32 L30 36 H18 Z"/>',
  trend: '<path d="M5 36 L18 23 L26 31 L43 13"/><path d="M32 13 H43 V24"/>',
  star: '<path d="M24 5 L29.5 17 L42.5 18.5 L32.8 27.3 L35.6 40.2 L24 33.6 L12.4 40.2 L15.2 27.3 L5.5 18.5 L18.5 17 Z"/>',
  server: '<rect x="8" y="6" width="32" height="14" rx="3"/><rect x="8" y="26" width="32" height="14" rx="3"/><path d="M14 13 H22 M14 33 H22"/>',
  wifi: '<path d="M6 19 C16 10 32 10 42 19"/><path d="M12 26 C19 20 29 20 36 26"/><path d="M18 33 C22 30 26 30 30 33"/><circle cx="24" cy="39" r="2.5"/>',
  layers: '<path d="M24 6 L43 16 L24 26 L5 16 Z"/><path d="M5 24 L24 34 L43 24"/><path d="M5 32 L24 42 L43 32"/>',
  chart: '<path d="M6 42 H42"/><rect x="10" y="26" width="6" height="12"/><rect x="21" y="18" width="6" height="20"/><rect x="32" y="10" width="6" height="28"/>',
  shield: '<path d="M24 4 L40 10 V22 C40 32 33 40 24 44 C15 40 8 32 8 22 V10 Z"/><rect x="17" y="22" width="14" height="11" rx="2"/><path d="M20 22 V18 C20 14 28 14 28 18 V22"/>',
  pin: '<path d="M24 44 C14 32 9 25 9 18 A15 15 0 1 1 39 18 C39 25 34 32 24 44 Z"/><circle cx="24" cy="18" r="5"/>',
  megaphone: '<path d="M6 20 V29 H13 L33 39 V10 L13 20 Z"/><path d="M13 29 L16 41 H22 L19 30"/><path d="M39 18 C42 21 42 27 39 30"/>',
  bolt: '<path d="M27 4 L9 27 H23 L20 44 L39 19 H25 Z"/>',
  arrowDown: '<path d="M24 6 V40"/><path d="M12 28 L24 40 L36 28"/>',
};
async function icon(name, color = "#FFFFFF", px = 256) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 48 48" fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${ICON[name]}</svg>`;
  return "image/png;base64," + (await sharp(Buffer.from(svg)).png().toBuffer()).toString("base64");
}

/* ---------- deck factory ---------- */
function createDeck({ title, footer }) {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
  pres.title = title;
  pres.author = "Muhammad Amiinul Mubaarak bin Abdul Ghani";
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  const ANIM = {};
  const anim = (slideNo, name, delay, effect = "fade") => (ANIM[slideNo] = ANIM[slideNo] || []).push({ name, delay, effect });
  return { pres, ANIM, anim, footer };
}

async function defineLayouts(deck) {
  const bg = await background();
  deck.pres.defineSlideMaster({
    title: "GLASS_TITLE_ONLY",
    background: { data: bg },
    objects: [{ text: { text: deck.footer, options: { x: 0.6, y: 7.02, w: 9, h: 0.28, fontSize: 10, color: HEX.mute, charSpacing: 2, margin: 0 } } }],
    slideNumber: { x: 12.3, y: 7.02, w: 0.5, h: 0.28, fontSize: 10, color: HEX.mute, align: "right" },
  });
  deck.pres.defineSlideMaster({ title: "GLASS_COVER", background: { data: bg } });
}

/** A view of the deck whose slide numbers start after `base` slides (for joining parts into one deck). */
function part(deck, base) {
  return { ...deck, anim: (no, ...rest) => deck.anim(no + base, ...rest) };
}

const shadow = () => ({ type: "outer", color: "000000", blur: 18, offset: 6, angle: 90, opacity: 0.4 });
const glowShadow = () => ({ type: "outer", color: "00B14F", blur: 22, offset: 0, angle: 90, opacity: 0.55 });

/** Light green frosted card. */
function glass(deck, s, name, x, y, w, h, opt = {}) {
  s.addShape(deck.pres.shapes.ROUNDED_RECTANGLE, {
    x, y, w, h, rectRadius: opt.r ?? 0.18,
    fill: { color: opt.fill || HEX.glass, transparency: opt.transparency ?? 82 },
    line: { color: HEX.glassLine, width: 1.25, transparency: opt.lineT ?? 45 },
    shadow: opt.glow ? glowShadow() : shadow(),
    objectName: name,
  });
}
/** White inner card. */
function whiteCard(deck, s, name, x, y, w, h, opt = {}) {
  s.addShape(deck.pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: opt.r ?? 0.14, fill: { color: opt.fill || HEX.white }, line: { type: "none" }, shadow: shadow(), objectName: name });
}
/** Green capsule label. Width follows the text unless given. */
function pill(deck, s, name, text, x, y, opt = {}) {
  const fs = opt.size || 10;
  const w = opt.w || Math.max(0.6, text.length * fs * 0.0105 + 0.35);
  const h = opt.h || fs * 0.028 + 0.12;
  s.addShape(deck.pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: h / 2, fill: { color: opt.fill || HEX.pill }, line: { type: "none" }, objectName: name + "_bg" });
  s.addText(text.toUpperCase(), { x, y, w, h, fontSize: fs, bold: true, color: opt.color || HEX.pillInk, charSpacing: 1.5, align: "center", valign: "middle", margin: 0, isTextBox: true, objectName: name + "_t" });
  return w;
}
/** Kicker pill + slide title (same place on every content slide). */
function header(deck, s, no, kicker, runs) {
  pill(deck, s, "hd_kicker", kicker, 0.6, 0.42);
  s.addText(typeof runs === "string" ? runs : runs.map(([t, green]) => ({ text: t, options: { color: green ? HEX.hi : HEX.text } })), {
    x: 0.6, y: 0.78, w: 12.1, h: 0.75, fontSize: 32, bold: true, color: HEX.text, margin: 0, valign: "middle", isTextBox: true, objectName: "hd_title",
  });
  deck.anim(no, "hd_kicker_bg", 0); deck.anim(no, "hd_kicker_t", 0); deck.anim(no, "hd_title", 150);
}

async function finish(deck, OUT) {
  await deck.pres.writeFile({ fileName: OUT });
  if (SKILL) await require(path.join(SKILL, "scripts/apply_theme.js")).applyTheme(OUT, THEME);
  await addAnimations(OUT, deck.ANIM);
  console.log("wrote", OUT);
}

/* ---------- post-process: entrance animations (auto-play) + fade transition ---------- */
async function addAnimations(file, ANIM) {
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
    let n = 3;
    const body = effects.join("").replace(/<p:cTn id="\d+"/g, () => `<p:cTn id="${++n}"`);
    const timing = `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst><p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst><p:par><p:cTn id="${++n}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>${body}</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>`;
    const transition = `<p:transition spd="slow"><p:fade/></p:transition>`;
    xml = xml.replace(/<p:transition[\s\S]*?<\/p:transition>|<p:transition[^>]*\/>/g, "").replace(/<p:timing>[\s\S]*?<\/p:timing>/g, "");
    xml = xml.replace("</p:clrMapOvr>", "</p:clrMapOvr>" + transition + timing);
    if (!xml.includes("<p:timing>")) xml = xml.replace("</p:sld>", transition + timing + "</p:sld>");
    zip.file(p, xml);
  }
  const flat = new JSZip();
  for (const [k, f] of Object.entries(zip.files)) if (!f.dir) flat.file(k, await f.async("nodebuffer"), { createFolders: false });
  fs.writeFileSync(file, await flat.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}

module.exports = { part, ROOT, IMG, ASSET, HEX, THEME, fit, contain, png, icon, createDeck, defineLayouts, glass, whiteCard, pill, header, shadow, glowShadow, finish };
