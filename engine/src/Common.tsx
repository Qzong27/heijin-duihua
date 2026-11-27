import React from "react";
import { random } from "remotion";
import { C, CORM, GOLD_TEXT, HAN, clamp01, hit, pop, pulse, secEnd, secStart } from "./lib";

/** Visibility of a whole section's stage: fades in at its first event, out at the next section's start. */
export const secVis = (f: number, sec: number, inDur = 6, outDur = 8) => {
  const a = secStart(sec);
  const b = secEnd(sec);
  return clamp01((f - a + 1) / inDur) * (1 - clamp01((f - (b - outDur)) / outDur));
};
/** Visible between frames a and b with short fades. */
export const span = (f: number, a: number, b: number, inDur = 8, outDur = 8) =>
  hit(f, a, inDur) * (1 - clamp01((f - (b - outDur)) / outDur));

export const Stage: React.FC<{ v: number; children: React.ReactNode; y?: number }> = ({ v, children, y = 0 }) =>
  v <= 0.001 ? null : (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity: v, translate: `0px ${y}px` }}>{children}</div>
  );

/** Gold term badge: 中文 term + english, slams in on `at`. */
export const Badge: React.FC<{ f: number; at: number; zh: string; en: string; x?: number; y?: number; s?: number }> = ({
  f, at, zh, en, x = 960, y = 250, s = 1,
}) => {
  const v = pop(f, at, 12);
  if (v <= 0.001) return null;
  const g = pulse(f, at, 10);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        translate: "-50% -50%",
        scale: `${s * (0.7 + 0.3 * v)}`,
        opacity: clamp01(v),
        textAlign: "center",
        padding: "22px 54px 18px",
        border: `3px solid ${C.goldHi}`,
        borderRadius: 18,
        background: "rgba(40,30,12,.72)",
        boxShadow: `0 0 ${30 + 50 * g}px rgba(255,217,140,${0.25 + 0.35 * g})`,
        whiteSpace: "nowrap",
      }}
    >
      <div style={{ fontFamily: HAN, fontWeight: 600, fontSize: 76, lineHeight: 1.1, letterSpacing: "0.06em", ...GOLD_TEXT }}>{zh}</div>
      <div style={{ fontFamily: CORM, fontSize: 34, letterSpacing: "0.32em", color: C.gold, opacity: 0.85, marginTop: 6 }}>{en}</div>
    </div>
  );
};

/** Small pill label. */
export const Chip: React.FC<{
  f: number; at: number; x: number; y: number; text: string; col?: string; fs?: number; fill?: string; icon?: "ok" | "x"; anchor?: string; glow?: number;
}> = ({ f, at, x, y, text, col = C.gold, fs = 40, fill = "rgba(10,10,12,.7)", icon, anchor = "-50% -50%", glow = 0 }) => {
  const v = pop(f, at, 10);
  if (v <= 0.001) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        translate: anchor,
        scale: `${(0.6 + 0.4 * v) * (1 + 0.05 * glow)}`,
        opacity: clamp01(v),
        boxShadow: glow > 0.01 ? `0 0 ${20 + 30 * glow}px ${col}66` : "none",
        padding: `${fs * 0.22}px ${fs * 0.6}px`,
        borderRadius: fs,
        border: `2.5px solid ${col}`,
        background: fill,
        color: col,
        fontFamily: HAN,
        fontWeight: 600,
        fontSize: fs,
        whiteSpace: "nowrap",
        display: "flex",
        alignItems: "center",
        gap: fs * 0.3,
      }}
    >
      {icon && <Mark kind={icon} s={fs * 1.05} />}
      {text}
    </div>
  );
};

export const Mark: React.FC<{ kind: "ok" | "x"; s: number }> = ({ kind, s }) => (
  <svg width={s} height={s} viewBox="0 0 40 40">
    <circle cx={20} cy={20} r={17} fill="none" stroke={kind === "x" ? C.red : C.goldHi} strokeWidth={3} />
    {kind === "x" ? (
      <path d="M13 13 L27 27 M27 13 L13 27" stroke={C.red} strokeWidth={3.6} strokeLinecap="round" />
    ) : (
      <path d="M11.5 20.5 L18 27 L29 14" fill="none" stroke={C.goldHi} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
    )}
  </svg>
);

/** Line-art head, front view. mood: 0 closed/frown -> 1 open/sad-talking. */
export const Face: React.FC<{ x: number; y: number; s?: number; mood?: number; stroke?: string; glow?: number }> = ({
  x, y, s = 1, mood = 0, stroke = C.ivory, glow = 0,
}) => {
  const m = mood;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {glow > 0 && <ellipse cx={0} cy={0} rx={150} ry={185} fill={C.gold} opacity={0.12 * glow} />}
      <path d="M0 -170 C 105 -170 128 -80 124 -10 C 120 80 72 165 0 170 C -72 165 -120 80 -124 -10 C -128 -80 -105 -170 0 -170 Z"
        fill="rgba(255,255,255,.02)" stroke={stroke} strokeWidth={3.2} opacity={0.9} />
      {/* brows: furrowed -> lifted */}
      <path d={`M -78 ${-48 + 6 * m} Q -52 ${-62 + 4 * m} -24 ${-44 - 10 * m}`} fill="none" stroke={stroke} strokeWidth={3.6} strokeLinecap="round" />
      <path d={`M 78 ${-48 + 6 * m} Q 52 ${-62 + 4 * m} 24 ${-44 - 10 * m}`} fill="none" stroke={stroke} strokeWidth={3.6} strokeLinecap="round" />
      {/* eyes */}
      <path d="M -74 -14 Q -50 -30 -26 -14 Q -50 -2 -74 -14 Z" fill="none" stroke={stroke} strokeWidth={2.8} />
      <path d="M 74 -14 Q 50 -30 26 -14 Q 50 -2 74 -14 Z" fill="none" stroke={stroke} strokeWidth={2.8} />
      <circle cx={-50} cy={-15} r={6} fill={stroke} />
      <circle cx={50} cy={-15} r={6} fill={stroke} />
      {/* nose */}
      <path d="M -4 -4 Q -16 40 -2 52 Q 8 56 14 50" fill="none" stroke={stroke} strokeWidth={2.6} strokeLinecap="round" opacity={0.85} />
      {/* mouth: tight line -> open */}
      <path d={`M -38 ${100 + 4 * (1 - m)} Q 0 ${92 - 6 * (1 - m) + 2 * m} 38 ${100 + 4 * (1 - m)}`} fill="none" stroke={stroke} strokeWidth={3.2} strokeLinecap="round" />
      {m > 0.05 && <path d={`M -30 102 Q 0 ${102 + 26 * m} 30 102`} fill="none" stroke={stroke} strokeWidth={2.8} opacity={m} strokeLinecap="round" />}
    </g>
  );
};

/** Red defence shield. crack 0..1 draws cracks; shatter 0..1 blows it apart. */
export const Shield: React.FC<{ x: number; y: number; s?: number; v: number; crack?: number; shatter?: number; label?: string; f: number; flash?: number }> = ({
  x, y, s = 1, v, crack = 0, shatter = 0, label = "防御", f, flash = 0,
}) => {
  if (v <= 0.001 || shatter >= 0.999) return null;
  const P = "M0 -150 L 110 -112 L 104 10 C 98 90 52 132 0 158 C -52 132 -98 90 -104 10 L -110 -112 Z";
  if (shatter > 0) {
    // shards fly out
    const shards = new Array(11).fill(0).map((_, i) => {
      const a = (i / 11) * Math.PI * 2 + random(`sa${i}`) * 0.5;
      const d = 40 + random(`sd${i}`) * 50;
      return { a, d, r: random(`sr${i}`) * 360, w: 30 + random(`sw${i}`) * 40 };
    });
    const t = shatter;
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`} opacity={1 - t}>
        {shards.map((sh, i) => {
          const dx = Math.cos(sh.a) * (sh.d + 420 * t);
          const dy = Math.sin(sh.a) * (sh.d + 420 * t) + 300 * t * t;
          return (
            <polygon
              key={i}
              points={`0,${-sh.w} ${sh.w * 0.7},${sh.w * 0.5} ${-sh.w * 0.6},${sh.w * 0.6}`}
              transform={`translate(${dx} ${dy}) rotate(${sh.r + 400 * t})`}
              fill="rgba(224,80,63,.35)"
              stroke={C.red}
              strokeWidth={2.5}
            />
          );
        })}
      </g>
    );
  }
  const k = clamp01(v);
  return (
    <g transform={`translate(${x} ${y}) scale(${s * (0.6 + 0.4 * v)})`} opacity={k}>
      <path d={P} fill={`rgba(224,80,63,${0.16 + 0.25 * flash})`} stroke={C.red} strokeWidth={5} />
      <path d={P} transform="scale(0.82)" fill="none" stroke={C.red} strokeWidth={2} opacity={0.5} />
      {label.length > 2 ? (
        <text x={0} y={-4} textAnchor="middle" fontFamily={HAN} fontWeight={600} fontSize={50} fill="#ff8a78">
          <tspan x={0} dy={0}>{label.slice(0, 2)}</tspan>
          <tspan x={0} dy={58}>{label.slice(2)}</tspan>
        </text>
      ) : (
        <text x={0} y={22} textAnchor="middle" fontFamily={HAN} fontWeight={600} fontSize={58} fill="#ff8a78">
          {label}
        </text>
      )}
      {crack > 0 && (
        <g stroke={C.goldHi} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.95}>
          <path d="M 4 -150 L -12 -96 L 18 -60 L -6 -14 L 22 30 L 0 84" pathLength={1} strokeDasharray={`${crack} 1`} />
          <path d="M 18 -60 L 70 -40 L 92 -70" pathLength={1} strokeDasharray={`${crack} 1`} />
          <path d="M -6 -14 L -62 6 L -88 -24" pathLength={1} strokeDasharray={`${crack} 1`} />
        </g>
      )}
      <circle r={1} opacity={f * 0} />
    </g>
  );
};

/** Simple standing person icon (head + shoulders). */
export const Person: React.FC<{ x: number; y: number; s?: number; col?: string; fill?: string; label?: string; lfs?: number; o?: number }> = ({
  x, y, s = 1, col = C.ivory, fill = "rgba(255,255,255,.03)", label, lfs = 34, o = 1,
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
    <circle cx={0} cy={-62} r={34} fill={fill} stroke={col} strokeWidth={3.5 / s} />
    <path d="M -64 64 C -64 0 -36 -18 0 -18 C 36 -18 64 0 64 64 Z" fill={fill} stroke={col} strokeWidth={3.5 / s} />
    {label && (
      <text x={0} y={112} textAnchor="middle" fontFamily={HAN} fontWeight={600} fontSize={lfs / s} fill={col}>
        {label}
      </text>
    )}
  </g>
);
