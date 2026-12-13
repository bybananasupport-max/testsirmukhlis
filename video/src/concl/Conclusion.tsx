import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import data from "../data/concl.json";
import { Background, Grain } from "../components/Background";
import { Caption, Sentence } from "../components/Caption";
import { Box, Presenter } from "../components/Presenter";
import { GDARK, INK, INK2, Pill, Pop, glass, white } from "../components/Glass";
import { Dot, GrabLogo, Headline, Phone } from "../components/UI";
import { C, FONT_HEAD, FONT_MONO, FPS, easeInOut, lerp, ramp, rnd, win } from "../theme";

const T0 = 3.0; // chapter title
const SM = data.duration - 0.15; // smoke starts (footage ends on an eyes-open frame after the salam bow)
const CR = SM + 3.9; // credits start
const CR_LEN = 11; // scroll length
const TAIL = -0.15 + 3.9 + CR_LEN + 3.2;
export const CONCL_FRAMES = Math.ceil((T0 + data.duration + TAIL) * FPS);

type Sent = Sentence & { words: number[] };
const SENT = data.sentences as Sent[];
const S = (id: string) => {
  const s = SENT.find((q) => q.id === id);
  if (!s) throw new Error(id);
  return s;
};
const W = (id: string, i: number) => S(id).words[Math.min(i, S(id).words.length - 1)];

/* ------------------------------------------------------------------ layout + timing */

const CENTER: Box = { x: 960 - 270, y: 95, w: 540, h: 810 };
const LEFT: Box = { x: 90, y: 100, w: 470, h: 705 };
const mixBox = (a: Box, b: Box, k: number): Box => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k) });

type Rect = { x: number; y: number; w: number; h: number };
const OPEN: Rect = { x: 640, y: 92, w: 1230, h: 790 };
const mixRect = (a: Rect, b: Rect, k: number): Rect => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k) });

const TO_LEFT = 1.2;
const TO_CENTER = S("thanks").start - 0.5;
const presenterBox = (t: number): Box => {
  const a = ramp(t, TO_LEFT, TO_LEFT + 0.9, easeInOut);
  const b = ramp(t, TO_CENTER, TO_CENTER + 0.9, easeInOut);
  return mixBox(mixBox(CENTER, LEFT, a), CENTER, b);
};

const B_IN = W("lead", 8) - 0.3;
const B_OUT = S("close").start - 0.1;
const PTS = ["p1", "p2", "p3", "p4", "p5"];
type CardT = { id: string; open: number; close: number };
const CARDS: CardT[] = PTS.map((id, i) => ({
  id,
  open: S(id).start + 0.1,
  close: i < 4 ? S(PTS[i + 1]).start - 0.25 : B_OUT - 0.35,
}));
const openK = (t: number, c: CardT) => ramp(t, c.open, c.open + 0.5, easeInOut) * (1 - ramp(t, c.close, c.close + 0.45, easeInOut));
const contentK = (t: number, c: CardT) => ramp(t, c.open + 0.3, c.open + 0.65) * (1 - ramp(t, c.close - 0.15, c.close + 0.15));

const CL = S("close").start;
const RUNS = S("runs").start;
const GOOD = S("good").start;
const THX = S("thanks").start;

const SFX: [number, string, number][] = [
  [-1.6, "whoosh", 0.35],
  [B_IN, "whoosh", 0.25],
  ...CARDS.map((c) => [c.open - 0.1, "whoosh", 0.16] as [number, string, number]),
  [CL - 0.15, "whoosh", 0.28],
  [RUNS, "blip", 0.2],
  [GOOD, "whoosh", 0.2],
  [TO_CENTER, "whoosh", 0.22],
  [SM, "whoosh", 0.45],
  [CR - 0.2, "whoosh", 0.25],
];

/* ------------------------------------------------------------------ root */

export const Conclusion: React.FC = () => {
  const frame = useCurrentFrame();
  const sec = frame / FPS;
  const t = sec - T0;
  const T0F = Math.round(T0 * FPS);
  const zoom = 1 + Math.min(0.025, Math.max(0, t - (t >= data.cuts[0] ? data.cuts[0] : 0)) * 0.0025);
  const presIn = ramp(t, -0.4, 0.3);
  const sceneDark = ramp(t, SM + 2.9, SM + 3.8, easeInOut);
  const smoke = ramp(t, SM, SM + 2.4, (x) => x);
  const total = data.duration + TAIL;

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <SmokeDefs t={t} k={smoke} />
      <div style={{ position: "absolute", inset: 0, opacity: 1 - sceneDark }}>
        <Background glowX={0.5} />
        <Bokeh t={t} k={ramp(t, -0.5, 1)} />
      </div>
      <ChapterTitle sec={sec} />
      <BoardHeader t={t} />
      <Board t={t} />
      <CloseScene t={t} />
      <GoodScene t={t} />
      <ThanksText t={t} />
      <SmokeGlow t={t} />
      <Sequence from={T0F} layout="none">
        <div style={{ position: "absolute", inset: 0, opacity: presIn * (1 - ramp(t, SM + 3.0, SM + 3.8, easeInOut)) }}>
          <Presenter
            src="footage/concl_v1.mp4"
            box={presenterBox(t)}
            zoom={zoom}
            label="AMIINUL · CONCLUSION"
            plate={smoke > 0 ? "img/concl_plate.jpg" : undefined}
            personFx={smoke > 0 ? { filter: `url(#cWarp) brightness(${1 - 0.7 * smoke}) blur(${smoke * 4}px)`, opacity: 1 - ramp(t, SM + 0.9, SM + 2.1) } : undefined}
          />
        </div>
      </Sequence>
      <Smoke t={t} />
      <NameBadge t={t} />
      <div style={{ opacity: 1 - ramp(t, (S("salam").speechEnd ?? data.duration) + 0.5, (S("salam").speechEnd ?? data.duration) + 0.9) }}>
        <Caption sentences={SENT} t={t} />
      </div>
      <Credits t={t} />

      <Audio
        src={staticFile("audio/pad.wav")}
        loop
        volume={(f) =>
          interpolate(f / FPS, [0, 0.8, T0 - 0.3, T0 + 0.5, T0 + SM - 0.2, T0 + SM + 1.2, T0 + total - 2.5, T0 + total], [0, 0.45, 0.45, 0.11, 0.11, 0.5, 0.45, 0], { extrapolateRight: "clamp" })
        }
      />
      <Sequence from={Math.round(0.4 * FPS)} durationInFrames={50}>
        <Audio src={staticFile("audio/hit.wav")} volume={0.45} />
      </Sequence>
      <Sequence from={Math.round((T0 + SM + 1.0) * FPS)} durationInFrames={50}>
        <Audio src={staticFile("audio/hit.wav")} volume={0.4} />
      </Sequence>
      {SFX.map(([at, name, vol], i) => (
        <Sequence key={i} from={Math.max(0, Math.round((T0 + at) * FPS))} durationInFrames={30}>
          <Audio src={staticFile(`audio/${name}.wav`)} volume={vol} />
        </Sequence>
      ))}
      <Grain opacity={0.05} />
    </AbsoluteFill>
  );
};

const Bokeh: React.FC<{ t: number; k: number }> = ({ t, k }) => (
  <AbsoluteFill style={{ opacity: k * 0.85 }}>
    {Array.from({ length: 9 }).map((_, i) => {
      const r = 140 + rnd(i + 1) * 220;
      const x = 640 + rnd(i + 11) * 1280 + Math.sin(t * 0.15 + i) * 60;
      const y = 60 + rnd(i + 21) * 960 + Math.cos(t * 0.12 + i * 2) * 50;
      const a = 0.16 + rnd(i + 31) * 0.22;
      return (
        <div
          key={i}
          style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r * 2, background: `radial-gradient(circle, rgba(${i % 3 ? "40,200,120" : "120,255,190"},${a}) 0%, rgba(0,120,60,${a * 0.4}) 45%, transparent 70%)` }}
        />
      );
    })}
  </AbsoluteFill>
);

/* ------------------------------------------------------------------ chapter title (matches the end of Q5) */

const ChapterTitle: React.FC<{ sec: number }> = ({ sec }) => {
  if (sec > T0 + 0.4) return null;
  const tk = ramp(sec, 0.1, 0.7);
  const out = ramp(sec, 2.3, 3.2, easeInOut);
  return (
    <AbsoluteFill style={{ background: "#000", opacity: 1 - out }}>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 45% 40% at 50% 48%, rgba(0,177,79,0.28), rgba(0,60,30,0.12) 55%, transparent 80%)", opacity: tk }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 360, display: "flex", flexDirection: "column", alignItems: "center", opacity: tk, transform: `translateY(${(1 - tk) * 24 - out * 40}px) scale(${1 + out * 0.15})` }}>
        <Pill style={{ fontSize: 20 }}>Chapter · Conclusion</Pill>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 130, color: "#fff", marginTop: 24, letterSpacing: -2, textShadow: "0 0 60px rgba(59,224,138,0.45)" }}>Conclusion</div>
        <div style={{ height: 4, width: 520, background: C.greenHi, borderRadius: 4, boxShadow: `0 0 20px ${C.greenHi}`, marginTop: 10 }} />
        <div style={{ marginTop: 26 }}>
          <GrabLogo height={56} glow={0.6} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const NameBadge: React.FC<{ t: number }> = ({ t }) => {
  const k = ramp(t, TO_LEFT + 0.5, TO_LEFT + 1.1) * (1 - ramp(t, TO_CENTER - 0.3, TO_CENTER + 0.1));
  const k2 = ramp(t, TO_CENTER + 0.8, TO_CENTER + 1.3) * (1 - ramp(t, SM + 2.9, SM + 3.6));
  const one = (box: Box, kk: number) =>
    kk > 0 && (
      <div style={{ position: "absolute", left: box.x, top: box.y + box.h + 16, width: box.w, opacity: kk, transform: `translateY(${(1 - kk) * 20}px)` }}>
        <div style={{ ...glass({ position: "relative", borderRadius: 14 }), display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "10px 16px" }}>
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 20, color: "#fff", lineHeight: 1.15 }}>
            Muhammad Amiinul Mubaarak
            <br />
            bin Abdul Ghani
          </div>
          <div style={{ fontFamily: FONT_MONO, fontWeight: 500, fontSize: 22, color: "#04120a", background: "#F5FAF7", padding: "4px 10px", borderRadius: 8, whiteSpace: "nowrap" }}>ASK261210160</div>
        </div>
      </div>
    );
  return (
    <>
      {one(LEFT, k)}
      {one({ ...CENTER, y: CENTER.y - 30, h: CENTER.h - 20 }, k2)}
    </>
  );
};

/* ------------------------------------------------------------------ icons */

const ic = (size: number, color: string, children: React.ReactNode) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);
const I = {
  server: (s: number, c: string) => ic(s, c, <><rect x={8} y={6} width={32} height={14} rx={3} /><rect x={8} y={26} width={32} height={14} rx={3} /><path d="M14 13 H22 M14 33 H22" /><circle cx={33} cy={13} r={1.5} fill={c} /><circle cx={33} cy={33} r={1.5} fill={c} /></>),
  wifi: (s: number, c: string) => ic(s, c, <><path d="M6 19 C16 10 32 10 42 19" /><path d="M12 26 C19 20 29 20 36 26" /><path d="M18 33 C22 30 26 30 30 33" /><circle cx={24} cy={39} r={2.5} fill={c} /></>),
  layers: (s: number, c: string) => ic(s, c, <><path d="M24 6 L43 16 L24 26 L5 16 Z" /><path d="M5 24 L24 34 L43 24" /><path d="M5 32 L24 42 L43 32" /></>),
  chart: (s: number, c: string) => ic(s, c, <><path d="M6 42 H42" /><rect x={10} y={26} width={6} height={12} /><rect x={21} y={18} width={6} height={20} /><rect x={32} y={10} width={6} height={28} /></>),
  link: (s: number, c: string) => ic(s, c, <><circle cx={10} cy={24} r={5} /><circle cx={38} cy={10} r={5} /><circle cx={38} cy={38} r={5} /><path d="M15 22 L33 12 M15 26 L33 36 M38 15 V33" /></>),
  shield: (s: number, c: string) => ic(s, c, <><path d="M24 4 L40 10 V22 C40 32 33 40 24 44 C15 40 8 32 8 22 V10 Z" /><rect x={17} y={22} width={14} height={11} rx={2} /><path d="M20 22 V18 C20 14 28 14 28 18 V22" /></>),
  cloud: (s: number, c: string) => ic(s, c, <path d="M14 38 C7 38 4 33 4 28 C4 22 9 19 14 19 C15 12 20 8 27 8 C35 8 40 14 40 21 C44 22 46 26 46 30 C46 35 42 38 37 38 Z" />),
  code: (s: number, c: string) => ic(s, c, <><path d="M16 14 L6 24 L16 34" /><path d="M32 14 L42 24 L32 34" /><path d="M27 10 L21 38" /></>),
  net: (s: number, c: string) => ic(s, c, <><circle cx={24} cy={24} r={18} /><path d="M6 24 H42 M24 6 C17 14 17 34 24 42 M24 6 C31 14 31 34 24 42" /></>),
  trend: (s: number, c: string) => ic(s, c, <><path d="M5 36 L18 23 L26 31 L43 13" /><path d="M32 13 H43 V24" /></>),
  star: (s: number, c: string) => ic(s, c, <path d="M24 5 L29.5 17 L42.5 18.5 L32.8 27.3 L35.6 40.2 L24 33.6 L12.4 40.2 L15.2 27.3 L5.5 18.5 L18.5 17 Z" />),
  target: (s: number, c: string) => ic(s, c, <><circle cx={24} cy={24} r={18} /><circle cx={24} cy={24} r={10} /><circle cx={24} cy={24} r={3} fill={c} /></>),
};

const Check: React.FC = () => (
  <div style={{ width: 34, height: 34, borderRadius: 34, background: C.green, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 16px rgba(0,177,79,0.6)" }}>
    <svg width={18} height={14} viewBox="0 0 18 14">
      <path d="M2 7 L7 12 L16 2" stroke="#fff" strokeWidth={3} fill="none" strokeLinecap="round" />
    </svg>
  </div>
);

/* ------------------------------------------------------------------ board: five lessons */

const GB = (i: number): Rect => ({ x: 650 + i * 246, y: 215, w: 228, h: 600 });
const SPECS = [
  { q: "Q1", title: "IT infrastructure", sub: "Supports daily work", icon: I.server },
  { q: "Q2", title: "Internet & security", sub: "Connects users, protects data", icon: I.wifi },
  { q: "Q3", title: "MIS", sub: "Decisions at every level", icon: I.layers },
  { q: "Q4", title: "DSS & BI", sub: "Decisions with data", icon: I.chart },
  { q: "Q5", title: "Integrated systems", sub: "Grow and compete", icon: I.link },
];

const BoardHeader: React.FC<{ t: number }> = ({ t }) => {
  const k = ramp(t, B_IN - 0.2, B_IN + 0.4) * (1 - ramp(t, CARDS[0].open - 0.1, CARDS[0].open + 0.3)) + ramp(t, B_OUT - 0.9, B_OUT - 0.5) * (1 - ramp(t, B_OUT - 0.1, B_OUT + 0.3));
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 650, top: 92, opacity: k }}>
      <Pill>Conclusion · What we learned</Pill>
      <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 46, color: "#fff", marginTop: 8 }}>
        <span style={{ color: C.greenHi }}>Five</span> important things
      </div>
    </div>
  );
};

const Board: React.FC<{ t: number }> = ({ t }) => {
  const vis = win(t, B_IN, B_OUT + 0.2, 0.3, 0.5);
  if (vis <= 0) return null;
  const anyOpen = Math.max(...CARDS.map((c) => openK(t, c)));
  return (
    <AbsoluteFill style={{ opacity: vis, transform: `translateX(${-ramp(t, B_OUT - 0.3, B_OUT + 0.2, easeInOut) * 80}px)` }}>
      {CARDS.map((c, i) => {
        const s = SPECS[i];
        const k = openK(t, c);
        const r = mixRect(GB(i), OPEN, k);
        const at = B_IN + i * 0.12;
        const enter = ramp(t, at, at + 0.5);
        const visited = t > c.close + 0.45;
        const next = win(t, c.open - 0.6, c.open + 0.1, 0.25, 0.2);
        const dim = Math.max(0, anyOpen - k);
        const face = 1 - Math.min(1, k * 2.2);
        return (
          <div
            key={c.id}
            style={{
              ...glass({
                left: r.x,
                top: r.y + (1 - enter) * 50,
                width: r.w,
                height: r.h,
                borderRadius: 28,
                overflow: "hidden",
                zIndex: k > 0 ? 5 : 2,
                border: `1.5px solid rgba(${next > 0.1 ? "120,255,180" : "195,255,222"},${0.45 + next * 0.5})`,
                boxShadow: `inset 0 1.5px 0 rgba(255,255,255,0.38), 0 30px 80px rgba(0,0,0,0.45), 0 0 ${60 + 50 * next}px rgba(0,177,79,${0.22 + 0.4 * next})`,
              }),
              opacity: enter * (1 - dim * 0.92),
            }}
          >
            <div style={{ position: "absolute", inset: "26px 18px", opacity: face, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
              <Pill>{s.q}</Pill>
              <div style={{ marginTop: 60, width: 110, height: 110, borderRadius: 110, background: "rgba(255,255,255,0.12)", border: "1px solid rgba(195,255,222,0.4)", display: "flex", alignItems: "center", justifyContent: "center" }}>{s.icon(56, "#fff")}</div>
              <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 32, color: "#fff", marginTop: 40, lineHeight: 1.08 }}>{s.title}</div>
              <div style={{ fontFamily: FONT_HEAD, fontWeight: 600, fontSize: 19, color: "rgba(225,250,236,0.85)", marginTop: 14, lineHeight: 1.25 }}>{s.sub}</div>
              <div style={{ marginTop: "auto", opacity: visited ? 1 : 0 }}>
                <Check />
              </div>
            </div>
          </div>
        );
      })}
      <Q1 t={t} />
      <Q2 t={t} />
      <Q3 t={t} />
      <Q4 t={t} />
      <Q5Lesson t={t} />
    </AbsoluteFill>
  );
};

/** Pill + headline of an opened card. */
const Head: React.FC<{ t: number; c: CardT; pill: string; text: string }> = ({ t, c, pill, text }) => (
  <>
    <Pop t={t} at={c.open + 0.25} dy={-12} style={{ position: "absolute", left: 684, top: 118 }}>
      <Pill>{pill}</Pill>
    </Pop>
    <Headline t={t} at={c.open + 0.3} text={text} x={682} y={160} size={56} width={1160} />
  </>
);

const Tile: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; icon: React.ReactNode; label: string; sub?: string }> = ({ t, at, x, y, w, h, icon, label, sub }) => (
  <Pop t={t} at={at} style={white({ left: x, top: y, width: w, height: h, padding: "22px 22px", boxSizing: "border-box" })}>
    <div style={{ width: 70, height: 70, borderRadius: 18, background: "rgba(0,162,74,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>{icon}</div>
    <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 27, color: INK, marginTop: 16, lineHeight: 1.1 }}>{label}</div>
    {sub && <div style={{ fontFamily: FONT_HEAD, fontWeight: 600, fontSize: 18, color: INK2, marginTop: 6 }}>{sub}</div>}
  </Pop>
);

const Q1: React.FC<{ t: number }> = ({ t }) => {
  const c = CARDS[0];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const parts = [
    { l: "Hardware", s: "Servers, phones", i: I.server(40, GDARK) },
    { l: "Software", s: "Grab app, systems", i: I.code(40, GDARK) },
    { l: "Cloud & data", s: "Store and process", i: I.cloud(40, GDARK) },
    { l: "Network", s: "Links everything", i: I.net(40, GDARK) },
  ];
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 6, opacity: k }}>
      <Head t={t} c={c} pill="Lesson 1 · Question 1" text="IT infrastructure supports *daily* *work*" />
      {parts.map((p, i) => (
        <Tile key={p.l} t={t} at={W("p1", 2) + i * 0.15} x={690 + (i % 2) * 330} y={290 + Math.floor(i / 2) * 270} w={310} h={250} icon={p.i} label={p.l} sub={p.s} />
      ))}
      <Pop t={t} at={W("p1", 5) - 0.1} style={{ position: "absolute", left: 0, top: 0 }}>
        <Phone x={1560} y={560} scale={0.58} img="img/app_home.png" />
      </Pop>
      <Pop t={t} at={W("p1", 5)} style={{ position: "absolute", left: 1450, top: 800 }}>
        <Pill>Rides · Food · Payments</Pill>
      </Pop>
    </div>
  );
};

const Q2: React.FC<{ t: number }> = ({ t }) => {
  const frame = useCurrentFrame();
  const c = CARDS[1];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const usersK = ramp(t, W("p2", 5) - 0.2, W("p2", 6) + 0.4);
  const secK = ramp(t, W("p2", 8) - 0.1, W("p2", 8) + 0.4);
  const users = Array.from({ length: 7 }).map((_, i) => {
    const a = -Math.PI / 2 + ((i - 3) / 3) * 1.25;
    return [980 + Math.cos(a) * 250, 600 + Math.sin(a) * 250] as [number, number];
  });
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 6, opacity: k }}>
      <Head t={t} c={c} pill="Lesson 2 · Question 2" text="*Internet* & *wireless* connect users" />
      <Pop t={t} at={c.open + 0.4} style={white({ left: 690, top: 290, width: 600, height: 540 })}>
        <svg width={600} height={540} style={{ position: "absolute", left: 0, top: 0 }}>
          {users.map(([x, y], i) => {
            const kk = ramp(usersK, i * 0.1, i * 0.1 + 0.4);
            const lx = x - 690, ly = y - 290;
            const p = (frame / FPS * 0.8 + i * 0.13) % 1;
            return (
              <g key={i} opacity={kk}>
                <line x1={290} x2={lx} y1={330} y2={ly} stroke={GDARK} strokeWidth={2.5} strokeDasharray="6 6" />
                <circle cx={lerp(290, lx, p)} cy={lerp(330, ly, p)} r={5} fill={GDARK} />
                <circle cx={lx} cy={ly} r={26} fill="rgba(0,162,74,0.12)" />
                <circle cx={lx} cy={ly - 6} r={8} fill={GDARK} />
                <path d={`M${lx - 13} ${ly + 16} C${lx - 13} ${ly + 4} ${lx + 13} ${ly + 4} ${lx + 13} ${ly + 16} Z`} fill={GDARK} />
              </g>
            );
          })}
          {[0, 1, 2].map((j) => {
            const p = ((frame / FPS) * 0.6 + j / 3) % 1;
            return <circle key={j} cx={290} cy={330} r={40 + p * 140} fill="none" stroke={GDARK} strokeWidth={2} opacity={(1 - p) * 0.5} />;
          })}
          <circle cx={290} cy={330} r={46} fill={GDARK} />
        </svg>
        <div style={{ position: "absolute", left: 290 - 26, top: 330 - 26 }}>{I.wifi(52, "#fff")}</div>
        <div style={{ position: "absolute", left: 24, top: 20, fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 24, color: INK }}>Users connected anytime, anywhere</div>
      </Pop>
      <Pop t={t} at={W("p2", 8) - 0.2} style={glass({ left: 1320, top: 290, width: 520, height: 540, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", borderRadius: 24 })}>
        <div style={{ transform: `scale(${0.8 + 0.2 * secK})`, filter: `drop-shadow(0 0 ${30 * secK}px rgba(59,224,138,0.8))` }}>{I.shield(150, "#fff")}</div>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 40, color: "#fff", marginTop: 24 }}>Security</div>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 600, fontSize: 24, color: "rgba(225,250,236,0.9)", marginTop: 8 }}>protects their information</div>
      </Pop>
    </div>
  );
};

const Q3: React.FC<{ t: number }> = ({ t }) => {
  const c = CARDS[2];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const lv = [
    { l: "Management", s: "Long-term plans", at: W("p3", 3), w: 420 },
    { l: "Operational", s: "Daily orders and trips", at: W("p3", 4), w: 700 },
    { l: "Technical", s: "Systems and data", at: W("p3", 6), w: 980 },
  ];
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 6, opacity: k }}>
      <Head t={t} c={c} pill="Lesson 3 · Question 3" text="*MIS* supports decisions at every level" />
      {lv.map((v, i) => {
        const on = ramp(t, v.at - 0.1, v.at + 0.35);
        return (
          <Pop key={v.l} t={t} at={v.at - 0.25} style={white({ left: 1255 - v.w / 2, top: 300 + i * 180, width: v.w, height: 160, display: "flex", alignItems: "center", justifyContent: "center", gap: 22, background: on > 0.5 ? "#F5FAF7" : "#dfe8e3", boxShadow: `0 0 0 ${3 * on}px rgba(59,224,138,${on}), 0 0 ${40 * on}px rgba(0,177,79,${0.5 * on}), 0 20px 50px rgba(0,0,0,0.35)` })}>
            <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 36, color: INK }}>{v.l}</div>
            <div style={{ fontFamily: FONT_HEAD, fontWeight: 600, fontSize: 22, color: INK2 }}>{v.s}</div>
          </Pop>
        );
      })}
    </div>
  );
};

const Q4: React.FC<{ t: number }> = ({ t }) => {
  const c = CARDS[3];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const dss = W("p4", 2);
  const bi = W("p4", 4);
  const dataAt = W("p4", 9);
  const bars = [42, 55, 48, 66, 72, 85, 93];
  const g = ramp(t, bi, bi + 1.2, easeInOut);
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 6, opacity: k }}>
      <Head t={t} c={c} pill="Lesson 4 · Question 4" text="*DSS* & *BI*: decisions with data" />
      <Pop t={t} at={bi - 0.2} style={white({ left: 690, top: 290, width: 700, height: 540 })}>
        <div style={{ padding: "22px 24px 0" }}>
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 24, color: INK }}>BI dashboard</div>
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 500, fontSize: 17, color: INK2 }}>Orders per week (example)</div>
        </div>
        <svg width={700} height={460} style={{ position: "absolute", left: 0, top: 80 }}>
          {bars.map((v, i) => {
            const h = v * 3.6 * ramp(g, i * 0.08, i * 0.08 + 0.4);
            return <rect key={i} x={50 + i * 88} y={400 - h} width={58} height={h} rx={8} fill={i === 6 ? GDARK : `rgba(0,162,74,${0.3 + i * 0.08})`} />;
          })}
          <line x1={40} x2={660} y1={400} y2={400} stroke="rgba(11,26,18,0.15)" strokeWidth={2} />
        </svg>
      </Pop>
      <Pop t={t} at={dss - 0.2} style={glass({ left: 1420, top: 290, width: 420, height: 540, padding: "26px 26px", boxSizing: "border-box", borderRadius: 24 })}>
        <Pill>DSS · What if?</Pill>
        {["More drivers at night", "New promo in KL", "Open a new city"].map((l, i) => {
          const on = ramp(t, dss + 0.4 + i * 0.35, dss + 0.8 + i * 0.35);
          return (
            <div key={l} style={{ marginTop: i ? 12 : 22, padding: "14px 16px", borderRadius: 14, background: "rgba(0,40,22,0.45)", border: "1px solid rgba(195,255,222,0.2)", opacity: on, fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 22, color: "#fff" }}>
              {l}
            </div>
          );
        })}
        <div style={{ position: "absolute", left: 26, right: 26, bottom: 26, padding: "16px 18px", borderRadius: 16, background: "linear-gradient(160deg,#FFD08A,#F5A54A)", opacity: ramp(t, dataAt - 0.2, dataAt + 0.3), fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 26, color: "#2a1703" }}>
          → Best decision, backed by data
        </div>
      </Pop>
    </div>
  );
};

const Q5Lesson: React.FC<{ t: number }> = ({ t }) => {
  const frame = useCurrentFrame();
  const c = CARDS[4];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const hub = { x: 1100, y: 565 };
  const sys = ["ERP", "HRM", "CRM", "SCM"];
  const pos = [
    [hub.x, hub.y - 205],
    [hub.x + 250, hub.y],
    [hub.x, hub.y + 205],
    [hub.x - 250, hub.y],
  ];
  const linkK = ramp(t, W("p5", 1) - 0.2, W("p5", 1) + 0.6);
  const grow = W("p5", 6);
  const comp = W("p5", 9);
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 6, opacity: k }}>
      <Head t={t} c={c} pill="Lesson 5 · Question 5" text="*Integrated* systems help Grab grow" />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {pos.map(([x, y], i) => {
          const p = ((frame / FPS) * 0.7 + i * 0.25) % 1;
          return (
            <g key={i} opacity={linkK}>
              <line x1={hub.x} y1={hub.y} x2={x} y2={y} stroke={C.greenHi} strokeWidth={3} />
              <circle cx={lerp(x, hub.x, p)} cy={lerp(y, hub.y, p)} r={6} fill="#fff" opacity={Math.sin(p * Math.PI)} />
            </g>
          );
        })}
      </svg>
      <div style={{ ...glass({ left: hub.x - 95, top: hub.y - 95, width: 190, height: 190, borderRadius: 190, display: "flex", alignItems: "center", justifyContent: "center", background: "radial-gradient(circle, rgba(0,177,79,0.65), rgba(10,60,35,0.55) 70%)" }), opacity: linkK }}>
        <GrabLogo height={50} glow={0.5} />
      </div>
      {sys.map((s, i) => (
        <Pop key={s} t={t} at={c.open + 0.45 + i * 0.1} style={white({ left: pos[i][0] - 85, top: pos[i][1] - 42, width: 170, height: 84, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 32, color: GDARK })}>
          {s}
        </Pop>
      ))}
      <Pop t={t} at={grow - 0.15} style={white({ left: 1470, top: 330, width: 370, height: 200, padding: "24px", boxSizing: "border-box" })}>
        {I.trend(50, GDARK)}
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 36, color: INK, marginTop: 14 }}>Grow</div>
      </Pop>
      <Pop t={t} at={comp - 0.2} style={{ position: "absolute", left: 1470, top: 560, width: 370, height: 200, padding: "24px", boxSizing: "border-box", borderRadius: 20, background: GDARK, boxShadow: "0 0 50px rgba(0,177,79,0.6), 0 26px 60px rgba(0,0,0,0.4)" }}>
        {I.target(50, "#fff")}
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 34, color: "#fff", marginTop: 14 }}>Stay competitive</div>
      </Pop>
    </div>
  );
};

/* ------------------------------------------------------------------ "not just an app" -> "runs on information" */

const DATA = ["Rides", "Food orders", "Payments", "Merchants", "Drivers", "Maps", "Promotions", "Users"];

const CloseScene: React.FC<{ t: number }> = ({ t }) => {
  const frame = useCurrentFrame();
  const vis = win(t, CL - 0.1, GOOD - 0.1, 0.45, 0.45);
  if (vis <= 0) return null;
  const runK = ramp(t, RUNS, RUNS + 0.8, easeInOut);
  const cx = 1255, cy = 560;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: vis }}>
      <div style={glass({ left: OPEN.x, top: OPEN.y, width: OPEN.w, height: OPEN.h })} />
      <Pop t={t} at={CL} dy={-12} style={{ position: "absolute", left: 684, top: 118 }}>
        <Pill>To close</Pill>
      </Pop>
      <Headline t={t} at={CL + 0.1} out={RUNS} text="Grab is *not* *just* *an* *app*." x={682} y={160} size={60} width={1160} />
      <Headline t={t} at={RUNS + 0.05} text="A company that runs on *information*." x={682} y={160} size={60} width={1160} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {DATA.map((d, i) => {
          const a = (i / DATA.length) * Math.PI * 2 - Math.PI / 2;
          const x = cx + Math.cos(a) * 470, y = cy + 40 + Math.sin(a) * 250;
          const kk = ramp(runK, i * 0.06, i * 0.06 + 0.4);
          const p = ((frame / FPS) * 0.8 + i * 0.17) % 1;
          return (
            <g key={d} opacity={kk}>
              <line x1={x} y1={y} x2={cx} y2={cy + 40} stroke={C.greenHi} strokeWidth={2} opacity={0.7} />
              <circle cx={lerp(x, cx, p)} cy={lerp(y, cy + 40, p)} r={5} fill="#fff" opacity={Math.sin(p * Math.PI)} />
            </g>
          );
        })}
      </svg>
      {DATA.map((d, i) => {
        const a = (i / DATA.length) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(a) * 470, y = cy + 40 + Math.sin(a) * 250;
        const kk = ramp(runK, i * 0.06, i * 0.06 + 0.4);
        return (
          <div key={d} style={{ ...white({ left: x - 85, top: y - 26, width: 170, height: 52, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 26, fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 21, color: INK }), opacity: kk, transform: `scale(${0.7 + 0.3 * kk})` }}>
            <Dot color={GDARK} size={9} /> {d}
          </div>
        );
      })}
      <Pop t={t} at={CL + 0.2} style={{ position: "absolute", left: 0, top: 0 }}>
        <div style={{ position: "absolute", left: 0, top: 0, transform: `translate(${cx}px, ${cy + 40}px) scale(${1 - 0.35 * runK}) translate(${-cx}px, ${-cy - 40}px)` }}>
          <Phone x={cx} y={cy + 40} scale={0.52} img="img/app_home.png" />
        </div>
      </Pop>
      <div style={{ position: "absolute", left: cx - 160, top: cy + 40 - 160, width: 320, height: 320, borderRadius: 320, background: "radial-gradient(circle, rgba(59,224,138,0.35), transparent 70%)", opacity: runK }} />
    </div>
  );
};

const GoodScene: React.FC<{ t: number }> = ({ t }) => {
  const vis = win(t, GOOD - 0.1, TO_CENTER + 0.3, 0.45, 0.45);
  if (vis <= 0) return null;
  const items = [
    { l: "Better decisions", i: I.target(54, GDARK), at: W("good", 7) },
    { l: "Better service", i: I.star(54, GDARK), at: W("good", 11) },
    { l: "Keep growing", i: I.trend(54, "#fff"), at: W("good", 14), hot: true },
  ];
  return (
    <div style={{ position: "absolute", inset: 0, opacity: vis }}>
      <div style={glass({ left: OPEN.x, top: OPEN.y, width: OPEN.w, height: OPEN.h })} />
      <Pop t={t} at={GOOD} dy={-12} style={{ position: "absolute", left: 684, top: 118 }}>
        <Pill>With good information systems</Pill>
      </Pop>
      <Headline t={t} at={GOOD + 0.15} text="Grab can do *more*." x={682} y={160} size={60} width={1160} />
      {items.map((it, i) => (
        <Pop key={it.l} t={t} at={it.at - 0.15} style={{ ...white({ left: 690 + i * 390, top: 330, width: 360, height: 420, padding: "34px 30px", boxSizing: "border-box" }), ...(it.hot ? { background: GDARK, boxShadow: "0 0 60px rgba(0,177,79,0.6), 0 26px 60px rgba(0,0,0,0.4)" } : {}) }}>
          <div style={{ width: 96, height: 96, borderRadius: 26, background: it.hot ? "rgba(255,255,255,0.18)" : "rgba(0,162,74,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>{it.i}</div>
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 44, color: it.hot ? "#fff" : INK, marginTop: 40, lineHeight: 1.05 }}>{it.l}</div>
          <div style={{ fontFamily: FONT_MONO, fontSize: 18, color: it.hot ? "rgba(255,255,255,0.8)" : INK2, marginTop: 20 }}>0{i + 1}</div>
        </Pop>
      ))}
    </div>
  );
};

/* ------------------------------------------------------------------ thank you + salam beside the centred presenter */

const ThanksText: React.FC<{ t: number }> = ({ t }) => {
  const out = ramp(t, SM + 2.8, SM + 3.5);
  if (t < THX - 0.3 || out >= 1) return null;
  const sal = S("salam").start;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - out }}>
      <Headline t={t} at={THX + 0.05} kicker="THANK YOU" text="Thank you for *watching*" x={90} y={380} size={62} width={540} />
      <Pop t={t} at={sal + 0.2} style={{ position: "absolute", left: 1300, top: 380, width: 560 }}>
        <GrabLogo height={62} />
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 56, color: "#fff", marginTop: 26, lineHeight: 1.05 }}>Assalamualaikum</div>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 600, fontSize: 30, color: "rgba(225,245,235,0.85)", marginTop: 10, opacity: ramp(t, W("salam", 5) + 0.4, W("salam", 5) + 0.9) }}>warahmatullahi wabarakatuh</div>
        <div style={{ fontFamily: FONT_MONO, fontSize: 20, letterSpacing: 3, color: C.greenHi, marginTop: 16 }}>TTS1343 · GROUP PROJECT</div>
      </Pop>
    </div>
  );
};

/* ------------------------------------------------------------------ black smoke */

const SmokeDefs: React.FC<{ t: number; k: number }> = ({ t, k }) => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <defs>
      <filter id="cWarp" x="-30%" y="-30%" width="160%" height="160%">
        <feTurbulence type="fractalNoise" baseFrequency={`${0.008 + 0.002 * Math.sin(t * 2)} ${0.02 + 0.004 * Math.cos(t * 1.6)}`} numOctaves={3} seed={7} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={180 * Math.pow(k, 1.4)} xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <filter id="cSmoke" x="-30%" y="-30%" width="160%" height="160%">
        <feTurbulence type="fractalNoise" baseFrequency={`${0.011 + 0.002 * Math.sin(t * 1.3)} 0.018`} numOctaves={4} seed={3} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={90} xChannelSelector="R" yChannelSelector="B" />
      </filter>
    </defs>
  </svg>
);

/** Green backlight behind the presenter so the black smoke reads as a silhouette. */
const SmokeGlow: React.FC<{ t: number }> = ({ t }) => {
  if (t < SM - 0.2 || t > SM + 3.1) return null;
  const b = CENTER;
  return <div style={{ position: "absolute", left: b.x - 400, top: b.y - 250, width: b.w + 800, height: b.h + 500, background: "radial-gradient(ellipse 50% 50% at 50% 50%, rgba(40,210,120,0.55), rgba(0,120,60,0.25) 45%, transparent 72%)", opacity: ramp(t, SM - 0.1, SM + 0.5) * (1 - ramp(t, SM + 1.9, SM + 3.0)) }} />;
};

const Smoke: React.FC<{ t: number }> = ({ t }) => {
  if (t < SM - 0.2 || t > CR + 1.5) return null;
  const b = CENTER;
  const N = 80;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* smoke stays inside the presenter frame: only the person is consumed, the frame remains */}
      <div style={{ position: "absolute", left: b.x, top: b.y, width: b.w, height: b.h, borderRadius: 30, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: -b.x, top: -b.y, width: 1920, height: 1080, filter: "url(#cSmoke)" }}>
      {Array.from({ length: N }).map((_, i) => {
        // puffs start low and climb, the later ones higher up the body
        const born = SM - 0.1 + (i / N) * 0.9 + rnd(i + 5) * 0.2;
        const life = 1.8 + rnd(i + 9) * 0.6;
        const p = (t - born) / life;
        if (p <= 0 || p >= 1) return null;
        const x0 = b.x + b.w * 0.5 + (rnd(i + 1) - 0.5) * b.w * 0.5; // over the body, the wall around stays visible
        const y0 = b.y + b.h - (i / N) * b.h * 0.95 + 40;
        const x = x0 + (rnd(i + 2) - 0.5) * 200 * p;
        const y = y0 - (180 + rnd(i + 3) * 260) * p;
        const r = 55 + rnd(i + 4) * 60 + 120 * p;
        const a = 0.88 * Math.min(1, p * 6) * Math.min(1, (1 - p) * 1.8);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - r,
              top: y - r,
              width: r * 2,
              height: r * 2,
              borderRadius: r * 2,
              opacity: a,
              background: i % 7 === 0 ? "radial-gradient(circle, rgba(20,60,38,0.9) 0%, rgba(8,18,12,0.6) 40%, transparent 70%)" : "radial-gradient(circle, rgba(4,6,5,0.98) 0%, rgba(8,11,9,0.75) 38%, rgba(10,14,12,0.25) 58%, transparent 72%)",
            }}
          />
        );
      })}
      </div>
      </div>
      {Array.from({ length: 26 }).map((_, i) => {
        const born = SM + 0.3 + rnd(i + 40) * 1.6;
        const p = (t - born) / 1.8;
        if (p <= 0 || p >= 1) return null;
        const x = b.x + rnd(i + 41) * b.w + Math.sin(p * 6 + i) * 20;
        const y = b.y + b.h * (0.3 + rnd(i + 42) * 0.7) - p * 380;
        return <div key={`e${i}`} style={{ position: "absolute", left: x, top: y, width: 5, height: 5, borderRadius: 5, background: C.greenHi, boxShadow: `0 0 12px ${C.greenHi}`, opacity: Math.sin(p * Math.PI) }} />;
      })}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ credits */

const CreditBlock: React.FC<{ label: string; lines: string[] }> = ({ label, lines }) => (
  <div style={{ marginTop: 70, textAlign: "center" }}>
    <div style={{ fontFamily: FONT_MONO, fontSize: 20, letterSpacing: 5, color: C.greenHi }}>{label}</div>
    {lines.map((l) => (
      <div key={l} style={{ fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 32, color: "#fff", marginTop: 12 }}>
        {l}
      </div>
    ))}
  </div>
);

const Credits: React.FC<{ t: number }> = ({ t }) => {
  if (t < CR - 0.2) return null;
  const p = ramp(t, CR, CR + CR_LEN, (x) => x);
  const y = lerp(1120, -1450, p);
  const endK = ramp(t, CR + CR_LEN - 0.8, CR + CR_LEN + 0.2);
  const fadeOut = ramp(t, data.duration + TAIL - 0.8, data.duration + TAIL - 0.05, easeInOut);
  return (
    <AbsoluteFill style={{ opacity: 1 - fadeOut }}>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 50% 60% at 50% 50%, rgba(0,90,45,0.22), transparent 75%)", opacity: ramp(t, CR, CR + 1) }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", flexDirection: "column", alignItems: "center", opacity: 1 - endK }}>
        <GrabLogo height={90} />
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 60, color: "#fff", marginTop: 30 }}>
          The Invisible <span style={{ color: C.greenHi }}>Network</span>
        </div>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 600, fontSize: 26, color: "rgba(225,245,235,0.8)", marginTop: 12 }}>How information systems help Grab run its business</div>
        <CreditBlock label="COURSE" lines={["TTS1343 · Introduction to Information System"]} />
        <CreditBlock label="INTRODUCTION · QUESTION 5 · CONCLUSION" lines={["Muhammad Amiinul Mubaarak bin Abdul Ghani", "ASK261210160"]} />
        <CreditBlock label="SOURCES" lines={["Grab full-year results 2021–2025", "Grab Tech blog · Grab press releases", "GrabMerchant app · Workday HCM (examples)"]} />
        <CreditBlock label="MADE WITH" lines={["Remotion · ffmpeg · Whisper"]} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 400, display: "flex", flexDirection: "column", alignItems: "center", opacity: endK, transform: `scale(${0.96 + 0.04 * endK})` }}>
        <GrabLogo height={110} glow={0.8} />
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 46, color: "#fff", marginTop: 34 }}>Thank you</div>
      </div>
    </AbsoluteFill>
  );
};

