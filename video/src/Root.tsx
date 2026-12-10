import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import "@fontsource/jetbrains-mono/500.css";
import React from "react";
import { AbsoluteFill, Composition } from "remotion";
import { FPS, H, W } from "./theme";
import { Intro, INTRO_FRAMES } from "./intro/Intro";
import { Q5, Q5_FRAMES } from "./q5/Q5";
import { Conclusion, CONCL_FRAMES } from "./concl/Conclusion";

/** Renders a 1920x1080 scene into a 1280x720 frame. */
const At720 = (C: React.FC): React.FC => () => (
  <AbsoluteFill style={{ overflow: "hidden" }}>
    <div style={{ width: W, height: H, transform: "scale(0.6666667)", transformOrigin: "0 0" }}>
      <C />
    </div>
  </AbsoluteFill>
);
const Q5_720 = At720(Q5);
const Concl_720 = At720(Conclusion);

export const Root: React.FC = () => (
  <>
    <Composition id="Intro" component={Intro} durationInFrames={INTRO_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="Q5" component={Q5} durationInFrames={Q5_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="Q5-720" component={Q5_720} durationInFrames={Q5_FRAMES} fps={FPS} width={1280} height={720} />
    <Composition id="Conclusion" component={Conclusion} durationInFrames={CONCL_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="Conclusion-720" component={Concl_720} durationInFrames={CONCL_FRAMES} fps={FPS} width={1280} height={720} />
  </>
);
