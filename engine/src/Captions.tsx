import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, ColorKey, EV, Ev, HAN, bh, ems, hit, parse, plain, pulse } from "./lib";

// Bottom caption band. Kinds cap / warn / count. A caption stays up until the next caption, card, or title.
const BASE = 62;
const MAXW = 1600;
const CAPK = new Set(["cap", "warn", "count"]);
const STOP = new Set(["cap", "warn", "count", "card", "title", "kw", "thesis", "data", "sum", "close", "end"]);
export const CAPS = EV.filter((e) => CAPK.has(e.k));
// a caption also clears when a new chat page starts (❌ page -> ✅ page)
const nextStop = (e: Ev) =>
  EV.find((x) => x.i > e.i && (STOP.has(x.k) || ((x.ph === "dlg1" || x.ph === "dlg2") && x.ph !== e.ph && EV[x.i - 1]?.ph !== x.ph)))?.f0 ?? e.f1 + 30;
/** Frame where the j-th coloured span of caption `e` lights (half-beat grid). Scenes use the same clock. */
export const hlAt = (e: Ev, j: number) => e.hl[j] ?? bh(e, 0.5 + 0.5 * j);

const AMBER = "#f0a33c";

// split a long caption at the punctuation nearest its middle
const split = (s: string): string[] => {
  const p = plain(s);
  if (ems(p) * BASE <= MAXW) return [s];
  const mid = p.length / 2;
  let best = -1;
  let bd = 1e9;
  for (let i = 0; i < s.length; i++) {
    if ("，：；".includes(s[i])) {
      // position in plain text
      const pp = plain(s.slice(0, i + 1)).length;
      const d = Math.abs(pp - mid);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
  }
  if (best < 0) return [s];
  // keep markup balanced: only split outside {..}
  const before = s.slice(0, best + 1);
  if ((before.match(/\{/g) || []).length !== (before.match(/\}/g) || []).length) return [s];
  return [before, s.slice(best + 1)];
};

const Warn: React.FC<{ s: number }> = ({ s }) => (
  <svg width={s} height={s} viewBox="0 0 40 40" style={{ display: "inline-block", verticalAlign: "-0.12em", marginRight: 14 }}>
    <path d="M20 3 L38 36 L2 36 Z" fill="none" stroke={AMBER} strokeWidth={3.2} strokeLinejoin="round" />
    <rect x={18.3} y={14} width={3.4} height={12} rx={1.5} fill={AMBER} />
    <circle cx={20} cy={30.5} r={2.1} fill={AMBER} />
  </svg>
);

export const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const any = CAPS.some((e) => f >= e.f0 - 2 && f <= nextStop(e) + 2);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 300,
          opacity: any ? 1 : 0.4,
          background: "linear-gradient(to top, rgba(3,4,6,.88) 0%, rgba(3,4,6,.55) 45%, rgba(3,4,6,0) 100%)",
        }}
      />
      {CAPS.map((e) => {
        const a = e.f0;
        const b = nextStop(e);
        if (f < a - 2 || f > b + 1) return null;
        // frame 0 (feed thumbnail): fully visible, no fade-in
        const vis = (a <= 0.5 ? 1 : hit(f, a, 5)) * (1 - Math.min(1, Math.max(0, (f - (b - 4)) / 4)));
        // one-line caption built in two phrases: [first, rest] rendered on one line, rest fades in at l2
        const one = e.l2c > 0;
        const lines = one ? [e.t] : split(e.t);
        const parts = one ? [e.t.slice(0, e.l2c), e.t.slice(e.l2c)] : null;
        const rise = a <= 0.5 ? 0 : (1 - hit(f, a, 8)) * 16;
        let j = -1;
        return (
          <div
            key={e.i}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: lines.length > 1 ? 80 : 78, // B站 mobile (non-fullscreen) chapter bar covers y > ~1012: keep every caption line above y 1000
              textAlign: "center",
              fontFamily: HAN,
              fontSize: BASE,
              lineHeight: 1.3,
              letterSpacing: "0.02em",
              color: C.ivory,
              opacity: vis,
              translate: `0px ${rise}px`,
              textShadow: "0 2px 10px rgba(0,0,0,.9)",
            }}
          >
            {lines.map((ln, li) => {
              const renderSegs = (src: string, isFirst: boolean) => (
                <>
                  {li === 0 && isFirst && e.k === "warn" && <Warn s={56} />}
                {parse(src).map((s, k) => {
                  if (!s.color) {
                    if (e.k === "warn" && li === 0 && isFirst && k === 0 && s.text.includes("：")) {
                      const [h, ...rest] = s.text.split("：");
                      return (
                        <span key={k} style={{ fontWeight: 500 }}>
                          <span style={{ color: AMBER, fontWeight: 600 }}>{h}：</span>
                          {rest.join("：")}
                        </span>
                      );
                    }
                    return (
                      <span key={k} style={{ fontWeight: 500 }}>
                        {s.text}
                      </span>
                    );
                  }
                  j += 1;
                  const at = hlAt(e, j);
                  const col = C[s.color as ColorKey] ?? C.gold;
                  const g = pulse(f, at, 9);
                  const lit = hit(f, at, 5);
                  const dimSpan = s.color === "dim";
                  return (
                    <span
                      key={k}
                      style={{
                        color: lit > 0.01 ? (dimSpan ? "#9a958c" : col) : C.ivory,
                        fontWeight: 600,
                        display: "inline-block",
                        scale: `${1 + (dimSpan ? 0 : 0.12) * g}`,
                        textShadow: dimSpan
                          ? "0 2px 10px rgba(0,0,0,.9)"
                          : `0 0 ${16 + 26 * g}px ${col}${g > 0.03 ? "aa" : "00"}, 0 2px 10px rgba(0,0,0,.9)`,
                      }}
                    >
                      {s.text}
                    </span>
                  );
                })}
              
                </>
              );
              return (
                <div key={li} style={{ whiteSpace: "nowrap", opacity: li === 1 && e.l2 ? hit(f, e.l2, 6) : 1, translate: li === 1 && e.l2 ? `0px ${(1 - hit(f, e.l2, 8)) * 14}px` : undefined }}>
                  {parts ? (
                    <>
                      {renderSegs(parts[0], true)}
                      <span style={{ opacity: hit(f, e.l2, 6), display: "inline-block", translate: `0px ${(1 - hit(f, e.l2, 8)) * 10}px` }}>{renderSegs(parts[1], false)}</span>
                    </>
                  ) : (
                    renderSegs(ln, true)
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
