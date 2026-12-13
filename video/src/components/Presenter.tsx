import React from "react";
import { Img, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import { C, FONT_MONO, FPS } from "../theme";

export type Box = { x: number; y: number; w: number; h: number; r?: number };

/**
 * Talking-head in a glowing glass frame.
 * The source is shown wide (head to waist) and squeezed horizontally by `slim`
 * for a slimmer look. `zoom` is a gentle push (keep near 1).
 */
export const Presenter: React.FC<{
  src: string;
  box: Box;
  zoom?: number;
  opacity?: number;
  label?: string;
  slim?: number;
  posY?: number; // objectPosition Y in % (100 = keep bottom, crop the ceiling)
  plate?: string; // empty-room still shown behind the person (for person-only effects)
  personFx?: React.CSSProperties; // filter/opacity applied to the person layer only, the frame stays
}> = ({ src, box, zoom = 1, opacity = 1, label, slim = 0.93, posY = 100, plate, personFx }) => {
  const f = useCurrentFrame();
  const r = box.r ?? 30;
  const blink = Math.floor(f / (FPS * 0.6)) % 2 === 0;
  const widen = 1 / slim;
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
      <div
        style={{
          position: "absolute",
          top: 0,
          height: "100%",
          left: `${(-(widen - 1) / 2) * 100}%`,
          width: `${widen * 100}%`,
          transform: `scaleX(${slim}) scale(${zoom})`,
          transformOrigin: "50% 40%",
        }}
      >
        {plate && (
          <Img src={staticFile(plate)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: `50% ${posY}%` }} />
        )}
        <div style={{ position: "absolute", inset: 0, ...personFx }}>
          <OffthreadVideo
            src={staticFile(src)}
            style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `50% ${posY}%` }}
          />
        </div>
      </div>
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(4,10,8,0.45) 0%, rgba(4,10,8,0.0) 30%, rgba(0,0,0,0) 65%, rgba(0,50,25,0.35) 100%)" }} />
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 75% 65% at 50% 45%, transparent 55%, rgba(0,0,0,0.5) 100%)" }} />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(110deg, rgba(255,255,255,0.06) 0%, transparent 30%)" }} />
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
