// Builds the image-based parts of the group deck (Q1 Hazami, Q3 & Q4 Ewin)
// with an editable "Presented by" block in each part's own style.
// usage: node extras.js <imgDir> <out.pptx> <people.json>
const pptxgen = require("pptxgenjs");
const fs = require("fs");
const path = require("path");

const [imgDir, out, peopleFile] = process.argv.slice(2);
const P = JSON.parse(fs.readFileSync(peopleFile, "utf8"));
const img = (f) => path.join(imgDir, f);

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
const W = 13.333, H = 7.5;

// ---------- Q1 (Hazami): light theme, green 00A86B ----------
const Q1 = { green: "00A86B", tint: "EAF7F0", dark: "10231C", grey: "52635C" };
for (let i = 1; i <= 7; i++) {
  const s = pres.addSlide();
  s.addImage({ path: img(`image${i}.png`), x: 0, y: 0, w: W, h: H, objectName: `q1_slide${i}` });
  if (i === 1) {
    const x = 8.65, y = 4.72, w = 3.95, h = 1.42;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x, y, w, h, rectRadius: 0.16, fill: { color: Q1.tint }, line: { color: Q1.tint }, objectName: "q1_presenter_card",
    });
    s.addShape(pres.shapes.OVAL, { x: x + 0.28, y: y + 0.34, w: 0.13, h: 0.13, fill: { color: Q1.green }, line: { color: Q1.green } });
    s.addText("PRESENTED BY", {
      x: x + 0.5, y: y + 0.2, w: w - 0.7, h: 0.4, margin: 0, isTextBox: true, objectName: "q1_presenter_label",
      fontFace: "Arial", fontSize: 11, bold: true, color: Q1.green, charSpacing: 1.5, valign: "middle",
    });
    s.addText([
      { text: P.q1.name, options: { fontSize: 16, bold: true, color: Q1.dark, breakLine: true } },
      { text: `Student ID: ${P.q1.id}`, options: { fontSize: 12, color: Q1.grey } },
    ], {
      x: x + 0.28, y: y + 0.6, w: w - 0.5, h: 0.68, margin: 0, isTextBox: true, objectName: "q1_presenter_name",
      fontFace: "Arial", valign: "top", paraSpaceAfter: 2,
    });
  }
}

// ---------- Q3 & Q4 (Ewin): Canva pages, flat green 49EA8A ----------
const Q34 = { green: "49EA8A", white: "FFFFFF" };
for (let i = 1; i <= 10; i++) {
  const s = pres.addSlide();
  const n = String(i).padStart(2, "0");
  s.addImage({ path: img(`q34-${n}.jpg`), x: 0, y: 0, w: W, h: H, objectName: `q34_slide${i}` });
  if (i === 1) {
    // cover the old one-line "Presented by EWIN" and replace it with name + ID
    s.addShape(pres.shapes.RECTANGLE, {
      x: 0.75, y: 6.22, w: 3.1, h: 0.74, fill: { color: Q34.green }, line: { color: Q34.green }, objectName: "q34_presenter_bg",
    });
    s.addText([
      { text: "Presented by  ", options: { fontSize: 13, color: Q34.white } },
      { text: P.q34.name, options: { fontSize: 13, bold: true, color: Q34.white, breakLine: true } },
      { text: `Student ID: ${P.q34.id}`, options: { fontSize: 11, color: Q34.white } },
    ], {
      x: 0.93, y: 6.27, w: 2.9, h: 0.64, margin: 0, isTextBox: true, objectName: "q34_presenter",
      fontFace: "Arial", valign: "middle", paraSpaceAfter: 2,
    });
  }
}

pres.writeFile({ fileName: out }).then(() => console.log("wrote", out));
