import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import data from "../data/intro.json";
import { Background, Grain } from "../components/Background";
import { Caption, Sentence } from "../components/Caption";
import { Box, Presenter } from "../components/Presenter";
import { IsoCity, Route } from "../components/IsoCity";
import { Chip, Dot, GrabMark, Headline, Phone } from "../components/UI";
import { C, FONT_HEAD, FONT_MONO, FPS, easeInOut, easeOut, lerp, ramp, rnd, spr, win } from "../theme";

const T0 = 4.5; // cold open length (s)
const TAIL = 1.4;
export const INTRO_FRAMES = Math.ceil((T0 + data.duration + TAIL) * FPS);

const SENT = data.sentences as Sentence[];
const S = (id: string) => {
  const s = SENT.find((q) => q.id === id);
  if (!s) throw new Error(id);
  return s;
};

// presenter layouts
const CENTER: Box = { x: 960 - 300, y: 105, w: 600, h: 800 };
const LEFT: Box = { x: 96, y: 140, w: 500, h: 700 };
const mixBox = (a: Box, b: Box, k: number): Box => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k) });

const presenterBox = (t: number): Box => {
  const toLeft = ramp(t, S("behind").start - 0.1, S("behind").start + 0.8, easeInOut);
  const toCenter = ramp(t, S("pass").start, S("pass").start + 0.9, easeInOut);
  return mixBox(mixBox(CENTER, LEFT, toLeft), CENTER, toCenter);
};

const ROUTE: Route = [
  [3, 7],
  [3, 5],
  [5, 5],
  [5, 3],
  [6, 3],
  [6, 1],
];

const SFX: [number, string, number][] = [
  [-0.75, "whoosh", 0.5],
  ...(["behind", "industry", "superapp", "start", "founders", "hq", "three", "data", "objective", "pass"] as const).map(
    (id) => [S(id).start - 0.25, "whoosh", 0.28] as [number, string, number],
  ),
  [S("ridehail").start + 1.2, "whoosh", 0.35],
  [S("myteksi").start + 1.2, "blip", 0.25],
  [S("mobility").start + 0.1, "blip", 0.2],
  [S("deliveries").start + 0.1, "blip", 0.2],
  [S("financial").start + 0.1, "blip", 0.2],
];

export const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const sec = frame / FPS;
  const t = sec - T0; // talk time
  const T0F = Math.round(T0 * FPS);

  // cuts -> alternate punch-in, plus slow push
  const segIdx = data.cuts.filter((c) => t >= c).length;
  const segStart = segIdx === 0 ? 0 : data.cuts[segIdx - 1];
  const nameZoom = win(t, S("name").start, S("name").end + 0.2, 0.5, 0.5) * 0.08;
  const zoom = 1 + (segIdx % 2) * 0.09 + Math.min(0.04, (t - segStart) * 0.004) + nameZoom;

  const box = presenterBox(t);
  const presIn = ramp(t, -0.35, 0.25);
  const endFade = ramp(t, data.duration + 0.2, data.duration + TAIL - 0.1, easeInOut);

  // city takes over the background between "ride-hailing means" and "super app"
  const cityStart = S("ridehail").start + 1.3;
  const cityK = win(t, cityStart, S("superapp").start + 0.4, 0.7, 0.6);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Background glowX={t < S("behind").start ? 0.5 : 0.65} glow={1 - cityK * 0.5} />

      {/* full-bleed live city behind everything */}
      {cityK > 0 && (
        <AbsoluteFill style={{ opacity: cityK }}>
          <IsoCity
            width={1920}
            height={1080}
            t={t}
            route={ROUTE}
            routeK={ramp(t, cityStart + 0.2, cityStart + 1.4)}
            carK={ramp(t, cityStart + 1.0, S("superapp").start + 0.6, (x) => x)}
            zoom={lerp(1.12, 0.95, ramp(t, cityStart, cityStart + 2.5))}
            focus={[541, 781]}
            pickupLabel="Pickup"
            dropLabel="Drop-off"
          />
          <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 70% at 60% 50%, transparent 40%, rgba(0,0,0,0.8) 100%)" }} />
          <div style={{ position: "absolute", right: 90, top: 90, opacity: ramp(t, cityStart + 1.0, cityStart + 1.4) }}>
            <Chip>
              <Dot /> Driver on the way · <span style={{ color: C.greenHi }}>3 min</span>
            </Chip>
          </div>
          <Headline t={t} at={cityStart + 0.3} kicker="LIVE · RIDE-HAILING" text="Book. Match. *Ride.*" x={720} y={760} size={70} width={1100} />
        </AbsoluteFill>
      )}

      <ColdOpen sec={sec} />

      <Scenes t={t} />

      {/* presenter */}
      <Sequence from={T0F} layout="none">
        <Presenter src="footage/intro_graded.mp4" box={box} zoom={zoom} opacity={presIn} startFromFrame={0} label="AMIINUL · INTRODUCTION" />
      </Sequence>

      <LowerThird t={t} />
      <Caption sentences={SENT} t={t} />

      {/* audio bed */}
      <Audio src={staticFile("audio/pad.wav")} volume={(f) => interpolate(f / FPS, [0, 1, T0 - 0.3, T0 + 0.5, T0 + data.duration, T0 + data.duration + TAIL], [0, 0.55, 0.55, 0.13, 0.13, 0], { extrapolateRight: "clamp" })} />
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

/* ---------------- cold open ---------------- */

const ColdOpen: React.FC<{ sec: number }> = ({ sec }) => {
  const frame = useCurrentFrame();
  if (sec > T0 + 0.3) return null;
  const lineK = ramp(sec, 0.35, 1.75, easeInOut);
  const burst = ramp(sec, 1.75, 2.6);
  const markK = spr(frame, 1.9, { damping: 14 });
  const subK = ramp(sec, 2.5, 3.1);
  const out = ramp(sec, 3.7, 4.6, easeInOut);
  const path = "M -60 700 L 420 700 L 560 560 L 820 560 L 900 540";
  const len = 1100;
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
          <circle key={i} cx={900} cy={540} r={burst * (220 + i * 160)} fill="none" stroke={C.greenHi} strokeWidth={3 - i} opacity={(1 - burst) * 0.8} />
        ))}
        <circle cx={900} cy={540} r={10 * (1 - burst)} fill="#fff" />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 380, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ transform: `scale(${0.8 + markK * 0.2})`, opacity: markK, filter: `blur(${(1 - markK) * 14}px)` }}>
          <GrabMark size={190} />
        </div>
        <div style={{ height: 4, width: 420 * ramp(sec, 2.2, 2.9), background: C.greenHi, boxShadow: `0 0 20px ${C.greenHi}`, borderRadius: 4, marginTop: 6 }} />
        <div style={{ marginTop: 34, fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 46, color: C.white, letterSpacing: 2, opacity: subK, transform: `translateY(${(1 - subK) * 16}px)` }}>
          The Invisible Network
        </div>
        <div style={{ marginTop: 16, fontFamily: FONT_MONO, fontSize: 20, color: C.mute, letterSpacing: 5, opacity: ramp(sec, 2.8, 3.3) }}>
          TTS1343 · INTRODUCTION TO INFORMATION SYSTEM
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- lower third ---------------- */

const LowerThird: React.FC<{ t: number }> = ({ t }) => {
  const a = S("name").start - 0.1;
  const k = win(t, a, S("industry").start + 1.6, 0.6, 0.4);
  if (k <= 0) return null;
  const bar = ramp(t, a, a + 0.5);
  return (
    <div style={{ position: "absolute", left: 70, top: 700, opacity: k, transform: `translateX(${(1 - ramp(t, a, a + 0.6)) * -40}px)` }}>
      <div style={{ display: "flex", alignItems: "stretch", gap: 0, filter: "drop-shadow(0 20px 40px rgba(0,0,0,0.6))" }}>
        <div style={{ width: 8, background: C.green, borderRadius: 4, boxShadow: `0 0 20px ${C.green}`, transform: `scaleY(${bar})` }} />
        <div style={{ background: "rgba(6,14,10,0.92)", padding: "16px 26px", borderRadius: "0 16px 16px 0", border: "1px solid rgba(59,224,138,0.25)", borderLeft: "none" }}>
          <div style={{ fontFamily: FONT_MONO, fontSize: 16, letterSpacing: 3, color: C.greenHi }}>PREPARED &amp; PRESENTED BY</div>
          <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 30, color: C.white, marginTop: 6 }}>Muhammad Amiinul Mubaarak bin Abdul Ghani</div>
          <div style={{ fontFamily: FONT_MONO, fontSize: 18, color: C.mute, marginTop: 6, letterSpacing: 1 }}>ID: ASK261210160 · Introduction</div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- scenes on the right ---------------- */

const VX = 1240; // centre of the visual area when presenter is on the left

const Scenes: React.FC<{ t: number }> = ({ t }) => {
  const frame = useCurrentFrame();
  return (
    <>
      {/* course label during greeting */}
      <div
        style={{
          position: "absolute",
          top: 44,
          width: "100%",
          textAlign: "center",
          fontFamily: FONT_MONO,
          fontSize: 18,
          letterSpacing: 5,
          color: C.mute,
          opacity: win(t, -0.2, S("behind").start, 0.5, 0.4),
        }}
      >
        GRAB · THE INVISIBLE NETWORK · INTRODUCTION
      </div>

      <HookChips t={t} />
      <SceneBehind t={t} frame={frame} />
      <SceneRide t={t} frame={frame} />
      <SceneSuperApp t={t} frame={frame} />
      <Scene2012 t={t} frame={frame} />
      <SceneFounders t={t} />
      <SceneCountries t={t} frame={frame} />
      <SceneServices t={t} frame={frame} />
      <SceneData t={t} />
      <SceneObjective t={t} />
      <SceneNext t={t} />
    </>
  );
};

const HookChips: React.FC<{ t: number }> = ({ t }) => {
  const s = S("hook");
  const k = win(t, s.start + 0.6, S("behind").start + 0.2, 0.5, 0.4);
  if (k <= 0) return null;
  const a = ramp(t, s.start + 0.6, s.start + 1.2);
  const b = ramp(t, s.start + 1.7, s.start + 2.3);
  const fl = Math.sin(t * 1.6) * 8;
  return (
    <div style={{ opacity: k }}>
      <div style={{ position: "absolute", left: 230, top: 360 + fl, opacity: a, transform: `translateX(${(1 - a) * -60}px) rotate(-3deg)` }}>
        <Chip style={{ fontSize: 34, padding: "18px 28px" }}>
          <CarIcon /> Go to class?
        </Chip>
      </div>
      <div style={{ position: "absolute", left: 1330, top: 520 - fl, opacity: b, transform: `translateX(${(1 - b) * 60}px) rotate(3deg)` }}>
        <Chip style={{ fontSize: 34, padding: "18px 28px" }}>
          <BowlIcon /> Order food?
        </Chip>
      </div>
    </div>
  );
};

const SceneBehind: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const a = S("behind").start;
  const end = S("industry").start;
  const k = win(t, a, end + 0.3, 0.5, 0.5);
  if (k <= 0) return null;
  const rise = spr(frame, (T0 + a + 0.15), { damping: 16 });
  const drop = ramp(t, end - 0.2, end + 0.4, easeInOut);
  const px = 1080, py = 520;
  const nodes = [
    { l: "Users", x: 760, y: 250 },
    { l: "Drivers", x: 1420, y: 230 },
    { l: "Payments", x: 1450, y: 690 },
    { l: "Merchants", x: 1450, y: 840 },
  ];
  return (
    <div style={{ opacity: k }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {nodes.map((n, i) => {
          const lk = ramp(t, a + 0.6 + i * 0.25, a + 1.3 + i * 0.25);
          const dash = (frame * 3) % 40;
          return (
            <g key={i} opacity={lk}>
              <line x1={px} y1={py} x2={lerp(px, n.x, lk)} y2={lerp(py, n.y, lk)} stroke={C.greenHi} strokeWidth={2} strokeDasharray="6 14" strokeDashoffset={-dash} opacity={0.7} />
              <circle cx={lerp(px, n.x, (frame / 40 + i * 0.3) % 1)} cy={lerp(py, n.y, (frame / 40 + i * 0.3) % 1)} r={5} fill={C.greenHi} opacity={lk} />
            </g>
          );
        })}
      </svg>
      {nodes.map((n, i) => {
        const lk = ramp(t, a + 0.9 + i * 0.25, a + 1.4 + i * 0.25);
        return (
          <div key={i} style={{ position: "absolute", left: n.x - 90, top: n.y - 28, width: 180, display: "flex", justifyContent: "center", opacity: lk, transform: `scale(${0.8 + 0.2 * lk})` }}>
            <Chip style={{ fontSize: 22, padding: "10px 18px" }}>
              <Dot size={10} />
              {n.l}
            </Chip>
          </div>
        );
      })}
      <Phone x={px} y={py + (1 - rise) * 700 + drop * 900} img="img/app_home.png" imgScale={1.04} rotY={-8} rotX={4} glow={1} fill />
      <Headline t={t} at={a + 0.3} out={end} kicker="TODAY" text="The *information* *system* behind it." x={1380} y={380} size={62} width={480} />
    </div>
  );
};

const SceneRide: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const a = S("industry").start;
  const b = S("ridehail").start;
  const cityStart = b + 1.3;
  const k = win(t, a, cityStart + 0.6, 0.4, 0.6);
  if (k <= 0) return null;
  const rise = spr(frame, T0 + a + 0.1, { damping: 16 });
  const dive = ramp(t, cityStart - 0.2, cityStart + 0.6, easeInOut);
  const press = ramp(t, b + 0.6, b + 1.2);
  return (
    <div style={{ opacity: k }}>
      <div style={{ opacity: 1 - dive }}>
        <Headline t={t} at={a + 0.2} kicker="INDUSTRY" text="*Ride-hailing*" x={1380} y={330} size={84} width={520} />
        <Headline t={t} at={b + 0.1} text="= booking a ride with a mobile app." x={1384} y={450} size={40} width={470} />
      </div>
      <div style={{ transform: `scale(${1 + dive * 1.6})`, transformOrigin: "1080px 430px", opacity: 1 - dive }}>
        <Phone x={1080} y={540 + (1 - rise) * 700} img="img/ride_booking.png" imgScale={1.07} rotY={-6}>
          {/* book button press */}
          <div
            style={{
              position: "absolute",
              left: 30,
              right: 30,
              bottom: 26,
              height: 64,
              borderRadius: 40,
              boxShadow: `0 0 0 ${press * 18}px rgba(0,177,79,${0.5 * (1 - press)}), 0 0 ${40 * press}px rgba(0,177,79,${0.8 * (1 - press)})`,
            }}
          />
        </Phone>
      </div>
    </div>
  );
};

const SceneSuperApp: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const a = S("superapp").start;
  const end = S("start").start;
  const k = win(t, a, end + 0.2, 0.4, 0.5);
  if (k <= 0) return null;
  const rise = spr(frame, T0 + a + 0.1, { damping: 16 });
  const sup = a + 1.9; // "...call it a super app"
  const tiles = ["Car", "Food", "Mart", "Express", "Pay", "Rewards"];
  return (
    <div style={{ opacity: k }}>
      {tiles.map((l, i) => {
        const tk = spr(frame, T0 + sup - 0.2 + i * 0.08, { damping: 13 });
        const side = i % 2 === 0 ? -1 : 1;
        const row = Math.floor(i / 2);
        const x = 1080 + side * 275 * tk;
        const y = 330 + row * 190 + Math.sin(t * 2 + i) * 6;
        return (
          <div key={l} style={{ position: "absolute", left: x - 80, top: y - 30, width: 160, display: "flex", justifyContent: "center", opacity: tk }}>
            <Chip style={{ fontSize: 24 }}>{l}</Chip>
          </div>
        );
      })}
      <Phone x={1080} y={520 + (1 - rise) * 700} img="img/app_home.png" imgScale={1.04} rotY={-8} rotX={4} fill />
      <Headline t={t} at={a + 0.15} out={sup} kicker="WHAT IS GRAB?" text="A *technology* company." x={1440} y={380} size={60} width={460} />
      <Headline t={t} at={sup} kicker="PEOPLE CALL IT" text="The *Super* *App*." x={1440} y={380} size={92} width={440} />
    </div>
  );
};

const Scene2012: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const a = S("start").start;
  const m = S("myteksi").start;
  const end = S("founders").start;
  const k = win(t, a, end + 0.2, 0.4, 0.4);
  if (k <= 0) return null;
  const yr = Math.round(lerp(2000, 2012, ramp(t, a + 0.2, a + 1.4)));
  const pin = spr(frame, T0 + a + 1.3, { damping: 12 });
  const old = ramp(t, m + 0.3, m + 0.8);
  const swap = ramp(t, m + 1.3, m + 1.9);
  return (
    <div style={{ opacity: k }}>
      <div style={{ position: "absolute", left: 700, top: 150, fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 260, letterSpacing: -10, color: "transparent", WebkitTextStroke: `3px ${C.greenHi}`, textShadow: "0 0 60px rgba(0,177,79,0.35)", opacity: ramp(t, a, a + 0.4) }}>
        {yr}
      </div>
      <div style={{ position: "absolute", left: 720, top: 470, opacity: pin, transform: `translateY(${(1 - pin) * 30}px)` }}>
        <Chip style={{ fontSize: 34 }}>
          <PinIcon /> Kuala Lumpur, Malaysia
        </Chip>
      </div>
      {/* MyTeksi -> Grab */}
      <div style={{ position: "absolute", left: 720, top: 620, display: "flex", alignItems: "center", gap: 36, opacity: old }}>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 84, color: C.white, opacity: 1 - swap * 0.55, textDecoration: swap > 0.5 ? "line-through" : "none", textDecorationColor: C.greenHi }}>
          MyTeksi
        </div>
        <svg width={120} height={40} style={{ opacity: swap }}>
          <path d={`M0 20 L${100 * swap} 20`} stroke={C.greenHi} strokeWidth={5} strokeLinecap="round" />
          <path d="M90 8 L108 20 L90 32" stroke={C.greenHi} strokeWidth={5} fill="none" strokeLinecap="round" opacity={swap > 0.9 ? 1 : 0} />
        </svg>
        <div style={{ opacity: swap, transform: `scale(${0.7 + 0.3 * swap})` }}>
          <GrabMark size={100} />
        </div>
      </div>
    </div>
  );
};

const SceneFounders: React.FC<{ t: number }> = ({ t }) => {
  const a = S("founders").start;
  const end = S("hq").start;
  const k = win(t, a, end + 0.2, 0.4, 0.4);
  if (k <= 0) return null;
  const n1 = ramp(t, a + 0.8, a + 1.2);
  const n2 = ramp(t, a + 1.5, a + 1.9);
  return (
    <div style={{ opacity: k }}>
      <div
        style={{
          position: "absolute",
          left: 850,
          top: 110,
          width: 500,
          height: 740,
          borderRadius: 28,
          overflow: "hidden",
          boxShadow: "0 0 0 1.5px rgba(59,224,138,0.5), 0 50px 100px rgba(0,0,0,0.7), 0 0 80px rgba(0,177,79,0.25)",
          transform: `translateY(${(1 - ramp(t, a, a + 0.6)) * 60}px)`,
        }}
      >
        <Img src={staticFile("img/founders.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 70%", transform: `scale(${1.15 - ramp(t, a, end, (x) => x) * 0.1})`, filter: "contrast(1.08) brightness(0.92)" }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.5), transparent 35%, transparent 60%, rgba(0,30,15,0.7))" }} />
      </div>
      <div style={{ position: "absolute", left: 1390, top: 250, opacity: n1, transform: `translateX(${(1 - n1) * 30}px)` }}>
        <NameTag name="Anthony Tan" role="Co-founder" />
      </div>
      <div style={{ position: "absolute", left: 1390, top: 400, opacity: n2, transform: `translateX(${(1 - n2) * 30}px)` }}>
        <NameTag name="Tan Hooi Ling" role="Co-founder" />
      </div>
      <Headline t={t} at={a + 0.1} kicker="STARTED BY" text="The *founders*" x={1390} y={130} size={52} width={480} />
    </div>
  );
};

const COUNTRIES = ["Malaysia", "Singapore", "Indonesia", "Thailand", "Vietnam", "Philippines", "Myanmar", "Cambodia"];

const SceneCountries: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const a = S("hq").start;
  const c = S("countries").start;
  const end = S("three").start;
  const k = win(t, a, end + 0.2, 0.4, 0.4);
  if (k <= 0) return null;
  const cx = 1180, cy = 480;
  const hub = spr(frame, T0 + a + 0.2, { damping: 12 });
  const count = Math.round(lerp(0, 8, ramp(t, c + 0.3, c + 2.0, (x) => x)));
  return (
    <div style={{ opacity: k }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {COUNTRIES.map((_, i) => {
          const ang = (i / 8) * Math.PI * 2 - Math.PI / 2;
          const x = cx + Math.cos(ang) * 400, y = cy + Math.sin(ang) * 300;
          const lk = ramp(t, c + 0.3 + i * 0.2, c + 0.8 + i * 0.2);
          const pk = (frame / 45 + rnd(i)) % 1;
          return (
            <g key={i} opacity={lk}>
              <line x1={cx} y1={cy} x2={lerp(cx, x, lk)} y2={lerp(cy, y, lk)} stroke={C.greenHi} strokeWidth={2} opacity={0.5} />
              <circle cx={lerp(cx, x, pk)} cy={lerp(cy, y, pk)} r={4} fill={C.greenHi} />
            </g>
          );
        })}
        {[0, 1].map((i) => (
          <circle key={i} cx={cx} cy={cy} r={60 + ((frame * 1.5 + i * 60) % 120)} fill="none" stroke={C.green} strokeWidth={2} opacity={(1 - ((frame * 1.5 + i * 60) % 120) / 120) * 0.6 * hub} />
        ))}
      </svg>
      <div style={{ position: "absolute", left: cx - 110, top: cy - 110, width: 220, height: 220, borderRadius: 220, background: "radial-gradient(circle, rgba(0,177,79,0.9), rgba(0,90,45,0.9))", boxShadow: "0 0 80px rgba(0,177,79,0.6)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transform: `scale(${hub})` }}>
        <div style={{ fontFamily: FONT_MONO, fontSize: 16, letterSpacing: 3, color: "#dfffee" }}>HEAD OFFICE</div>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 34, color: "#fff" }}>Singapore</div>
      </div>
      {COUNTRIES.map((n, i) => {
        const ang = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(ang) * 400, y = cy + Math.sin(ang) * 300;
        const lk = ramp(t, c + 0.6 + i * 0.2, c + 1.0 + i * 0.2);
        return (
          <div key={n} style={{ position: "absolute", left: x - 100, top: y - 26, width: 200, display: "flex", justifyContent: "center", opacity: lk, transform: `scale(${0.7 + 0.3 * lk})` }}>
            <Chip style={{ fontSize: 22, padding: "9px 16px" }}>{n}</Chip>
          </div>
        );
      })}
      <div style={{ position: "absolute", right: 70, top: 70, textAlign: "right", opacity: ramp(t, c, c + 0.4) }}>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 150, lineHeight: 1, color: C.greenHi, textShadow: "0 0 50px rgba(59,224,138,0.5)" }}>{count}</div>
        <div style={{ fontFamily: FONT_MONO, fontSize: 20, letterSpacing: 4, color: C.white }}>COUNTRIES · SOUTHEAST ASIA</div>
      </div>
    </div>
  );
};

const SERVICES = [
  { id: "mobility", kicker: "01 · MOBILITY", title: "GrabCar", img: "img/grabcar.jpg", pos: "35% 50%" },
  { id: "deliveries", kicker: "02 · DELIVERIES", title: "GrabFood · GrabMart", img: "img/grabfood.jpg", pos: "45% 40%" },
  { id: "financial", kicker: "03 · FINANCIAL", title: "GrabPay", img: "img/grabpay.jpg", pos: "55% 50%" },
];

const SceneServices: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const a = S("three").start;
  const d = S("data").start;
  const end = S("objective").start;
  const k = win(t, a, end + 0.2, 0.4, 0.5);
  if (k <= 0) return null;
  const up = ramp(t, d - 0.1, d + 0.8, easeInOut); // shrink to make room for data flow
  return (
    <div style={{ opacity: k }}>
      <div style={{ opacity: 1 - up }}>
        <Headline t={t} at={a + 0.1} kicker="WHAT GRAB DOES" text="*Three* types of service." x={700} y={70} size={60} width={1100} />
      </div>
      {SERVICES.map((s, i) => {
        const st = S(s.id).start;
        const sk = spr(frame, T0 + st, { damping: 15 });
        const baseX = 700 + i * 385;
        const x = lerp(baseX, 760 + i * 360, up);
        const y = lerp(230, 90, up);
        const sc = lerp(1, 0.62, up);
        const active = win(t, st, (SERVICES[i + 1] ? S(SERVICES[i + 1].id).start : d) + 0.05, 0.3, 0.3);
        return (
          <div
            key={s.id}
            style={{
              position: "absolute",
              left: x,
              top: y + (1 - sk) * 120,
              width: 360,
              height: 520,
              transform: `scale(${sc})`,
              transformOrigin: "0 0",
              opacity: sk,
              borderRadius: 26,
              overflow: "hidden",
              boxShadow: `0 0 0 ${1.5 + active * 1.5}px rgba(59,224,138,${0.35 + active * 0.5}), 0 40px 80px rgba(0,0,0,0.6), 0 0 ${60 * active}px rgba(0,177,79,0.5)`,
            }}
          >
            <Img src={staticFile(s.img)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: s.pos, transform: `scale(${1.12 - ramp(t, st, st + 6, (x) => x) * 0.08})` }} />
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, transparent 40%, rgba(0,12,6,0.92) 100%)" }} />
            <div style={{ position: "absolute", left: 24, bottom: 24, right: 24 }}>
              <div style={{ fontFamily: FONT_MONO, fontSize: 17, letterSpacing: 3, color: C.greenHi }}>{s.kicker}</div>
              <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 36, color: "#fff", marginTop: 6 }}>{s.title}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const SceneData: React.FC<{ t: number }> = ({ t }) => {
  const frame = useCurrentFrame();
  const a = S("data").start;
  const is = S("is").start;
  const end = S("objective").start;
  const k = win(t, a + 0.4, end + 0.2, 0.5, 0.5);
  if (k <= 0) return null;
  const hub = { x: 1190, y: 690 };
  const out = { x: 1650, y: 690 };
  const hubK = ramp(t, a + 0.5, a + 1.1);
  const isK = ramp(t, is, is + 0.6);
  const outK = ramp(t, is + 1.4, is + 2.2);
  const sources = [0, 1, 2].map((i) => ({ x: 760 + i * 360 + 112, y: 90 + 325 }));
  return (
    <div style={{ opacity: k }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {sources.map((s, i) =>
          Array.from({ length: 14 }).map((_, j) => {
            const p = ((frame / 38 + j / 14 + i * 0.13) % 1);
            const x = lerp(s.x, hub.x, p) + Math.sin(p * 9 + j) * 12 * (1 - p);
            const y = lerp(s.y, hub.y, p);
            return <rect key={`${i}-${j}`} x={x - 4} y={y - 4} width={8} height={8} rx={2} fill={j % 3 ? C.greenHi : "#fff"} opacity={hubK * Math.sin(p * Math.PI) * 0.9} />;
          }),
        )}
        <line x1={hub.x + 130} y1={hub.y} x2={lerp(hub.x + 130, out.x - 150, outK)} y2={out.y} stroke={C.greenHi} strokeWidth={4} opacity={outK} />
      </svg>
      <div
        style={{
          position: "absolute",
          left: hub.x - 130,
          top: hub.y - 70,
          width: 260,
          height: 140,
          borderRadius: 24,
          background: `rgba(0,${60 + isK * 117},${30 + isK * 49},0.92)`,
          border: "1.5px solid rgba(59,224,138,0.7)",
          boxShadow: `0 0 ${40 + isK * 60}px rgba(0,177,79,${0.3 + isK * 0.4})`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          transform: `scale(${0.85 + 0.15 * hubK})`,
          opacity: hubK,
        }}
      >
        <div style={{ fontFamily: FONT_MONO, fontSize: 16, letterSpacing: 3, color: "#dfffee" }}>{isK > 0.5 ? "PROCESSED BY" : "RAW"}</div>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: isK > 0.5 ? 28 : 40, color: "#fff", textAlign: "center", lineHeight: 1.1 }}>
          {isK > 0.5 ? "Information Systems" : "DATA"}
        </div>
      </div>
      <div style={{ position: "absolute", left: out.x - 150, top: out.y - 40, opacity: outK, transform: `translateX(${(1 - outK) * 30}px)` }}>
        <Chip style={{ fontSize: 30, padding: "18px 26px", background: C.green, color: "#fff", border: "none" }}>Better decisions</Chip>
      </div>
      <div style={{ position: "absolute", left: 700, top: 560, opacity: ramp(t, a + 0.6, a + 1.0) * (1 - isK) }}>
        <div style={{ fontFamily: FONT_MONO, fontSize: 18, letterSpacing: 4, color: C.greenHi }}>EVERY DAY</div>
        <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 54, color: "#fff" }}>A lot of data.</div>
      </div>
    </div>
  );
};

const SceneObjective: React.FC<{ t: number }> = ({ t }) => {
  const a = S("objective").start;
  const end = S("pass").start;
  const k = win(t, a, end + 0.3, 0.5, 0.5);
  if (k <= 0) return null;
  return (
    <div style={{ opacity: k }}>
      <div
        style={{
          position: "absolute",
          left: 680,
          top: 250,
          width: 1150,
          height: 400,
          borderRadius: 32,
          background: "linear-gradient(160deg, rgba(10,30,20,0.85), rgba(4,10,8,0.85))",
          border: "1.5px solid rgba(59,224,138,0.35)",
          boxShadow: "0 50px 100px rgba(0,0,0,0.6), 0 0 80px rgba(0,177,79,0.15)",
          transform: `translateY(${(1 - ramp(t, a, a + 0.6)) * 40}px)`,
        }}
      />
      <Headline
        t={t}
        at={a + 0.4}
        kicker="PROJECT OBJECTIVE"
        text="To study how *information* *systems* help Grab manage its business and make *better* *decisions*."
        x={760}
        y={315}
        size={58}
        width={1000}
      />
    </div>
  );
};

const SceneNext: React.FC<{ t: number }> = ({ t }) => {
  const a = S("pass").start + 1.2;
  const k = ramp(t, a, a + 0.6);
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 1300, top: 400, opacity: k, transform: `translateX(${(1 - k) * 60}px)` }}>
      <div style={{ fontFamily: FONT_MONO, fontSize: 20, letterSpacing: 5, color: C.greenHi }}>UP NEXT →</div>
      <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 80, color: "#fff", lineHeight: 1 }}>Question 1</div>
      <div style={{ fontFamily: FONT_HEAD, fontWeight: 500, fontSize: 28, color: C.mute, marginTop: 12, width: 520 }}>IT &amp; telecommunication infrastructure</div>
    </div>
  );
};

/* ---------------- small bits ---------------- */

const NameTag: React.FC<{ name: string; role: string }> = ({ name, role }) => (
  <div style={{ background: "rgba(6,14,10,0.9)", border: "1px solid rgba(59,224,138,0.35)", borderRadius: 18, padding: "16px 24px", boxShadow: "0 20px 40px rgba(0,0,0,0.5)" }}>
    <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 36, color: "#fff" }}>{name}</div>
    <div style={{ fontFamily: FONT_MONO, fontSize: 18, letterSpacing: 3, color: C.greenHi, marginTop: 4 }}>{role.toUpperCase()}</div>
  </div>
);

const CarIcon = () => (
  <svg width={38} height={26} viewBox="0 0 38 26">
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
  <svg width={26} height={34} viewBox="0 0 26 34">
    <path d="M13 33 C 5 22 1 17 1 12 A 12 12 0 1 1 25 12 C 25 17 21 22 13 33 Z" fill="#FF5B4B" />
    <circle cx={13} cy={12} r={5} fill="#fff" />
  </svg>
);
