// One editable deck: Introduction + Question 5 + Conclusion (the parts presented by Amiinul).
// Run: NODE_PATH=<dir with pptxgenjs, sharp, jszip> PPTX_SKILL=<pptx skill dir> node video/slides/build_all.js
const path = require("path");
const K = require("./common");
const PARTS = [require("./build_intro"), require("./build_q5"), require("./build_concl")];

const OUT = path.join(K.ROOT, "out/Amiinul_Intro_Q5_Conclusion_Slides.pptx");

(async () => {
  const deck = K.createDeck({ title: "Grab · The Invisible Network · Introduction, Question 5 & Conclusion", footer: "TTS1343 · GRAB · THE INVISIBLE NETWORK" });
  await K.defineLayouts(deck);
  let base = 0;
  for (const p of PARTS) {
    await p.addSlides(K.part(deck, base));
    base += p.SLIDES;
  }
  await K.finish(deck, OUT);
})();
