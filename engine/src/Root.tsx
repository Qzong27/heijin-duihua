import React from "react";
import { Composition } from "remotion";
import { Main, WithStrip } from "./Main";
import { DUR, FPS } from "./lib";
import "./fonts";

// Film = 1920x1080 (通用: end screen = META.endButton). FilmBili = same film, end screen META.endButtonBili.
// Strip = 1920x1440 = film + 360 px storyboard strip (商单 / 制作过程展示). Add ?audio=false via props for silent stills.
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Film" component={Main} durationInFrames={DUR} fps={FPS} width={1920} height={1080} />
    <Composition id="FilmBili" component={Main} durationInFrames={DUR} fps={FPS} width={1920} height={1080} defaultProps={{ bili: true }} />
    <Composition id="Strip" component={WithStrip} durationInFrames={DUR} fps={FPS} width={1920} height={1440} />
  </>
);
