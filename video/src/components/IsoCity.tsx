import React from "react";
import { C, rnd } from "../theme";

const S = 110; // block size
const R = 46; // street width
const P = S + R;
const N = 8;

const iso = (x: number, y: number, z = 0): [number, number] => [(x - y) * 0.866, (x + y) * 0.5 - z];
const pts = (a: [number, number][]) => a.map((p) => p.join(",")).join(" ");

export type Route = [number, number][]; // street-grid intersections

export const routeWorld = (route: Route) => route.map(([gx, gy]) => [gx * P - R / 2, gy * P - R / 2] as [number, number]);

const along = (w: [number, number][], k: number): { p: [number, number]; seg: number } => {
  const lens = w.slice(1).map((q, i) => Math.hypot(q[0] - w[i][0], q[1] - w[i][1]));
  const total = lens.reduce((a, b) => a + b, 0);
  let d = Math.max(0, Math.min(1, k)) * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const f = lens[i] === 0 ? 0 : Math.min(1, d / lens[i]);
      return { p: [w[i][0] + (w[i + 1][0] - w[i][0]) * f, w[i][1] + (w[i + 1][1] - w[i][1]) * f], seg: i };
    }
    d -= lens[i];
  }
  return { p: w[w.length - 1], seg: lens.length - 1 };
};

/**
 * Night-time isometric city with a glowing route and a moving vehicle.
 * routeK: how much of the route is drawn (0..1). carK: vehicle position along it (0..1).
 */
export const IsoCity: React.FC<{
  width: number;
  height: number;
  t: number;
  route: Route;
  routeK: number;
  carK: number;
  zoom?: number;
  focus?: [number, number]; // world point to centre on
  showCar?: boolean;
  heat?: number; // demand heat blobs opacity
  pickupLabel?: string;
  dropLabel?: string;
}> = ({ width, height, t, route, routeK, carK, zoom = 1, focus, showCar = true, heat = 0, pickupLabel, dropLabel }) => {
  const world = routeWorld(route);
  const span = N * P;
  const fc = focus ?? [span / 2, span / 2];
  const [fx, fy] = iso(fc[0], fc[1]);

  // buildings
  const blocks: { i: number; j: number; h: number; tone: number }[] = [];
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const r = rnd(i * 31 + j * 7);
      blocks.push({ i, j, h: 18 + Math.pow(r, 1.6) * 150, tone: rnd(i * 13 + j * 17) });
    }
  blocks.sort((a, b) => a.i + a.j - (b.i + b.j));

  // route path in screen space
  const proj = world.map(([x, y]) => iso(x, y));
  const lens = proj.slice(1).map((q, i) => Math.hypot(q[0] - proj[i][0], q[1] - proj[i][1]));
  const total = lens.reduce((a, b) => a + b, 0);
  const d = "M" + proj.map((p) => p.join(" ")).join(" L");
  const car = along(world, carK);
  const [cx, cy] = iso(car.p[0], car.p[1]);
  const [px, py] = proj[0];
  const [dx, dy] = proj[proj.length - 1];
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);

  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
        <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="30" />
        </filter>
        <radialGradient id="ground" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#0d1c15" />
          <stop offset="100%" stopColor="#050a08" />
        </radialGradient>
      </defs>
      <g transform={`translate(${width / 2} ${height / 2}) scale(${zoom}) translate(${-fx} ${-fy})`}>
        {/* ground */}
        <polygon points={pts([iso(-R, -R), iso(span, -R), iso(span, span), iso(-R, span)])} fill="url(#ground)" />
        {/* street centre dashes */}
        {Array.from({ length: N + 1 }).map((_, g) => {
          const s = g * P - R / 2;
          const a1 = iso(s, -R), a2 = iso(s, span);
          const b1 = iso(-R, s), b2 = iso(span, s);
          return (
            <g key={g} stroke="rgba(160,200,180,0.10)" strokeWidth={1.5} strokeDasharray="8 14">
              <line x1={a1[0]} y1={a1[1]} x2={a2[0]} y2={a2[1]} />
              <line x1={b1[0]} y1={b1[1]} x2={b2[0]} y2={b2[1]} />
            </g>
          );
        })}
        {/* demand heat */}
        {heat > 0 &&
          [
            [2.5, 1.5, 1],
            [5.5, 4.5, 0.8],
            [1.5, 5.5, 0.6],
            [6.5, 1.5, 0.7],
          ].map(([gi, gj, k], i) => {
            const [hx, hy] = iso(gi * P, gj * P);
            return <ellipse key={i} cx={hx} cy={hy} rx={150 * k} ry={80 * k} fill={i % 2 ? "#ff8a3d" : C.green} opacity={heat * (0.35 + 0.15 * Math.sin(t * 3 + i))} filter="url(#soft)" />;
          })}
        {/* route glow + line */}
        <path d={d} stroke={C.green} strokeWidth={18} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.55} filter="url(#glow)" strokeDasharray={total} strokeDashoffset={total * (1 - routeK)} />
        <path d={d} stroke={C.greenHi} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={total} strokeDashoffset={total * (1 - routeK)} />
        {/* buildings */}
        {blocks.map(({ i, j, h, tone }) => {
          const x0 = i * P, y0 = j * P, x1 = x0 + S, y1 = y0 + S;
          const top = [iso(x0, y0, h), iso(x1, y0, h), iso(x1, y1, h), iso(x0, y1, h)];
          const faceA = [iso(x0, y1, 0), iso(x1, y1, 0), iso(x1, y1, h), iso(x0, y1, h)]; // y = max
          const faceB = [iso(x1, y0, 0), iso(x1, y1, 0), iso(x1, y1, h), iso(x1, y0, h)]; // x = max
          const base = 14 + tone * 10;
          const windows: React.ReactNode[] = [];
          const rows = Math.floor(h / 22);
          for (let r = 0; r < rows; r++)
            for (let c = 0; c < 4; c++) {
              const seed = i * 1000 + j * 100 + r * 10 + c;
              if (rnd(seed) > 0.42) continue;
              const flick = rnd(seed + 0.5) > 0.9 ? 0.5 + 0.5 * Math.sin(t * 7 + seed) : 1;
              const xa = x0 + 12 + c * 24, za = 10 + r * 22;
              windows.push(
                <polygon key={`a${seed}`} points={pts([iso(xa, y1, za), iso(xa + 10, y1, za), iso(xa + 10, y1, za + 10), iso(xa, y1, za + 10)])} fill={C.warm} opacity={0.75 * flick} />,
              );
              if (rnd(seed + 3) < 0.5)
                windows.push(
                  <polygon key={`b${seed}`} points={pts([iso(x1, xa - x0 + y0, za), iso(x1, xa - x0 + y0 + 10, za), iso(x1, xa - x0 + y0 + 10, za + 10), iso(x1, xa - x0 + y0, za + 10)])} fill={C.warm} opacity={0.5 * flick} />,
                );
            }
          return (
            <g key={`${i}-${j}`}>
              <polygon points={pts(faceA)} fill={`hsl(150 18% ${base * 0.55}%)`} />
              <polygon points={pts(faceB)} fill={`hsl(150 18% ${base * 0.35}%)`} />
              <polygon points={pts(top)} fill={`hsl(150 16% ${base * 0.85}%)`} stroke="rgba(59,224,138,0.18)" strokeWidth={1} />
              {windows}
            </g>
          );
        })}
        {/* route on top so it always reads */}
        <path d={d} stroke={C.greenHi} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.85} strokeDasharray={total} strokeDashoffset={total * (1 - routeK)} />
        {/* pickup & drop pins */}
        <Pin x={px} y={py} color="#3D8BFF" label={pickupLabel} k={Math.min(1, routeK * 6)} />
        <Pin x={dx} y={dy} color="#FF5B4B" label={dropLabel} k={routeK > 0.95 ? 1 : 0} labelLeft />
        {/* vehicle */}
        {showCar && (
          <g transform={`translate(${cx} ${cy})`}>
            <ellipse rx={46 + pulse * 18} ry={24 + pulse * 9} fill={C.green} opacity={0.25 * (1 - pulse) + 0.1} />
            <circle r={26} fill={C.green} filter="url(#glow)" opacity={0.9} />
            <circle r={20} fill={C.green} stroke="#fff" strokeWidth={4} />
            {/* tiny bike glyph */}
            <g transform="translate(-11 -7)" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round">
              <circle cx={3} cy={10} r={4} />
              <circle cx={19} cy={10} r={4} />
              <path d="M3 10 L9 3 L15 3 L19 10 M9 3 L12 10" />
            </g>
          </g>
        )}
      </g>
    </svg>
  );
};

const Pin: React.FC<{ x: number; y: number; color: string; label?: string; k: number; labelLeft?: boolean }> = ({ x, y, color, label, k, labelLeft }) => (
  <g transform={`translate(${x} ${y - (1 - k) * 40})`} opacity={k}>
    <ellipse rx={18} ry={8} fill="rgba(0,0,0,0.5)" />
    <path d="M0 0 C -14 -22 -22 -32 -22 -46 A 22 22 0 1 1 22 -46 C 22 -32 14 -22 0 0 Z" fill={color} stroke="#fff" strokeWidth={3} />
    <circle cy={-46} r={8} fill="#fff" />
    {label && (
      <g transform={`translate(${labelLeft ? -30 - (label.length * 13 + 36) : 30} -92)`}>
        <rect width={label.length * 13 + 36} height={44} rx={12} fill="rgba(8,16,12,0.9)" stroke="rgba(255,255,255,0.15)" />
        <text x={18} y={29} fill="#fff" fontFamily="Inter" fontWeight={600} fontSize={22}>
          {label}
        </text>
      </g>
    )}
  </g>
);
