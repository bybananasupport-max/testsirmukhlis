import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import data from "../data/intro.json";
import { Background, Grain } from "../components/Background";
import { Caption, Sentence } from "../components/Caption";
import { Box, Presenter } from "../components/Presenter";
import { IsoCity, Route } from "../components/IsoCity";
import { SeaMap, SEA_HQ } from "../components/SeaMap";
import { Chip, Dot, GrabLogo, Headline, Phone } from "../components/UI";
import { C, FONT_HEAD, FONT_MONO, FPS, easeInOut, lerp, ramp, spr, win } from "../theme";

const T0 = 4.5; // cold open length (s)
const TAIL = 1.6;
export const INTRO_FRAMES = Math.ceil((T0 + data.duration + TAIL) * FPS);

const SENT = data.sentences as Sentence[];
const S = (id: string) => {
  const s = SENT.find((q) => q.id === id);
  if (!s) throw new Error(id);
  return s;
};

/* ------------------------------------------------------------------ layout */

const CENTER: Box = { x: 960 - 270, y: 95, w: 540, h: 810 };
const LEFT: Box = { x: 90, y: 100, w: 470, h: 705 };
const mixBox = (a: Box, b: Box, k: number): Box => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k) });

const presenterBox = (t: number): Box => {
  const toLeft = ramp(t, S("behind").start - 0.1, S("behind").start + 0.8, easeInOut);
  const toCenter = ramp(t, S("pass").start, S("pass").start + 0.9, easeInOut);
  return mixBox(mixBox(CENTER, LEFT, toLeft), CENTER, toCenter);
};

type Rect = { x: number; y: number; w: number; h: number };
const OPEN: Rect = { x: 640, y: 92, w: 1230, h: 790 };
const mixRect = (a: Rect, b: Rect, k: number): Rect => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k) });

/* ------------------------------------------------------------------ timing */

const NAME_END = S("industry").start + 0.2;
const B2_IN = S("industry").start + 0.1;
const B2_OUT = S("three").start;
const B3_IN = S("three").start;
const B3_OUT = S("pass").start;

type CardT = { id: string; open: number; close: number; full?: boolean };
const CARDS2: CardT[] = [
  { id: "ride", open: S("industry").start + 1.3, close: S("superapp").start - 0.3, full: true },
  { id: "super", open: S("superapp").start + 0.1, close: S("start").start - 0.3 },
  { id: "year", open: S("start").start + 0.05, close: S("founders").start - 0.35 },
  { id: "founders", open: S("founders").start, close: S("hq").start - 0.35 },
  { id: "hq", open: S("hq").start, close: S("three").start - 0.45, full: true },
];
const CARDS3: CardT[] = [
  { id: "mobility", open: S("mobility").start - 0.1, close: S("deliveries").start - 0.35 },
  { id: "deliveries", open: S("deliveries").start, close: S("financial").start - 0.35 },
  { id: "financial", open: S("financial").start, close: S("data").start - 0.3 },
  { id: "flow", open: S("data").start, close: S("objective").start - 0.35 },
  { id: "objective", open: S("objective").start, close: S("pass").start - 0.25 },
];
const openK = (t: number, c: CardT) => ramp(t, c.open, c.open + 0.55, easeInOut) * (1 - ramp(t, c.close, c.close + 0.5, easeInOut));
/** Content inside an open card: appears after the card has grown, leaves before it shrinks. */
const contentK = (t: number, c: CardT) => ramp(t, c.open + 0.35, c.open + 0.75) * (1 - ramp(t, c.close - 0.15, c.close + 0.2));

const RIDE = CARDS2[0];
const CITY_AT = S("ridehail").start + 0.9;
const HQC = CARDS2[4];

const ROUTE: Route = [
  [3, 7],
  [3, 5],
  [5, 5],
  [5, 3],
  [6, 3],
  [6, 1],
];

const SFX: [number, string, number][] = [
  [-0.75, "whoosh", 0.45],
  [S("behind").start - 0.25, "whoosh", 0.25],
  [B2_IN - 0.2, "whoosh", 0.28],
  [B3_IN - 0.2, "whoosh", 0.28],
  [S("pass").start - 0.2, "whoosh", 0.25],
  ...[...CARDS2, ...CARDS3].map((c) => [c.open - 0.1, "whoosh", 0.16] as [number, string, number]),
  [CITY_AT, "whoosh", 0.3],
  [S("countries").start + 0.1, "whoosh", 0.3],
  [S("myteksi").start + 1.3, "blip", 0.22],
];

/* ------------------------------------------------------------------ root */

export const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const sec = frame / FPS;
  const t = sec - T0;
  const T0F = Math.round(T0 * FPS);

  const segIdx = data.cuts.filter((c) => t >= c).length;
  const segStart = segIdx === 0 ? 0 : data.cuts[segIdx - 1];
  const zoom = 1 + Math.min(0.025, Math.max(0, t - segStart) * 0.0025);

  const box = presenterBox(t);
  const presIn = ramp(t, -0.35, 0.25);
  const endFade = ramp(t, data.duration + 0.5, data.duration + TAIL - 0.1, easeInOut);

  const cityK = openK(t, RIDE) * ramp(t, CITY_AT - 0.2, CITY_AT + 0.5);
  const mapK = openK(t, HQC);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Background glowX={t < S("behind").start ? 0.5 : 0.66} glow={1 - Math.max(cityK, mapK) * 0.6} />

      {cityK > 0 && (
        <AbsoluteFill style={{ opacity: cityK }}>
          <IsoCity
            width={1920}
            height={1080}
            t={t}
            route={ROUTE}
            routeK={ramp(t, CITY_AT + 0.2, CITY_AT + 1.3)}
            carK={ramp(t, CITY_AT + 0.9, RIDE.close + 0.3, (x) => x)}
            zoom={lerp(1.12, 0.95, ramp(t, CITY_AT, CITY_AT + 2.5))}
            focus={[541, 781]}
            pickupLabel="Pickup"
            dropLabel="Drop-off"
          />
          <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 70% at 60% 50%, transparent 40%, rgba(0,0,0,0.8) 100%)" }} />
          <div style={{ position: "absolute", right: 90, top: 90, opacity: ramp(t, CITY_AT + 1.0, CITY_AT + 1.4) }}>
            <Chip>
              <Dot /> Driver on the way · <span style={{ color: C.greenHi }}>3 min</span>
            </Chip>
          </div>
          <Headline t={t} at={CITY_AT + 0.3} kicker="LIVE · RIDE-HAILING" text="Book. Match. *Ride.*" x={720} y={740} size={70} width={1100} />
        </AbsoluteFill>
      )}
      {mapK > 0 && <MapLayer t={t} k={mapK} />}

      <ColdOpen sec={sec} />
      <PreBoard t={t} />
      <Board2 t={t} />
      <Board3 t={t} />
      <SceneNext t={t} />

      <Sequence from={T0F} layout="none">
        <Presenter src="footage/intro_v2.mp4" box={box} zoom={zoom} opacity={presIn} label="AMIINUL · INTRODUCTION" />
      </Sequence>

      <NameCard t={t} />
      <Caption sentences={SENT} t={t} />

      <Audio
        src={staticFile("audio/pad.wav")}
        volume={(f) => interpolate(f / FPS, [0, 1, T0 - 0.3, T0 + 0.5, T0 + data.duration, T0 + data.duration + TAIL], [0, 0.55, 0.55, 0.12, 0.12, 0], { extrapolateRight: "clamp" })}
      />
      <Sequence from={Math.round(1.75 * FPS)} durationInFrames={50}>
        <Audio src={staticFile("audio/hit.wav")} volume={0.6} />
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

/* ------------------------------------------------------------------ cold open */

const ColdOpen: React.FC<{ sec: number }> = ({ sec }) => {
  const frame = useCurrentFrame();
  if (sec > T0 + 0.3) return null;
  const lineK = ramp(sec, 0.35, 1.75, easeInOut);
  const burst = ramp(sec, 1.75, 2.6);
  const markK = spr(frame, 1.85, { damping: 14 });
  const subK = ramp(sec, 2.5, 3.1);
  const out = ramp(sec, 3.7, 4.6, easeInOut);
  const path = "M -60 760 L 400 760 L 560 600 L 800 600 L 960 470";
  const len = 1150;
  return (
    <AbsoluteFill style={{ opacity: 1 - out, transform: `scale(${1 + out * 0.35})` }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="cog">
            <feGaussianBlur stdDeviation="7" />
          </filter>
        </defs>
        <path d={path} stroke={C.green} strokeWidth={14} fill="none" filter="url(#cog)" strokeDasharray={len} strokeDashoffset={len * (1 - lineK)} opacity={0.8 * (1 - burst * 0.7)} />
        <path d={path} stroke={C.greenHi} strokeWidth={4} fill="none" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - lineK)} opacity={1 - burst * 0.7} />
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={960} cy={470} r={burst * (220 + i * 160)} fill="none" stroke={C.greenHi} strokeWidth={3 - i} opacity={(1 - burst) * 0.8} />
        ))}
        <circle cx={960} cy={470} r={10 * (1 - burst)} fill="#fff" />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 360, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ transform: `scale(${0.8 + markK * 0.2})`, opacity: markK, filter: `blur(${(1 - markK) * 14}px)` }}>
          <GrabLogo height={190} />
        </div>
        <div style={{ height: 4, width: 460 * ramp(sec, 2.2, 2.9), background: C.greenHi, boxShadow: `0 0 20px ${C.greenHi}`, borderRadius: 4, marginTop: 26 }} />
        <div style={{ marginTop: 30, fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 46, color: C.white, letterSpacing: 2, opacity: subK, transform: `translateY(${(1 - subK) * 16}px)` }}>
          The Invisible Network
        </div>
        <div style={{ marginTop: 16, fontFamily: FONT_MONO, fontSize: 20, color: C.mute, letterSpacing: 5, opacity: ramp(sec, 2.8, 3.3) }}>
          TTS1343 · INTRODUCTION TO INFORMATION SYSTEM
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ before the board */

const PreBoard: React.FC<{ t: number }> = ({ t }) => {
  const frame = useCurrentFrame();
  const hook = S("hook");
  const behind = S("behind");
  const chipsK = win(t, hook.start + 0.6, behind.start + 0.2, 0.5, 0.4);
  const fl = Math.sin(t * 1.6) * 8;
  const a = ramp(t, hook.start + 0.6, hook.start + 1.2);
  const b = ramp(t, hook.start + 1.7, hook.start + 2.3);

  const bk = win(t, behind.start, S("name").start + 0.3, 0.5, 0.45);
  const rise = spr(frame, T0 + behind.start + 0.15, { damping: 16 });
  const px = 1080, py = 520;
  const nodes = [
    { l: "Users", x: 760, y: 250 },
    { l: "Drivers", x: 1420, y: 230 },
    { l: "Payments", x: 1450, y: 690 },
    { l: "Merchants", x: 1450, y: 840 },
  ];
  return (
    <>
      <div style={{ position: "absolute", top: 44, width: "100%", textAlign: "center", fontFamily: FONT_MONO, fontSize: 18, letterSpacing: 5, color: C.mute, opacity: win(t, -0.2, behind.start, 0.5, 0.4) }}>
        GRAB · THE INVISIBLE NETWORK · INTRODUCTION
      </div>
      {chipsK > 0 && (
        <div style={{ opacity: chipsK }}>
          <div style={{ position: "absolute", left: 250, top: 360 + fl, opacity: a, transform: `translateX(${(1 - a) * -60}px) rotate(-3deg)` }}>
            <Chip style={{ fontSize: 34, padding: "18px 28px" }}>
              <CarIcon /> Go to class?
            </Chip>
          </div>
          <div style={{ position: "absolute", left: 1320, top: 520 - fl, opacity: b, transform: `translateX(${(1 - b) * 60}px) rotate(3deg)` }}>
            <Chip style={{ fontSize: 34, padding: "18px 28px" }}>
              <BowlIcon /> Order food?
            </Chip>
          </div>
        </div>
      )}
      {bk > 0 && (
        <div style={{ opacity: bk }}>
          <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
            {nodes.map((n, i) => {
              const lk = ramp(t, behind.start + 0.6 + i * 0.25, behind.start + 1.3 + i * 0.25);
              const p = (frame / 40 + i * 0.3) % 1;
              return (
                <g key={i} opacity={lk}>
                  <line x1={px} y1={py} x2={lerp(px, n.x, lk)} y2={lerp(py, n.y, lk)} stroke={C.greenHi} strokeWidth={2} strokeDasharray="6 14" strokeDashoffset={-(frame * 3) % 40} opacity={0.7} />
                  <circle cx={lerp(px, n.x, p)} cy={lerp(py, n.y, p)} r={5} fill={C.greenHi} />
                </g>
              );
            })}
          </svg>
          {nodes.map((n, i) => {
            const lk = ramp(t, behind.start + 0.9 + i * 0.25, behind.start + 1.4 + i * 0.25);
            return (
              <div key={i} style={{ position: "absolute", left: n.x - 90, top: n.y - 28, width: 180, display: "flex", justifyContent: "center", opacity: lk, transform: `scale(${0.8 + 0.2 * lk})` }}>
                <Chip style={{ fontSize: 22, padding: "10px 18px" }}>
                  <Dot size={10} />
                  {n.l}
                </Chip>
              </div>
            );
          })}
          <Phone x={px} y={py + (1 - rise) * 700} img="img/app_home.png" imgScale={1.04} rotY={-8} rotX={4} fill />
          <Headline t={t} at={behind.start + 0.3} kicker="TODAY" text="The *information* *system* behind it." x={1380} y={380} size={62} width={480} />
        </div>
      )}
    </>
  );
};

/* ------------------------------------------------------------------ name: big card, then docked badge */

const NameCard: React.FC<{ t: number }> = ({ t }) => {
  const a = S("name").start - 0.1;
  const big = win(t, a, NAME_END, 0.5, 0.5);
  const dock = ramp(t, NAME_END - 0.2, NAME_END + 0.4) * (1 - ramp(t, B3_OUT, B3_OUT + 0.4));
  return (
    <>
      {big > 0 && (
        <div style={{ position: "absolute", left: 650, top: 250, width: 1210, opacity: big, transform: `translateY(${(1 - ramp(t, a, a + 0.6)) * 30}px)` }}>
          <div
            style={{
              borderRadius: 30,
              padding: "44px 56px",
              background: "linear-gradient(150deg, rgba(10,32,21,0.95), rgba(4,12,8,0.95))",
              border: "2px solid rgba(59,224,138,0.5)",
              boxShadow: "0 50px 100px rgba(0,0,0,0.6), 0 0 80px rgba(0,177,79,0.25)",
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 24, letterSpacing: 5, color: C.greenHi }}>PREPARED &amp; PRESENTED BY</div>
            <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 60, lineHeight: 1.08, color: "#fff", marginTop: 18 }}>
              Muhammad Amiinul Mubaarak
              <br />
              bin Abdul Ghani
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 30 }}>
              <div style={{ fontFamily: FONT_MONO, fontWeight: 500, fontSize: 26, letterSpacing: 4, color: C.mute }}>STUDENT ID</div>
              <div style={{ fontFamily: FONT_MONO, fontWeight: 500, fontSize: 56, letterSpacing: 3, color: "#04120a", background: C.greenHi, padding: "6px 22px", borderRadius: 14 }}>
                ASK261210160
              </div>
            </div>
            <div style={{ fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 28, color: C.mute, marginTop: 26 }}>Introduction · Question 5 · Conclusion</div>
          </div>
        </div>
      )}
      {dock > 0 && (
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
      )}
    </>
  );
};

/* ------------------------------------------------------------------ small bits */

const NameTag: React.FC<{ name: string; role: string }> = ({ name, role }) => (
  <div style={{ background: "rgba(6,14,10,0.9)", border: "1px solid rgba(59,224,138,0.35)", borderRadius: 18, padding: "16px 24px", boxShadow: "0 20px 40px rgba(0,0,0,0.5)" }}>
    <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 38, color: "#fff" }}>{name}</div>
    <div style={{ fontFamily: FONT_MONO, fontSize: 18, letterSpacing: 3, color: C.greenHi, marginTop: 4 }}>{role.toUpperCase()}</div>
  </div>
);

const CarIcon: React.FC<{ big?: boolean }> = ({ big }) => (
  <svg width={big ? 64 : 38} height={big ? 44 : 26} viewBox="0 0 38 26">
    <path d="M4 16 L8 7 Q9 5 12 5 L26 5 Q29 5 30 7 L34 16 L34 21 L4 21 Z" fill={C.green} />
    <circle cx={11} cy={21} r={4} fill="#fff" />
    <circle cx={27} cy={21} r={4} fill="#fff" />
  </svg>
);
const BowlIcon = () => (
  <svg width={36} height={28} viewBox="0 0 36 28">
    <path d="M3 12 H33 Q32 25 18 25 Q4 25 3 12 Z" fill={C.green} />
    <path d="M12 9 Q14 4 12 1 M18 9 Q20 4 18 1 M24 9 Q26 4 24 1" stroke="#fff" strokeWidth={2} fill="none" strokeLinecap="round" />
  </svg>
);
const PinIcon = () => (
  <svg width={30} height={40} viewBox="0 0 26 34">
    <path d="M13 33 C 5 22 1 17 1 12 A 12 12 0 1 1 25 12 C 25 17 21 22 13 33 Z" fill="#FF5B4B" />
    <circle cx={13} cy={12} r={5} fill="#fff" />
  </svg>
);
const AppIcon = () => (
  <svg width={52} height={52} viewBox="0 0 52 52">
    {[0, 1, 2, 3].map((i) => (
      <rect key={i} x={(i % 2) * 28} y={Math.floor(i / 2) * 28} width={24} height={24} rx={7} fill={i === 0 ? C.green : "rgba(59,224,138,0.35)"} />
    ))}
  </svg>
);
const GlobeIcon = () => (
  <svg width={50} height={50} viewBox="0 0 50 50" fill="none" stroke={C.greenHi} strokeWidth={3}>
    <circle cx={25} cy={25} r={21} />
    <ellipse cx={25} cy={25} rx={9} ry={21} />
    <path d="M4 25 H46 M8 14 H42 M8 36 H42" />
  </svg>
);
const FlowIcon = () => (
  <svg width={110} height={40} viewBox="0 0 110 40">
    {[0, 1, 2].map((i) => (
      <rect key={i} x={i * 40} y={8} width={26} height={24} rx={6} fill={i === 2 ? C.green : "rgba(59,224,138,0.35)"} />
    ))}
    <path d="M28 20 H38 M68 20 H78" stroke={C.greenHi} strokeWidth={3} />
  </svg>
);
const TargetIcon = () => (
  <svg width={50} height={50} viewBox="0 0 50 50" fill="none" stroke={C.greenHi} strokeWidth={3}>
    <circle cx={25} cy={25} r={21} />
    <circle cx={25} cy={25} r={12} />
    <circle cx={25} cy={25} r={4} fill={C.greenHi} />
  </svg>
);

/* ------------------------------------------------------------------ boards (open/close cards) */

type CardSpec = CardT & { rect: Rect; kicker: string; title: string; sub?: string; img?: string; imgPos?: string; imgFade?: boolean; icon?: React.ReactNode };

const BoardCard: React.FC<{ t: number; c: CardSpec; dim: number; idx: number; boardIn: number }> = ({ t, c, dim, idx, boardIn }) => {
  const k = openK(t, c);
  const r = mixRect(c.rect, OPEN, k);
  const visited = t > c.close + 0.5;
  const next = win(t, c.open - 0.7, c.open + 0.1, 0.25, 0.2);
  const enter = ramp(t, boardIn + 0.15 + idx * 0.09, boardIn + 0.65 + idx * 0.09);
  const fillA = c.full ? 1 - k : 1;
  const faceA = 1 - Math.min(1, k * 2.2);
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
        zIndex: k > 0 ? 5 : 1,
        background: `linear-gradient(160deg, rgba(12,32,22,${0.92 * fillA}), rgba(4,10,8,${0.92 * fillA}))`,
        boxShadow: `0 0 0 ${1.5 + next * 1.5}px rgba(59,224,138,${(0.3 + next * 0.6) * (c.full ? 1 - k : 1)}), 0 30px 70px rgba(0,0,0,${0.5 * fillA}), 0 0 ${60 * next}px rgba(0,177,79,0.5)`,
      }}
    >
      {c.img && (
        <Img
          src={staticFile(c.img)}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: c.imgPos ?? "50% 50%", opacity: c.imgFade ? 0.55 * (1 - k) : 0.55 + 0.45 * k, transform: `scale(${1.08 + 0.06 * k})` }}
        />
      )}
      {c.img && <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, rgba(0,0,0,${0.15 + 0.2 * (1 - k)}) 0%, rgba(2,10,6,0.92) 100%)` }} />}
      <div style={{ position: "absolute", left: 26, right: 26, bottom: 22, opacity: faceA }}>
        {c.icon && <div style={{ marginBottom: 12 }}>{c.icon}</div>}
        <div style={{ fontFamily: FONT_MONO, fontSize: 17, letterSpacing: 3, color: C.greenHi }}>{c.kicker}</div>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: c.title.length > 18 ? 30 : 40, color: "#fff", marginTop: 6, lineHeight: 1.1 }}>{c.title}</div>
        {c.sub && <div style={{ fontFamily: FONT_HEAD, fontWeight: 500, fontSize: 21, color: C.mute, marginTop: 8, lineHeight: 1.3 }}>{c.sub}</div>}
      </div>
      {visited && (
        <div style={{ position: "absolute", right: 18, top: 16, width: 34, height: 34, borderRadius: 34, background: C.green, display: "flex", alignItems: "center", justifyContent: "center", opacity: 1 - k }}>
          <svg width={18} height={14} viewBox="0 0 18 14">
            <path d="M2 7 L7 12 L16 2" stroke="#fff" strokeWidth={3} fill="none" strokeLinecap="round" />
          </svg>
        </div>
      )}
    </div>
  );
};

const BoardHeader: React.FC<{ t: number; at: number; kicker: string; title: React.ReactNode; dim: number }> = ({ t, at, kicker, title, dim }) => {
  const k = ramp(t, at, at + 0.5);
  return (
    <div style={{ position: "absolute", left: 650, top: 92, opacity: k * (1 - dim), transform: `translateY(${(1 - k) * -16}px)` }}>
      <div style={{ fontFamily: FONT_MONO, fontSize: 18, letterSpacing: 4, color: C.greenHi }}>{kicker}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 6 }}>{title}</div>
    </div>
  );
};

const R1 = (i: number): Rect => ({ x: 650 + i * 412, y: 190, w: 385, h: 320 });
const R2 = (i: number): Rect => ({ x: 650 + i * 618, y: 535, w: 591, h: 300 });

const SPECS2: CardSpec[] = [
  { ...CARDS2[0], rect: R1(0), kicker: "INDUSTRY", title: "Ride-hailing", sub: "Booking a ride with a mobile app", icon: <CarIcon big /> },
  { ...CARDS2[1], rect: R1(1), kicker: "WHAT IS GRAB?", title: "Super App", sub: "A technology company", icon: <AppIcon /> },
  { ...CARDS2[2], rect: R1(2), kicker: "SINCE", title: "2012", sub: "Started as MyTeksi in Kuala Lumpur", icon: <PinIcon /> },
  { ...CARDS2[3], rect: R2(0), kicker: "2 FOUNDERS", title: "Anthony Tan & Tan Hooi Ling", img: "img/founders.jpg", imgPos: "50% 38%", imgFade: true },
  { ...CARDS2[4], rect: R2(1), kicker: "TODAY", title: "HQ Singapore · 8 countries", sub: "Across Southeast Asia", icon: <GlobeIcon /> },
];

const SPECS3: CardSpec[] = [
  { ...CARDS3[0], rect: R1(0), kicker: "01 · MOBILITY", title: "GrabCar", img: "img/grabcar.jpg", imgPos: "35% 50%" },
  { ...CARDS3[1], rect: R1(1), kicker: "02 · DELIVERIES", title: "GrabFood · GrabMart", img: "img/grabfood.jpg", imgPos: "45% 40%" },
  { ...CARDS3[2], rect: R1(2), kicker: "03 · FINANCIAL", title: "GrabPay", img: "img/grabpay.jpg", imgPos: "55% 50%" },
  { ...CARDS3[3], rect: R2(0), kicker: "EVERY DAY", title: "Data → Information systems → Decisions", icon: <FlowIcon /> },
  { ...CARDS3[4], rect: R2(1), kicker: "PROJECT OBJECTIVE", title: "Why we studied Grab", icon: <TargetIcon /> },
];

const Board2: React.FC<{ t: number }> = ({ t }) => {
  const vis = win(t, B2_IN, B2_OUT + 0.1, 0.4, 0.45);
  if (vis <= 0) return null;
  const anyOpen = Math.max(...CARDS2.map((c) => openK(t, c) * (c.full ? 1.25 : 1)));
  return (
    <AbsoluteFill style={{ opacity: vis, transform: `translateX(${-ramp(t, B2_OUT - 0.4, B2_OUT + 0.1, easeInOut) * 80}px)` }}>
      <BoardHeader
        t={t}
        at={B2_IN}
        kicker="INTRODUCTION · OVERVIEW"
        dim={anyOpen}
        title={
          <>
            <GrabLogo height={50} glow={0.6} />
            <span style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 46, color: "#fff" }}>Southeast Asia&apos;s Super App</span>
          </>
        }
      />
      {SPECS2.map((c, i) => (
        <BoardCard key={c.id} t={t} c={c} idx={i} boardIn={B2_IN} dim={Math.max(0, anyOpen - openK(t, c))} />
      ))}
      <RideContent t={t} />
      <SuperContent t={t} />
      <YearContent t={t} />
      <FoundersContent t={t} />
      <HqContent t={t} />
    </AbsoluteFill>
  );
};

const Board3: React.FC<{ t: number }> = ({ t }) => {
  const vis = win(t, B3_IN, B3_OUT + 0.3, 0.45, 0.5);
  if (vis <= 0) return null;
  const anyOpen = Math.max(...CARDS3.map((c) => openK(t, c)));
  return (
    <AbsoluteFill style={{ opacity: vis, transform: `translateX(${(1 - ramp(t, B3_IN - 0.1, B3_IN + 0.5, easeInOut)) * 80}px)` }}>
      <BoardHeader
        t={t}
        at={B3_IN}
        kicker="WHAT GRAB DOES"
        dim={anyOpen}
        title={
          <span style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 46, color: "#fff" }}>
            <span style={{ color: C.greenHi }}>Three</span> types of service, one app
          </span>
        }
      />
      {SPECS3.map((c, i) => (
        <BoardCard key={c.id} t={t} c={c} idx={i} boardIn={B3_IN} dim={Math.max(0, anyOpen - openK(t, c))} />
      ))}
      {SPECS3.slice(0, 3).map((c) => (
        <ServiceContent key={c.id} t={t} c={c} />
      ))}
      <FlowContent t={t} />
      <ObjectiveContent t={t} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ opened-card contents (board 2) */

const RideContent: React.FC<{ t: number }> = ({ t }) => {
  const frame = useCurrentFrame();
  const c = RIDE;
  const k = contentK(t, c) * (1 - ramp(t, CITY_AT - 0.3, CITY_AT + 0.2));
  if (k <= 0) return null;
  const rise = spr(frame, T0 + c.open + 0.3, { damping: 16 });
  const press = ramp(t, CITY_AT - 0.9, CITY_AT - 0.4);
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      <Headline t={t} at={c.open + 0.4} kicker="INDUSTRY" text="*Ride-hailing*" x={1360} y={300} size={80} width={500} />
      <Headline t={t} at={S("ridehail").start + 0.1} text="= booking a ride with a mobile app." x={1364} y={410} size={40} width={470} />
      <Phone x={1060} y={500 + (1 - rise) * 600} img="img/ride_booking.png" imgScale={1.07} rotY={-6} scale={0.92}>
        <div style={{ position: "absolute", left: 30, right: 30, bottom: 26, height: 64, borderRadius: 40, boxShadow: `0 0 0 ${press * 18}px rgba(0,177,79,${0.5 * (1 - press)}), 0 0 ${40 * press}px rgba(0,177,79,${0.8 * (1 - press)})` }} />
      </Phone>
    </div>
  );
};

const SuperContent: React.FC<{ t: number }> = ({ t }) => {
  const frame = useCurrentFrame();
  const c = CARDS2[1];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const rise = spr(frame, T0 + c.open + 0.3, { damping: 16 });
  const sup = S("superapp").start + 2.2;
  const tiles = ["Car", "Food", "Mart", "Express", "Pay", "Rewards"];
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      {tiles.map((l, i) => {
        const tk = spr(frame, T0 + sup - 0.3 + i * 0.08, { damping: 13 });
        const side = i % 2 === 0 ? -1 : 1;
        const row = Math.floor(i / 2);
        return (
          <div key={l} style={{ position: "absolute", left: 1060 + side * 265 * tk - 80, top: 300 + row * 180 + Math.sin(t * 2 + i) * 6, width: 160, display: "flex", justifyContent: "center", opacity: tk }}>
            <Chip style={{ fontSize: 24 }}>{l}</Chip>
          </div>
        );
      })}
      <Phone x={1060} y={500 + (1 - rise) * 600} img="img/app_home.png" imgScale={1.04} rotY={-8} rotX={4} fill scale={0.92} />
      <Headline t={t} at={c.open + 0.4} out={sup} kicker="WHAT IS GRAB?" text="A *technology* company." x={1420} y={360} size={58} width={440} />
      <Headline t={t} at={sup} kicker="PEOPLE CALL IT" text="The *Super* *App*." x={1420} y={360} size={88} width={440} />
    </div>
  );
};

const YearContent: React.FC<{ t: number }> = ({ t }) => {
  const frame = useCurrentFrame();
  const c = CARDS2[2];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const a = S("start").start;
  const m = S("myteksi").start;
  const yr = Math.round(lerp(2000, 2012, ramp(t, a + 0.3, a + 1.5)));
  const pin = spr(frame, T0 + a + 1.4, { damping: 12 });
  const old = ramp(t, m + 0.2, m + 0.7);
  const swap = ramp(t, m + 1.2, m + 1.8);
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 720, top: 130, fontFamily: FONT_MONO, fontSize: 22, letterSpacing: 5, color: C.greenHi }}>WHERE IT STARTED</div>
      <div style={{ position: "absolute", left: 700, top: 150, fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 250, letterSpacing: -10, color: "transparent", WebkitTextStroke: `3px ${C.greenHi}`, textShadow: "0 0 60px rgba(0,177,79,0.35)" }}>{yr}</div>
      <div style={{ position: "absolute", left: 720, top: 460, opacity: pin, transform: `translateY(${(1 - pin) * 30}px)` }}>
        <Chip style={{ fontSize: 34 }}>
          <PinIcon /> Kuala Lumpur, Malaysia
        </Chip>
      </div>
      <div style={{ position: "absolute", left: 720, top: 600, display: "flex", alignItems: "center", gap: 36, opacity: old }}>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 84, color: C.white, opacity: 1 - swap * 0.55, textDecoration: swap > 0.5 ? "line-through" : "none", textDecorationColor: C.greenHi }}>MyTeksi</div>
        <svg width={120} height={40} style={{ opacity: swap }}>
          <path d={`M0 20 L${100 * swap} 20`} stroke={C.greenHi} strokeWidth={5} strokeLinecap="round" />
          <path d="M90 8 L108 20 L90 32" stroke={C.greenHi} strokeWidth={5} fill="none" strokeLinecap="round" opacity={swap > 0.9 ? 1 : 0} />
        </svg>
        <div style={{ opacity: swap, transform: `scale(${0.7 + 0.3 * swap})` }}>
          <GrabLogo height={92} />
        </div>
      </div>
    </div>
  );
};

const FoundersContent: React.FC<{ t: number }> = ({ t }) => {
  const c = CARDS2[3];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const a = S("founders").start;
  const n1 = ramp(t, a + 0.8, a + 1.2);
  const n2 = ramp(t, a + 1.5, a + 1.9);
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 700, top: 130, width: 520, height: 720, borderRadius: 24, overflow: "hidden", boxShadow: "0 0 0 1.5px rgba(59,224,138,0.5), 0 40px 80px rgba(0,0,0,0.6)" }}>
        <Img src={staticFile("img/founders.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 70%", transform: `scale(${1.12 - ramp(t, c.open, c.close, (x) => x) * 0.08})`, filter: "contrast(1.06) brightness(0.95)" }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.4), transparent 30%, transparent 65%, rgba(0,30,15,0.6))" }} />
      </div>
      <div style={{ position: "absolute", left: 1420, top: 330, opacity: n1, transform: `translateX(${(1 - n1) * 30}px)` }}>
        <NameTag name="Anthony Tan" role="Co-founder" />
      </div>
      <div style={{ position: "absolute", left: 1420, top: 480, opacity: n2, transform: `translateX(${(1 - n2) * 30}px)` }}>
        <NameTag name="Tan Hooi Ling" role="Co-founder" />
      </div>
      <Headline t={t} at={c.open + 0.4} kicker="STARTED BY" text="The *founders*" x={1420} y={180} size={58} width={440} />
    </div>
  );
};

const HqContent: React.FC<{ t: number }> = ({ t }) => {
  const c = HQC;
  const k = contentK(t, c);
  if (k <= 0) return null;
  const cs = S("countries").start;
  const count = Math.round(lerp(1, 8, ramp(t, cs + 0.5, cs + 0.5 + 6 * 0.2 + 1.0, (x) => x)));
  const hqTag = ramp(t, c.open + 0.6, c.open + 1.0) * (1 - ramp(t, cs + 0.2, cs + 0.6));
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 1300, top: 560, opacity: hqTag, transform: `translateY(${(1 - hqTag) * 20}px)` }}>
        <Chip style={{ fontSize: 34, padding: "16px 26px" }}>
          <Dot /> HQ · <span style={{ color: C.greenHi }}>Singapore</span>
        </Chip>
      </div>
      <div style={{ position: "absolute", right: 70, top: 70, textAlign: "right", opacity: ramp(t, cs + 0.3, cs + 0.7) }}>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 150, lineHeight: 1, color: C.greenHi, textShadow: "0 0 50px rgba(59,224,138,0.5)" }}>{count}</div>
        <div style={{ fontFamily: FONT_MONO, fontSize: 20, letterSpacing: 4, color: C.white }}>COUNTRIES · SOUTHEAST ASIA</div>
      </div>
    </div>
  );
};

const MapLayer: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const cs = S("countries").start;
  const out = ramp(t, cs - 0.1, cs + 1.7, easeInOut);
  const zIn = 4.2;
  const zoom = Math.exp(lerp(Math.log(zIn), 0, out)) * lerp(1.08, 1, ramp(t, HQC.open, HQC.open + 2));
  const center: [number, number] = [lerp(SEA_HQ[0], 960, out), lerp(SEA_HQ[1], 540, out)];
  const screen: [number, number] = [lerp(1240, 960, out), lerp(470, 540, out)];
  return (
    <AbsoluteFill style={{ opacity: k }}>
      <SeaMap t={t} zoom={zoom} center={center} screen={screen} hqK={ramp(t, HQC.open + 0.3, HQC.open + 0.7)} linesAt={cs + 0.5} highlight={ramp(t, cs + 0.4, cs + 2.5)} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 75% at 62% 50%, transparent 45%, rgba(0,0,0,0.75) 100%)" }} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ opened-card contents (board 3) */

const SERVICE_LINES: Record<string, string> = {
  mobility: "Getting people from A to B — cars, bikes and taxis.",
  deliveries: "Food and groceries delivered to your door.",
  financial: "Pay with GrabPay — cashless, in one app.",
};

const ServiceContent: React.FC<{ t: number; c: CardSpec }> = ({ t, c }) => {
  const k = contentK(t, c);
  if (k <= 0) return null;
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", left: OPEN.x + 50, top: OPEN.y + OPEN.h - 250, width: 900 }}>
      <div style={{ fontFamily: FONT_MONO, fontSize: 24, letterSpacing: 5, color: C.greenHi }}>{c.kicker}</div>
      <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 96, color: "#fff", lineHeight: 1, marginTop: 8, textShadow: "0 10px 40px rgba(0,0,0,0.6)" }}>{c.title}</div>
      <div style={{ fontFamily: FONT_HEAD, fontWeight: 600, fontSize: 32, color: "#dfeee6", marginTop: 14 }}>{SERVICE_LINES[c.id]}</div>
    </div>
  );
};

const FlowContent: React.FC<{ t: number }> = ({ t }) => {
  const frame = useCurrentFrame();
  const c = CARDS3[3];
  const k = contentK(t, c);
  if (k <= 0) return null;
  const is = S("is").start;
  const hub = { x: 1250, y: 560 };
  const out = { x: 1650, y: 560 };
  const isK = ramp(t, is, is + 0.6);
  const outK = ramp(t, is + 1.4, is + 2.2);
  const srcs = [
    { l: "GrabCar", img: "img/grabcar.jpg", x: 830 },
    { l: "GrabFood", img: "img/grabfood.jpg", x: 1250 },
    { l: "GrabPay", img: "img/grabpay.jpg", x: 1670 },
  ];
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {srcs.map((s, i) =>
          Array.from({ length: 14 }).map((_, j) => {
            const p = (frame / 38 + j / 14 + i * 0.13) % 1;
            const x = lerp(s.x, hub.x, p) + Math.sin(p * 9 + j) * 12 * (1 - p);
            const y = lerp(330, hub.y, p);
            return <rect key={`${i}-${j}`} x={x - 4} y={y - 4} width={8} height={8} rx={2} fill={j % 3 ? C.greenHi : "#fff"} opacity={Math.sin(p * Math.PI) * 0.9 * (1 - outK * 0.5)} />;
          }),
        )}
        <line x1={hub.x + 150} y1={hub.y} x2={lerp(hub.x + 150, out.x - 140, outK)} y2={out.y} stroke={C.greenHi} strokeWidth={4} opacity={outK} />
      </svg>
      {srcs.map((s) => (
        <div key={s.l} style={{ position: "absolute", left: s.x - 110, top: 150, width: 220, height: 170, borderRadius: 18, overflow: "hidden", boxShadow: "0 0 0 1.5px rgba(59,224,138,0.4)" }}>
          <Img src={staticFile(s.img)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, transparent 40%, rgba(0,10,5,0.9))" }} />
          <div style={{ position: "absolute", left: 14, bottom: 10, fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 24, color: "#fff" }}>{s.l}</div>
        </div>
      ))}
      <div
        style={{
          position: "absolute",
          left: hub.x - 150,
          top: hub.y - 75,
          width: 300,
          height: 150,
          borderRadius: 24,
          background: `rgba(0,${60 + isK * 117},${30 + isK * 49},0.92)`,
          border: "1.5px solid rgba(59,224,138,0.7)",
          boxShadow: `0 0 ${40 + isK * 60}px rgba(0,177,79,${0.3 + isK * 0.4})`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ fontFamily: FONT_MONO, fontSize: 17, letterSpacing: 3, color: "#dfffee" }}>{isK > 0.5 ? "MANAGED BY" : "EVERY DAY"}</div>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: isK > 0.5 ? 32 : 44, color: "#fff", textAlign: "center", lineHeight: 1.1 }}>{isK > 0.5 ? "Information Systems" : "Lots of data"}</div>
      </div>
      <div style={{ position: "absolute", left: out.x - 140, top: out.y - 40, opacity: outK, transform: `translateX(${(1 - outK) * 30}px)` }}>
        <Chip style={{ fontSize: 30, padding: "18px 26px", background: C.green, color: "#fff", border: "none" }}>Better decisions</Chip>
      </div>
    </div>
  );
};

const ObjectiveContent: React.FC<{ t: number }> = ({ t }) => {
  const c = CARDS3[4];
  const k = contentK(t, c);
  if (k <= 0) return null;
  return (
    <div style={{ opacity: k, zIndex: 6, position: "absolute", inset: 0 }}>
      <Headline t={t} at={c.open + 0.5} kicker="PROJECT OBJECTIVE" text="To study how *information* *systems* help Grab manage its business and make *better* *decisions*." x={720} y={300} size={64} width={1080} />
    </div>
  );
};

/* ------------------------------------------------------------------ end card */

const SceneNext: React.FC<{ t: number }> = ({ t }) => {
  const a = S("pass").start + 0.9;
  const k = ramp(t, a, a + 0.6);
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 1290, top: 380, opacity: k, transform: `translateX(${(1 - k) * 60}px)` }}>
      <div style={{ fontFamily: FONT_MONO, fontSize: 22, letterSpacing: 5, color: C.greenHi }}>UP NEXT →</div>
      <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 84, color: "#fff", lineHeight: 1 }}>Question 1</div>
      <div style={{ fontFamily: FONT_HEAD, fontWeight: 500, fontSize: 30, color: C.mute, marginTop: 12, width: 540 }}>IT &amp; telecommunication infrastructure</div>
    </div>
  );
};

