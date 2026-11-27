import React from "react";
import { useCurrentFrame } from "remotion";
import { Stage, span } from "./Common";
import { C, CN, CORM, EV, GOLD_TEXT, HAN, META, SEC_E, SEC_T, SUMMARY, beatPulse, bh, clamp01, evs, hit, parse, pop, pulse } from "./lib";
import TL from "./timeline.json";

// thesis section: thesis lines in the middle (the second-last dims when the last, gold one lands).
// end section: summary card (rows land one per beat, then hold) -> card leaves -> 会止住抱怨的人 / 先看动机，再接话 alone ->
//    end screen. 通用: one debatable question + 评论区说说你的看法 (no votes). B站: ONE button 点点关注，一键三连.
const TH = evs(SEC_T, (e) => e.k === "thesis");
const SUM = EV.find((e) => e.sec === SEC_E && e.k === "sum");
const CL = EV.find((e) => e.sec === SEC_E && e.k === "close");
const END = EV.find((e) => e.sec === SEC_E && e.k === "end")!;
const FIRST = SUM ?? CL ?? END;
const PER = TL.period;

export const Thesis: React.FC = () => {
  const f = useCurrentFrame();
  if (!TH.length) return null;
  const v = span(f, TH[0].f0, FIRST.f0 + 2, 8, 8);
  if (v <= 0.001) return null;
  const last = TH.length - 1;
  const goldAt = TH[last].f0;
  return (
    <Stage v={v}>
      {TH.map((e, j) => {
        const a = hit(f, e.f0, 10);
        if (a <= 0.001) return null;
        const g = pulse(f, e.f0, 12) + (j === last && f > e.f0 + 12 ? 0.35 * beatPulse(f, 1, 8) : 0);
        const lit = hit(f, e.f0 + 4, 6); // the key words light as the line lands (the gold line holds lit until the card)
        const dimRed = j === last - 1 ? 1 - 0.5 * hit(f, goldAt, 10) : 1;
        return (
          <div key={j} style={{ position: "absolute", top: 400 + j * 160, width: 1920, textAlign: "center", fontFamily: HAN, fontWeight: 500, fontSize: j === last ? 76 : 70,
            color: C.ivory, opacity: a * dimRed, translate: `0px ${(1 - a) * 18}px`, whiteSpace: "nowrap", textShadow: "0 2px 12px rgba(0,0,0,.9)" }}>
            {parse(e.t).map((s, k) => (
              <span key={k} style={s.color ? { color: lit > 0.5 ? (s.color === "red" ? "#ff8a78" : C.goldHi) : C.ivory, fontWeight: 600,
                textShadow: s.color === "gold" ? `0 0 ${14 + 24 * g}px rgba(255,217,140,${0.3 + 0.4 * g})` : undefined } : undefined}>{s.text}</span>
            ))}
          </div>
        );
      })}
    </Stage>
  );
};

export const Ending: React.FC<{ bili?: boolean }> = ({ bili = false }) => {
  const f = useCurrentFrame();
  const v = span(f, FIRST.f0, 1e9, 8, 1);
  const cardIn = SUM ? pop(f, SUM.f0, 12) : 0;
  const cardOut = 1 - hit(f, (CL ?? END).f0 - 6, 6); // the card is gone before the closing line lands (no overlap)
  const small = CL ? hit(f, CL.f0, 10) * (1 - hit(f, END.f0, 8)) : 0;
  const bigAt = CL ? bh(CL, 1) : 1e9;
  const big = CL ? pop(f, bigAt, 12) * (1 - hit(f, END.f0, 8)) : 0;
  const toEnd = hit(f, END.f0, 10);
  const headAt = END.fx[1][2];
  const btnAt = END.fx[3][2];
  const head = pop(f, headAt, 12);
  const btn = pop(f, btnAt, 12);
  const breath = f > btnAt + 10 ? 0.5 - 0.5 * Math.cos(((f - btnAt) / (2 * PER * 30)) * 2 * Math.PI) : 0;
  const bg = pulse(f, btnAt, 12) + (f > btnAt + 10 ? 0.5 * beatPulse(f, 1, 9) : 0);
  return (
    <Stage v={v}>
      {SUM && cardOut > 0.001 && (
        <div style={{ position: "absolute", left: 960, top: 520, translate: "-50% -50%", width: 1480, height: 640, borderRadius: 26, border: "3px solid rgba(226,180,92,.7)",
          background: "linear-gradient(160deg, rgba(34,28,18,.92), rgba(12,11,9,.94))", boxShadow: "0 30px 90px rgba(0,0,0,.6)", boxSizing: "border-box", padding: "38px 80px",
          scale: `${0.85 + 0.15 * cardIn}`, opacity: clamp01(cardIn) * cardOut }}>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
            <div style={{ fontFamily: HAN, fontWeight: 600, fontSize: 76, letterSpacing: "0.08em", ...GOLD_TEXT }}>{META.title}</div>
            <div style={{ fontFamily: CORM, fontSize: 34, letterSpacing: "0.3em", color: C.gold }}>{META.titleEn}</div>
          </div>
          <div style={{ height: 2, background: "rgba(226,180,92,.4)", margin: "18px 0 30px" }} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gridTemplateRows: `repeat(${Math.ceil(SUMMARY.length / 2)}, ${SUMMARY.length > 6 ? 105 : 140}px)`, gridAutoFlow: "column", columnGap: 40 }}>
            {SUMMARY.map((r, j) => {
              const at = SUM.fx[j]?.[2] ?? SUM.f0;
              const rv = pop(f, at, 10);
              const g = pulse(f, at, 10);
              return (
                <div key={j} style={{ display: "flex", alignItems: "center", gap: 28, opacity: clamp01(rv), translate: `${(1 - hit(f, at, 8)) * -30}px 0px` }}>
                  <div style={{ width: 84, height: 84, borderRadius: 42, border: `3px solid ${C.goldHi}`, display: "flex", alignItems: "center", justifyContent: "center",
                    fontFamily: HAN, fontWeight: 600, fontSize: 44, color: C.goldHi, background: `rgba(226,180,92,${0.1 + 0.3 * g})`, flexShrink: 0 }}>{CN[j + 1]}</div>
                  <div style={{ fontFamily: HAN, fontWeight: 600, fontSize: 54, color: C.goldHi, whiteSpace: "nowrap" }}>
                    {r.name}<span style={{ color: "#8b867c", margin: "0 16px" }}>·</span><span style={{ color: C.ivory, fontWeight: 500, fontSize: 46 }}>{r.line}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {/* closing line, alone */}
      <div style={{ position: "absolute", top: 300, width: 1920, textAlign: "center", fontFamily: HAN, fontWeight: 500, fontSize: 64, color: C.ivory, opacity: small, translate: `0px ${(1 - small) * 16}px` }}>
        {CL ? CL.t.split("|")[0] : ""}
      </div>
      <div style={{ position: "absolute", top: 420, width: 1920, textAlign: "center", fontFamily: HAN, fontWeight: 600, fontSize: 150, letterSpacing: "0.06em", whiteSpace: "nowrap",
        opacity: clamp01(big), scale: `${1.15 - 0.15 * clamp01(big)}`, filter: `drop-shadow(0 0 ${10 + 40 * pulse(f, bigAt, 14)}px rgba(255,217,140,.7)) drop-shadow(0 10px 30px rgba(0,0,0,.8))` }}>
        <span style={GOLD_TEXT}>{CL ? CL.t.split("|")[1] : ""}</span>
      </div>
      {/* end screen */}
      {toEnd > 0.001 && (
        <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity: toEnd }}>
          {!bili && (
            <>
              <div style={{ position: "absolute", top: 260, width: 1920, textAlign: "center", fontFamily: HAN, fontWeight: 500, fontSize: 44, letterSpacing: "0.4em", color: C.gold }}>
                {META.endKicker}
              </div>
              <div style={{ position: "absolute", top: 360, width: 1920, textAlign: "center", fontFamily: HAN, fontWeight: 600, fontSize: 92, whiteSpace: "nowrap", color: C.ivory,
                opacity: clamp01(head), scale: `${1.1 - 0.1 * clamp01(head)}`, textShadow: "0 8px 30px rgba(0,0,0,.8)" }}>
                {parse(META.endQuestion).map((s, k) => <span key={k} style={s.color ? { color: s.color === "red" ? C.red : C.goldHi } : undefined}>{s.text}</span>)}
              </div>
            </>
          )}
          {btn > 0.001 && (
            <div style={{ position: "absolute", left: 960, top: bili ? 520 : 690, translate: "-50% -50%", scale: `${(0.7 + 0.3 * btn) * (1 + 0.05 * breath + 0.03 * bg)}`, opacity: clamp01(btn),
              display: "flex", alignItems: "center", gap: 24, padding: "22px 64px", borderRadius: 64, border: `4px solid ${C.goldHi}`, background: "rgba(40,30,12,.82)",
              boxShadow: `0 0 ${30 + 30 * breath + 30 * bg}px rgba(255,217,140,${0.3 + 0.2 * breath + 0.2 * bg})`, fontFamily: HAN, fontWeight: 600, fontSize: 76, color: C.goldHi, whiteSpace: "nowrap" }}>
              {bili ? (
                <span style={{ width: 72, height: 72, borderRadius: 36, background: C.goldHi, color: "#1a140a", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 64, lineHeight: 1 }}>+</span>
              ) : (
                <svg width={72} height={72} viewBox="0 0 40 40">
                  <path d="M6 9 H34 A3 3 0 0 1 37 12 V26 A3 3 0 0 1 34 29 H17 L10 35 V29 H6 A3 3 0 0 1 3 26 V12 A3 3 0 0 1 6 9 Z" fill={C.goldHi} />
                  <circle cx={13} cy={19} r={2.2} fill="#1a140a" /><circle cx={20} cy={19} r={2.2} fill="#1a140a" /><circle cx={27} cy={19} r={2.2} fill="#1a140a" />
                </svg>
              )}
              {bili ? META.endButtonBili : META.endButton}
            </div>
          )}
        </div>
      )}
    </Stage>
  );
};

