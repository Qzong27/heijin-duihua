import React from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { C, CORM, DEEP, EV, HAN, LAYERS, NL, SEC_E, SEC_T, beatPulse, clamp01, evs, hit, secEnd, secStart } from "./lib";
import TL from "./timeline.json";

// Section tint: hook warm amber, layers warm grey-gold -> gold (deepening), DEEP layers crimson, thesis/end gold. + chapter HUD.
const LT: [number, number, number, number][] = [
  [150, 96, 96, 0.25], [156, 112, 70, 0.26], [150, 116, 60, 0.27], [160, 118, 56, 0.28], [160, 100, 52, 0.28], [156, 108, 58, 0.28], [160, 112, 54, 0.29], [158, 104, 56, 0.29],
];
const TINT: Record<number, [number, number, number, number]> = { 0: [150, 112, 66, 0.24] };
for (let k = 1; k <= NL; k++) TINT[k] = DEEP.includes(k) ? [150, 50, 44, 0.3] : LT[(k - 1) % LT.length];
TINT[SEC_T] = [150, 110, 50, 0.32];
TINT[SEC_E] = [150, 110, 50, 0.32];
const SEC = Object.keys(TINT).map(Number).filter((s) => EV.some((e) => e.sec === s)).sort((a, b) => a - b);
const ON = Object.fromEntries(SEC.map((s) => [s, secStart(s)]));
const END_ON = Math.min(...[SEC_T, SEC_E].filter((s) => s in ON).map((s) => ON[s]));
const DEEP_WIN = DEEP.filter((k) => k in ON).map((k) => [ON[k], k + 1 in ON ? ON[k + 1] : END_ON] as const);

const tintAt = (f: number) => {
  let cur = TINT[0];
  for (const s of SEC.slice(1)) {
    const t = clamp01((f - ON[s] + 6) / 16);
    cur = cur.map((v, j) => v + (TINT[s][j] - v) * t) as typeof cur;
  }
  return cur;
};

const DUST = new Array(40).fill(0).map((_, i) => ({
  x: random(`dx${i}`) * 1920,
  y: random(`dy${i}`) * 1080,
  r: 1 + random(`dr${i}`) * 2.2,
  v: 0.12 + random(`dv${i}`) * 0.3,
}));

const TIER: string[] = TL.tier;

export const Background: React.FC = () => {
  const f = useCurrentFrame();
  const [r, g, b, s] = tintAt(f);
  const bar = beatPulse(f, 4, 10);
  const beat = beatPulse(f, 1, 5);
  const deep = Math.max(0, ...DEEP_WIN.map(([a, b]) => clamp01((f - a + 4) / 14) * (1 - clamp01((f - b + 6) / 16))));
  // HUD: which layer are we in?
  let layer = 0;
  for (let k = 1; k <= NL; k++) if (f >= ON[k] + 4) layer = k;
  if (f >= END_ON) layer = 0;
  const hudOn = layer > 0 ? clamp01((f - ON[1] - 4) / 10) * (1 - clamp01((f - END_ON + 8) / 8)) : 0;
  const card = layer > 0 ? evs(layer, (e) => e.k === "card")[0] : null;
  const lab = card ? hit(f, card.f1 - 2, 10) : 0;
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 72% 64% at 50% 44%, rgba(${r},${g},${b},${s + 0.07 * bar}) 0%, rgba(${r},${g},${b},${s * 0.25}) 55%, rgba(0,0,0,0) 82%)`,
        }}
      />
      <AbsoluteFill
        style={{
          opacity: 0.045 + 0.03 * bar,
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)",
          backgroundSize: "120px 120px",
          maskImage: "radial-gradient(ellipse 60% 55% at 50% 45%, black 20%, transparent 85%)",
        }}
      />
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        {DUST.map((d, i) => (
          <circle
            key={i}
            cx={d.x + Math.sin(f / 90 + i) * 12}
            cy={(((d.y - f * d.v) % 1080) + 1080) % 1080}
            r={d.r * (1 + 0.5 * beat)}
            fill="#ffe6b0"
            opacity={0.12 + 0.14 * beat}
          />
        ))}
      </svg>
      {/* 深水区: heavier vignette + red floor glow */}
      <AbsoluteFill
        style={{
          opacity: deep,
          background:
            "radial-gradient(ellipse 120% 60% at 50% 115%, rgba(150,30,20,.22) 0%, rgba(0,0,0,0) 60%), radial-gradient(ellipse 70% 70% at 50% 50%, rgba(0,0,0,0) 40%, rgba(0,0,0,.55) 100%)",
        }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 80% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,.72) 100%)" }} />

      {/* chapter HUD, top-left (kept clear of the right-side feed buttons) */}
      {hudOn > 0.001 && (
        <div style={{ position: "absolute", left: 88, top: 58, opacity: hudOn }}>
          <div style={{ display: "flex", gap: 10 }}>
            {Array.from({ length: NL }, (_, i) => i + 1).map((k) => {
              const c = EV.find((e) => e.sec === k && e.k === "card")!;
              const lit = hit(f, c.f0, 10);
              const cur = k === layer;
              return (
                <div
                  key={k}
                  style={{
                    width: 54,
                    height: 6,
                    borderRadius: 3,
                    background: lit > 0.01 ? (DEEP.includes(k) ? "#d9a24a" : C.gold) : "rgba(255,255,255,.14)",
                    opacity: cur ? 1 : lit > 0.01 ? 0.55 : 1,
                    boxShadow: cur ? `0 0 14px ${C.gold}` : "none",
                  }}
                />
              );
            })}
          </div>
          {layer > 0 && (
            <div
              style={{
                marginTop: 16,
                display: "flex",
                alignItems: "baseline",
                gap: 16,
                opacity: lab,
                translate: `${(1 - lab) * -20}px 0px`,
              }}
            >
              <span style={{ fontFamily: CORM, fontStyle: "italic", fontSize: 56, color: C.gold, lineHeight: 1 }}>
                {String(layer).padStart(2, "0")}
              </span>
              <span style={{ fontFamily: HAN, fontWeight: 600, fontSize: 44, color: C.ivory, letterSpacing: "0.08em" }}>
                {LAYERS[String(layer)].name}
              </span>
              <span
                style={{
                  fontFamily: HAN,
                  fontWeight: 500,
                  fontSize: 30,
                  color: DEEP.includes(layer) ? "#f08a6c" : C.gold,
                  border: `2px solid ${DEEP.includes(layer) ? "rgba(240,138,108,.6)" : "rgba(226,180,92,.55)"}`,
                  borderRadius: 30,
                  padding: "2px 16px",
                  translate: "0px -4px",
                }}
              >
                {TIER[layer - 1]}
              </span>
            </div>
          )}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const sectionWindow = (sec: number) => [secStart(sec), secEnd(sec)] as const;
