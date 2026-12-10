import React from "react";
import { OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import { C, FONT_MONO, FPS } from "../theme";

export type Box = { x: number; y: number; w: number; h: number; r?: number };

/**
 * Talking-head in a glowing glass frame.
 * `zoom` is the punch-in factor (1 = none), `focusY` is the vertical crop focus (0..1).
 */
export const Presenter: React.FC<{
  src: string;
  box: Box;
  zoom: number;
  opacity?: number;
  label?: string;
  startFromFrame: number;
  focusY?: number;
}> = ({ src, box, zoom, opacity = 1, label, startFromFrame, focusY = 0.26 }) => {
  const f = useCurrentFrame();
  const r = box.r ?? 30;
  const blink = Math.floor(f / (FPS * 0.6)) % 2 === 0;
  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        borderRadius: r,
        opacity,
        boxShadow: `0 0 0 1.5px rgba(59,224,138,0.55), 0 0 60px rgba(0,177,79,0.28), 0 40px 80px rgba(0,0,0,0.65)`,
        overflow: "hidden",
        background: "#0b0f0d",
      }}
    >
      <div style={{ position: "absolute", inset: 0, transform: `scale(${zoom})`, transformOrigin: `50% ${focusY * 100 + 6}%` }}>
        <OffthreadVideo
          src={staticFile(src)}
          startFrom={startFromFrame}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: `50% ${focusY * 100}%`,
            filter: "contrast(1.04)",
          }}
        />
      </div>
      {/* cinematic grade: cool shadows, darker wall, green bounce from below */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(4,10,8,0.55) 0%, rgba(4,10,8,0.05) 35%, rgba(4,10,8,0.0) 60%, rgba(0,60,30,0.35) 100%)",
          mixBlendMode: "multiply",
        }}
      />
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 70% 60% at 50% 40%, transparent 50%, rgba(0,0,0,0.55) 100%)" }} />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(110deg, rgba(255,255,255,0.07) 0%, transparent 30%)" }} />
      {label && (
        <div
          style={{
            position: "absolute",
            left: 18,
            top: 16,
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "7px 14px",
            borderRadius: 99,
            background: "rgba(0,0,0,0.45)",
            backdropFilter: "blur(6px)",
            color: C.white,
            fontFamily: FONT_MONO,
            fontSize: 17,
            letterSpacing: 1.5,
          }}
        >
          <span style={{ width: 10, height: 10, borderRadius: 10, background: blink ? C.greenHi : "rgba(59,224,138,0.3)", boxShadow: `0 0 10px ${C.greenHi}` }} />
          {label}
        </div>
      )}
    </div>
  );
};
