import React from "react";
import map from "../data/sea-map.json";
import { C, FONT_HEAD, ramp } from "../theme";

type Pt = [number, number];

/**
 * Dark map of Southeast Asia (real borders). Camera: `zoom` around world point `center`,
 * drawn at screen point `screen`. `lineK(i)` / `pinK(i)` drive the 7 routes out of Singapore.
 */
export const SeaMap: React.FC<{
  t: number;
  zoom: number;
  center: Pt;
  screen: Pt;
  hqK: number;
  linesAt: number; // time the lines start leaving Singapore
  highlight: number; // 0..1 how strongly Grab countries are lit
}> = ({ t, zoom, center, screen, hqK, linesAt, highlight }) => {
  const hq = map.hq.xy as Pt;
  const pulse = (t * 1.2) % 1;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <radialGradient id="sea" cx="62%" cy="55%" r="70%">
          <stop offset="0%" stopColor="#06140e" />
          <stop offset="100%" stopColor="#020604" />
        </radialGradient>
        <filter id="mglow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.2" fill="rgba(59,224,138,0.10)" />
        </pattern>
      </defs>
      <rect width={1920} height={1080} fill="url(#sea)" />
      <rect width={1920} height={1080} fill="url(#dots)" />
      <g transform={`translate(${screen[0]} ${screen[1]}) scale(${zoom}) translate(${-center[0]} ${-center[1]})`}>
        {map.countries.map((c) => {
          const lit = c.grab ? highlight : 0;
          return (
            <path
              key={c.id + c.name}
              d={c.d}
              fill={c.grab ? `rgba(0,${70 + 60 * lit},${38 + 30 * lit},${0.55 + 0.25 * lit})` : "rgba(28,40,34,0.75)"}
              stroke={c.grab ? `rgba(59,224,138,${0.35 + 0.5 * lit})` : "rgba(120,150,135,0.18)"}
              strokeWidth={1.2}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
        {/* routes out of Singapore */}
        {map.pins.map((p, i) => {
          const xy = p.xy as Pt;
          const k = ramp(t, linesAt + i * 0.2, linesAt + i * 0.2 + 0.7);
          const mx = (hq[0] + xy[0]) / 2;
          const my = (hq[1] + xy[1]) / 2 - Math.hypot(xy[0] - hq[0], xy[1] - hq[1]) * 0.28;
          const d = `M${hq[0]} ${hq[1]} Q${mx} ${my} ${xy[0]} ${xy[1]}`;
          const len = Math.hypot(xy[0] - hq[0], xy[1] - hq[1]) * 1.25;
          const pk = ramp(t, linesAt + i * 0.2 + 0.6, linesAt + i * 0.2 + 1.0);
          return (
            <g key={p.name}>
              <path d={d} stroke={C.green} strokeWidth={7 / zoom} fill="none" opacity={0.5 * k} filter="url(#mglow)" strokeDasharray={len} strokeDashoffset={len * (1 - k)} />
              <path d={d} stroke={C.greenHi} strokeWidth={2.6 / zoom} fill="none" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - k)} />
              <MapPin xy={xy} k={pk} zoom={zoom} label={p.name} color={C.greenHi} />
            </g>
          );
        })}
        {/* HQ */}
        <g transform={`translate(${hq[0]} ${hq[1]}) scale(${1 / zoom})`} opacity={hqK}>
          <circle r={30 + pulse * 70} fill="none" stroke={C.greenHi} strokeWidth={3} opacity={(1 - pulse) * 0.8} />
          <circle r={18} fill={C.green} filter="url(#mglow)" />
          <circle r={11} fill="#fff" stroke={C.green} strokeWidth={4} />
          <text x={-26} y={44} textAnchor="end" fill="#fff" fontFamily={FONT_HEAD} fontWeight={800} fontSize={24} opacity={ramp(t, linesAt, linesAt + 0.5)} style={{ paintOrder: "stroke" }} stroke="rgba(0,0,0,0.7)" strokeWidth={5}>
            Singapore · HQ
          </text>
        </g>
      </g>
    </svg>
  );
};

const MapPin: React.FC<{ xy: Pt; k: number; zoom: number; label: string; color: string }> = ({ xy, k, zoom, label, color }) => (
  <g transform={`translate(${xy[0]} ${xy[1]}) scale(${1 / zoom})`} opacity={k}>
    <g transform={`translate(0 ${-(1 - k) * 30})`}>
      <path d="M0 0 C -9 -14 -14 -21 -14 -29 A 14 14 0 1 1 14 -29 C 14 -21 9 -14 0 0 Z" fill={color} stroke="#04120a" strokeWidth={2.5} />
      <circle cy={-29} r={5} fill="#04120a" />
      <text x={20} y={-22} fill="#fff" fontFamily={FONT_HEAD} fontWeight={700} fontSize={22} style={{ paintOrder: "stroke" }} stroke="rgba(0,0,0,0.7)" strokeWidth={5}>
        {label}
      </text>
    </g>
  </g>
);

export const SEA_HQ = map.hq.xy as Pt;
