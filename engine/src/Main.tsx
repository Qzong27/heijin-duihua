import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { Background } from "./Background";
import { Captions } from "./Captions";
import { ChapterCards, TitleCard } from "./Cards";
import { Ending, Thesis } from "./End";
import { Hook } from "./Hook";
import { Layer } from "./Layers";
import { Strip } from "./Strip";
import { C, DUR, HAN, META, NL, clamp01 } from "./lib";

// The film (1920x1080). Audio = public/mix.wav (BGM cut + SFX on the same beat clock), written by scripts/mixdown.py.
export const Film: React.FC<{ bili?: boolean }> = ({ bili = false }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ opacity: clamp01((DUR - 1 - f) / 24) }}>
        <Background />
        <Hook />
        <TitleCard />
        {Array.from({ length: NL }, (_, i) => <Layer key={i} sec={i + 1} />)}
        <Thesis />
        <Ending bili={bili} />
        <ChapterCards />
        <Captions />
      </AbsoluteFill>
      {META.watermark && (
        <div style={{ position: "absolute", right: 34, bottom: 22, fontFamily: HAN, fontWeight: 500, fontSize: 26, color: C.ivory, opacity: 0.55, letterSpacing: "0.04em" }}>
          {META.watermark}
        </div>
      )}
    </AbsoluteFill>
  );
};

const Sound: React.FC<{ bili?: boolean }> = ({ bili }) => <Audio src={staticFile(bili ? "mix_bili.wav" : "mix.wav")} />;

export const Main: React.FC<{ bili?: boolean; audio?: boolean }> = ({ bili = false, audio = true }) => (
  <AbsoluteFill>
    <Film bili={bili} />
    {audio && <Sound bili={bili} />}
  </AbsoluteFill>
);

/** 1920x1440: the film on top + a 1920x360 storyboard strip under it (分镜条). */
export const WithStrip: React.FC<{ bili?: boolean; audio?: boolean }> = ({ bili = false, audio = true }) => (
  <AbsoluteFill style={{ background: "#f5f5f7" }}>
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, overflow: "hidden" }}>
      <Film bili={bili} />
    </div>
    <div style={{ position: "absolute", left: 0, top: 1080, width: 1920, height: 360 }}>
      <Strip />
    </div>
    {audio && <Sound bili={bili} />}
  </AbsoluteFill>
);
