import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import data from "../data/q5.json";
import { Background, Grain } from "../components/Background";
import { Caption, Sentence } from "../components/Caption";
import { Box, Presenter } from "../components/Presenter";
import { IsoCity, Route } from "../components/IsoCity";
import { SeaMap } from "../components/SeaMap";
import { Chip, Dot, GrabLogo, Headline, Phone } from "../components/UI";
import { C, FONT_HEAD, FONT_MONO, FPS, easeInOut, lerp, ramp, rnd, spr, win } from "../theme";

const T0 = 3.6; // cold open length (s)
const TAIL = 2.4;
export const Q5_FRAMES = Math.ceil((T0 + data.duration + TAIL) * FPS);

type Sent = Sentence & { words: number[] };
const SENT = data.sentences as Sent[];
const S = (id: string) => {
  const s = SENT.find((q) => q.id === id);
  if (!s) throw new Error(id);
  return s;
};
/** Onset of the i-th spoken word of a sentence (new timeline). */
const W = (id: string, i: number) => S(id).words[Math.min(i, S(id).words.length - 1)];

/* ------------------------------------------------------------------ layout */

const CENTER: Box = { x: 960 - 270, y: 95, w: 540, h: 810 };
const LEFT: Box = { x: 90, y: 100, w: 470, h: 705 };
const mixBox = (a: Box, b: Box, k: number): Box => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k) });

type Rect = { x: number; y: number; w: number; h: number };
const OPEN: Rect = { x: 640, y: 92, w: 1230, h: 790 };
const mixRect = (a: Rect, b: Rect, k: number): Rect => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k) });

const presenterBox = (t: number): Box => {
  const toLeft = ramp(t, S("about").start - 0.1, S("about").start + 0.8, easeInOut);
  return mixBox(CENTER, LEFT, toLeft);
};

/* ------------------------------------------------------------------ timing */

const A_IN = S("about").start + 0.1;
const A_OUT = S("example").start;
const ACR_AT = [W("about", 6), W("about", 7), W("about", 8), W("about", 10)];
const NET_IN = S("integrated").start;
const NET_OUT = S("erp").start - 0.7;
const DASH_IN = S("whole").start;
const DASH_OUT = S("erp").start - 0.3;
const C_IN = S("example").start;
const C_OUT = S("compete").start + 0.2;
const END_AT = S("compete").start;

type CardT = { id: string; open: number; close: number; full?: boolean };
const CARDS_A: CardT[] = [
  { id: "erp", open: S("erp").start + 0.25, close: S("hrm").start - 0.35 },
  { id: "hrm", open: S("hrm").start, close: S("crm").start - 0.35 },
  { id: "crm", open: S("crm").start, close: S("scm").start - 0.35 },
  { id: "scm", open: S("scm").start, close: S("example").start - 0.45, full: true },
];
const CARDS_C: CardT[] = [
  { id: "step1", open: S("step1").start - 0.1, close: S("step2").start - 0.35 },
  { id: "step2", open: S("step2").start, close: S("step3").start - 0.35 },
  { id: "step3", open: S("step3").start, close: S("compete").start - 0.3 },
];
const openK = (t: number, c: CardT) => ramp(t, c.open, c.open + 0.55, easeInOut) * (1 - ramp(t, c.close, c.close + 0.5, easeInOut));
const contentK = (t: number, c: CardT) => ramp(t, c.open + 0.35, c.open + 0.75) * (1 - ramp(t, c.close - 0.15, c.close + 0.2));
const netK = (t: number) => ramp(t, NET_IN, NET_IN + 0.8, easeInOut) * (1 - ramp(t, NET_OUT, NET_OUT + 0.6, easeInOut));
const dashK = (t: number) => win(t, DASH_IN, DASH_OUT, 0.55, 0.5);

const SCM = CARDS_A[3];
const CITY_AT = S("forecast").start - 0.1;
const CITY_ROUTE: Route = [
  [7, 7],
  [7, 5],
  [5, 5],
  [5, 3],
  [3, 3],
  [3, 2],
];

const SFX: [number, string, number][] = [
  [-0.75, "whoosh", 0.4],
  [S("about").start - 0.2, "whoosh", 0.25],
  ...ACR_AT.map((a) => [a, "blip", 0.2] as [number, string, number]),
  [NET_IN, "whoosh", 0.22],
  [DASH_IN - 0.1, "whoosh", 0.22],
  [C_IN - 0.2, "whoosh", 0.28],
  ...[...CARDS_A, ...CARDS_C].map((c) => [c.open - 0.1, "whoosh", 0.16] as [number, string, number]),
  [CITY_AT, "whoosh", 0.28],
  [END_AT, "whoosh", 0.25],
  [END_AT + 2.0, "blip", 0.22],
];

/* ------------------------------------------------------------------ root */

export const Q5: React.FC = () => {
  const frame = useCurrentFrame();
  const sec = frame / FPS;
  const t = sec - T0;
  const T0F = Math.round(T0 * FPS);

  const segIdx = data.cuts.filter((c) => t >= c).length;
  const segStart = segIdx === 0 ? 0 : data.cuts[segIdx - 1];
  const zoom = 1 + Math.min(0.025, Math.max(0, t - segStart) * 0.0025);

  const presIn = ramp(t, -0.35, 0.25);
  const endFade = ramp(t, data.duration + 0.8, data.duration + TAIL - 0.1, easeInOut);
  const cityK = openK(t, SCM) * ramp(t, CITY_AT - 0.2, CITY_AT + 0.5);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Background glowX={t < S("about").start ? 0.5 : 0.66} glow={1 - cityK * 0.6} />
      {cityK > 0 && <CityLayer t={t} k={cityK} />}

      <ColdOpen sec={sec} />
      <TitleCard t={t} />
      <BoardA t={t} />
      <BoardC t={t} />
      <EndCard t={t} />

      <Sequence from={T0F} layout="none">
        <Presenter src="footage/q5_v1.mp4" box={presenterBox(t)} zoom={zoom} opacity={presIn} label="AMIINUL · QUESTION 5" />
      </Sequence>

      <NameBadge t={t} />
      <Caption sentences={SENT} t={t} />

      <Audio
        src={staticFile("audio/pad.wav")}
        loop
        volume={(f) => interpolate(f / FPS, [0, 1, T0 - 0.3, T0 + 0.5, T0 + data.duration, T0 + data.duration + TAIL], [0, 0.5, 0.5, 0.11, 0.11, 0], { extrapolateRight: "clamp" })}
      />
      <Sequence from={Math.round(1.5 * FPS)} durationInFrames={50}>
        <Audio src={staticFile("audio/hit.wav")} volume={0.55} />
      </Sequence>
      {SFX.map(([at, name, vol], i) => (
        <Sequence key={i} from={Math.max(0, Math.round((T0 + at) * FPS))} durationInFrames={30}>
          <Audio src={staticFile(`audio/${name}.wav`)} volume={vol} />
        </Sequence>
      ))}

      <AbsoluteFill style={{ background: "#000", opacity: endFade, pointerEvents: "none" }} />
      <Grain opacity={0.05} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ cold open + title */

const ColdOpen: React.FC<{ sec: number }> = ({ sec }) => {
  const frame = useCurrentFrame();
  if (sec > T0 + 0.3) return null;
  const lineK = ramp(sec, 0.2, 1.5, easeInOut);
  const burst = ramp(sec, 1.5, 2.3);
  const markK = spr(frame, 1.55, { damping: 14 });
  const out = ramp(sec, 2.9, 3.8, easeInOut);
  const path = "M 1980 300 L 1500 300 L 1340 460 L 1120 460 L 960 330";
  const len = 1250;
  return (
    <AbsoluteFill style={{ opacity: 1 - out, transform: `scale(${1 + out * 0.3})` }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="q5cog">
            <feGaussianBlur stdDeviation="7" />
          </filter>
        </defs>
        <path d={path} stroke={C.green} strokeWidth={14} fill="none" filter="url(#q5cog)" strokeDasharray={len} strokeDashoffset={len * (1 - lineK)} opacity={0.8 * (1 - burst * 0.7)} />
        <path d={path} stroke={C.greenHi} strokeWidth={4} fill="none" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - lineK)} opacity={1 - burst * 0.7} />
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={960} cy={330} r={burst * (220 + i * 160)} fill="none" stroke={C.greenHi} strokeWidth={3 - i} opacity={(1 - burst) * 0.8} />
        ))}
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 250, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ transform: `scale(${0.8 + markK * 0.2})`, opacity: markK, filter: `blur(${(1 - markK) * 14}px)` }}>
          <GrabLogo height={130} />
        </div>
        <div style={{ marginTop: 40, fontFamily: FONT_MONO, fontSize: 26, letterSpacing: 8, color: C.greenHi, opacity: ramp(sec, 1.9, 2.4) }}>QUESTION 5</div>
        <div style={{ marginTop: 14, fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 64, color: C.white, opacity: ramp(sec, 2.1, 2.7), transform: `translateY(${(1 - ramp(sec, 2.1, 2.7)) * 18}px)` }}>
          Integrated Systems &amp; Strategic Decisions
        </div>
      </div>
    </AbsoluteFill>
  );
};

const TitleCard: React.FC<{ t: number }> = ({ t }) => {
  const k = win(t, 0.1, S("about").start + 0.2, 0.5, 0.45);
  if (k <= 0) return null;
  const nk = ramp(t, 0.4, 1.0);
  return (
    <div style={{ opacity: k }}>
      <Headline t={t} at={S("present").start} kicker="QUESTION 5" text="Integrated *systems*" x={1290} y={330} size={76} width={560} />
      <Headline t={t} at={S("present").start + 0.5} text="& strategic decisions" x={1294} y={548} size={40} width={560} />
      <div style={{ position: "absolute", left: 90, top: 360, width: 560, opacity: nk, transform: `translateX(${(1 - nk) * -30}px)` }}>
        <div style={{ borderRadius: 24, padding: "28px 32px", background: "rgba(6,16,11,0.92)", border: "1.5px solid rgba(59,224,138,0.5)", boxShadow: "0 30px 60px rgba(0,0,0,0.5)" }}>
          <div style={{ fontFamily: FONT_MONO, fontSize: 18, letterSpacing: 4, color: C.greenHi }}>PRESENTED BY</div>
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 34, lineHeight: 1.12, color: "#fff", marginTop: 10 }}>
            Muhammad Amiinul Mubaarak
            <br />
            bin Abdul Ghani
          </div>
          <div style={{ display: "inline-block", marginTop: 16, fontFamily: FONT_MONO, fontWeight: 500, fontSize: 36, letterSpacing: 2, color: "#04120a", background: C.greenHi, padding: "4px 16px", borderRadius: 10 }}>ASK261210160</div>
        </div>
      </div>
    </div>
  );
};

const NameBadge: React.FC<{ t: number }> = ({ t }) => {
  const dock = ramp(t, S("about").start + 0.4, S("about").start + 1.0);
  if (dock <= 0) return null;
  return (
    <div style={{ position: "absolute", left: LEFT.x, top: LEFT.y + LEFT.h + 16, width: LEFT.w, opacity: dock, transform: `translateY(${(1 - dock) * 20}px)` }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "10px 16px", borderRadius: 14, background: "rgba(6,16,11,0.92)", border: "1.5px solid rgba(59,224,138,0.45)" }}>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 20, color: "#fff", lineHeight: 1.15 }}>
          Muhammad Amiinul Mubaarak
          <br />
          bin Abdul Ghani
        </div>
        <div style={{ fontFamily: FONT_MONO, fontWeight: 500, fontSize: 22, color: "#04120a", background: C.greenHi, padding: "4px 10px", borderRadius: 8, whiteSpace: "nowrap" }}>ASK261210160</div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ icons */

const ic = (size: number, children: React.ReactNode, vb = 48) => (
  <svg width={size} height={size} viewBox={`0 0 ${vb} ${vb}`} fill="none" stroke={C.greenHi} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);
const I = {
  coins: (s = 48) => ic(s, <><ellipse cx={20} cy={14} rx={13} ry={5} /><path d="M7 14 V24 C7 27 13 29 20 29 C27 29 33 27 33 24 V14" /><path d="M15 31 V36 C15 39 21 41 28 41 C35 41 41 39 41 36 V26 C41 23 37 21 33 21" /></>),
  people: (s = 48) => ic(s, <><circle cx={17} cy={16} r={6} /><path d="M6 38 C6 29 11 25 17 25 C23 25 28 29 28 38" /><circle cx={33} cy={18} r={5} /><path d="M30 26 C37 26 42 30 42 38" /></>),
  heart: (s = 48) => ic(s, <path d="M24 40 C10 30 5 23 5 16 C5 10 10 6 15 6 C19 6 22 8 24 12 C26 8 29 6 33 6 C38 6 43 10 43 16 C43 23 38 30 24 40 Z" />),
  truck: (s = 48) => ic(s, <><path d="M3 12 H29 V33 H3 Z M29 19 H38 L45 26 V33 H29" /><circle cx={12} cy={36} r={4} /><circle cx={37} cy={36} r={4} /></>),
  chart: (s = 48) => ic(s, <><path d="M6 6 V42 H44" /><path d="M14 32 L22 22 L29 27 L40 12" /></>),
  book: (s = 48) => ic(s, <><path d="M6 9 C12 7 18 7 24 11 C30 7 36 7 42 9 V39 C36 37 30 37 24 41 C18 37 12 37 6 39 Z" /><path d="M24 11 V41" /></>),
  clock: (s = 48) => ic(s, <><circle cx={24} cy={25} r={17} /><path d="M24 15 V25 L31 29" /><path d="M19 4 H29" /></>),
  userPlus: (s = 48) => ic(s, <><circle cx={19} cy={16} r={7} /><path d="M5 40 C5 30 11 26 19 26 C24 26 28 28 30 31" /><path d="M38 26 V40 M31 33 H45" /></>),
  store: (s = 48) => ic(s, <><path d="M6 18 L10 7 H38 L42 18" /><path d="M6 18 C6 22 9 24 12 24 C15 24 18 22 18 18 C18 22 21 24 24 24 C27 24 30 22 30 18 C30 22 33 24 36 24 C39 24 42 22 42 18" /><path d="M9 24 V41 H39 V24" /><path d="M20 41 V31 H28 V41" /></>),
  receipt: (s = 48) => ic(s, <><path d="M10 4 H38 V44 L33 40 L28 44 L24 40 L19 44 L14 40 L10 44 Z" /><path d="M16 15 H32 M16 23 H32 M16 31 H26" /></>),
  bike: (s = 48) => ic(s, <><circle cx={10} cy={33} r={7} /><circle cx={38} cy={33} r={7} /><path d="M10 33 L19 17 H30 L38 33 M19 17 L24 33 H30" /><path d="M27 10 H34" /></>),
  pin: (s = 48) => ic(s, <><path d="M24 44 C14 32 9 25 9 18 A15 15 0 1 1 39 18 C39 25 34 32 24 44 Z" /><circle cx={24} cy={18} r={5} /></>),
  megaphone: (s = 48) => ic(s, <><path d="M6 20 V29 H13 L33 39 V10 L13 20 Z" /><path d="M13 29 L16 41 H22 L19 30" /><path d="M39 18 C42 21 42 27 39 30" /></>),
  db: (s = 48) => ic(s, <><ellipse cx={24} cy={10} rx={16} ry={6} /><path d="M8 10 V38 C8 41 15 44 24 44 C33 44 40 41 40 38 V10" /><path d="M8 24 C8 27 15 30 24 30 C33 30 40 27 40 24" /></>),
  trophy: (s = 48) => ic(s, <><path d="M14 6 H34 V18 C34 25 29 29 24 29 C19 29 14 25 14 18 Z" /><path d="M14 10 H6 C6 18 10 21 14 21 M34 10 H42 C42 18 38 21 34 21" /><path d="M24 29 V36 M16 42 H32 L30 36 H18 Z" /></>),
  arrowDown: (s = 48) => ic(s, <><path d="M24 6 V40" /><path d="M12 28 L24 40 L36 28" /></>),
  star: (s = 48) => ic(s, <path d="M24 5 L29.5 17 L42.5 18.5 L32.8 27.3 L35.6 40.2 L24 33.6 L12.4 40.2 L15.2 27.3 L5.5 18.5 L18.5 17 Z" />),
  bolt: (s = 48) => ic(s, <path d="M27 4 L9 27 H23 L20 44 L39 19 H25 Z" />),
  link: (s = 48) => ic(s, <><circle cx={10} cy={24} r={5} /><circle cx={38} cy={10} r={5} /><circle cx={38} cy={38} r={5} /><path d="M15 22 L33 12 M15 26 L33 36 M38 15 V33" /></>),
  target: (s = 48) => ic(s, <><circle cx={24} cy={24} r={18} /><circle cx={24} cy={24} r={10} /><circle cx={24} cy={24} r={3} fill={C.greenHi} /></>),
};

/* ------------------------------------------------------------------ shared bits */

const panel = (extra: React.CSSProperties = {}): React.CSSProperties => ({
  position: "absolute",
  borderRadius: 22,
  background: "linear-gradient(160deg, rgba(14,38,26,0.96), rgba(5,13,9,0.96))",
  border: "1.5px solid rgba(59,224,138,0.38)",
  boxShadow: "0 24px 60px rgba(0,0,0,0.5)",
  ...extra,
});

/** Absolutely-placed element that rises in at `at` and leaves at `out`. */
const Pop: React.FC<{ t: number; at: number; out?: number; style: React.CSSProperties; children?: React.ReactNode; dy?: number; dx?: number }> = ({ t, at, out = 1e9, style, children, dy = 26, dx = 0 }) => {
  const k = ramp(t, at, at + 0.45) * (1 - ramp(t, out - 0.3, out, easeInOut));
  if (k <= 0) return null;
  return <div style={{ ...style, opacity: k * (style.opacity === undefined ? 1 : Number(style.opacity)), transform: `translate(${(1 - k) * dx}px, ${(1 - k) * dy}px) ${style.transform ?? ""}` }}>{children}</div>;
};

const Label: React.FC<{ k?: string; title: string; size?: number; sub?: string }> = ({ k, title, size = 30, sub }) => (
  <>
    {k && <div style={{ fontFamily: FONT_MONO, fontSize: 16, letterSpacing: 3, color: C.greenHi }}>{k}</div>}
    <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: size, color: "#fff", lineHeight: 1.1, marginTop: k ? 6 : 0 }}>{title}</div>
    {sub && <div style={{ fontFamily: FONT_HEAD, fontWeight: 500, fontSize: 20, color: C.mute, marginTop: 6, lineHeight: 1.3 }}>{sub}</div>}
  </>
);

const Check: React.FC<{ k: number }> = ({ k }) => (
  <div style={{ width: 34, height: 34, borderRadius: 34, background: C.green, display: "flex", alignItems: "center", justifyContent: "center", opacity: k, transform: `scale(${0.6 + 0.4 * k})` }}>
    <svg width={18} height={14} viewBox="0 0 18 14">
      <path d="M2 7 L7 12 L16 2" stroke="#fff" strokeWidth={3} fill="none" strokeLinecap="round" />
    </svg>
  </div>
);

/** A line with packets travelling along it. */
const Flow: React.FC<{ x1: number; y1: number; x2: number; y2: number; k: number; t: number; packets?: boolean; bend?: number; seed?: number; width?: number }> = ({ x1, y1, x2, y2, k, t, packets = true, bend = 0, seed = 0, width = 3 }) => {
  if (k <= 0) return null;
  const mx = (x1 + x2) / 2 - (y2 - y1) * bend;
  const my = (y1 + y2) / 2 + (x2 - x1) * bend;
  const d = `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`;
  const len = Math.hypot(x2 - x1, y2 - y1) * (1 + Math.abs(bend));
  const q = (p: number) => [(1 - p) * (1 - p) * x1 + 2 * (1 - p) * p * mx + p * p * x2, (1 - p) * (1 - p) * y1 + 2 * (1 - p) * p * my + p * p * y2];
  return (
    <g>
      <path d={d} stroke={C.green} strokeWidth={width * 3} fill="none" opacity={0.3 * k} filter="url(#q5blur)" strokeDasharray={len} strokeDashoffset={len * (1 - k)} />
      <path d={d} stroke={C.greenHi} strokeWidth={width} fill="none" strokeLinecap="round" opacity={0.85} strokeDasharray={len} strokeDashoffset={len * (1 - k)} />
      {packets &&
        k >= 1 &&
        [0, 1, 2].map((j) => {
          const p = (t * 0.7 + j / 3 + seed * 0.17) % 1;
          const [px, py] = q(p);
          return <circle key={j} cx={px} cy={py} r={6} fill="#fff" opacity={Math.sin(p * Math.PI)} />;
        })}
    </g>
  );
};

const FlowDefs = () => (
  <defs>
    <filter id="q5blur" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="5" />
    </filter>
  </defs>
);

/* ------------------------------------------------------------------ board cards */

type CardSpec = CardT & { rect: Rect; net?: Rect; kicker: string; title: string; sub?: string; icon: React.ReactNode; enterAt?: number; big?: string };

const BoardCard: React.FC<{ t: number; c: CardSpec; dim: number; idx: number; boardIn: number; net?: number }> = ({ t, c, dim, idx, boardIn, net = 0 }) => {
  const k = openK(t, c);
  const base = c.net ? mixRect(c.rect, c.net, net) : c.rect;
  const r = mixRect(base, OPEN, k);
  const visited = t > c.close + 0.5;
  const next = Math.max(win(t, c.open - 0.7, c.open + 0.1, 0.25, 0.2), c.enterAt !== undefined ? win(t, c.enterAt, c.enterAt + 0.9, 0.1, 0.5) : 0);
  const at = c.enterAt ?? boardIn + 0.15 + idx * 0.09;
  const enter = ramp(t, at, at + 0.5);
  const fillA = c.full ? 1 - k : 1;
  const faceA = (1 - Math.min(1, k * 2.2)) * (1 - net);
  return (
    <div
      style={{
        position: "absolute",
        left: r.x,
        top: r.y + (1 - enter) * 40,
        width: r.w,
        height: r.h,
        borderRadius: lerp(24, 30, k),
        overflow: "hidden",
        opacity: enter * Math.max(0, 1 - dim * 0.92),
        zIndex: k > 0 ? 5 : 2,
        background: `linear-gradient(160deg, rgba(12,32,22,${0.94 * fillA}), rgba(4,10,8,${0.94 * fillA}))`,
        boxShadow: `0 0 0 ${1.5 + next * 1.5}px rgba(59,224,138,${(0.3 + next * 0.6) * (c.full ? 1 - k : 1)}), 0 30px 70px rgba(0,0,0,${0.5 * fillA}), 0 0 ${60 * next}px rgba(0,177,79,0.5)`,
      }}
    >
      <div style={{ position: "absolute", left: 28, right: 28, top: 26, bottom: 24, opacity: faceA, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        <div style={{ width: 70, height: 70, borderRadius: 18, background: "rgba(0,177,79,0.16)", border: "1px solid rgba(59,224,138,0.35)", display: "flex", alignItems: "center", justifyContent: "center" }}>{c.icon}</div>
        <div>
          <div style={{ fontFamily: FONT_MONO, fontSize: 17, letterSpacing: 3, color: C.greenHi }}>{c.kicker}</div>
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: c.title.length > 16 ? 34 : 52, color: "#fff", marginTop: 4, lineHeight: 1.05 }}>{c.title}</div>
          {c.sub && <div style={{ fontFamily: FONT_HEAD, fontWeight: 500, fontSize: 21, color: C.mute, marginTop: 8, lineHeight: 1.3 }}>{c.sub}</div>}
        </div>
      </div>
      {c.big && (
        <div style={{ position: "absolute", right: 26, top: 60, fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 300, lineHeight: 1, color: "transparent", WebkitTextStroke: "2px rgba(59,224,138,0.35)", opacity: faceA }}>{c.big}</div>
      )}
      {net > 0 && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: net * (1 - k) }}>
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 50, color: "#fff", lineHeight: 1 }}>{c.id.toUpperCase()}</div>
          <div style={{ fontFamily: FONT_MONO, fontSize: 14, letterSpacing: 2, color: C.greenHi, marginTop: 8 }}>{NET_SUB[c.id]}</div>
        </div>
      )}
      {visited && (
        <div style={{ position: "absolute", right: 18, top: 16, opacity: 1 - k }}>
          <Check k={1} />
        </div>
      )}
    </div>
  );
};

const NET_SUB: Record<string, string> = { erp: "MONEY", hrm: "PEOPLE", crm: "CUSTOMERS", scm: "ORDERS & DELIVERY" };

const BoardHeader: React.FC<{ t: number; at: number; kicker: string; title: React.ReactNode; dim: number }> = ({ t, at, kicker, title, dim }) => {
  const k = ramp(t, at, at + 0.5);
  return (
    <div style={{ position: "absolute", left: 650, top: 92, opacity: k * (1 - dim), transform: `translateY(${(1 - k) * -16}px)` }}>
      <div style={{ fontFamily: FONT_MONO, fontSize: 18, letterSpacing: 4, color: C.greenHi }}>{kicker}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 6 }}>{title}</div>
    </div>
  );
};

/* ------------------------------------------------------------------ board A: the four systems */

const GA = (i: number): Rect => ({ x: 650 + (i % 2) * 618, y: 195 + Math.floor(i / 2) * 330, w: 591, h: 305 });
const HUB = { x: 1255, y: 505 };
const NW = 250, NH = 130;
const netRect = (cx: number, cy: number): Rect => ({ x: cx - NW / 2, y: cy - NH / 2, w: NW, h: NH });
const NET_POS = [
  [HUB.x, 235],
  [1640, HUB.y],
  [HUB.x, 775],
  [870, HUB.y],
];

const SPECS_A: CardSpec[] = [
  { ...CARDS_A[0], rect: GA(0), net: netRect(NET_POS[0][0], NET_POS[0][1]), kicker: "01 · ERP", title: "ERP", sub: "Enterprise Resource Planning", icon: I.coins(44), enterAt: ACR_AT[0] },
  { ...CARDS_A[1], rect: GA(1), net: netRect(NET_POS[1][0], NET_POS[1][1]), kicker: "02 · HRM", title: "HRM", sub: "Human Resource Management", icon: I.people(44), enterAt: ACR_AT[1] },
  { ...CARDS_A[2], rect: GA(2), net: netRect(NET_POS[2][0], NET_POS[2][1]), kicker: "03 · CRM", title: "CRM", sub: "Customer Relationship Management", icon: I.heart(44), enterAt: ACR_AT[2] },
  { ...CARDS_A[3], rect: GA(3), net: netRect(NET_POS[3][0], NET_POS[3][1]), kicker: "04 · SCM", title: "SCM", sub: "Supply Chain Management", icon: I.truck(44), enterAt: ACR_AT[3] },
];

const BoardA: React.FC<{ t: number }> = ({ t }) => {
  const vis = win(t, A_IN, A_OUT + 0.1, 0.4, 0.45);
  if (vis <= 0) return null;
  const nk = netK(t);
  const dk = dashK(t);
  const anyOpen = Math.max(dk, ...CARDS_A.map((c) => openK(t, c) * (c.full ? 1.25 : 1)));
  const hubK = ramp(t, NET_IN + 0.3, NET_IN + 0.9) * nk;
  const linkK = ramp(t, NET_IN + 0.5, NET_IN + 1.4);
  const share = ramp(t, S("share").start, S("share").start + 0.5);
  return (
    <AbsoluteFill style={{ opacity: vis, transform: `translateX(${-ramp(t, A_OUT - 0.4, A_OUT + 0.1, easeInOut) * 80}px)` }}>
      <BoardHeader
        t={t}
        at={A_IN}
        kicker="QUESTION 5 · INTEGRATED SYSTEMS"
        dim={Math.max(anyOpen, nk)}
        title={
          <span style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 46, color: "#fff" }}>
            <span style={{ color: C.greenHi }}>Four</span> systems, one Grab
          </span>
        }
      />
      {/* network: links + hub */}
      {nk > 0 && (
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, zIndex: 1, opacity: nk * (1 - dk * 0.92) }}>
          <FlowDefs />
          {NET_POS.map(([x, y], i) => (
            <Flow key={`h${i}`} x1={HUB.x} y1={HUB.y} x2={x} y2={y} k={ramp(linkK, i * 0.15, i * 0.15 + 0.5)} t={t} packets={share > 0} seed={i} />
          ))}
          {NET_POS.map(([x, y], i) => {
            const [x2, y2] = NET_POS[(i + 1) % 4];
            return <Flow key={`r${i}`} x1={x} y1={y} x2={x2} y2={y2} k={ramp(linkK, 0.4 + i * 0.12, 0.9 + i * 0.12)} t={t + 0.3} packets={share > 0} bend={0.18} seed={i + 4} width={2} />;
          })}
        </svg>
      )}
      {hubK > 0 && (
        <div style={{ position: "absolute", left: HUB.x - 105, top: HUB.y - 105, width: 210, height: 210, borderRadius: 210, zIndex: 3, opacity: hubK * (1 - dk * 0.92), transform: `scale(${0.7 + 0.3 * hubK})`, background: "radial-gradient(circle, rgba(0,177,79,0.5), rgba(4,16,10,0.95) 70%)", border: "2px solid rgba(59,224,138,0.7)", boxShadow: `0 0 ${50 + 30 * Math.sin(t * 3)}px rgba(0,177,79,0.6)`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <GrabLogo height={52} glow={0.5} />
          <div style={{ fontFamily: FONT_MONO, fontSize: 14, letterSpacing: 3, color: "#dfffee", marginTop: 10 }}>CONNECTED</div>
        </div>
      )}
      <NetHeadlines t={t} k={nk * (1 - dk)} />
      {SPECS_A.map((c, i) => (
        <BoardCard key={c.id} t={t} c={c} idx={i} boardIn={A_IN} net={nk} dim={Math.max(0, anyOpen - openK(t, c))} />
      ))}
      {dk > 0 && <Dashboard t={t} k={dk} />}
      <ErpContent t={t} />
      <HrmContent t={t} />
      <CrmContent t={t} />
      <ScmContent t={t} />
    </AbsoluteFill>
  );
};

const NetHeadlines: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  if (k <= 0) return null;
  const sh = S("share").start;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: k, zIndex: 4 }}>
      <Headline t={t} at={NET_IN + 0.2} out={sh} kicker="INTEGRATED =" text="Systems are *connected*." x={1440} y={110} size={40} width={420} />
      <Headline t={t} at={sh + 0.1} kicker="INTEGRATED =" text="They *share* information." x={1440} y={110} size={40} width={420} />
    </div>
  );
};

/* manager dashboard: whole business -> long term -> strategic decision */
const Dashboard: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const r = mixRect({ x: HUB.x - 105, y: HUB.y - 105, w: 210, h: 210 }, OPEN, ramp(k, 0, 1, easeInOut));
  const wh = S("whole").start;
  const lt = S("longterm").start;
  const st = S("strategic").start;
  const inner = ramp(k, 0.6, 1);
  const kpis = [
    { l: "Finance", s: "ERP", c: C.greenHi },
    { l: "People", s: "HRM", c: "#7FD6FF" },
    { l: "Customers", s: "CRM", c: "#FF9DC0" },
    { l: "Supply", s: "SCM", c: C.warm },
  ];
  const chartL = 720, chartR = 1800, chartT = 470, chartB = 820;
  const today = 1290;
  const pastK = ramp(t, wh + 0.8, wh + 2.2, (x) => x);
  const futK = ramp(t, lt + 0.3, lt + 1.6, (x) => x);
  const pts: [number, number][] = Array.from({ length: 12 }).map((_, i) => [lerp(chartL + 20, today, i / 11), lerp(chartB - 60, chartT + 150, i / 11) + (rnd(i + 3) - 0.5) * 60]);
  const fut: [number, number][] = [pts[11], [1450, chartT + 110], [1620, chartT + 70], [chartR - 20, chartT + 20]];
  const pathOf = (p: [number, number][]) => "M" + p.map((q) => q.join(" ")).join(" L");
  const lenOf = (p: [number, number][]) => p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
  const L1 = lenOf(pts);
  /** First fraction k of a polyline. */
  const partial = (p: [number, number][], kk: number): [number, number][] => {
    let d = lenOf(p) * kk;
    const out: [number, number][] = [p[0]];
    for (let i = 1; i < p.length; i++) {
      const seg = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      if (d >= seg) {
        out.push(p[i]);
        d -= seg;
      } else {
        const f = d / seg;
        out.push([lerp(p[i - 1][0], p[i][0], f), lerp(p[i - 1][1], p[i][1], f)]);
        break;
      }
    }
    return out;
  };
  const stK = ramp(t, st + 0.2, st + 0.7);
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 6 }}>
      <div style={{ ...panel({ left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: lerp(210, 30, ramp(k, 0, 0.7)), overflow: "hidden" }) }} />
      {inner > 0 && (
        <div style={{ position: "absolute", inset: 0, opacity: inner }}>
          <Headline t={t} at={wh + 0.2} out={lt} kicker="MANAGER VIEW" text="See the *whole* business." x={700} y={128} size={54} width={1100} />
          <Headline t={t} at={lt + 0.1} out={st} kicker="MANAGER VIEW" text="Better *long-term* decisions." x={700} y={128} size={54} width={1100} />
          <Headline t={t} at={st + 0.1} kicker="WE CALL THIS" text="A *strategic* decision." x={700} y={128} size={54} width={1100} />
          {kpis.map((q, i) => (
            <Pop key={q.l} t={t} at={wh + 0.4 + i * 0.12} style={{ ...panel({ left: 700 + i * 285, top: 270, width: 265, height: 160, padding: "18px 20px", boxSizing: "border-box" }) }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 24, color: "#fff" }}>{q.l}</div>
                <div style={{ fontFamily: FONT_MONO, fontSize: 15, color: "#04120a", background: q.c, padding: "2px 8px", borderRadius: 6 }}>{q.s}</div>
              </div>
              <svg width={225} height={70} style={{ marginTop: 14 }}>
                <polyline points={Array.from({ length: 9 }).map((_, j) => `${j * 28},${60 - j * 4 - rnd(i * 9 + j) * 26}`).join(" ")} fill="none" stroke={q.c} strokeWidth={3} strokeDasharray={400} strokeDashoffset={400 * (1 - ramp(t, wh + 0.6 + i * 0.12, wh + 1.6 + i * 0.12))} />
              </svg>
            </Pop>
          ))}
          <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
            {[0, 1, 2, 3].map((i) => (
              <line key={i} x1={chartL} x2={chartR} y1={lerp(chartT, chartB, i / 3)} y2={lerp(chartT, chartB, i / 3)} stroke="rgba(143,166,154,0.15)" strokeWidth={1} />
            ))}
            <path d={pathOf(pts)} stroke={C.greenHi} strokeWidth={4} fill="none" strokeDasharray={L1} strokeDashoffset={L1 * (1 - pastK)} />
            <line x1={today} x2={today} y1={chartT - 10} y2={chartB} stroke="rgba(255,255,255,0.35)" strokeWidth={2} strokeDasharray="6 8" opacity={pastK} />
            <text x={today + 10} y={chartB - 10} fill={C.mute} fontFamily="JetBrains Mono" fontSize={16} opacity={pastK}>
              TODAY
            </text>
            {futK > 0 && <path d={pathOf(partial(fut, futK))} stroke={C.warm} strokeWidth={4} fill="none" strokeDasharray="14 10" />}
            <text x={chartR - 20} y={chartT - 6} textAnchor="end" fill={C.warm} fontFamily="JetBrains Mono" fontSize={18} letterSpacing={3} opacity={ramp(t, lt + 1.2, lt + 1.6)}>
              LONG-TERM →
            </text>
            <circle cx={chartR - 20} cy={chartT + 20} r={10 + stK * 8} fill={C.warm} opacity={stK} />
            <circle cx={chartR - 20} cy={chartT + 20} r={26 + 20 * ((t * 1.3) % 1)} fill="none" stroke={C.warm} strokeWidth={2} opacity={stK * (1 - ((t * 1.3) % 1))} />
          </svg>
          <Pop t={t} at={st + 0.5} style={{ position: "absolute", left: 1460, top: 520 }}>
            <Chip style={{ fontSize: 26, padding: "14px 22px", background: C.warm, color: "#1d1204", border: "none" }}>Strategic decision</Chip>
          </Pop>
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ opened system cards */

const SysHeader: React.FC<{ t: number; c: CardT; kicker: string; acr: string; def: string; defAt: number }> = ({ t, c, kicker, acr, def, defAt }) => (
  <>
    <Headline t={t} at={c.open + 0.4} out={defAt} kicker={kicker} text={`*${acr}*`} x={700} y={126} size={86} width={1100} />
    <Headline t={t} at={defAt + 0.05} kicker={`${kicker} · ${acr} MEANS`} text={def} x={700} y={126} size={58} width={1150} />
  </>
);

const ErpContent: React.FC<{ t: number }> = ({ t }) => {
  const c = CARDS_A[0];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const pf = S("perf").start;
  const iv = S("invest").start;
  const tiles = [
    { l: "Revenue", at: W("money", 7), col: C.greenHi, up: true },
    { l: "Expenses", at: W("money", 8), col: C.warm, up: false },
    { l: "Costs", at: W("money", 10), col: "#FF7A6B", up: false },
  ];
  const bars = [
    { l: "Mobility", v: 0.74 },
    { l: "Deliveries", v: 0.92 },
    { l: "Financial services", v: 0.58 },
  ];
  const invK = ramp(t, W("invest", 8) - 0.2, W("invest", 8) + 0.3);
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      <SysHeader t={t} c={c} kicker="01" acr="ERP" def="*Enterprise* *Resource* *Planning*" defAt={S("erpdef").start} />
      <Pop t={t} at={W("money", 5) - 0.1} out={pf + 0.3} style={{ position: "absolute", left: 700, top: 300 }}>
        <Chip style={{ fontSize: 24 }}>{I.coins(30)} Manage money</Chip>
      </Pop>
      {tiles.map((q, i) => (
        <Pop key={q.l} t={t} at={q.at} out={pf + 0.3} style={{ ...panel({ left: 700 + i * 380, top: 390, width: 350, height: 260, padding: "24px 26px", boxSizing: "border-box" }) }}>
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 38, color: "#fff" }}>{q.l}</div>
          <svg width={300} height={140} style={{ marginTop: 18 }}>
            {Array.from({ length: 7 }).map((_, j) => {
              const h = (q.up ? 30 + j * 14 : 100 - j * 6) * (0.75 + rnd(i * 7 + j) * 0.3);
              const gk = ramp(t, q.at + 0.2 + j * 0.05, q.at + 0.6 + j * 0.05);
              return <rect key={j} x={j * 42} y={140 - h * gk} width={30} height={h * gk} rx={5} fill={q.col} opacity={0.35 + j * 0.09} />;
            })}
          </svg>
        </Pop>
      ))}
      <Pop t={t} at={pf + 0.2} style={{ position: "absolute", left: 700, top: 300 }}>
        <Chip style={{ fontSize: 24 }}>{I.chart(30)} How each part of the business performs</Chip>
      </Pop>
      {bars.map((b, i) => {
        const gk = ramp(t, pf + 0.5 + i * 0.25, pf + 1.6 + i * 0.25);
        const hot = i === 1 ? invK : 0;
        return (
          <Pop key={b.l} t={t} at={pf + 0.35 + i * 0.2} style={{ position: "absolute", left: 700, top: 395 + i * 105, width: 1120, height: 80 }}>
            <div style={{ position: "absolute", left: 0, top: 18, width: 300, fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 30, color: hot ? C.greenHi : "#fff" }}>{b.l}</div>
            <div style={{ position: "absolute", left: 310, top: 12, width: 760, height: 56, borderRadius: 12, background: "rgba(143,166,154,0.12)" }} />
            <div style={{ position: "absolute", left: 310, top: 12, width: 760 * b.v * gk, height: 56, borderRadius: 12, background: `linear-gradient(90deg, ${C.green}, ${C.greenHi})`, boxShadow: `0 0 ${40 * hot}px rgba(59,224,138,${0.8 * hot})`, opacity: i === 1 ? 1 : 1 - invK * 0.45 }} />
          </Pop>
        );
      })}
      {invK > 0 && (
        <div style={{ position: "absolute", left: 1600, top: 466, opacity: invK, transform: `scale(${0.8 + 0.2 * invK})`, transformOrigin: "left center" }}>
          <Chip style={{ fontSize: 22, padding: "8px 16px", background: "#04120a", color: C.greenHi }}>Invest here →</Chip>
        </div>
      )}
      <Headline t={t} at={W("invest", 5)} kicker="WITH THIS INFORMATION" text="Managers decide where to *invest*." x={700} y={735} size={50} width={1150} />
    </div>
  );
};

const HrmContent: React.FC<{ t: number }> = ({ t }) => {
  const c = CARDS_A[1];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const ov = S("oneview").start;
  const wk = S("workers").start;
  const mods = [
    { l: "Human resources", i: I.people(56), at: W("workday", 4) },
    { l: "Recruiting", i: I.userPlus(56), at: W("workday", 6) },
    { l: "Learning", i: I.book(56), at: W("workday", 7) },
    { l: "Time tracking", i: I.clock(56), at: W("workday", 9) },
  ];
  const mapK = ramp(t, ov - 0.1, ov + 0.6) * (1 - 0.7 * ramp(t, wk, wk + 0.6));
  const ppl = ramp(t, wk + 0.3, c.close - 0.3, (x) => x);
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      {mapK > 0 && (
        <div style={{ position: "absolute", left: OPEN.x, top: OPEN.y, width: OPEN.w, height: OPEN.h, borderRadius: 30, overflow: "hidden", opacity: mapK }}>
          <div style={{ position: "absolute", left: -OPEN.x, top: -OPEN.y, width: 1920, height: 1080 }}>
            <SeaMap t={t} zoom={0.88} center={[1250, 560]} screen={[1330, 560]} hqK={ramp(t, ov, ov + 0.4)} linesAt={ov + 0.2} highlight={ramp(t, ov + 0.2, ov + 1.6)} />
          </div>
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(3,8,6,0.92) 0%, rgba(3,8,6,0.4) 35%, transparent 60%), linear-gradient(0deg, rgba(3,8,6,0.85), transparent 35%)" }} />
        </div>
      )}
      <SysHeader t={t} c={c} kicker="02" acr="HRM" def="*Human* *Resource* *Management*" defAt={S("hrmdef").start} />
      <Pop t={t} at={S("workday").start + 0.3} out={ov + 0.2} style={{ position: "absolute", left: 700, top: 300 }}>
        <Chip style={{ fontSize: 24 }}>
          <Dot /> Example: Grab uses <span style={{ color: C.greenHi }}>Workday</span>
        </Chip>
      </Pop>
      {mods.map((m, i) => (
        <Pop key={m.l} t={t} at={m.at - 0.1} out={ov + 0.2} style={{ ...panel({ left: 700 + i * 285, top: 395, width: 265, height: 250, padding: "28px 24px", boxSizing: "border-box" }) }}>
          {m.i}
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 30, color: "#fff", marginTop: 26, lineHeight: 1.1 }}>{m.l}</div>
        </Pop>
      ))}
      <Headline t={t} at={ov + 0.3} out={wk} kicker="ONE VIEW" text="All *employees* across *countries*." x={700} y={700} size={50} width={700} />
      {ppl > 0 && (
        <div style={{ position: "absolute", left: 1180, top: 330, width: 640 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
            {Array.from({ length: 24 }).map((_, i) => {
              const on = ramp(ppl, i / 30, i / 30 + 0.08);
              const isNew = i >= 14;
              return (
                <div key={i} style={{ width: 66, height: 66, borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0.15 + 0.85 * on, background: isNew && on > 0.5 ? "rgba(0,177,79,0.35)" : "rgba(143,166,154,0.12)", transform: `scale(${0.7 + 0.3 * on})` }}>
                  <svg width={36} height={36} viewBox="0 0 36 36">
                    <circle cx={18} cy={11} r={7} fill={isNew ? C.greenHi : "#dfeee6"} />
                    <path d="M4 34 C4 24 10 20 18 20 C26 20 32 24 32 34 Z" fill={isNew ? C.greenHi : "#dfeee6"} />
                  </svg>
                </div>
              );
            })}
          </div>
        </div>
      )}
      <Headline t={t} at={wk + 0.2} kicker="WORKFORCE PLANNING" text="How many *workers* Grab needs to *grow*." x={700} y={690} size={50} width={1100} />
    </div>
  );
};

const CrmContent: React.FC<{ t: number }> = ({ t }) => {
  const frame = useCurrentFrame();
  const c = CARDS_A[2];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const cdp = S("cdp").start;
  const lk = S("likes").start;
  const pr = S("promo").start;
  const mk = S("mkt").start;
  const rows = ["Rides", "Food orders", "Payments", "App activity"];
  const likes = ["GrabFood", "Bubble tea", "Late-night orders", "GrabCar to campus"];
  const notif = ramp(t, W("promo", 5) - 0.2, W("promo", 5) + 0.3);
  const right = ramp(t, W("promo", 8), W("promo", 8) + 0.4);
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      <SysHeader t={t} c={c} kicker="03" acr="CRM" def="*Customer* *Relationship* *Management*" defAt={S("crmdef").start} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <FlowDefs />
        <Flow x1={1110} y1={500} x2={1170} y2={500} k={ramp(t, lk, lk + 0.5)} t={t} packets={false} />
        <Flow x1={1500} y1={480} x2={1580} y2={430} k={ramp(t, pr + 0.2, pr + 0.8)} t={t} />
      </svg>
      <Pop t={t} at={cdp + 0.1} style={{ ...panel({ left: 700, top: 300, width: 400, height: 400, padding: "26px 28px", boxSizing: "border-box" }) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {I.db(48)}
          <Label k="GRAB" title="Customer data platform" size={28} />
        </div>
        <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 12 }}>
          {rows.map((r, i) => {
            const rk = ramp(t, cdp + 0.5 + i * 0.2, cdp + 0.9 + i * 0.2);
            return (
              <div key={r} style={{ display: "flex", alignItems: "center", gap: 12, opacity: rk, transform: `translateX(${(1 - rk) * -20}px)`, padding: "10px 14px", borderRadius: 12, background: "rgba(143,166,154,0.1)" }}>
                <Dot size={10} />
                <div style={{ fontFamily: FONT_HEAD, fontWeight: 600, fontSize: 22, color: "#fff", flex: 1 }}>{r}</div>
                <div style={{ fontFamily: FONT_MONO, fontSize: 16, color: C.greenHi }}>{Math.round(lerp(0, 1, rk) * (300 + i * 170))}k</div>
              </div>
            );
          })}
        </div>
      </Pop>
      <Pop t={t} at={lk} style={{ ...panel({ left: 1170, top: 300, width: 330, height: 400, padding: "26px 26px", boxSizing: "border-box" }) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 62, height: 62, borderRadius: 62, background: "linear-gradient(135deg, #3BE08A, #00703a)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 26, color: "#04120a" }}>U</div>
          <Label k="ONE USER" title="User #2041" size={26} />
        </div>
        <div style={{ fontFamily: FONT_MONO, fontSize: 15, letterSpacing: 3, color: C.mute, marginTop: 22 }}>LIKES</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 10 }}>
          {likes.map((l, i) => {
            const lk2 = spr(frame, T0 + W("likes", 6) + i * 0.18, { damping: 13 });
            return (
              <div key={l} style={{ opacity: lk2, transform: `scale(${0.6 + 0.4 * lk2})`, padding: "8px 14px", borderRadius: 30, background: i === 1 ? C.green : "rgba(59,224,138,0.14)", border: "1px solid rgba(59,224,138,0.4)", fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 19, color: "#fff" }}>
                ♥ {l}
              </div>
            );
          })}
        </div>
      </Pop>
      <Pop t={t} at={pr} style={{ position: "absolute", left: 0, top: 0 }}>
        <Phone x={1700} y={500} scale={0.6}>
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, #0e2a1b, #06120c)" }} />
          <div style={{ position: "absolute", top: 70, width: "100%", textAlign: "center", fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 64, color: "#fff" }}>9:41</div>
          <div style={{ position: "absolute", left: 18, right: 18, top: 190, opacity: notif, transform: `translateY(${(1 - notif) * -40}px)`, borderRadius: 26, background: "rgba(255,255,255,0.95)", padding: "20px 22px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 22, color: "#00803a" }}>
              <div style={{ width: 30, height: 30, borderRadius: 8, background: C.green }} /> Grab · now
            </div>
            <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 32, color: "#0b1a12", marginTop: 10, lineHeight: 1.15 }}>20% off bubble tea tonight</div>
            <div style={{ fontFamily: FONT_HEAD, fontWeight: 500, fontSize: 22, color: "#43544b", marginTop: 6 }}>Just for you · GrabFood</div>
          </div>
        </Phone>
      </Pop>
      {right > 0 && (
        <div style={{ position: "absolute", left: 1610, top: 772, opacity: right, transform: `translateY(${(1 - right) * 16}px)` }}>
          <Chip style={{ fontSize: 24, background: C.green, color: "#fff", border: "none" }}>✓ Right user</Chip>
        </div>
      )}
      <Headline t={t} at={mk + 0.1} kicker="FOR MANAGERS" text="Plan better *marketing*." x={700} y={735} size={50} width={1100} />
    </div>
  );
};

const ScmContent: React.FC<{ t: number }> = ({ t }) => {
  const c = SCM;
  const k = contentK(t, c);
  if (k <= 0) return null;
  const inc = S("includes").start;
  const me = S("merchant").start;
  const bz = S("busy").start;
  const nodes = [
    { l: "Orders", i: I.receipt(60), at: W("includes", 5) },
    { l: "Merchants", i: I.store(60), at: W("includes", 6) },
    { l: "Delivery partners", i: I.bike(60), at: W("includes", 8) },
  ];
  const chainOut = me + 0.3;
  const salesK = ramp(t, me + 0.8, me + 2.4);
  const headOut = CITY_AT + 0.4;
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      <div style={{ opacity: 1 - ramp(t, CITY_AT, headOut) }}>
        <SysHeader t={t} c={c} kicker="04" acr="SCM" def="*Supply* *Chain* *Management*" defAt={S("scmdef").start} />
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: 1 - ramp(t, chainOut - 0.3, chainOut) }}>
        <FlowDefs />
        <Flow x1={990} y1={500} x2={1110} y2={500} k={ramp(t, nodes[1].at, nodes[1].at + 0.4)} t={t} />
        <Flow x1={1390} y1={500} x2={1510} y2={500} k={ramp(t, nodes[2].at, nodes[2].at + 0.4)} t={t} seed={2} />
      </svg>
      {nodes.map((n, i) => (
        <Pop key={n.l} t={t} at={n.at - 0.15} out={chainOut} style={{ ...panel({ left: 710 + i * 400, top: 370, width: 280, height: 260, padding: "30px 26px", boxSizing: "border-box" }) }}>
          {n.i}
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 32, color: "#fff", marginTop: 30, lineHeight: 1.1 }}>{n.l}</div>
        </Pop>
      ))}
      <Pop t={t} at={me} out={CITY_AT + 0.2} style={{ position: "absolute", left: 0, top: 0 }}>
        <Phone x={980} y={560} scale={0.74}>
          <div style={{ position: "absolute", inset: 0, background: "#f4f7f6" }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 150, background: C.green }} />
          <div style={{ position: "absolute", left: 30, top: 70, fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 34, color: "#fff" }}>Merchant app</div>
          <div style={{ position: "absolute", left: 24, right: 24, top: 180, borderRadius: 22, background: "#fff", padding: "20px 22px", boxShadow: "0 6px 20px rgba(0,0,0,0.08)" }}>
            <div style={{ fontFamily: FONT_HEAD, fontWeight: 600, fontSize: 22, color: "#5b6b62" }}>Today&apos;s sales</div>
            <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 48, color: "#0b1a12" }}>RM {Math.round(lerp(0, 2480, salesK)).toLocaleString("en-US")}</div>
            <svg width={300} height={110} style={{ marginTop: 8 }}>
              {Array.from({ length: 8 }).map((_, j) => {
                const h = (30 + rnd(j + 40) * 70) * ramp(salesK, j * 0.08, j * 0.08 + 0.4);
                return <rect key={j} x={j * 38} y={110 - h} width={26} height={h} rx={5} fill={j === 6 ? C.green : "#bfe8d0"} />;
              })}
            </svg>
          </div>
          {["#1024 · Preparing", "#1025 · Driver assigned", "#1026 · New order"].map((o, j) => {
            const ok = ramp(t, me + 1.2 + j * 0.3, me + 1.6 + j * 0.3);
            return (
              <div key={o} style={{ position: "absolute", left: 24, right: 24, top: 470 + j * 92, height: 76, borderRadius: 18, background: "#fff", display: "flex", alignItems: "center", gap: 14, padding: "0 18px", opacity: ok, transform: `translateX(${(1 - ok) * 40}px)`, boxShadow: "0 4px 14px rgba(0,0,0,0.06)" }}>
                <div style={{ width: 14, height: 14, borderRadius: 14, background: j === 2 ? "#FF8A3D" : C.green }} />
                <div style={{ fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 24, color: "#0b1a12" }}>Order {o}</div>
              </div>
            );
          })}
        </Phone>
      </Pop>
      <Headline t={t} at={me + 0.3} out={CITY_AT + 0.2} kicker="MERCHANTS" text="Manage *orders* and check *sales*." x={1260} y={360} size={58} width={580} />
      {/* city overlay text */}
      <Pop t={t} at={CITY_AT + 0.6} style={{ position: "absolute", right: 90, top: 110 }}>
        <Chip style={{ fontSize: 26 }}>
          <Dot color="#FF8A3D" /> Demand forecast · <span style={{ color: C.warm }}>busy areas</span>
        </Chip>
      </Pop>
      <Headline t={t} at={CITY_AT + 0.3} out={bz} kicker="SCM · FORECAST" text="Grab *forecasts* demand." x={700} y={700} size={64} width={1100} />
      <Headline t={t} at={bz + 0.2} kicker="SCM · DRIVERS" text="Drivers go to *busy* *areas*." x={700} y={700} size={64} width={1100} />
      <Pop t={t} at={W("busy", 11)} style={{ position: "absolute", left: 704, top: 860 - 60 }}>
        <Chip style={{ fontSize: 26, background: C.green, color: "#fff", border: "none" }}>Plan where to grow next →</Chip>
      </Pop>
    </div>
  );
};

const CityLayer: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const bz = S("busy").start;
  return (
    <AbsoluteFill style={{ opacity: k }}>
      <IsoCity width={1920} height={1080} t={t} route={CITY_ROUTE} routeK={ramp(t, bz + 0.6, bz + 1.8)} carK={ramp(t, bz + 1.2, SCM.close + 0.3, (x) => x)} zoom={lerp(1.15, 0.98, ramp(t, CITY_AT, CITY_AT + 4))} focus={[620, 620]} heat={ramp(t, CITY_AT + 0.5, CITY_AT + 1.5)} dropLabel="Busy area" pickupLabel="Driver" />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 70% at 60% 45%, transparent 40%, rgba(0,0,0,0.8) 100%), linear-gradient(0deg, rgba(0,0,0,0.75), transparent 40%)" }} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ board C: how they work together */

const GC = (i: number): Rect => ({ x: 650 + i * 412, y: 200, w: 385, h: 635 });
const SPECS_C: CardSpec[] = [
  { ...CARDS_C[0], rect: GC(0), big: "1", kicker: "STEP 1", title: "Integrated data", sub: "One order feeds CRM, SCM, ERP and HRM", icon: I.link(44) },
  { ...CARDS_C[1], rect: GC(1), big: "2", kicker: "STEP 2", title: "Information", sub: "Data combined into strategic decisions", icon: I.target(44) },
  { ...CARDS_C[2], rect: GC(2), big: "3", kicker: "STEP 3", title: "Competitive advantage", sub: "Lower costs, better service, faster response", icon: I.trophy(44) },
];

const BoardC: React.FC<{ t: number }> = ({ t }) => {
  const vis = win(t, C_IN, C_OUT + 0.3, 0.45, 0.5);
  if (vis <= 0) return null;
  const anyOpen = Math.max(...CARDS_C.map((c) => openK(t, c)));
  return (
    <AbsoluteFill style={{ opacity: vis, transform: `translateX(${(1 - ramp(t, C_IN - 0.1, C_IN + 0.5, easeInOut)) * 80}px)` }}>
      <BoardHeader
        t={t}
        at={C_IN}
        kicker="A SIMPLE EXAMPLE"
        dim={anyOpen}
        title={
          <span style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 46, color: "#fff" }}>
            How the systems <span style={{ color: C.greenHi }}>work together</span>
          </span>
        }
      />
      {SPECS_C.map((c, i) => (
        <BoardCard key={c.id} t={t} c={c} idx={i} boardIn={C_IN} dim={Math.max(0, anyOpen - openK(t, c))} />
      ))}
      <Step1 t={t} />
      <Step2 t={t} />
      <Step3 t={t} />
    </AbsoluteFill>
  );
};

const SYS_BOX: React.FC<{ acr: string; l: string; k: number; x: number; y: number; w?: number }> = ({ acr, l, k, x, y, w = 400 }) => (
  <div style={{ ...panel({ left: x, top: y, width: w, height: 112, padding: "0 22px", boxSizing: "border-box", display: "flex", alignItems: "center", gap: 18 }), opacity: 0.35 + 0.65 * k, borderColor: k > 0.5 ? C.greenHi : "rgba(59,224,138,0.25)", boxShadow: `0 0 ${50 * k}px rgba(0,177,79,${0.45 * k}), 0 24px 60px rgba(0,0,0,0.5)` }}>
    <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 36, color: k > 0.5 ? "#04120a" : "#fff", background: k > 0.5 ? C.greenHi : "rgba(143,166,154,0.15)", padding: "6px 12px", borderRadius: 12, minWidth: 84, textAlign: "center" }}>{acr}</div>
    <div style={{ fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 25, color: "#fff", lineHeight: 1.15 }}>{l}</div>
  </div>
);

const Step1: React.FC<{ t: number }> = ({ t }) => {
  const c = CARDS_C[0];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const fl = S("flow").start;
  const sys = [
    { acr: "CRM", l: "Customer data", at: W("flow", 10) },
    { acr: "SCM", l: "Order & delivery data", at: W("flow", 16) },
    { acr: "ERP", l: "Payment data", at: W("flow", 22) },
    { acr: "HRM", l: "Workforce data", at: W("hrmdata", 0) },
  ];
  const placed = ramp(t, fl + 0.6, fl + 1.0);
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      <Headline t={t} at={c.open + 0.4} kicker="STEP 1" text="*Integrated* data" x={700} y={126} size={64} width={1100} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <FlowDefs />
        {sys.map((s, i) => (
          <Flow key={s.acr} x1={1080} y1={560} x2={1410} y2={316 + i * 140} k={ramp(t, s.at - 0.3, s.at + 0.2)} t={t} bend={0.08 * (i - 1.5)} seed={i} />
        ))}
      </svg>
      <Pop t={t} at={c.open + 0.5} style={{ position: "absolute", left: 0, top: 0 }}>
        <Phone x={900} y={570} scale={0.62}>
          <div style={{ position: "absolute", inset: 0, background: "#f4f7f6" }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 160, background: C.green }} />
          <div style={{ position: "absolute", left: 30, top: 74, fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 40, color: "#fff" }}>GrabFood</div>
          {[
            ["Nasi lemak ayam", "RM 12.90"],
            ["Teh tarik ais", "RM 4.50"],
            ["Delivery fee", "RM 3.00"],
          ].map(([a, b], j) => (
            <div key={a} style={{ position: "absolute", left: 26, right: 26, top: 200 + j * 96, height: 78, borderRadius: 18, background: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px", boxShadow: "0 4px 14px rgba(0,0,0,0.06)" }}>
              <div style={{ fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 25, color: "#0b1a12" }}>{a}</div>
              <div style={{ fontFamily: FONT_HEAD, fontWeight: 600, fontSize: 23, color: "#43544b" }}>{b}</div>
            </div>
          ))}
          <div style={{ position: "absolute", left: 26, right: 26, bottom: 40, height: 96, borderRadius: 50, background: placed > 0.5 ? "#0b1a12" : C.green, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 32, color: "#fff", boxShadow: `0 0 0 ${placed * 20}px rgba(0,177,79,${0.4 * (1 - placed)})` }}>
            {placed > 0.5 ? "✓ Order placed" : "Place order"}
          </div>
        </Phone>
      </Pop>
      {sys.map((s, i) => (
        <Pop key={s.acr} t={t} at={c.open + 0.6 + i * 0.1} style={{ position: "absolute", left: 0, top: 0 }}>
          <SYS_BOX acr={s.acr} l={s.l} k={ramp(t, s.at, s.at + 0.35)} x={1410} y={260 + i * 140} />
        </Pop>
      ))}
    </div>
  );
};

const Step2: React.FC<{ t: number }> = ({ t }) => {
  const c = CARDS_C[1];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const cb = S("combine").start;
  const hubK = ramp(t, W("combine", 3) - 0.2, W("combine", 3) + 0.4);
  const ins = [
    { l: "Demand", at: W("combine", 8) },
    { l: "Cost", at: W("combine", 9) },
    { l: "Staff needs", at: W("combine", 11) },
  ];
  const decAt = W("combine", 16);
  const decs = [
    { l: "Where to expand", i: I.pin(46), at: W("forex", 2) },
    { l: "Where to invest", i: I.coins(46), at: W("forex", 5) },
    { l: "How to plan marketing", i: I.megaphone(46), at: W("forex", 9) },
  ];
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      <Headline t={t} at={c.open + 0.4} kicker="STEP 2" text="*Information*" x={700} y={126} size={64} width={1100} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <FlowDefs />
        {["CRM", "SCM", "ERP", "HRM"].map((a, i) => (
          <Flow key={a} x1={850} y1={285 + i * 78} x2={930} y2={400} k={hubK} t={t} packets bend={0} seed={i} width={2} />
        ))}
        {ins.map((q, i) => (
          <Flow key={q.l} x1={1170} y1={400} x2={1250} y2={295 + i * 105} k={ramp(t, q.at - 0.2, q.at + 0.2)} t={t} packets={false} width={2} />
        ))}
        <Flow x1={1500} y1={400} x2={1570} y2={400} k={ramp(t, decAt - 0.3, decAt + 0.1)} t={t} width={3} />
      </svg>
      {["CRM", "SCM", "ERP", "HRM"].map((a, i) => (
        <Pop key={a} t={t} at={cb - 0.2 + i * 0.08} style={{ position: "absolute", left: 700, top: 258 + i * 78 }}>
          <Chip style={{ fontSize: 22, padding: "8px 16px", minWidth: 110, justifyContent: "center" }}>{a}</Chip>
        </Pop>
      ))}
      <div style={{ ...panel({ left: 930, top: 340, width: 240, height: 120, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }), opacity: hubK, background: `rgba(0,${60 + hubK * 117},${30 + hubK * 49},0.92)`, boxShadow: `0 0 ${60 * hubK}px rgba(0,177,79,0.6)` }}>
        <div style={{ fontFamily: FONT_MONO, fontSize: 15, letterSpacing: 3, color: "#dfffee" }}>COMBINED</div>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 30, color: "#fff" }}>Information</div>
      </div>
      {ins.map((q, i) => (
        <Pop key={q.l} t={t} at={q.at - 0.1} style={{ ...panel({ left: 1250, top: 262 + i * 105, width: 250, height: 70, display: "flex", alignItems: "center", padding: "0 20px", boxSizing: "border-box", gap: 12 }) }}>
          <Dot />
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 28, color: "#fff" }}>{q.l}</div>
        </Pop>
      ))}
      <Pop t={t} at={decAt - 0.1} style={{ ...panel({ left: 1570, top: 330, width: 260, height: 140, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 22px", boxSizing: "border-box", background: C.warm, border: "none" }) }}>
        <div style={{ fontFamily: FONT_MONO, fontSize: 15, letterSpacing: 3, color: "#3b2606" }}>MANAGERS MAKE</div>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 32, color: "#1d1204", lineHeight: 1.05 }}>Strategic decisions</div>
      </Pop>
      {decs.map((d, i) => (
        <Pop key={d.l} t={t} at={d.at - 0.1} style={{ ...panel({ left: 700 + i * 380, top: 620, width: 355, height: 200, padding: "24px 24px", boxSizing: "border-box" }) }}>
          {d.i}
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 32, color: "#fff", marginTop: 18, lineHeight: 1.1 }}>{d.l}</div>
        </Pop>
      ))}
    </div>
  );
};

const Step3: React.FC<{ t: number }> = ({ t }) => {
  const c = CARDS_C[2];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const bt = S("better").start;
  const a1 = W("better", 3), a2 = W("better", 5), a3 = W("better", 11);
  const g1 = ramp(t, a1, a1 + 1.4), g2 = ramp(t, a2, a2 + 1.4), g3 = ramp(t, a3, a3 + 1.2);
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      <Headline t={t} at={c.open + 0.4} kicker="STEP 3" text="*Competitive* advantage" x={700} y={126} size={64} width={1100} />
      <Headline t={t} at={bt + 0.1} text="Better decisions can…" x={704} y={240} size={36} width={1100} />
      <Pop t={t} at={a1 - 0.15} style={{ ...panel({ left: 700, top: 330, width: 355, height: 430, padding: "28px 28px", boxSizing: "border-box" }) }}>
        {I.arrowDown(56)}
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 40, color: "#fff", marginTop: 18 }}>Lower costs</div>
        <svg width={300} height={170} style={{ marginTop: 24 }}>
          {Array.from({ length: 6 }).map((_, j) => {
            const h = lerp(140, 140 - j * 20, g1);
            return <rect key={j} x={j * 50} y={170 - h} width={36} height={h} rx={6} fill={j === 5 ? C.greenHi : "rgba(143,166,154,0.35)"} />;
          })}
        </svg>
      </Pop>
      <Pop t={t} at={a2 - 0.15} style={{ ...panel({ left: 1080, top: 330, width: 355, height: 430, padding: "28px 28px", boxSizing: "border-box" }) }}>
        {I.star(56)}
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 40, color: "#fff", marginTop: 18 }}>Better service</div>
        <div style={{ display: "flex", gap: 8, marginTop: 50 }}>
          {Array.from({ length: 5 }).map((_, j) => {
            const on = ramp(g2, j * 0.15, j * 0.15 + 0.25);
            return (
              <svg key={j} width={52} height={52} viewBox="0 0 48 48" style={{ transform: `scale(${0.7 + 0.3 * on})` }}>
                <path d="M24 5 L29.5 17 L42.5 18.5 L32.8 27.3 L35.6 40.2 L24 33.6 L12.4 40.2 L15.2 27.3 L5.5 18.5 L18.5 17 Z" fill={on > 0.5 ? C.warm : "rgba(143,166,154,0.25)"} />
              </svg>
            );
          })}
        </div>
      </Pop>
      <Pop t={t} at={a3 - 0.15} style={{ ...panel({ left: 1460, top: 330, width: 355, height: 430, padding: "28px 28px", boxSizing: "border-box" }) }}>
        {I.bolt(56)}
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 40, color: "#fff", marginTop: 18, lineHeight: 1.05 }}>Faster response</div>
        <svg width={170} height={170} viewBox="0 0 170 170" style={{ marginTop: 14 }}>
          <circle cx={85} cy={85} r={70} fill="none" stroke="rgba(143,166,154,0.25)" strokeWidth={10} />
          <circle cx={85} cy={85} r={70} fill="none" stroke={C.greenHi} strokeWidth={10} strokeDasharray={440} strokeDashoffset={440 * (1 - g3)} transform="rotate(-90 85 85)" strokeLinecap="round" />
          <line x1={85} y1={85} x2={85 + 50 * Math.sin(g3 * Math.PI * 2)} y2={85 - 50 * Math.cos(g3 * Math.PI * 2)} stroke="#fff" strokeWidth={5} strokeLinecap="round" />
        </svg>
      </Pop>
    </div>
  );
};

/* ------------------------------------------------------------------ end card */

const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const a = END_AT + 0.2;
  const k = ramp(t, a, a + 0.6);
  if (k <= 0) return null;
  const chain = ["Integrated systems", "Strategic decisions", "Competitive advantage"];
  return (
    <div style={{ position: "absolute", inset: 0, opacity: k }}>
      <div style={{ position: "absolute", left: 700, top: 200, opacity: ramp(t, a, a + 0.6), transform: `scale(${0.9 + 0.1 * ramp(t, a, a + 0.6)})`, transformOrigin: "left center" }}>
        <GrabLogo height={96} />
      </div>
      <Headline t={t} at={a + 0.3} kicker="QUESTION 5 · SUMMARY" text="Integrated systems help Grab *compete*." x={700} y={340} size={70} width={1150} />
      <div style={{ position: "absolute", left: 700, top: 620, display: "flex", alignItems: "center", gap: 18 }}>
        {chain.map((l, i) => {
          const ck = ramp(t, a + 0.9 + i * 0.5, a + 1.3 + i * 0.5);
          return (
            <React.Fragment key={l}>
              {i > 0 && (
                <svg width={44} height={24} style={{ opacity: ck }}>
                  <path d="M2 12 H36 M28 4 L38 12 L28 20" stroke={C.greenHi} strokeWidth={3.5} fill="none" strokeLinecap="round" />
                </svg>
              )}
              <div style={{ opacity: ck, transform: `translateY(${(1 - ck) * 16}px)`, padding: "16px 22px", borderRadius: 18, fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 28, color: i === 2 ? "#fff" : "#fff", background: i === 2 ? C.green : "rgba(10,30,20,0.9)", border: i === 2 ? "none" : "1.5px solid rgba(59,224,138,0.45)", boxShadow: i === 2 ? "0 0 40px rgba(0,177,79,0.5)" : "none" }}>
                {l}
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
