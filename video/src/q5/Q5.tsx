import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import data from "../data/q5.json";
import { Background, Grain } from "../components/Background";
import { Caption, Sentence } from "../components/Caption";
import { Box, Presenter } from "../components/Presenter";
import { IsoCity, Route } from "../components/IsoCity";
import { SeaMap } from "../components/SeaMap";
import { Dot, GrabLogo, Headline, Phone } from "../components/UI";
import { C, FONT_HEAD, FONT_MONO, FPS, easeInOut, lerp, ramp, rnd, spr, win } from "../theme";

const T0 = 3.6; // cold open length (s)
const TAIL = 3.35; // chapter transition after the footage ends (title is held ~3.9 s after TR_AT)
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

const presenterBox = (t: number): Box => mixBox(CENTER, LEFT, ramp(t, S("about").start - 0.1, S("about").start + 0.8, easeInOut));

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
const TR_AT = (S("compete").speechEnd ?? data.duration) + 0.8; // chapter transition to the Conclusion

type CardT = { id: string; open: number; close: number };
const CARDS_A: CardT[] = [
  { id: "erp", open: S("erp").start + 0.25, close: S("hrm").start - 0.35 },
  { id: "hrm", open: S("hrm").start, close: S("crm").start - 0.35 },
  { id: "crm", open: S("crm").start, close: S("scm").start - 0.35 },
  { id: "scm", open: S("scm").start, close: S("example").start - 0.45 },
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
  [CITY_AT, "whoosh", 0.22],
  [END_AT, "whoosh", 0.25],
  [TR_AT - 0.1, "whoosh", 0.45],
];

/* ------------------------------------------------------------------ styles */

const GLASS_BG = "linear-gradient(150deg, rgba(165,255,208,0.22) 0%, rgba(70,190,125,0.12) 48%, rgba(22,92,58,0.24) 100%)";
const glass = (extra: React.CSSProperties = {}): React.CSSProperties => ({
  position: "absolute",
  borderRadius: 28,
  background: GLASS_BG,
  backdropFilter: "blur(26px) saturate(150%)",
  WebkitBackdropFilter: "blur(26px) saturate(150%)",
  border: "1.5px solid rgba(195,255,222,0.45)",
  boxShadow: "inset 0 1.5px 0 rgba(255,255,255,0.38), inset 0 -30px 60px rgba(0,30,15,0.18), 0 30px 80px rgba(0,0,0,0.45), 0 0 60px rgba(0,177,79,0.22)",
  ...extra,
});
const white = (extra: React.CSSProperties = {}): React.CSSProperties => ({
  position: "absolute",
  borderRadius: 20,
  background: "#F5FAF7",
  boxShadow: "0 26px 60px rgba(0,0,0,0.38), 0 0 0 1px rgba(255,255,255,0.7)",
  overflow: "hidden",
  ...extra,
});
const INK = "#0B1A12";
const INK2 = "#4A5D53";
const GDARK = "#00A24A";

const Pill: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div
    style={{
      display: "inline-block",
      fontFamily: FONT_HEAD,
      fontWeight: 800,
      fontSize: 17,
      letterSpacing: 1.4,
      textTransform: "uppercase",
      color: "#03301a",
      background: "linear-gradient(180deg, #74EFAE, #3BD486)",
      padding: "6px 16px",
      borderRadius: 30,
      boxShadow: "0 0 22px rgba(59,224,138,0.45)",
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {children}
  </div>
);

const WTitle: React.FC<{ children: React.ReactNode; sub?: string }> = ({ children, sub }) => (
  <div style={{ padding: "20px 24px 0" }}>
    <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 24, color: INK }}>{children}</div>
    {sub && <div style={{ fontFamily: FONT_HEAD, fontWeight: 500, fontSize: 17, color: INK2, marginTop: 2 }}>{sub}</div>}
  </div>
);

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
  const sceneOut = ramp(t, TR_AT, TR_AT + 0.7, easeInOut);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - sceneOut, transform: `scale(${1 - sceneOut * 0.06})` }}>
        <Background glowX={t < S("about").start ? 0.5 : 0.66} />
        <Bokeh t={t} k={ramp(t, -0.5, 1)} />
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
      </div>
      <ChapterNext t={t} />

      <Audio
        src={staticFile("audio/pad.wav")}
        loop
        volume={(f) =>
          interpolate(
            f / FPS,
            [0, 1, T0 - 0.3, T0 + 0.5, T0 + TR_AT - 0.2, T0 + TR_AT + 0.6, T0 + data.duration + TAIL - 0.6, T0 + data.duration + TAIL],
            [0, 0.5, 0.5, 0.11, 0.11, 0.42, 0.3, 0],
            { extrapolateRight: "clamp" },
          )
        }
      />
      <Sequence from={Math.round(1.5 * FPS)} durationInFrames={50}>
        <Audio src={staticFile("audio/hit.wav")} volume={0.55} />
      </Sequence>
      <Sequence from={Math.round((T0 + TR_AT + 0.6) * FPS)} durationInFrames={50}>
        <Audio src={staticFile("audio/hit.wav")} volume={0.5} />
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

/** Soft green bokeh behind the glass, so the frosted panels have something to blur. */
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
          style={{
            position: "absolute",
            left: x - r,
            top: y - r,
            width: r * 2,
            height: r * 2,
            borderRadius: r * 2,
            background: `radial-gradient(circle, rgba(${i % 3 ? "40,200,120" : "120,255,190"},${a}) 0%, rgba(0,120,60,${a * 0.4}) 45%, transparent 70%)`,
          }}
        />
      );
    })}
  </AbsoluteFill>
);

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
    <AbsoluteFill style={{ opacity: 1 - out, transform: `scale(${1 + out * 0.3})`, background: "#000" }}>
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
      <div style={{ ...glass({ left: 90, top: 360, width: 560, padding: "28px 32px", boxSizing: "border-box", borderRadius: 24 }), opacity: nk, transform: `translateX(${(1 - nk) * -30}px)` }}>
        <Pill>Presented by</Pill>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 34, lineHeight: 1.12, color: "#fff", marginTop: 14 }}>
          Muhammad Amiinul Mubaarak
          <br />
          bin Abdul Ghani
        </div>
        <div style={{ display: "inline-block", marginTop: 16, fontFamily: FONT_MONO, fontWeight: 500, fontSize: 36, letterSpacing: 2, color: "#04120a", background: "#F5FAF7", padding: "4px 16px", borderRadius: 10 }}>ASK261210160</div>
      </div>
    </div>
  );
};

const NameBadge: React.FC<{ t: number }> = ({ t }) => {
  const dock = ramp(t, S("about").start + 0.4, S("about").start + 1.0);
  if (dock <= 0) return null;
  return (
    <div style={{ position: "absolute", left: LEFT.x, top: LEFT.y + LEFT.h + 16, width: LEFT.w, opacity: dock, transform: `translateY(${(1 - dock) * 20}px)` }}>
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
};

/* ------------------------------------------------------------------ icons */

const ic = (size: number, color: string, children: React.ReactNode) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);
type IconFn = (s?: number, c?: string) => React.ReactNode;
const I: Record<string, IconFn> = {
  coins: (s = 48, c = C.greenHi) => ic(s, c, <><ellipse cx={20} cy={14} rx={13} ry={5} /><path d="M7 14 V24 C7 27 13 29 20 29 C27 29 33 27 33 24 V14" /><path d="M15 31 V36 C15 39 21 41 28 41 C35 41 41 39 41 36 V26 C41 23 37 21 33 21" /></>),
  people: (s = 48, c = C.greenHi) => ic(s, c, <><circle cx={17} cy={16} r={6} /><path d="M6 38 C6 29 11 25 17 25 C23 25 28 29 28 38" /><circle cx={33} cy={18} r={5} /><path d="M30 26 C37 26 42 30 42 38" /></>),
  heart: (s = 48, c = C.greenHi) => ic(s, c, <path d="M24 40 C10 30 5 23 5 16 C5 10 10 6 15 6 C19 6 22 8 24 12 C26 8 29 6 33 6 C38 6 43 10 43 16 C43 23 38 30 24 40 Z" />),
  truck: (s = 48, c = C.greenHi) => ic(s, c, <><path d="M3 12 H29 V33 H3 Z M29 19 H38 L45 26 V33 H29" /><circle cx={12} cy={36} r={4} /><circle cx={37} cy={36} r={4} /></>),
  receipt: (s = 48, c = C.greenHi) => ic(s, c, <><path d="M10 4 H38 V44 L33 40 L28 44 L24 40 L19 44 L14 40 L10 44 Z" /><path d="M16 15 H32 M16 23 H32 M16 31 H26" /></>),
  store: (s = 48, c = C.greenHi) => ic(s, c, <><path d="M6 18 L10 7 H38 L42 18" /><path d="M6 18 C6 22 9 24 12 24 C15 24 18 22 18 18 C18 22 21 24 24 24 C27 24 30 22 30 18 C30 22 33 24 36 24 C39 24 42 22 42 18" /><path d="M9 24 V41 H39 V24" /><path d="M20 41 V31 H28 V41" /></>),
  bike: (s = 48, c = C.greenHi) => ic(s, c, <><circle cx={10} cy={33} r={7} /><circle cx={38} cy={33} r={7} /><path d="M10 33 L19 17 H30 L38 33 M19 17 L24 33 H30" /><path d="M27 10 H34" /></>),
  pin: (s = 48, c = C.greenHi) => ic(s, c, <><path d="M24 44 C14 32 9 25 9 18 A15 15 0 1 1 39 18 C39 25 34 32 24 44 Z" /><circle cx={24} cy={18} r={5} /></>),
  megaphone: (s = 48, c = C.greenHi) => ic(s, c, <><path d="M6 20 V29 H13 L33 39 V10 L13 20 Z" /><path d="M13 29 L16 41 H22 L19 30" /><path d="M39 18 C42 21 42 27 39 30" /></>),
  trophy: (s = 48, c = C.greenHi) => ic(s, c, <><path d="M14 6 H34 V18 C34 25 29 29 24 29 C19 29 14 25 14 18 Z" /><path d="M14 10 H6 C6 18 10 21 14 21 M34 10 H42 C42 18 38 21 34 21" /><path d="M24 29 V36 M16 42 H32 L30 36 H18 Z" /></>),
  arrowDown: (s = 48, c = C.greenHi) => ic(s, c, <><path d="M24 6 V40" /><path d="M12 28 L24 40 L36 28" /></>),
  star: (s = 48, c = C.greenHi) => ic(s, c, <path d="M24 5 L29.5 17 L42.5 18.5 L32.8 27.3 L35.6 40.2 L24 33.6 L12.4 40.2 L15.2 27.3 L5.5 18.5 L18.5 17 Z" />),
  bolt: (s = 48, c = C.greenHi) => ic(s, c, <path d="M27 4 L9 27 H23 L20 44 L39 19 H25 Z" />),
  link: (s = 48, c = C.greenHi) => ic(s, c, <><circle cx={10} cy={24} r={5} /><circle cx={38} cy={10} r={5} /><circle cx={38} cy={38} r={5} /><path d="M15 22 L33 12 M15 26 L33 36 M38 15 V33" /></>),
  target: (s = 48, c = C.greenHi) => ic(s, c, <><circle cx={24} cy={24} r={18} /><circle cx={24} cy={24} r={10} /><circle cx={24} cy={24} r={3} fill={c} /></>),
  trend: (s = 48, c = C.greenHi) => ic(s, c, <><path d="M5 36 L18 23 L26 31 L43 13" /><path d="M32 13 H43 V24" /></>),
};

/* ------------------------------------------------------------------ shared bits */

/** Absolutely-placed element that rises in at `at` and leaves at `out`. */
const Pop: React.FC<{ t: number; at: number; out?: number; style: React.CSSProperties; children?: React.ReactNode; dy?: number }> = ({ t, at, out = 1e9, style, children, dy = 26 }) => {
  const k = ramp(t, at, at + 0.45) * (1 - ramp(t, out - 0.3, out, easeInOut));
  if (k <= 0) return null;
  return <div style={{ ...style, opacity: k, transform: `translateY(${(1 - k) * dy}px) scale(${0.97 + 0.03 * k})` }}>{children}</div>;
};

/** A screenshot in a white frame. */
const Shot: React.FC<{ t: number; at: number; out?: number; src: string; r: Rect; pos?: string; fit?: "cover" | "contain"; drift?: number; caption?: string }> = ({ t, at, out, src, r, pos = "50% 0%", fit = "cover", drift = 0.04, caption }) => (
  <Pop t={t} at={at} out={out} style={white({ left: r.x, top: r.y, width: r.w, height: r.h, background: "#fff" })}>
    <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: fit, objectPosition: pos, transform: `scale(${1 + drift * ramp(t, at, at + 8, (x) => x)})`, transformOrigin: "50% 30%" }} />
    {caption && <div style={{ position: "absolute", left: 12, bottom: 10, fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 15, color: "#fff", background: "rgba(0,60,30,0.85)", padding: "4px 10px", borderRadius: 8 }}>{caption}</div>}
  </Pop>
);

const Check: React.FC<{ k: number }> = ({ k }) => (
  <div style={{ width: 34, height: 34, borderRadius: 34, background: C.green, display: "flex", alignItems: "center", justifyContent: "center", opacity: k, transform: `scale(${0.6 + 0.4 * k})`, boxShadow: "0 0 16px rgba(0,177,79,0.6)" }}>
    <svg width={18} height={14} viewBox="0 0 18 14">
      <path d="M2 7 L7 12 L16 2" stroke="#fff" strokeWidth={3} fill="none" strokeLinecap="round" />
    </svg>
  </div>
);

/** A line with packets travelling along it. */
const Flow: React.FC<{ x1: number; y1: number; x2: number; y2: number; k: number; t: number; packets?: boolean; bend?: number; seed?: number; width?: number; color?: string }> = ({ x1, y1, x2, y2, k, t, packets = true, bend = 0, seed = 0, width = 3, color = C.greenHi }) => {
  if (k <= 0) return null;
  const mx = (x1 + x2) / 2 - (y2 - y1) * bend;
  const my = (y1 + y2) / 2 + (x2 - x1) * bend;
  const d = `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`;
  const len = Math.hypot(x2 - x1, y2 - y1) * (1 + Math.abs(bend));
  const q = (p: number) => [(1 - p) * (1 - p) * x1 + 2 * (1 - p) * p * mx + p * p * x2, (1 - p) * (1 - p) * y1 + 2 * (1 - p) * p * my + p * p * y2];
  return (
    <g>
      <path d={d} stroke={C.green} strokeWidth={width * 3} fill="none" opacity={0.3 * k} filter="url(#q5blur)" strokeDasharray={len} strokeDashoffset={len * (1 - k)} />
      <path d={d} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" opacity={0.9} strokeDasharray={len} strokeDashoffset={len * (1 - k)} />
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

/** Header of an opened card: pill, a title that changes with the talk, and spoken keywords. */
const OpenHead: React.FC<{ t: number; c: CardT; pill: string; titles: [number, string][]; chips?: [string, number][]; chipsOut?: number }> = ({ t, c, pill, titles, chips = [], chipsOut = 1e9 }) => (
  <div>
    <Pop t={t} at={c.open + 0.3} style={{ position: "absolute", left: 684, top: 118 }} dy={-12}>
      <Pill>{pill}</Pill>
    </Pop>
    {titles.map(([at, text], i) => (
      <Headline key={i} t={t} at={at} out={titles[i + 1]?.[0] ?? 1e9} text={text} x={682} y={160} size={56} width={1160} />
    ))}
    <div style={{ position: "absolute", left: 686, top: 234, display: "flex", alignItems: "center", gap: 14, opacity: 1 - ramp(t, chipsOut - 0.3, chipsOut) }}>
      {chips.map(([l, at], i) => {
        const k = ramp(t, at - 0.1, at + 0.3);
        const hot = win(t, at - 0.1, at + 1.1, 0.15, 0.5);
        return (
          <React.Fragment key={l}>
            {i > 0 && <div style={{ width: 6, height: 6, borderRadius: 6, background: "rgba(220,255,235,0.6)", opacity: k }} />}
            <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 25, color: C.greenHi, opacity: k, textShadow: `0 0 ${24 * hot}px rgba(59,224,138,0.9)`, transform: `scale(${1 + 0.08 * hot})` }}>{l}</div>
          </React.Fragment>
        );
      })}
    </div>
  </div>
);

const Foot: React.FC<{ t: number; at: number; out?: number; children: React.ReactNode }> = ({ t, at, out, children }) => (
  <Pop t={t} at={at} out={out} dy={0} style={{ position: "absolute", left: 686, top: 846, fontFamily: FONT_HEAD, fontWeight: 500, fontSize: 15, color: "rgba(225,245,235,0.7)" }}>
    {children}
  </Pop>
);

/* ------------------------------------------------------------------ board cards (glass) */

type Row = [string, string?];
type CardSpec = CardT & { rect: Rect; net?: Rect; kicker: string; title: string; sub?: string; icon: React.ReactNode; enterAt?: number; rows?: Row[]; center?: boolean };

const NET_SUB: Record<string, string> = { erp: "MONEY", hrm: "PEOPLE", crm: "CUSTOMERS", scm: "ORDERS & DELIVERY" };

const BoardCard: React.FC<{ t: number; c: CardSpec; dim: number; idx: number; boardIn: number; net?: number }> = ({ t, c, dim, idx, boardIn, net = 0 }) => {
  const k = openK(t, c);
  const base = c.net ? mixRect(c.rect, c.net, net) : c.rect;
  const r = mixRect(base, OPEN, k);
  const visited = t > c.close + 0.5;
  const next = Math.max(win(t, c.open - 0.7, c.open + 0.1, 0.25, 0.2), c.enterAt !== undefined ? win(t, c.enterAt, c.enterAt + 0.9, 0.1, 0.5) : 0);
  const at = c.enterAt ?? boardIn + 0.15 + idx * 0.09;
  const enter = ramp(t, at, at + 0.5);
  const faceA = (1 - Math.min(1, k * 2.2)) * (1 - net);
  return (
    <div
      style={{
        ...glass({
          left: r.x,
          top: r.y + (1 - enter) * 40,
          width: r.w,
          height: r.h,
          borderRadius: lerp(26, 30, k),
          overflow: "hidden",
          zIndex: k > 0 ? 5 : 2,
          border: `1.5px solid rgba(${next > 0.1 ? "120,255,180" : "195,255,222"},${0.45 + next * 0.5})`,
          boxShadow: `inset 0 1.5px 0 rgba(255,255,255,0.38), 0 30px 80px rgba(0,0,0,0.45), 0 0 ${60 + 50 * next}px rgba(0,177,79,${0.22 + 0.4 * next})`,
        }),
        opacity: enter * Math.max(0, 1 - dim * 0.92),
      }}
    >
      {c.center ? (
        <div style={{ position: "absolute", inset: "22px 20px", opacity: faceA, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Pill>{c.kicker}</Pill>
          <div style={{ marginTop: 22, opacity: 0.9 }}>{c.icon}</div>
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 36, color: "#fff", marginTop: 12, lineHeight: 1.08, textAlign: "center" }}>{c.title}</div>
          <div style={{ marginTop: 22, width: "100%", display: "flex", flexDirection: "column", gap: 10 }}>
            {(c.rows ?? []).map(([a, b], i) => {
              const on = visited ? 1 : 0.5;
              return (
                <div
                  key={a}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: b ? "space-between" : "center",
                    padding: "12px 16px",
                    borderRadius: 14,
                    background: `rgba(0,40,22,${0.35 + 0.1 * on})`,
                    border: "1px solid rgba(195,255,222,0.18)",
                    opacity: on,
                    transform: `translateY(${(1 - ramp(t, at + 0.3 + i * 0.08, at + 0.7 + i * 0.08)) * 14}px)`,
                  }}
                >
                  <div style={{ fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 21, color: "#fff" }}>{a}</div>
                  {b && <Pill style={{ fontSize: 14, padding: "3px 10px" }}>{b}</Pill>}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div style={{ position: "absolute", left: 28, right: 28, top: 24, bottom: 24, opacity: faceA, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Pill>{c.kicker}</Pill>
            <div style={{ width: 66, height: 66, borderRadius: 66, background: "rgba(255,255,255,0.12)", border: "1px solid rgba(195,255,222,0.4)", display: "flex", alignItems: "center", justifyContent: "center" }}>{c.icon}</div>
          </div>
          <div>
            <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 60, color: "#fff", lineHeight: 1 }}>{c.title}</div>
            {c.sub && <div style={{ fontFamily: FONT_HEAD, fontWeight: 600, fontSize: 22, color: "rgba(225,250,236,0.85)", marginTop: 10 }}>{c.sub}</div>}
          </div>
        </div>
      )}
      {net > 0 && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: net * (1 - k) }}>
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 50, color: "#fff", lineHeight: 1 }}>{c.id.toUpperCase()}</div>
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 14, letterSpacing: 2, color: C.greenHi, marginTop: 8 }}>{NET_SUB[c.id]}</div>
        </div>
      )}
      {visited && (
        <div style={{ position: "absolute", right: 16, bottom: 16, opacity: 1 - k }}>
          <Check k={1} />
        </div>
      )}
    </div>
  );
};

const BoardHeader: React.FC<{ t: number; at: number; kicker: string; title: React.ReactNode; dim: number }> = ({ t, at, kicker, title, dim }) => {
  const k = ramp(t, at, at + 0.5);
  return (
    <div style={{ position: "absolute", left: 650, top: 92, opacity: k * (1 - dim), transform: `translateY(${(1 - k) * -16}px)` }}>
      <Pill>{kicker}</Pill>
      <div style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 8 }}>{title}</div>
    </div>
  );
};

/* ------------------------------------------------------------------ board A: the four systems */

const GA = (i: number): Rect => ({ x: 650 + (i % 2) * 618, y: 205 + Math.floor(i / 2) * 330, w: 591, h: 305 });
const HUB = { x: 1255, y: 510 };
const NW = 250,
  NH = 130;
const netRect = (cx: number, cy: number): Rect => ({ x: cx - NW / 2, y: cy - NH / 2, w: NW, h: NH });
const NET_POS = [
  [HUB.x, 235],
  [1640, HUB.y],
  [HUB.x, 785],
  [870, HUB.y],
];

const SPECS_A: CardSpec[] = [
  { ...CARDS_A[0], rect: GA(0), net: netRect(NET_POS[0][0], NET_POS[0][1]), kicker: "01 · ERP", title: "ERP", sub: "Enterprise Resource Planning", icon: I.coins(40, "#fff"), enterAt: ACR_AT[0] },
  { ...CARDS_A[1], rect: GA(1), net: netRect(NET_POS[1][0], NET_POS[1][1]), kicker: "02 · HRM", title: "HRM", sub: "Human Resource Management", icon: I.people(40, "#fff"), enterAt: ACR_AT[1] },
  { ...CARDS_A[2], rect: GA(2), net: netRect(NET_POS[2][0], NET_POS[2][1]), kicker: "03 · CRM", title: "CRM", sub: "Customer Relationship Management", icon: I.heart(40, "#fff"), enterAt: ACR_AT[2] },
  { ...CARDS_A[3], rect: GA(3), net: netRect(NET_POS[3][0], NET_POS[3][1]), kicker: "04 · SCM", title: "SCM", sub: "Supply Chain Management", icon: I.truck(40, "#fff"), enterAt: ACR_AT[3] },
];

const BoardA: React.FC<{ t: number }> = ({ t }) => {
  const vis = win(t, A_IN, A_OUT + 0.1, 0.4, 0.45);
  if (vis <= 0) return null;
  const nk = netK(t);
  const dk = dashK(t);
  const anyOpen = Math.max(dk, ...CARDS_A.map((c) => openK(t, c)));
  const hubK = ramp(t, NET_IN + 0.3, NET_IN + 0.9) * nk;
  const linkK = ramp(t, NET_IN + 0.5, NET_IN + 1.4);
  const share = ramp(t, S("share").start, S("share").start + 0.5);
  return (
    <AbsoluteFill style={{ opacity: vis, transform: `translateX(${-ramp(t, A_OUT - 0.4, A_OUT + 0.1, easeInOut) * 80}px)` }}>
      <BoardHeader
        t={t}
        at={A_IN}
        kicker="Question 5 · Integrated systems"
        dim={Math.max(anyOpen, nk)}
        title={
          <span style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 46, color: "#fff" }}>
            <span style={{ color: C.greenHi }}>Four</span> systems, one Grab
          </span>
        }
      />
      {nk > 0 && (
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, zIndex: 1, opacity: nk * (1 - dk * 0.95) }}>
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
        <div
          style={{
            ...glass({
              left: HUB.x - 105,
              top: HUB.y - 105,
              width: 210,
              height: 210,
              borderRadius: 210,
              zIndex: 3,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              background: "radial-gradient(circle, rgba(0,177,79,0.6), rgba(10,60,35,0.5) 70%)",
              boxShadow: `inset 0 1.5px 0 rgba(255,255,255,0.4), 0 0 ${50 + 30 * Math.sin(t * 3)}px rgba(0,177,79,0.6)`,
            }),
            opacity: hubK * (1 - dk * 0.95),
            transform: `scale(${0.7 + 0.3 * hubK})`,
          }}
        >
          <GrabLogo height={52} glow={0.5} />
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 14, letterSpacing: 3, color: "#dfffee", marginTop: 10 }}>CONNECTED</div>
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
      <Pop t={t} at={NET_IN + 0.1} style={{ position: "absolute", left: 1440, top: 110 }}>
        <Pill>Integrated =</Pill>
      </Pop>
      <Headline t={t} at={NET_IN + 0.2} out={sh} text="Systems are *connected*." x={1440} y={152} size={40} width={420} />
      <Headline t={t} at={sh + 0.1} text="They *share* information." x={1440} y={152} size={40} width={420} />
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
    { l: "Finance", s: "ERP" },
    { l: "People", s: "HRM" },
    { l: "Customers", s: "CRM" },
    { l: "Supply", s: "SCM" },
  ];
  const cw = 1150,
    ch = 345;
  const L = 40,
    R = cw - 40,
    T = 70,
    B = ch - 40;
  const today = 640;
  const pastK = ramp(t, wh + 0.8, wh + 2.2, (x) => x);
  const futK = ramp(t, lt + 0.3, lt + 1.6, (x) => x);
  const pts: [number, number][] = Array.from({ length: 12 }).map((_, i) => [lerp(L + 10, today, i / 11), lerp(B - 30, T + 110, i / 11) + (rnd(i + 3) - 0.5) * 50]);
  const fut: [number, number][] = [pts[11], [800, T + 80], [950, T + 50], [R - 10, T + 15]];
  const pathOf = (p: [number, number][]) => "M" + p.map((q) => q.join(" ")).join(" L");
  const lenOf = (p: [number, number][]) => p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
  const L1 = lenOf(pts);
  const partial = (p: [number, number][], kk: number): [number, number][] => {
    let d = lenOf(p) * kk;
    const out: [number, number][] = [p[0]];
    for (let i = 1; i < p.length; i++) {
      const seg = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      if (d >= seg) {
        out.push(p[i]);
        d -= seg;
      } else {
        out.push([lerp(p[i - 1][0], p[i][0], d / seg), lerp(p[i - 1][1], p[i][1], d / seg)]);
        break;
      }
    }
    return out;
  };
  const stK = ramp(t, st + 0.2, st + 0.7);
  const fake: CardT = { id: "dash", open: DASH_IN, close: DASH_OUT };
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 6 }}>
      <div style={glass({ left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: lerp(210, 30, ramp(k, 0, 0.7)) })} />
      {inner > 0 && (
        <div style={{ position: "absolute", inset: 0, opacity: inner }}>
          <OpenHead
            t={t}
            c={fake}
            pill="Manager view · whole business"
            titles={[
              [wh + 0.2, "See the *whole* business"],
              [lt + 0.1, "Better *long-term* decisions"],
              [st + 0.1, "= A *strategic* decision"],
            ]}
          />
          {kpis.map((q, i) => (
            <Pop key={q.l} t={t} at={wh + 0.4 + i * 0.12} style={white({ left: 682 + i * 290, top: 300, width: 270, height: 150 })}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 18px 0" }}>
                <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 24, color: INK }}>{q.l}</div>
                <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 14, color: "#fff", background: GDARK, padding: "3px 9px", borderRadius: 20 }}>{q.s}</div>
              </div>
              <svg width={240} height={70} style={{ margin: "14px 18px 0" }}>
                <polyline
                  points={Array.from({ length: 9 })
                    .map((_, j) => `${j * 29},${60 - j * 4 - rnd(i * 9 + j) * 26}`)
                    .join(" ")}
                  fill="none"
                  stroke={GDARK}
                  strokeWidth={3.5}
                  strokeLinecap="round"
                  strokeDasharray={400}
                  strokeDashoffset={400 * (1 - ramp(t, wh + 0.6 + i * 0.12, wh + 1.6 + i * 0.12))}
                />
              </svg>
            </Pop>
          ))}
          <Pop t={t} at={wh + 0.7} style={white({ left: 682, top: 475, width: cw, height: ch })}>
            <WTitle sub="Combined data from ERP, HRM, CRM and SCM">Business performance over time</WTitle>
            <svg width={cw} height={ch} style={{ position: "absolute", left: 0, top: 0 }}>
              {[0, 1, 2, 3].map((i) => (
                <line key={i} x1={L} x2={R} y1={lerp(T + 20, B, i / 3)} y2={lerp(T + 20, B, i / 3)} stroke="rgba(11,26,18,0.08)" strokeWidth={1.5} />
              ))}
              <path d={pathOf(pts)} stroke={GDARK} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={L1} strokeDashoffset={L1 * (1 - pastK)} />
              <line x1={today} x2={today} y1={T + 10} y2={B} stroke="rgba(11,26,18,0.35)" strokeWidth={2} strokeDasharray="6 8" opacity={pastK} />
              <text x={today + 10} y={B - 8} fill={INK2} fontFamily="Plus Jakarta Sans" fontWeight={700} fontSize={16} opacity={pastK}>
                TODAY
              </text>
              {futK > 0 && <path d={pathOf(partial(fut, futK))} stroke="#F08A24" strokeWidth={5} fill="none" strokeDasharray="14 10" strokeLinecap="round" />}
              <text x={R - 10} y={T + 52} textAnchor="end" fill="#F08A24" fontFamily="Plus Jakarta Sans" fontWeight={800} fontSize={18} opacity={ramp(t, lt + 1.2, lt + 1.6)}>
                LONG-TERM →
              </text>
              <circle cx={R - 10} cy={T + 15} r={9 + stK * 6} fill="#F08A24" opacity={stK} />
              <circle cx={R - 10} cy={T + 15} r={22 + 18 * ((t * 1.3) % 1)} fill="none" stroke="#F08A24" strokeWidth={2.5} opacity={stK * (1 - ((t * 1.3) % 1))} />
            </svg>
          </Pop>
          <Pop t={t} at={st + 0.5} style={{ position: "absolute", left: 1500, top: 620, zIndex: 3 }}>
            <Pill style={{ fontSize: 22, padding: "10px 20px", background: "linear-gradient(180deg,#FFD08A,#F5A54A)", color: "#3a2104", boxShadow: "0 0 30px rgba(245,165,74,0.6)" }}>Strategic decision</Pill>
          </Pop>
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ opened system cards */

const REV = [
  [2021, 675],
  [2022, 1433],
  [2023, 2359],
  [2024, 2797],
  [2025, 3369],
];
const SEG = [
  { l: "Deliveries", v: 1800, txt: "$1,800M" },
  { l: "Mobility", v: 1219, txt: "$1,219M" },
  { l: "Financial services", v: 347, txt: "$347M" },
];

const ErpContent: React.FC<{ t: number }> = ({ t }) => {
  const c = CARDS_A[0];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const mo = S("money").start;
  const pf = S("perf").start;
  const iv = W("invest", 5);
  const cw = 620,
    ch = 540;
  const y = (v: number) => ch - 60 - (v / 4000) * (ch - 170);
  const invK = ramp(t, W("invest", 8) - 0.3, W("invest", 8) + 0.3);
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      <OpenHead
        t={t}
        c={c}
        pill="ERP · Enterprise Resource Planning"
        titles={[
          [c.open + 0.4, "*ERP*"],
          [S("erpdef").start, "*Enterprise* *Resource* *Planning*"],
          [mo, "Manages *money*"],
          [pf, "How each part *performs*"],
          [iv, "Decide where to *invest*"],
        ]}
        chips={[
          ["Revenue", W("money", 7)],
          ["Expenses", W("money", 8)],
          ["Costs", W("money", 10)],
        ]}
      />
      <Pop t={t} at={mo + 0.2} style={white({ left: 682, top: 290, width: cw, height: ch })}>
        <WTitle>Grab revenue (US$ million)</WTitle>
        <svg width={cw} height={ch} style={{ position: "absolute", left: 0, top: 0 }}>
          {[0, 1000, 2000, 3000, 4000].map((v) => (
            <g key={v}>
              <line x1={70} x2={cw - 30} y1={y(v)} y2={y(v)} stroke="rgba(11,26,18,0.08)" strokeWidth={1.5} />
              <text x={56} y={y(v) + 5} textAnchor="end" fill="#8a9a92" fontFamily="Inter" fontSize={15}>
                {v === 0 ? "0" : `${v / 1000}k`}
              </text>
            </g>
          ))}
          {REV.map(([yr, v], i) => {
            const g = ramp(t, mo + 0.4 + i * 0.18, mo + 1.1 + i * 0.18, easeInOut);
            const x = 95 + i * 102;
            const top = y(v * g);
            return (
              <g key={yr}>
                <rect x={x} y={top} width={66} height={y(0) - top} rx={8} fill={i === 4 ? GDARK : `rgba(0,162,74,${0.35 + i * 0.12})`} />
                <text x={x + 33} y={top - 10} textAnchor="middle" fill={INK} fontFamily="Plus Jakarta Sans" fontWeight={800} fontSize={19} opacity={g}>
                  {Math.round(v * g).toLocaleString("en-US")}
                </text>
                <text x={x + 33} y={y(0) + 28} textAnchor="middle" fill={INK2} fontFamily="Inter" fontWeight={600} fontSize={16}>
                  {yr}
                </text>
              </g>
            );
          })}
        </svg>
      </Pop>
      <Pop t={t} at={pf + 0.1} style={white({ left: 1328, top: 290, width: 512, height: 330 })}>
        <WTitle>Revenue by segment, 2025</WTitle>
        {SEG.map((s, i) => {
          const g = ramp(t, pf + 0.4 + i * 0.2, pf + 1.2 + i * 0.2, easeInOut);
          const hot = i === 0 ? invK : 0;
          return (
            <div key={s.l} style={{ position: "absolute", left: 18, right: 18, top: 78 + i * 80, height: 70, borderRadius: 14, padding: "8px 10px", boxSizing: "border-box", background: hot ? `rgba(0,177,79,${0.12 * hot})` : "transparent" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 20, color: INK }}>
                <span>{s.l}</span>
                <span style={{ fontWeight: 800 }}>{s.txt}</span>
              </div>
              <div style={{ marginTop: 10, height: 14, borderRadius: 14, background: "rgba(11,26,18,0.08)" }}>
                <div style={{ width: `${(s.v / 1800) * 100 * g}%`, height: "100%", borderRadius: 14, background: `linear-gradient(90deg, ${GDARK}, #3BD486)`, boxShadow: hot ? "0 0 16px rgba(0,177,79,0.7)" : "none" }} />
              </div>
            </div>
          );
        })}
      </Pop>
      <Pop t={t} at={iv} style={glass({ left: 1328, top: 645, width: 512, height: 185, padding: "22px 24px", boxSizing: "border-box", borderRadius: 22 })}>
        <Pill>Manager decision</Pill>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 16 }}>
          {I.trend(46, "#fff")}
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 26, color: "#fff", lineHeight: 1.2 }}>Compare each business, then choose where to invest</div>
        </div>
      </Pop>
      <Foot t={t} at={mo + 0.6}>
        Source: Grab full-year results 2021–2025 (company filings). Charts redrawn.
      </Foot>
    </div>
  );
};

const HrmContent: React.FC<{ t: number }> = ({ t }) => {
  const c = CARDS_A[1];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const wd = S("workday").start;
  const ov = S("oneview").start;
  const wk = S("workers").start;
  const slotA: Rect = { x: 682, y: 290, w: 700, h: 540 };
  const mapR: Rect = slotA;
  const colR: Rect = { x: 1405, y: 290, w: 435, h: 540 };
  const mapK = ramp(t, ov - 0.1, ov + 0.6) * (1 - ramp(t, wk, wk + 0.5));
  const ppl = ramp(t, wk + 0.4, c.close - 0.3, (x) => x);
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      <OpenHead
        t={t}
        c={c}
        pill="HRM · Human Resource Management"
        titles={[
          [c.open + 0.4, "*HRM*"],
          [S("hrmdef").start, "*Human* *Resource* *Management*"],
          [wd + 0.1, "*Workday:* one view of employees"],
          [wk, "Plan how many *workers*"],
        ]}
        chips={[
          ["HR", W("workday", 4)],
          ["Recruiting", W("workday", 6)],
          ["Learning", W("workday", 7)],
          ["Time tracking", W("workday", 9)],
        ]}
      />
      <Shot t={t} at={wd + 0.3} out={ov + 0.3} src="img/workday_workforce.jpg" r={slotA} pos="0% 0%" />
      <Shot t={t} at={wk} src="img/workday_org.jpg" r={slotA} pos="0% 0%" />
      <Shot t={t} at={W("workday", 7)} out={wk + 0.3} src="img/workday_people.jpg" r={{ x: 1405, y: 290, w: 435, h: 300 }} pos="0% 0%" />
      {mapK > 0 && (
        <div style={{ ...white({ left: mapR.x, top: mapR.y, width: mapR.w, height: mapR.h, background: "#06120c" }), opacity: mapK, transform: `translateY(${(1 - mapK) * 20}px)` }}>
          <div style={{ position: "absolute", left: -mapR.x, top: -mapR.y, width: 1920, height: 1080 }}>
            <SeaMap t={t} zoom={0.5} center={[1235, 560]} screen={[mapR.x + mapR.w / 2, mapR.y + mapR.h / 2 + 30]} hqK={ramp(t, ov, ov + 0.4)} linesAt={ov + 0.2} highlight={ramp(t, ov + 0.2, ov + 1.6)} />
          </div>
          <div style={{ position: "absolute", left: 16, top: 16 }}>
            <Pill>One view · 8 countries</Pill>
          </div>
        </div>
      )}
      {ppl > 0 && (
        <div style={{ ...white({ left: colR.x, top: colR.y, width: colR.w, height: colR.h }), opacity: ramp(t, wk + 0.2, wk + 0.7) }}>
          <WTitle sub="Workers needed to grow">Headcount plan</WTitle>
          <div style={{ position: "absolute", left: 22, right: 22, top: 100, display: "flex", flexWrap: "wrap", gap: 10 }}>
            {Array.from({ length: 20 }).map((_, i) => {
              const on = ramp(ppl, i / 26, i / 26 + 0.08);
              const isNew = i >= 12;
              return (
                <div key={i} style={{ width: 70, height: 70, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0.2 + 0.8 * on, background: isNew && on > 0.5 ? "rgba(0,177,79,0.18)" : "rgba(11,26,18,0.05)", transform: `scale(${0.75 + 0.25 * on})` }}>
                  <svg width={34} height={34} viewBox="0 0 36 36">
                    <circle cx={18} cy={11} r={7} fill={isNew ? GDARK : "#8a9a92"} />
                    <path d="M4 34 C4 24 10 20 18 20 C26 20 32 24 32 34 Z" fill={isNew ? GDARK : "#8a9a92"} />
                  </svg>
                </div>
              );
            })}
          </div>
          <div style={{ position: "absolute", left: 22, bottom: 20, display: "flex", alignItems: "center", gap: 10, fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 22, color: GDARK, opacity: ramp(ppl, 0.5, 0.7) }}>
            {I.trend(32, GDARK)} +8 to grow
          </div>
        </div>
      )}
      <Foot t={t} at={wd + 0.5}>
        Example dashboards: Workday HCM product screenshots (not Grab data).
      </Foot>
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
  const likes = ["GrabFood", "Bubble tea", "Late-night orders", "GrabCar to campus"];
  const notif = ramp(t, W("promo", 5) - 0.2, W("promo", 5) + 0.3);
  const right = ramp(t, W("promo", 8), W("promo", 8) + 0.4);
  const slotL: Rect = { x: 682, y: 290, w: 800, h: 470 };
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      <OpenHead
        t={t}
        c={c}
        pill="CRM · Customer Relationship Management"
        titles={[
          [c.open + 0.4, "*CRM*"],
          [S("crmdef").start, "*Customer* *Relationship* *Management*"],
          [cdp, "Customer *data* *platform*"],
          [pr, "Right promo, *right* *user*"],
          [mk, "Plan better *marketing*"],
        ]}
        chips={[
          ["Understand likes", lk + 0.3],
          ["Right promotion", W("promo", 5)],
          ["Better marketing", mk + 0.3],
        ]}
      />
      <Pop t={t} at={cdp + 0.1} out={mk + 0.2} style={white({ left: slotL.x, top: slotL.y, width: slotL.w, height: slotL.h, background: "#fff" })}>
        <WTitle sub="How Grab personalises the app in real time">Grab customer data platform</WTitle>
        <Img src={staticFile("img/crm_cdp.jpg")} style={{ position: "absolute", left: 14, top: 84, width: slotL.w - 28, height: slotL.h - 98, objectFit: "contain", transform: `scale(${1 + 0.06 * ramp(t, cdp, cdp + 9, (x) => x)})`, transformOrigin: "80% 40%" }} />
      </Pop>
      <Pop t={t} at={mk} style={white({ left: slotL.x, top: slotL.y, width: slotL.w, height: slotL.h, background: "#fff" })}>
        <WTitle sub="Example: automatic push message for users who did not finish sign-up">Marketing journey</WTitle>
        <Img src={staticFile("img/crm_journey.jpg")} style={{ position: "absolute", left: 14, top: 96, width: slotL.w - 28, height: slotL.h - 110, objectFit: "contain" }} />
      </Pop>
      <Pop t={t} at={lk} out={pr + 0.2} style={white({ left: 1505, top: 290, width: 335, height: 470 })}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "22px 22px 0" }}>
          <div style={{ width: 58, height: 58, borderRadius: 58, background: `linear-gradient(135deg, #3BD486, ${GDARK})`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 24, color: "#fff" }}>U</div>
          <div>
            <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 24, color: INK }}>User #2041</div>
            <div style={{ fontFamily: FONT_HEAD, fontWeight: 600, fontSize: 16, color: INK2 }}>Kuala Lumpur</div>
          </div>
        </div>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 15, letterSpacing: 2, color: GDARK, margin: "24px 22px 10px" }}>LIKES</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, margin: "0 22px" }}>
          {likes.map((l, i) => {
            const lk2 = spr(frame, T0 + W("likes", 6) + i * 0.18, { damping: 13 });
            return (
              <div key={l} style={{ opacity: lk2, transform: `translateX(${(1 - lk2) * 30}px)`, padding: "10px 14px", borderRadius: 12, background: i === 1 ? GDARK : "rgba(0,162,74,0.1)", fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 19, color: i === 1 ? "#fff" : INK }}>
                ♥ {l}
              </div>
            );
          })}
        </div>
      </Pop>
      <Pop t={t} at={pr} out={mk + 0.2} style={{ position: "absolute", left: 0, top: 0 }}>
        <Phone x={1672} y={560} scale={0.6}>
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, #0e2a1b, #06120c)" }} />
          <div style={{ position: "absolute", top: 70, width: "100%", textAlign: "center", fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 64, color: "#fff" }}>9:41</div>
          <div style={{ position: "absolute", left: 18, right: 18, top: 190, opacity: notif, transform: `translateY(${(1 - notif) * -40}px)`, borderRadius: 26, background: "rgba(255,255,255,0.95)", padding: "20px 22px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 22, color: "#00803a" }}>
              <div style={{ width: 30, height: 30, borderRadius: 8, background: C.green }} /> Grab · now
            </div>
            <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 32, color: INK, marginTop: 10, lineHeight: 1.15 }}>20% off bubble tea tonight</div>
            <div style={{ fontFamily: FONT_HEAD, fontWeight: 500, fontSize: 22, color: INK2, marginTop: 6 }}>Just for you · GrabFood</div>
          </div>
        </Phone>
      </Pop>
      {right > 0 && t < mk + 0.2 && (
        <div style={{ position: "absolute", left: 1560, top: 790, opacity: right, transform: `translateY(${(1 - right) * 16}px)` }}>
          <Pill>✓ Right user</Pill>
        </div>
      )}
      <Shot t={t} at={mk + 0.2} src="img/grabads.jpg" r={{ x: 1505, y: 290, w: 335, h: 470 }} fit="contain" pos="50% 50%" caption="Example: GrabAds campaign results" />
      <Foot t={t} at={cdp + 0.4}>
        Diagrams: Grab Tech blog (customer data platform, marketing journeys). Promo screen is an illustration.
      </Foot>
    </div>
  );
};

const ScmContent: React.FC<{ t: number }> = ({ t }) => {
  const c = CARDS_A[3];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const me = S("merchant").start;
  const bz = S("busy").start;
  const nodes = [
    { l: "Orders", i: I.receipt(58, GDARK), at: W("includes", 5) },
    { l: "Merchants", i: I.store(58, GDARK), at: W("includes", 6) },
    { l: "Delivery partners", i: I.bike(58, GDARK), at: W("includes", 8) },
  ];
  const chainOut = me + 0.3;
  const cityK = ramp(t, CITY_AT - 0.2, CITY_AT + 0.6);
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      {cityK > 0 && (
        <div style={{ position: "absolute", left: OPEN.x, top: OPEN.y, width: OPEN.w, height: OPEN.h, borderRadius: 30, overflow: "hidden", opacity: cityK }}>
          <div style={{ position: "absolute", left: -OPEN.x, top: -OPEN.y, width: 1920, height: 1080, background: "#030806" }}>
            <IsoCity width={1920} height={1080} t={t} route={CITY_ROUTE} routeK={ramp(t, bz + 0.6, bz + 1.8)} carK={ramp(t, bz + 1.2, c.close + 0.3, (x) => x)} zoom={lerp(1.12, 0.96, ramp(t, CITY_AT, CITY_AT + 4))} focus={[620, 600]} heat={ramp(t, CITY_AT + 0.5, CITY_AT + 1.5)} dropLabel="Busy area" pickupLabel="Driver" />
          </div>
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(3,8,6,0.85) 0%, transparent 30%, transparent 75%, rgba(3,8,6,0.6) 100%)" }} />
        </div>
      )}
      <OpenHead
        t={t}
        c={c}
        pill="SCM · Supply Chain Management"
        titles={[
          [c.open + 0.4, "*SCM*"],
          [S("scmdef").start, "*Supply* *Chain* *Management*"],
          [S("includes").start, "Orders, merchants & *delivery*"],
          [me, "*GrabMerchant:* orders & sales"],
          [CITY_AT + 0.2, "Grab *forecasts* demand"],
          [bz + 0.1, "Drivers go to *busy* *areas*"],
        ]}
        chips={[
          ["Orders", W("includes", 5)],
          ["Merchants", W("includes", 6)],
          ["Delivery partners", W("includes", 8)],
        ]}
        chipsOut={CITY_AT}
      />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: 1 - ramp(t, chainOut - 0.3, chainOut) }}>
        <FlowDefs />
        <Flow x1={1040} y1={470} x2={1100} y2={470} k={ramp(t, nodes[1].at, nodes[1].at + 0.4)} t={t} />
        <Flow x1={1440} y1={470} x2={1500} y2={470} k={ramp(t, nodes[2].at, nodes[2].at + 0.4)} t={t} seed={2} />
      </svg>
      {nodes.map((n, i) => (
        <Pop key={n.l} t={t} at={n.at - 0.15} out={chainOut} style={white({ left: 700 + i * 400, top: 330, width: 340, height: 280, padding: "34px 30px", boxSizing: "border-box" })}>
          <div style={{ width: 92, height: 92, borderRadius: 24, background: "rgba(0,162,74,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>{n.i}</div>
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 34, color: INK, marginTop: 30, lineHeight: 1.1 }}>{n.l}</div>
        </Pop>
      ))}
      <Shot t={t} at={me + 0.1} out={CITY_AT + 0.1} src="img/merchant_orders.jpg" r={{ x: 690, y: 285, w: 310, h: 545 }} fit="contain" pos="50% 50%" drift={0.02} />
      <Shot t={t} at={me + 0.5} out={CITY_AT + 0.1} src="img/merchant_insights.jpg" r={{ x: 1020, y: 285, w: 310, h: 545 }} fit="contain" pos="50% 50%" drift={0.02} />
      <Shot t={t} at={me + 0.9} out={CITY_AT + 0.1} src="img/pos_orders.jpg" r={{ x: 1350, y: 285, w: 490, h: 306 }} pos="0% 0%" />
      <Pop t={t} at={me + 1.3} out={CITY_AT + 0.1} style={glass({ left: 1350, top: 610, width: 490, height: 220, padding: "22px 24px", boxSizing: "border-box", borderRadius: 22 })}>
        <Pill>Merchants can</Pill>
        {["Accept and track orders", "See daily sales and revenue", "Get tips to boost sales"].map((l, i) => (
          <div key={l} style={{ display: "flex", alignItems: "center", gap: 10, marginTop: i ? 8 : 16, fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 23, color: "#fff", opacity: ramp(t, me + 1.6 + i * 0.3, me + 2 + i * 0.3) }}>
            <Dot /> {l}
          </div>
        ))}
      </Pop>
      <Foot t={t} at={me + 0.4} out={CITY_AT + 0.1}>
        Screens: GrabMerchant app and a partner POS (Grab public materials).
      </Foot>
      <Pop t={t} at={CITY_AT + 0.6} style={{ position: "absolute", right: 80, top: 118 }}>
        <Pill style={{ background: "linear-gradient(180deg,#FFD08A,#F5A54A)", color: "#3a2104" }}>Demand forecast · busy areas</Pill>
      </Pop>
      <Pop t={t} at={W("busy", 11)} style={{ position: "absolute", left: 686, top: 790 }}>
        <Pill style={{ fontSize: 22, padding: "10px 20px" }}>Plan where to grow next →</Pill>
      </Pop>
    </div>
  );
};

/* ------------------------------------------------------------------ board C: how they work together */

const GC = (i: number): Rect => ({ x: 650 + i * 412, y: 205, w: 385, h: 630 });
const SPECS_C: CardSpec[] = [
  { ...CARDS_C[0], rect: GC(0), center: true, kicker: "Step 1", title: "Integrated data", icon: I.link(46, "#fff"), rows: [["Customer", "CRM"], ["Order & delivery", "SCM"], ["Payment", "ERP"], ["Workforce", "HRM"]] },
  { ...CARDS_C[1], rect: GC(1), center: true, kicker: "Step 2", title: "Information", icon: I.target(46, "#fff"), rows: [["Demand"], ["Costs"], ["Staff needs"], ["Strategic decisions"]] },
  { ...CARDS_C[2], rect: GC(2), center: true, kicker: "Step 3", title: "Competitive advantage", icon: I.trophy(46, "#fff"), rows: [["Lower costs"], ["Better service"], ["Faster response"]] },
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
        kicker="A simple example"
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

const SysRow: React.FC<{ acr: string; l: string; k: number; x: number; y: number; w?: number }> = ({ acr, l, k, x, y, w = 420 }) => (
  <div
    style={{
      ...white({ left: x, top: y, width: w, height: 104, display: "flex", alignItems: "center", gap: 18, padding: "0 22px", boxSizing: "border-box" }),
      opacity: 0.55 + 0.45 * k,
      boxShadow: `0 0 0 ${3 * k}px rgba(59,224,138,${k}), 0 0 ${40 * k}px rgba(0,177,79,${0.6 * k}), 0 20px 50px rgba(0,0,0,0.35)`,
    }}
  >
    <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 30, color: "#fff", background: k > 0.5 ? GDARK : "#a9b8b0", padding: "6px 12px", borderRadius: 12, minWidth: 84, textAlign: "center" }}>{acr}</div>
    <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 26, color: INK, lineHeight: 1.15 }}>{l}</div>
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
      <OpenHead t={t} c={c} pill="Step 1" titles={[[c.open + 0.4, "*Integrated* data"]]} chips={sys.map((s) => [s.acr, s.at] as [string, number])} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <FlowDefs />
        {sys.map((s, i) => (
          <Flow key={s.acr} x1={1060} y1={570} x2={1400} y2={350 + i * 128} k={ramp(t, s.at - 0.3, s.at + 0.2)} t={t} bend={0.08 * (i - 1.5)} seed={i} />
        ))}
      </svg>
      <Pop t={t} at={c.open + 0.5} style={{ position: "absolute", left: 0, top: 0 }}>
        <Phone x={880} y={575} scale={0.62}>
          <div style={{ position: "absolute", inset: 0, background: "#f4f7f6" }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 160, background: C.green }} />
          <div style={{ position: "absolute", left: 30, top: 74, fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 40, color: "#fff" }}>GrabFood</div>
          {[
            ["Nasi lemak ayam", "RM 12.90"],
            ["Teh tarik ais", "RM 4.50"],
            ["Delivery fee", "RM 3.00"],
          ].map(([a, b], j) => (
            <div key={a} style={{ position: "absolute", left: 26, right: 26, top: 200 + j * 96, height: 78, borderRadius: 18, background: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px", boxShadow: "0 4px 14px rgba(0,0,0,0.06)" }}>
              <div style={{ fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 25, color: INK }}>{a}</div>
              <div style={{ fontFamily: FONT_HEAD, fontWeight: 600, fontSize: 23, color: INK2 }}>{b}</div>
            </div>
          ))}
          <div
            style={{
              position: "absolute",
              left: 26,
              right: 26,
              bottom: 40,
              height: 96,
              borderRadius: 50,
              background: placed > 0.5 ? INK : C.green,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: FONT_HEAD,
              fontWeight: 800,
              fontSize: 32,
              color: "#fff",
              boxShadow: `0 0 0 ${placed * 20}px rgba(0,177,79,${0.4 * (1 - placed)})`,
            }}
          >
            {placed > 0.5 ? "✓ Order placed" : "Place order"}
          </div>
        </Phone>
      </Pop>
      {sys.map((s, i) => (
        <Pop key={s.acr} t={t} at={c.open + 0.6 + i * 0.1} style={{ position: "absolute", left: 0, top: 0 }}>
          <SysRow acr={s.acr} l={s.l} k={ramp(t, s.at, s.at + 0.35)} x={1400} y={298 + i * 128} />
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
    { l: "Where to expand", i: I.pin(46, GDARK), at: W("forex", 2) },
    { l: "Where to invest", i: I.coins(46, GDARK), at: W("forex", 5) },
    { l: "How to plan marketing", i: I.megaphone(46, GDARK), at: W("forex", 9) },
  ];
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      <OpenHead
        t={t}
        c={c}
        pill="Step 2"
        titles={[
          [c.open + 0.4, "*Information*"],
          [decAt, "Strategic *decisions*"],
        ]}
        chips={ins.map((q) => [q.l, q.at] as [string, number])}
      />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <FlowDefs />
        {["CRM", "SCM", "ERP", "HRM"].map((a, i) => (
          <Flow key={a} x1={840} y1={318 + i * 70} x2={930} y2={420} k={hubK} t={t} seed={i} width={2} />
        ))}
        {ins.map((q, i) => (
          <Flow key={q.l} x1={1170} y1={420} x2={1245} y2={325 + i * 95} k={ramp(t, q.at - 0.2, q.at + 0.2)} t={t} packets={false} width={2} />
        ))}
        <Flow x1={1500} y1={420} x2={1560} y2={420} k={ramp(t, decAt - 0.3, decAt + 0.1)} t={t} width={3} />
      </svg>
      {["CRM", "SCM", "ERP", "HRM"].map((a, i) => (
        <Pop key={a} t={t} at={cb - 0.2 + i * 0.08} style={white({ left: 690, top: 292 + i * 70, width: 150, height: 54, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 24, color: GDARK })}>
          {a}
        </Pop>
      ))}
      <div
        style={{
          ...glass({ left: 930, top: 355, width: 240, height: 130, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", borderRadius: 22, background: `linear-gradient(160deg, rgba(0,${120 + 80 * hubK},${60 + 40 * hubK},0.85), rgba(0,90,48,0.7))` }),
          opacity: hubK,
        }}
      >
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 14, letterSpacing: 3, color: "#dfffee" }}>COMBINED</div>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 30, color: "#fff" }}>Information</div>
      </div>
      {ins.map((q, i) => (
        <Pop key={q.l} t={t} at={q.at - 0.1} style={white({ left: 1245, top: 290 + i * 95, width: 255, height: 70, display: "flex", alignItems: "center", padding: "0 20px", boxSizing: "border-box", gap: 12 })}>
          <Dot color={GDARK} />
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 26, color: INK }}>{q.l}</div>
        </Pop>
      ))}
      <Pop
        t={t}
        at={decAt - 0.1}
        style={{ position: "absolute", left: 1560, top: 350, width: 280, height: 140, borderRadius: 22, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 22px", boxSizing: "border-box", background: "linear-gradient(160deg,#FFD08A,#F5A54A)", boxShadow: "0 0 40px rgba(245,165,74,0.5), 0 20px 50px rgba(0,0,0,0.35)" }}
      >
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 14, letterSpacing: 2, color: "#5a3608" }}>MANAGERS MAKE</div>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 32, color: "#2a1703", lineHeight: 1.05 }}>Strategic decisions</div>
      </Pop>
      {decs.map((d, i) => (
        <Pop key={d.l} t={t} at={d.at - 0.1} style={white({ left: 690 + i * 385, top: 620, width: 360, height: 200, padding: "24px 24px", boxSizing: "border-box" })}>
          {d.i}
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 30, color: INK, marginTop: 16, lineHeight: 1.1 }}>{d.l}</div>
        </Pop>
      ))}
    </div>
  );
};

const Step3: React.FC<{ t: number }> = ({ t }) => {
  const c = CARDS_C[2];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const a1 = W("better", 3),
    a2 = W("better", 5),
    a3 = W("better", 11);
  const g1 = ramp(t, a1, a1 + 1.4),
    g2 = ramp(t, a2, a2 + 1.4),
    g3 = ramp(t, a3, a3 + 1.2);
  const tile = (x: number): React.CSSProperties => white({ left: x, top: 300, width: 360, height: 470, padding: "28px 28px", boxSizing: "border-box" });
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      <OpenHead
        t={t}
        c={c}
        pill="Step 3"
        titles={[[c.open + 0.4, "*Competitive* advantage"]]}
        chips={[
          ["Lower costs", a1],
          ["Better service", a2],
          ["Faster response", a3],
        ]}
      />
      <Pop t={t} at={a1 - 0.15} style={tile(690)}>
        {I.arrowDown(56, GDARK)}
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 38, color: INK, marginTop: 16 }}>Lower costs</div>
        <svg width={300} height={200} style={{ marginTop: 30 }}>
          {Array.from({ length: 6 }).map((_, j) => {
            const h = lerp(170, 170 - j * 24, g1);
            return <rect key={j} x={j * 50} y={200 - h} width={36} height={h} rx={6} fill={j === 5 ? GDARK : "rgba(11,26,18,0.15)"} />;
          })}
        </svg>
      </Pop>
      <Pop t={t} at={a2 - 0.15} style={tile(1075)}>
        {I.star(56, GDARK)}
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 38, color: INK, marginTop: 16 }}>Better service</div>
        <div style={{ display: "flex", gap: 8, marginTop: 70 }}>
          {Array.from({ length: 5 }).map((_, j) => {
            const on = ramp(g2, j * 0.15, j * 0.15 + 0.25);
            return (
              <svg key={j} width={54} height={54} viewBox="0 0 48 48" style={{ transform: `scale(${0.7 + 0.3 * on})` }}>
                <path d="M24 5 L29.5 17 L42.5 18.5 L32.8 27.3 L35.6 40.2 L24 33.6 L12.4 40.2 L15.2 27.3 L5.5 18.5 L18.5 17 Z" fill={on > 0.5 ? "#F5A54A" : "rgba(11,26,18,0.15)"} />
              </svg>
            );
          })}
        </div>
      </Pop>
      <Pop t={t} at={a3 - 0.15} style={tile(1460)}>
        {I.bolt(56, GDARK)}
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 38, color: INK, marginTop: 16, lineHeight: 1.05 }}>Faster response</div>
        <svg width={180} height={180} viewBox="0 0 170 170" style={{ marginTop: 20 }}>
          <circle cx={85} cy={85} r={70} fill="none" stroke="rgba(11,26,18,0.12)" strokeWidth={10} />
          <circle cx={85} cy={85} r={70} fill="none" stroke={GDARK} strokeWidth={10} strokeDasharray={440} strokeDashoffset={440 * (1 - g3)} transform="rotate(-90 85 85)" strokeLinecap="round" />
          <line x1={85} y1={85} x2={85 + 50 * Math.sin(g3 * Math.PI * 2)} y2={85 - 50 * Math.cos(g3 * Math.PI * 2)} stroke={INK} strokeWidth={5} strokeLinecap="round" />
        </svg>
      </Pop>
    </div>
  );
};

/* ------------------------------------------------------------------ end: summary, then chapter transition */

const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const a = END_AT + 0.2;
  const k = ramp(t, a, a + 0.6);
  if (k <= 0) return null;
  const chain = ["Integrated systems", "Strategic decisions", "Competitive advantage"];
  return (
    <div style={{ ...glass({ left: 650, top: 200, width: 1220, height: 480, padding: "50px 56px", boxSizing: "border-box" }), opacity: k, transform: `scale(${0.96 + 0.04 * k})` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <GrabLogo height={70} />
        <Pill>Question 5 · Summary</Pill>
      </div>
      <Headline t={t} at={a + 0.3} text="This is how integrated systems help Grab *compete*." x={56} y={150} size={66} width={1100} />
      <div style={{ position: "absolute", left: 56, top: 350, display: "flex", alignItems: "center", gap: 16 }}>
        {chain.map((l, i) => {
          const ck = ramp(t, a + 0.9 + i * 0.45, a + 1.3 + i * 0.45);
          return (
            <React.Fragment key={l}>
              {i > 0 && (
                <svg width={40} height={24} style={{ opacity: ck }}>
                  <path d="M2 12 H32 M24 4 L34 12 L24 20" stroke="#fff" strokeWidth={3.5} fill="none" strokeLinecap="round" />
                </svg>
              )}
              <div
                style={{
                  ...white({ position: "relative", padding: "16px 22px", borderRadius: 16 }),
                  opacity: ck,
                  transform: `translateY(${(1 - ck) * 16}px)`,
                  fontFamily: FONT_HEAD,
                  fontWeight: 800,
                  fontSize: 27,
                  color: i === 2 ? "#fff" : INK,
                  background: i === 2 ? GDARK : "#F5FAF7",
                  boxShadow: i === 2 ? "0 0 40px rgba(0,177,79,0.6)" : "0 20px 50px rgba(0,0,0,0.3)",
                }}
              >
                {l}
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

/** Light sweep that hands over to the next chapter: the Conclusion. */
const ChapterNext: React.FC<{ t: number }> = ({ t }) => {
  if (t < TR_AT - 0.1) return null;
  const sweep = ramp(t, TR_AT - 0.1, TR_AT + 0.7, easeInOut);
  const tk = ramp(t, TR_AT + 0.6, TR_AT + 1.2);
  const end = ramp(t, data.duration + TAIL - 0.7, data.duration + TAIL - 0.05, easeInOut);
  const x = lerp(-300, 2220, sweep);
  return (
    <AbsoluteFill style={{ opacity: 1 - end }}>
      <div style={{ position: "absolute", inset: 0, opacity: tk, background: "radial-gradient(ellipse 45% 40% at 50% 48%, rgba(0,177,79,0.28), rgba(0,60,30,0.12) 55%, transparent 80%)" }} />
      <div style={{ position: "absolute", left: x - 60, top: 0, width: 120, height: 1080, background: "linear-gradient(90deg, transparent, rgba(59,224,138,0.9), #fff, rgba(59,224,138,0.9), transparent)", filter: "blur(6px)", opacity: sweep < 1 ? 1 : 0 }} />
      <div style={{ position: "absolute", left: x - 400, top: 0, width: 400, height: 1080, background: "linear-gradient(90deg, transparent, rgba(0,177,79,0.25))", opacity: sweep < 1 ? 1 : 0 }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 360, display: "flex", flexDirection: "column", alignItems: "center", opacity: tk, transform: `translateY(${(1 - tk) * 24}px)` }}>
        <Pill style={{ fontSize: 20 }}>Next chapter</Pill>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 130, color: "#fff", marginTop: 24, letterSpacing: -2, textShadow: "0 0 60px rgba(59,224,138,0.45)" }}>Conclusion</div>
        <div style={{ height: 4, width: 520 * ramp(t, TR_AT + 0.9, TR_AT + 1.6), background: C.greenHi, borderRadius: 4, boxShadow: `0 0 20px ${C.greenHi}`, marginTop: 10 }} />
        <div style={{ marginTop: 26, opacity: ramp(t, TR_AT + 1.2, TR_AT + 1.7) }}>
          <GrabLogo height={56} glow={0.6} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
