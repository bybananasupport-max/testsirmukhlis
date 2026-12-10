import React from "react";
import { FONT_HEAD, easeInOut, ramp } from "../theme";

/** Light green "iPhone glass" card styles shared by Q5 and the Conclusion. */
export const GLASS_BG = "linear-gradient(150deg, rgba(165,255,208,0.22) 0%, rgba(70,190,125,0.12) 48%, rgba(22,92,58,0.24) 100%)";
export const glass = (extra: React.CSSProperties = {}): React.CSSProperties => ({
  position: "absolute",
  borderRadius: 28,
  background: GLASS_BG,
  backdropFilter: "blur(26px) saturate(150%)",
  WebkitBackdropFilter: "blur(26px) saturate(150%)",
  border: "1.5px solid rgba(195,255,222,0.45)",
  boxShadow: "inset 0 1.5px 0 rgba(255,255,255,0.38), inset 0 -30px 60px rgba(0,30,15,0.18), 0 30px 80px rgba(0,0,0,0.45), 0 0 60px rgba(0,177,79,0.22)",
  ...extra,
});
export const white = (extra: React.CSSProperties = {}): React.CSSProperties => ({
  position: "absolute",
  borderRadius: 20,
  background: "#F5FAF7",
  boxShadow: "0 26px 60px rgba(0,0,0,0.38), 0 0 0 1px rgba(255,255,255,0.7)",
  overflow: "hidden",
  ...extra,
});
export const INK = "#0B1A12";
export const INK2 = "#4A5D53";
export const GDARK = "#00A24A";

export const Pill: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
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

/** Absolutely-placed element that rises in at `at` and leaves at `out`. */
export const Pop: React.FC<{ t: number; at: number; out?: number; style: React.CSSProperties; children?: React.ReactNode; dy?: number }> = ({ t, at, out = 1e9, style, children, dy = 26 }) => {
  const k = ramp(t, at, at + 0.45) * (1 - ramp(t, out - 0.3, out, easeInOut));
  if (k <= 0) return null;
  return <div style={{ ...style, opacity: k, transform: `translateY(${(1 - k) * dy}px) scale(${0.97 + 0.03 * k})` }}>{children}</div>;
};
