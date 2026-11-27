import React from "react";
import { useCurrentFrame } from "remotion";
import { clamp01, hit } from "./lib";
import TL from "./timeline.json";

// 1920x360 storyboard strip: one node per section (开场 / each layer / 收尾), the current one lit, a progress line, and a card
// with the section's time range and up to three storyboard lines (script.json strip[] or auto lines from layout.py).
type Step = { name: string; f0: number; f1: number; lines: string[]; note: string };
const STEPS = (TL as unknown as { strip: Step[] }).strip;
const FPS = TL.fps;
const SANS = "'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', 'Source Han Sans SC', sans-serif";
const OR = "#f07c3a";
const BLUE = "#3b6fd8";

export const Strip: React.FC = () => {
  const f = useCurrentFrame();
  let cur = 0;
  STEPS.forEach((s, j) => { if (f >= s.f0) cur = j; });
  const S = STEPS[cur];
  const n = STEPS.length;
  const X0 = 130, X1 = 1790;
  const xs = STEPS.map((_, j) => X0 + ((X1 - X0) * j) / Math.max(1, n - 1));
  const prog = clamp01((f - S.f0) / Math.max(1, S.f1 - S.f0));
  const xp = cur < n - 1 ? xs[cur] + (xs[cur + 1] - xs[cur]) * prog : xs[n - 1];
  const sw = hit(f, S.f0, 8);
  const sec = (fr: number) => (fr / FPS).toFixed(fr / FPS < 10 ? 2 : 1);
  return (
    <div style={{ position: "absolute", inset: 0, background: "#f5f5f7", fontFamily: SANS, borderTop: "1px solid #e3e3e8" }}>
      <div style={{ position: "absolute", left: X0, top: 36, width: X1 - X0, height: 3, background: "#dcdce2" }} />
      <div style={{ position: "absolute", left: X0, top: 36, width: xp - X0, height: 3, background: OR }} />
      {STEPS.map((s, j) => {
        const on = j <= cur;
        const now = j === cur;
        return (
          <div key={j} style={{ position: "absolute", left: xs[j], top: 22, translate: "-50% 0", textAlign: "center", width: 220 }}>
            <div style={{ margin: "0 auto", width: 30, height: 30, borderRadius: 15, background: on ? OR : "#fff", border: `2px solid ${on ? OR : "#bfc0c8"}`, color: on ? "#fff" : "#7a7b85",
              fontSize: 17, fontWeight: 600, lineHeight: "30px", boxSizing: "border-box", boxShadow: now ? `0 0 0 ${4 + 3 * (1 - sw)}px rgba(240,124,58,.2)` : "none" }}>{j + 1}</div>
            <div style={{ marginTop: 6, fontSize: 21, fontWeight: now ? 700 : 500, color: now ? OR : "#55565f", whiteSpace: "nowrap" }}>{s.name}</div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 130, right: 130, top: 104, height: 168, background: "#fff", borderRadius: 12, boxShadow: "0 2px 10px rgba(0,0,0,.06)", padding: "16px 22px", boxSizing: "border-box",
        opacity: 0.6 + 0.4 * sw }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
          <span style={{ fontSize: 26, fontWeight: 700, color: "#1d1d22" }}>{String(cur + 1).padStart(2, "0")} · {S.name}</span>
          <span style={{ fontSize: 18, color: "#8a8b94" }}>{sec(S.f0)}–{sec(S.f1)}s · {Math.round((S.f1 - S.f0) / FPS * 10) / 10}s</span>
        </div>
        {S.lines.slice(0, 3).map((l, j) => (
          <div key={j} style={{ marginTop: 7, fontSize: 18.5, color: "#33343b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
            opacity: S.f0 <= 0 ? 1 : hit(f, S.f0 + 4 + 6 * j, 8) }}>
            <span style={{ color: BLUE, fontWeight: 700, marginRight: 8 }}>{j + 1}.</span>{l}
          </div>
        ))}
      </div>
      {S.note && (
        <div style={{ position: "absolute", left: 152, right: 152, top: 286, height: 34, borderRadius: 8, background: "#eef3fd", border: "1px solid #d5e1fa", color: BLUE, fontSize: 17,
          lineHeight: "34px", padding: "0 14px", boxSizing: "border-box", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{S.note}</div>
      )}
    </div>
  );
};
