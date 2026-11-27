import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, CN, CORM, DEEP, EV, GOLD_TEXT, HAN, LAYERS, META, REVEAL, beatPulse, bh, clamp01, hit, parse, pop, pulse } from "./lib";

/** {gold|..} markup -> spans (gold / red / teal). */
const Rich: React.FC<{ t: string; gold?: string }> = ({ t, gold = C.goldHi }) => (
  <>{parse(t).map((s, k) => <span key={k} style={s.color ? { color: s.color === "red" ? "#ff8a78" : s.color === "teal" ? C.teal : gold, fontWeight: 600 } : undefined}>{s.text}</span>)}</>
);

/** Chapter cards (one per layer): kicker, slammed title, english, scene chip. */
export const ChapterCards: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      {EV.filter((e) => e.k === "card").map((e) => {
        if (f < e.f0 - 2 || f > e.f1 + 1) return null;
        const L = LAYERS[String(e.sec)];
        const vIn = hit(f, e.f0, 8);
        const vOut = 1 - clamp01((f - (e.f1 - 7)) / 7);
        const slam = pop(f, bh(e, 1), 9);
        const g = pulse(f, bh(e, 1), 10);
        const en = hit(f, bh(e, 1.5), 8); // 3-beat card: slam on 1, english + scene on 1.5
        const deep = DEEP.includes(e.sec);
        const rv = REVEAL[String(e.sec)];
        const stamp = rv ? pop(f, bh(e, 2), 8) : 0; // v3: half a beat after the slam (its sound moved too)
        return (
          <AbsoluteFill key={e.i} style={{ opacity: vOut, alignItems: "center", justifyContent: "center" }}>
            {/* scrim so the card reads over whatever is fading out */}
            <AbsoluteFill style={{ background: "rgba(4,5,7,.55)", opacity: vIn }} />
            {/* sliding hairlines */}
            <div style={{ position: "absolute", top: 300, left: 960 - 520 * vIn, width: 1040 * vIn, height: 2, background: C.gold, opacity: 0.4 }} />
            <div style={{ position: "absolute", top: 790, left: 960 - 520 * vIn, width: 1040 * vIn, height: 2, background: C.gold, opacity: 0.4 }} />
            <div style={{ position: "absolute", top: 336, width: 1920, textAlign: "center", opacity: vIn }}>
              <span style={{ fontFamily: HAN, fontWeight: 500, fontSize: 44, letterSpacing: "0.5em", color: C.gold }}>第{CN[e.sec]}{META.unit}</span>
            </div>
            <div
              style={{
                position: "absolute",
                top: 400,
                width: 1920,
                textAlign: "center",
                fontFamily: HAN,
                fontWeight: 600,
                fontSize: 200,
                lineHeight: 1.1,
                letterSpacing: "0.1em",
                opacity: clamp01(slam * 1.4),
                scale: `${1.25 - 0.25 * slam}`,
                filter: `blur(${(1 - clamp01(slam)) * 10}px) drop-shadow(0 0 ${20 + 40 * g}px rgba(255,217,140,${0.2 + 0.4 * g}))`,
              }}
            >
              <span style={GOLD_TEXT}>{L.name}</span>
            </div>
            <div
              style={{
                position: "absolute",
                top: 640,
                width: 1920,
                textAlign: "center",
                fontFamily: CORM,
                fontSize: 44,
                letterSpacing: `${0.2 + 0.25 * en}em`,
                color: C.gold,
                opacity: en * 0.9,
              }}
            >
              {L.en}
            </div>
            <div
              style={{
                position: "absolute",
                top: 715,
                left: 960,
                translate: "-50% 0",
                fontFamily: HAN,
                fontWeight: 500,
                fontSize: 38,
                color: deep ? "#f2a088" : C.ivory,
                border: `2px solid ${deep ? "rgba(242,160,136,.6)" : "rgba(239,232,218,.4)"}`,
                borderRadius: 40,
                padding: "4px 28px",
                opacity: en,
                whiteSpace: "nowrap",
              }}
            >
              {L.scene}
            </div>
            {rv && stamp > 0.001 && (
              <div
                style={{
                  position: "absolute",
                  top: 200,
                  left: 1390,
                  rotate: "-12deg",
                  scale: `${1.8 - 0.8 * clamp01(stamp)}`,
                  opacity: clamp01(stamp * 1.5),
                  border: `5px solid ${C.red}`,
                  borderRadius: 10,
                  padding: "6px 22px",
                  fontFamily: HAN,
                  fontWeight: 600,
                  fontSize: 60,
                  color: C.red,
                  letterSpacing: "0.12em",
                  textAlign: "center",
                  lineHeight: 1.05,
                }}
              >
                {rv}
                <div style={{ fontFamily: CORM, fontSize: 24, letterSpacing: "0.3em" }}>REVEALED</div>
              </div>
            )}
          </AbsoluteFill>
        );
      })}
    </>
  );
};

/** Main title on the drop: 六层破怨 (centred, alone), then sub / gold box / discussion pill. */
export const TitleCard: React.FC = () => {
  const f = useCurrentFrame();
  const e = EV.find((x) => x.k === "title")!;
  if (f < e.f0 - 2 || f > e.f1 + 1) return null;
  const slam = pop(f, e.f0, 9);
  const g = pulse(f, e.f0, 14) + 0.35 * beatPulse(f, 1, 8);
  const flash = pulse(f, e.f0, 5);
  const vOut = 1 - clamp01((f - (e.f1 - 6)) / 6);
  const div = hit(f, bh(e, 0.5), 10);
  const sub = hit(f, bh(e, 1), 8);
  const box = pop(f, bh(e, 2.5), 10);
  const bg = pulse(f, bh(e, 2.5), 12) + (f > bh(e, 3.5) ? 0.5 * beatPulse(f, 1, 9) : 0);
  const q = hit(f, bh(e, 3.5), 10);
  const stAt = bh(e, 4.5);
  const st = pop(f, stAt, 12);
  const tg = pulse(f, stAt, 12) + (f > stAt + 12 ? 0.6 * beatPulse(f, 1, 9) : 0);
  const sw = clamp01((f - (stAt + 14)) / 18);
  const rays = new Array(28).fill(0).map((_, i) => (i / 28) * 360);
  return (
    <AbsoluteFill style={{ opacity: vOut }}>
      {flash > 0.01 && <AbsoluteFill style={{ background: `radial-gradient(ellipse 60% 45% at 50% 28%, rgba(255,230,170,${0.35 * flash}), rgba(0,0,0,0) 70%)` }} />}
      <svg width={1920} height={1080} style={{ position: "absolute", opacity: 0.5 * clamp01(slam) * (0.5 + 0.5 * g) }}>
        {rays.map((a, i) => (
          <line key={i} x1={960} y1={300} x2={960 + Math.cos((a * Math.PI) / 180 + f / 400) * 1400} y2={300 + Math.sin((a * Math.PI) / 180 + f / 400) * 1400}
            stroke="#ffe6b0" strokeWidth={i % 2 ? 1 : 2} opacity={0.35} />
        ))}
      </svg>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 45% 30% at 50% 28%, rgba(226,180,92,.25), rgba(0,0,0,0) 70%)", opacity: clamp01(slam) }} />
      <div style={{ position: "absolute", top: 104, width: 1920, textAlign: "center", fontFamily: CORM, fontSize: 40, letterSpacing: "0.5em", color: C.gold, opacity: 0.85 * hit(f, e.f0, 8) }}>
        {META.titleEn}
      </div>
      <div
        style={{
          position: "absolute",
          top: 150,
          width: 1920,
          textAlign: "center",
          fontFamily: HAN,
          fontWeight: 600,
          lineHeight: 1.1,
          whiteSpace: "nowrap",
          scale: `${1.35 - 0.35 * slam}`,
          opacity: clamp01(slam * 1.6),
          filter: `blur(${(1 - clamp01(slam)) * 12}px) drop-shadow(0 10px 40px rgba(0,0,0,.6)) drop-shadow(0 0 ${30 * g}px rgba(255,217,140,.6))`,
        }}
      >
        <span style={{ ...GOLD_TEXT, fontSize: META.title.length > 5 ? 170 : 200, letterSpacing: "0.1em", marginRight: "-0.1em" }}>{META.title}</span>
      </div>
      <div style={{ position: "absolute", top: 400, left: 960 - 360 * div, width: 720 * div, height: 3, background: C.gold, opacity: 0.6 }} />
      <div style={{ position: "absolute", top: 428, width: 1920, textAlign: "center", fontFamily: HAN, fontWeight: 500, fontSize: 64, color: C.ivory, opacity: sub, translate: `0px ${(1 - sub) * 20}px` }}>
        <Rich t={META.subtitle} />
      </div>
      <div
        style={{
          position: "absolute",
          top: 548,
          left: 960,
          translate: "-50% 0",
          scale: `${0.8 + 0.2 * box}`,
          opacity: clamp01(box),
          whiteSpace: "nowrap",
          fontFamily: HAN,
          fontWeight: 600,
          fontSize: 62,
          color: C.ivory,
          padding: "14px 46px",
          border: `3px solid ${C.goldHi}`,
          borderRadius: 16,
          background: "rgba(40,30,12,.72)",
          boxShadow: `0 0 ${24 + 40 * bg}px rgba(255,217,140,${0.25 + 0.3 * bg})`,
        }}
      >
        <Rich t={e.t} />
      </div>
      {/* v2 teaser: question, then 第四层揭晓 stamps in as a gold box (glow breathes on the beat, one shine sweep) */}
      {META.teaser.length === 2 && <div style={{ position: "absolute", top: 700, width: 1920, display: "flex", justifyContent: "center", alignItems: "center", gap: 26, whiteSpace: "nowrap" }}>
        <span style={{ fontFamily: HAN, fontWeight: 500, fontSize: 54, color: C.ivory, opacity: q, translate: `0px ${(1 - q) * 14}px` }}>{META.teaser[0]}</span>
        <span style={{ position: "relative", overflow: "hidden", fontFamily: HAN, fontWeight: 600, fontSize: 60, color: "#1a140a", padding: "8px 34px", borderRadius: 14,
          background: "linear-gradient(180deg, #ffe3a3, #e2b45c)", border: `3px solid ${C.goldHi}`, opacity: clamp01(st * 1.5), scale: `${1.6 - 0.6 * clamp01(st)}`, rotate: `${-4 * (1 - clamp01(st))}deg`,
          boxShadow: `0 0 ${24 + 46 * tg}px rgba(255,217,140,${0.35 + 0.4 * tg})` }}>
          {META.teaser[1]}
          <span style={{ position: "absolute", top: 0, bottom: 0, left: `${-40 + 180 * sw}%`, width: "30%", background: "linear-gradient(100deg, rgba(255,255,255,0), rgba(255,255,255,.75), rgba(255,255,255,0))", opacity: sw > 0 && sw < 1 ? 1 : 0 }} />
        </span>
      </div>}
    </AbsoluteFill>
  );
};
