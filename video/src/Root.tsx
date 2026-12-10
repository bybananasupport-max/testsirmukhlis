import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import "@fontsource/jetbrains-mono/500.css";
import React from "react";
import { Composition } from "remotion";
import { FPS, H, W } from "./theme";
import { Intro, INTRO_FRAMES } from "./intro/Intro";
import { Q5, Q5_FRAMES } from "./q5/Q5";

export const Root: React.FC = () => (
  <>
    <Composition id="Intro" component={Intro} durationInFrames={INTRO_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="Q5" component={Q5} durationInFrames={Q5_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
