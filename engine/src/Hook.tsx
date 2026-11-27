import React from "react";
import { useCurrentFrame } from "remotion";
import { Chat, ChatOpts } from "./Chat";
import { Face, Shield, Stage } from "./Common";
import { C, HAN, META, evs, findK, hit, out, pop, pulse } from "./lib";

// 开场 (frame 0 = full picture, no fade-in): TA's line-art face on the left. The first ❌ reply of TA (q=bad) raises a red
// shield (META.shieldLabel); your ✅ line cracks it; TA's ✅ reaction shatters it and the face turns gold (META.faceLabel[1]).
// Chat on the right, no avatars, no tags. Series + topic top-left, readable from frame 0. The title slams on the drop.
const T = findK(0, "title");
const D = evs(0, (e) => e.k === "you" || e.k === "them");
const RAISE = D.find((e) => e.k === "them" && e.q === "bad") ?? D.find((e) => e.k === "them") ?? D[0];
const OK = D.find((e) => e.k === "you" && e.q === "good");
const STOP = D.find((e) => e.k === "them" && e.q === "good");
const O: ChatOpts = { sec: 0, fs: 60, left: 830, right: 1640, maxW: 810, noAvatar: true, noTags: true, top: 210, bottom: 800, until: T.f0 };

export const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const v = out(f, T.f0 + 2, 8);
  const sv = RAISE ? pop(f, RAISE.f0, 10) : 1;
  const crack = OK ? hit(f, OK.f0, 10) : 0;
  const shatter = STOP ? Math.min(1, Math.max(0, (f - STOP.f0 + 1) / 18)) : 0;
  const mood = STOP ? hit(f, STOP.f0, 12) : 0;
  const lab = META.shieldLabel;
  return (
    <Stage v={v}>
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        <Face x={400} y={470} s={1.42} mood={mood} glow={mood} stroke={mood > 0.5 ? C.goldHi : C.ivory} />
        {lab && <Shield x={680} y={470} s={1.12} v={sv} crack={crack} shatter={shatter} f={f} label={lab}
          flash={(RAISE ? pulse(f, RAISE.f0, 6) : 0) + (OK ? pulse(f, OK.f0, 6) : 0)} />}
      </svg>
      <div style={{ position: "absolute", left: 260, top: 728, width: 280, textAlign: "center", fontFamily: HAN, fontWeight: 600, fontSize: 44,
        color: mood > 0.5 ? C.goldHi : C.dim, opacity: 0.9 }}>
        {mood > 0.5 ? META.faceLabel[1] : META.faceLabel[0]}
      </div>
      <Chat {...O} />
      <div style={{ position: "absolute", left: 88, top: 62, display: "flex", alignItems: "baseline", gap: 18 }}>
        <span style={{ fontFamily: HAN, fontWeight: 600, fontSize: 46, color: C.goldHi, letterSpacing: "0.06em" }}>{META.series}</span>
        <span style={{ fontFamily: HAN, fontWeight: 500, fontSize: 40, color: C.ivory }}>{META.topic}</span>
      </div>
    </Stage>
  );
};
