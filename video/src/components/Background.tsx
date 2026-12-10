import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, FPS, H, W, rnd } from "../theme";

/** Dark stage: radial green light, perspective floor grid, drifting dust, grain and vignette. */
export const Background: React.FC<{ glowX?: number; glowY?: number; glow?: number }> = ({ glowX = 0.62, glowY = 0.45, glow = 1 }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 55% 60% at ${glowX * 100}% ${glowY * 100}%, rgba(0,177,79,${0.22 * glow}) 0%, rgba(0,80,40,${0.1 * glow}) 40%, transparent 75%)`,
        }}
      />
      {/* perspective floor grid */}
      <div
        style={{
          position: "absolute",
          left: -W * 0.5,
          width: W * 2,
          top: H * 0.58,
          height: H * 1.2,
          transform: "perspective(900px) rotateX(68deg)",
          transformOrigin: "50% 0%",
          backgroundImage:
            "linear-gradient(rgba(59,224,138,0.10) 1.5px, transparent 1.5px), linear-gradient(90deg, rgba(59,224,138,0.10) 1.5px, transparent 1.5px)",
          backgroundSize: "90px 90px",
          backgroundPosition: `0px ${(t * 22) % 90}px`,
          maskImage: "linear-gradient(to bottom, rgba(0,0,0,0.0), rgba(0,0,0,0.9) 25%, rgba(0,0,0,0) 70%)",
          WebkitMaskImage: "linear-gradient(to bottom, rgba(0,0,0,0.0), rgba(0,0,0,0.9) 25%, rgba(0,0,0,0) 70%)",
        }}
      />
      {/* dust */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: 60 }).map((_, i) => {
          const x = (rnd(i) * W + t * (8 + rnd(i + 9) * 18)) % W;
          const y = (rnd(i + 3) * H - t * (4 + rnd(i + 5) * 10) + H * 10) % H;
          const r = 0.8 + rnd(i + 7) * 2.2;
          const o = 0.15 + 0.35 * (0.5 + 0.5 * Math.sin(t * (0.6 + rnd(i)) + i));
          return <circle key={i} cx={x} cy={y} r={r} fill={i % 4 === 0 ? C.greenHi : "#cfe9dc"} opacity={o * 0.6} />;
        })}
      </svg>
      <Grain />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 80% at 50% 50%, transparent 55%, rgba(0,0,0,0.75) 100%)" }} />
    </AbsoluteFill>
  );
};

export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.07 }) => {
  const f = useCurrentFrame();
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity, mixBlendMode: "overlay", pointerEvents: "none" }}>
      <filter id={`grain${f % 6}`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={f % 6} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#grain${f % 6})`} />
    </svg>
  );
};
