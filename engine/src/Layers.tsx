import React from "react";
import { useCurrentFrame } from "remotion";
import { hlAt } from "./Captions";
import { Chat } from "./Chat";
import { Badge, Chip, Mark, Stage, span } from "./Common";
import { SceneIcon } from "./Scenes";
import { BF, C, Ev, HAN, LAYERS, OK, WARN, beatPulse, clamp01, ems, evs, glide, hit, lerp, plain, pop, pulse, secEnd } from "./lib";

// One layer = scene icon (with the scene caption) -> ONE chat screen (❌ dims and stays, ✅ below; 解码 dims all but the gold
// reply) -> term badge + the contrast visual (❌ line struck out on the left, ✅ line lit on the right, both stamps) -> 边界 chips.
export const mechOf = (sec: number) => evs(sec, (e) => e.ph === "mech")[0] as Ev | undefined;
export const warnOf = (sec: number) => evs(sec, (e) => e.ph === "warn")[0] as Ev | undefined;
export const live = (f: number, at: number, k = 0.5) => pulse(f, at, 10) + (f > at + 12 ? k * beatPulse(f, 1, 8) : 0);

export const WarnChips: React.FC<{ f: number; sec: number }> = ({ f, sec }) => {
  const W = warnOf(sec);
  if (!W) return null;
  const [ok, no] = WARN[String(sec)];
  const a0 = hlAt(W, 0);
  const a1 = hlAt(W, 1);
  let bi = 0;
  for (let i = 0; i < BF.length && BF[i] <= f + 1; i++) bi = i;
  const alt = (k: number) => (f > a1 + 10 && bi % 2 === k ? 0.7 * pulse(f, BF[bi], 8) : 0);
  return (
    <Stage v={span(f, W.f0, secEnd(sec), 8, 7)}>
      <Chip f={f} at={a0} x={600} y={480} text={ok} col={C.goldHi} fs={58} icon="ok" glow={pulse(f, a0, 10) + alt(0)} />
      <Chip f={f} at={a1} x={1320} y={480} text={no} col={C.red} fs={58} icon="x" glow={pulse(f, a1, 10) + alt(1)} />
    </Stage>
  );
};

/** One or two rows: a line longer than `n` breaks at the punctuation nearest its middle (else at the middle). */
const wrap = (t: string, n: number): string[] => {
  const p = plain(t);
  if (p.length <= n) return [p];
  const mid = p.length / 2;
  let cut = -1;
  let bd = 1e9;
  for (let i = 2; i < p.length - 2; i++) {
    if ("，。？！、；：".includes(p[i - 1]) && Math.abs(i - mid) < bd) { bd = Math.abs(i - mid); cut = i; }
  }
  if (cut < 0 || bd > p.length / 4) cut = Math.ceil(mid);
  return [p.slice(0, cut), p.slice(cut)];
};

/** ❌ card (left) vs ✅ card (right): the ❌ line gets struck through, then the ✅ line lands gold with its stamp. */
const Contrast: React.FC<{ f: number; sec: number; m: Ev; turn: number }> = ({ f, sec, m, turn }) => {
  const bad = evs(sec, (e) => e.k === "you" && e.q === "bad")[0];
  const good = evs(sec, (e) => e.k === "you" && e.q === "good")[0];
  const badR = evs(sec, (e) => e.k === "them" && e.q === "bad" && !!e.stamp)[0];
  const goodR = evs(sec, (e) => e.k === "them" && e.q === "good" && !!e.stamp)[0];
  if (!bad || !good) return null;
  const aIn = hit(f, m.f0 + 3, 10);
  const strike = glide(f, m.f0 + 10, m.f0 + 22);
  const bIn = pop(f, turn, 12);
  const g = live(f, turn + 10, 0.5);
  const card = (x: number, t: string, isGood: boolean, v: number, st?: string) => {
    const rows = wrap(t, 9);
    const w = Math.max(...rows.map((r) => ems(r))) * 58 + 96;
    const h = rows.length * 76 + 70;
    return (
      <div style={{ position: "absolute", left: x, top: 590 - h / 2, translate: "-50% 0", width: w, height: h, opacity: clamp01(v), scale: `${(0.85 + 0.15 * clamp01(v)) * (isGood ? 1 + 0.02 * g : 1)}` }}>
        <div style={{ position: "absolute", left: "50%", top: -60, translate: "-50% 0", display: "flex", alignItems: "center", gap: 12, fontFamily: HAN, fontWeight: 600, fontSize: 40,
          color: isGood ? C.goldHi : "#ff8a78", whiteSpace: "nowrap" }}>
          <Mark kind={isGood ? "ok" : "x"} s={44} />{isGood ? "这样说" : "常见做法"}
        </div>
        <div style={{ position: "relative", height: h, borderRadius: 22, boxSizing: "border-box", padding: "34px 48px", fontFamily: HAN, fontWeight: 600, fontSize: 58, lineHeight: "76px",
          color: isGood ? C.ivory : "#a9a49a", border: `3px solid ${isGood ? C.goldHi : "rgba(224,80,63,.7)"}`,
          background: isGood ? "rgba(40,30,12,.88)" : "rgba(30,14,12,.75)", boxShadow: isGood ? `0 0 ${24 + 40 * g}px rgba(255,217,140,${0.25 + 0.3 * g})` : "none", textAlign: "center" }}>
          {rows.map((r, j) => <div key={j} style={{ whiteSpace: "nowrap" }}>{r}</div>)}
          {!isGood && strike > 0.001 && <div style={{ position: "absolute", left: 30, top: "50%", width: `${(w - 60) * strike}px`, height: 6, borderRadius: 3, background: C.red, translate: "0 -50%" }} />}
        </div>
        {st && <div style={{ position: "absolute", left: "50%", top: h + 26, translate: "-50% 0", whiteSpace: "nowrap", fontFamily: HAN, fontWeight: 600, fontSize: 44,
          color: isGood ? OK : C.red, border: `3px solid ${isGood ? OK : C.red}`, borderRadius: 10, padding: "4px 20px", rotate: isGood ? "-4deg" : "4deg",
          opacity: isGood ? clamp01(pop(f, turn + 8, 10)) : clamp01(hit(f, m.f0 + 22, 8)) }}>{st}</div>}
      </div>
    );
  };
  const ax = lerp(0, 1, glide(f, turn - 6, turn + 6));
  return (
    <>
      {card(560, bad.t, false, aIn, badR?.stamp)}
      <svg width={1920} height={1080} style={{ position: "absolute", opacity: ax }}>
        <path d="M 900 590 H 1010 M 985 565 L 1012 590 L 985 615" fill="none" stroke={C.goldHi} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {card(1360, good.t, true, bIn, goodR?.stamp)}
    </>
  );
};

export const Layer: React.FC<{ sec: number }> = ({ sec }) => {
  const f = useCurrentFrame();
  const m = mechOf(sec);
  const w = warnOf(sec);
  const L = LAYERS[String(sec)];
  const v = m ? span(f, m.f0, w ? w.f0 : secEnd(sec), 8, 6) : 0;
  const turn = m ? hlAt(m, Math.max(0, m.hl.length - 1)) : 0;
  return (
    <>
      <SceneIcon sec={sec} />
      <Chat sec={sec} until={m?.f0 ?? (w ? w.f0 : secEnd(sec))} />
      {m && (
        <Stage v={v}>
          {L.term && <Badge f={f} at={m.f0} zh={L.term} en={L.termEn} y={215} s={0.92} />}
          <Contrast f={f} sec={sec} m={m} turn={turn} />
        </Stage>
      )}
      <WarnChips f={f} sec={sec} />
    </>
  );
};
