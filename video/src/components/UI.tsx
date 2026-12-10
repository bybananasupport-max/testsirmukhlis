import React from "react";
import { Img, staticFile } from "remotion";
import { C, FONT_HEAD, FONT_MONO, ramp, easeInOut } from "../theme";

/** Kinetic headline: words rise out of blur one after another. Wrap words in *stars* to make them green. */
export const Headline: React.FC<{
  t: number;
  at: number;
  out?: number;
  kicker?: string;
  text: string;
  size?: number;
  x: number;
  y: number;
  width?: number;
  align?: "left" | "center";
}> = ({ t, at, out = 1e9, kicker, text, size = 78, x, y, width = 900, align = "left" }) => {
  const words = text.split(" ");
  const outK = ramp(t, out - 0.3, out, easeInOut);
  return (
    <div style={{ position: "absolute", left: x, top: y, width, textAlign: align, opacity: 1 - outK, transform: `translateY(${-outK * 20}px)` }}>
      {kicker && (
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: 20,
            letterSpacing: 4,
            color: C.greenHi,
            marginBottom: 14,
            opacity: ramp(t, at - 0.1, at + 0.3),
            transform: `translateX(${(1 - ramp(t, at - 0.1, at + 0.4)) * -20}px)`,
          }}
        >
          {kicker}
        </div>
      )}
      <div style={{ fontFamily: FONT_HEAD, fontWeight: 800, fontSize: size, lineHeight: 1.04, letterSpacing: -1.5, color: C.white }}>
        {words.map((w, i) => {
          const k = ramp(t, at + i * 0.07, at + i * 0.07 + 0.5);
          const green = w.startsWith("*");
          const clean = w.replace(/\*/g, "");
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                marginRight: "0.24em",
                opacity: k,
                transform: `translateY(${(1 - k) * 40}px)`,
                filter: `blur(${(1 - k) * 10}px)`,
                color: green ? C.greenHi : C.white,
                textShadow: green ? "0 0 30px rgba(59,224,138,0.45)" : "0 6px 30px rgba(0,0,0,0.5)",
              }}
            >
              {clean}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/** A phone body. Content is either a screenshot or children. */
export const Phone: React.FC<{
  x: number;
  y: number;
  scale?: number;
  img?: string;
  imgScale?: number;
  rotY?: number;
  rotX?: number;
  rotZ?: number;
  opacity?: number;
  children?: React.ReactNode;
  glow?: number;
  fill?: boolean;
}> = ({ x, y, scale = 1, img, imgScale = 1.07, rotY = 0, rotX = 0, rotZ = 0, opacity = 1, children, glow = 1, fill = false }) => {
  const w = 400;
  const h = 830;
  return (
    <div
      style={{
        position: "absolute",
        left: x - w / 2,
        top: y - h / 2,
        width: w,
        height: h,
        opacity,
        transform: `perspective(1800px) scale(${scale}) rotateX(${rotX}deg) rotateY(${rotY}deg) rotateZ(${rotZ}deg)`,
        borderRadius: 58,
        background: "linear-gradient(145deg, #2b3430, #0b0f0d 40%, #1a211e)",
        padding: 12,
        boxShadow: `0 0 0 2px rgba(255,255,255,0.08), 0 50px 120px rgba(0,0,0,0.7), 0 0 ${90 * glow}px rgba(0,177,79,${0.35 * glow})`,
      }}
    >
      <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 46, overflow: "hidden", background: "#f4f7f6" }}>
        {img && (
          <Img
            src={staticFile(img)}
            style={{ position: "absolute", left: 0, top: 0, width: "100%", transform: `scale(${imgScale})`, transformOrigin: "50% 0%" }}
          />
        )}
        {fill && <AppFill />}
        {children}
        <div style={{ position: "absolute", top: 12, left: "50%", marginLeft: -55, width: 110, height: 30, borderRadius: 20, background: "#060807" }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(120deg, rgba(255,255,255,0.18) 0%, transparent 25%)", pointerEvents: "none" }} />
      </div>
    </div>
  );
};

/** Grab-style wordmark rebuilt in type (not the official logo file). */
export const GrabMark: React.FC<{ size?: number; color?: string; glow?: number }> = ({ size = 160, color = C.green, glow = 1 }) => (
  <div
    style={{
      fontFamily: FONT_HEAD,
      fontWeight: 800,
      fontSize: size,
      letterSpacing: -size * 0.04,
      color,
      lineHeight: 1,
      textShadow: `0 0 ${size * 0.35 * glow}px rgba(0,177,79,${0.55 * glow})`,
    }}
  >
    Grab
  </div>
);

export const Chip: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 12,
      padding: "12px 20px",
      borderRadius: 18,
      background: "rgba(10,22,16,0.78)",
      border: "1px solid rgba(59,224,138,0.35)",
      boxShadow: "0 18px 40px rgba(0,0,0,0.45), 0 0 30px rgba(0,177,79,0.15)",
      color: C.white,
      fontFamily: FONT_HEAD,
      fontWeight: 700,
      fontSize: 26,
      backdropFilter: "blur(8px)",
      ...style,
    }}
  >
    {children}
  </div>
);

export const Dot: React.FC<{ size?: number; color?: string }> = ({ size = 12, color = C.greenHi }) => (
  <span style={{ width: size, height: size, borderRadius: size, background: color, boxShadow: `0 0 ${size}px ${color}`, display: "inline-block" }} />
);

/** Generic app content to fill the lower part of a cropped home-screen screenshot. */
const AppFill: React.FC = () => (
  <div style={{ position: "absolute", left: 0, right: 0, top: 575, bottom: 0, background: "#fff", fontFamily: "Inter", padding: "8px 18px" }}>
    <div style={{ fontWeight: 700, fontSize: 19, color: "#1b1f1d" }}>Popular near you</div>
    <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
      {["#e8f6ee", "#fff1e0", "#e9f1ff"].map((c, i) => (
        <div key={i} style={{ flex: 1, height: 84, borderRadius: 14, background: c, padding: 8 }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: i === 0 ? "#00B14F" : i === 1 ? "#ff9b3d" : "#4c8dff", opacity: 0.85 }} />
          <div style={{ marginTop: 8, height: 7, width: "80%", borderRadius: 4, background: "rgba(0,0,0,0.12)" }} />
          <div style={{ marginTop: 5, height: 7, width: "55%", borderRadius: 4, background: "rgba(0,0,0,0.08)" }} />
        </div>
      ))}
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 62, borderTop: "1px solid #e6ebe8", display: "flex", justifyContent: "space-around", alignItems: "center", background: "#fff" }}>
      {["Home", "Activity", "Payment", "Inbox", "Account"].map((l, i) => (
        <div key={l} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
          <div style={{ width: 20, height: 20, borderRadius: 6, background: i === 0 ? "#00B14F" : "#b9c3be" }} />
          <div style={{ fontSize: 10, color: i === 0 ? "#00B14F" : "#7b8681", fontWeight: 600 }}>{l}</div>
        </div>
      ))}
    </div>
  </div>
);

/** Grab logo (white), with optional green glow. Height in px; the mark is ~2.55:1. */
export const GrabLogo: React.FC<{ height?: number; glow?: number; style?: React.CSSProperties }> = ({ height = 120, glow = 1, style }) => (
  <Img
    src={staticFile("img/grab_logo_white.svg")}
    style={{
      height,
      width: height * 2.55,
      objectFit: "contain",
      filter: `drop-shadow(0 0 ${height * 0.18 * glow}px rgba(0,177,79,${0.9 * glow})) drop-shadow(0 0 ${height * 0.05}px rgba(255,255,255,${0.35 * glow}))`,
      ...style,
    }}
  />
);
