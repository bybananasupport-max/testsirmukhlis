import React from "react";
import { C, FONT_BODY, ramp, easeInOut } from "../theme";

export type Sentence = { id: string; text: string; hl: string[]; start: number; end: number; speechEnd?: number };

/** Sentence subtitle. Words brighten as they are spoken (approximate, linear), key words in green. */
export const Caption: React.FC<{ sentences: Sentence[]; t: number; x?: number; width?: number; y?: number }> = ({
  sentences,
  t,
  x = 960,
  width = 1280,
  y = 968,
}) => {
  const s = sentences.find((q, i) => t >= q.start - 0.05 && t < (sentences[i + 1]?.start ?? q.end + 0.4));
  if (!s) return null;
  const words = s.text.split(" ");
  const inK = ramp(t, s.start - 0.05, s.start + 0.2);
  const nextStart = sentences[sentences.indexOf(s) + 1]?.start ?? s.end + 0.4;
  const outK = ramp(t, nextStart - 0.12, nextStart, easeInOut);
  const prog = (t - s.start) / Math.max(0.3, (s.speechEnd ?? s.end) - s.start - 0.15);
  return (
    <div
      style={{
        position: "absolute",
        left: x - width / 2,
        width,
        top: y,
        display: "flex",
        justifyContent: "center",
        opacity: inK * (1 - outK),
        transform: `translateY(${(1 - inK) * 14}px)`,
      }}
    >
      <div
        style={{
          padding: "12px 26px",
          borderRadius: 16,
          background: "rgba(2,6,4,0.62)",
          backdropFilter: "blur(8px)",
          border: "1px solid rgba(255,255,255,0.06)",
          fontFamily: FONT_BODY,
          fontWeight: 600,
          fontSize: 33,
          lineHeight: 1.3,
          textAlign: "center",
          color: C.white,
        }}
      >
        {words.map((w, i) => {
          const spoken = prog >= i / words.length;
          const isHl = s.hl.includes(w);
          return (
            <span key={i} style={{ color: isHl ? C.greenHi : C.white, opacity: spoken ? 1 : 0.42, textShadow: isHl ? "0 0 18px rgba(59,224,138,0.45)" : undefined }}>
              {w}
              {i < words.length - 1 ? " " : ""}
            </span>
          );
        })}
      </div>
    </div>
  );
};
