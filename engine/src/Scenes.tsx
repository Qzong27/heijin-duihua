import React from "react";
import { useCurrentFrame } from "remotion";
import { C, HAN, LAYERS, beatPulse, clamp01, evs, hit, out, pop, pulse } from "./lib";

// One centred line-art object per layer while the scene caption is read; gone when the first bubble lands.
// LAYERS[sec].icon picks it (script.json layers[].icon): office phone chat dinner money home coffee door gift clock.
// `k` = the caption's first coloured span has lit (the object reacts: glow / red accent).
type P = { f: number; k: number };
const S = { fill: "rgba(255,255,255,.03)", stroke: C.ivory, strokeWidth: 3.5 };
const red = (k: number) => (k > 0.5 ? "#ff8a78" : C.ivory);

const Office: React.FC<P> = ({ k }) => (
  <g>
    <rect x={-210} y={-40} width={420} height={24} rx={6} {...S} />
    <line x1={-180} y1={-16} x2={-180} y2={170} stroke={C.ivory} strokeWidth={3.5} />
    <line x1={180} y1={-16} x2={180} y2={170} stroke={C.ivory} strokeWidth={3.5} />
    <rect x={-120} y={-220} width={240} height={160} rx={10} {...S} stroke={C.gold} />
    <line x1={0} y1={-60} x2={0} y2={-40} stroke={C.gold} strokeWidth={3.5} />
    <g transform={`translate(150 -120) rotate(${-8 + 8 * k})`}>
      <rect x={0} y={0} width={130} height={170} rx={6} fill="rgba(40,30,12,.9)" stroke={k > 0.5 ? "#ff8a78" : C.goldHi} strokeWidth={3.5} />
      {[0, 1, 2, 3].map((j) => <line key={j} x1={20} y1={34 + j * 32} x2={110} y2={34 + j * 32} stroke="#6d6f76" strokeWidth={4} strokeLinecap="round" />)}
    </g>
  </g>
);
const Phone: React.FC<P> = ({ k, f }) => (
  <g>
    <rect x={-130} y={-210} width={260} height={420} rx={34} {...S} stroke={C.gold} />
    <rect x={-104} y={-160} width={208} height={300} rx={10} fill="rgba(255,255,255,.03)" stroke="#6d6f76" strokeWidth={2} />
    {[0, 1, 2].map((j) => <path key={j} d={`M ${170 + 26 * j} -60 a ${40 + 26 * j} ${40 + 26 * j} 0 0 1 0 120`} fill="none" stroke={red(k)} strokeWidth={3.5}
      opacity={0.25 + 0.6 * (0.5 + 0.5 * Math.sin(f / 6 - j))} />)}
    <circle cx={0} cy={176} r={12} fill="none" stroke={C.gold} strokeWidth={3} />
  </g>
);
const ChatI: React.FC<P> = ({ k }) => (
  <g>
    <rect x={-240} y={-170} width={300} height={110} rx={26} {...S} />
    <rect x={-60} y={-20} width={300} height={110} rx={26} fill="rgba(40,30,12,.9)" stroke={C.gold} strokeWidth={3.5} />
    <rect x={-240} y={130} width={220} height={90} rx={26} {...S} stroke={red(k)} />
    {[0, 1, 2].map((j) => <circle key={j} cx={-170 + j * 40} cy={175} r={9} fill={red(k)} opacity={0.4 + 0.6 * k} />)}
  </g>
);
const Dinner: React.FC<P> = ({ k }) => (
  <g>
    <ellipse cx={0} cy={60} rx={260} ry={70} {...S} stroke={C.gold} />
    <ellipse cx={0} cy={50} rx={110} ry={30} {...S} />
    <path d="M -50 40 Q 0 -40 50 40" fill="none" stroke={k > 0.5 ? "#ff8a78" : "#a9a49a"} strokeWidth={3} />
    <line x1={170} y1={-140} x2={210} y2={40} stroke={C.ivory} strokeWidth={4} />
    <line x1={196} y1={-146} x2={226} y2={36} stroke={C.ivory} strokeWidth={4} />
    <path d="M -230 -120 h 60 v 120 q -30 30 -60 0 z" {...S} />
  </g>
);
const Money: React.FC<P> = ({ k }) => (
  <g>
    {[0, 1, 2].map((j) => <rect key={j} x={-200 + j * 22} y={-120 + j * 26} width={340} height={180} rx={14} fill="rgba(40,30,12,.85)" stroke={j === 2 ? C.goldHi : C.gold} strokeWidth={3.5} />)}
    <circle cx={14} cy={42} r={52} fill="none" stroke={k > 0.5 ? "#ff8a78" : C.goldHi} strokeWidth={4} />
    <text x={14} y={64} textAnchor="middle" fontFamily={HAN} fontWeight={600} fontSize={60} fill={k > 0.5 ? "#ff8a78" : C.goldHi}>¥</text>
  </g>
);
const Home: React.FC<P> = ({ k }) => (
  <g>
    <path d="M -220 -20 L 0 -200 L 220 -20" fill="none" stroke={C.gold} strokeWidth={4} />
    <rect x={-180} y={-20} width={360} height={220} {...S} />
    <rect x={-50} y={70} width={100} height={130} fill="rgba(40,30,12,.9)" stroke={C.ivory} strokeWidth={3.5} />
    <rect x={90} y={20} width={60} height={60} fill={k > 0.5 ? "rgba(255,217,140,.25)" : "rgba(255,255,255,.04)"} stroke={C.ivory} strokeWidth={3} />
  </g>
);
const Coffee: React.FC<P> = ({ k, f }) => (
  <g>
    <path d="M -120 -40 h 240 l -24 200 h -192 z" {...S} stroke={C.gold} />
    <path d="M 120 0 q 70 10 50 70 q -14 40 -60 40" fill="none" stroke={C.gold} strokeWidth={3.5} />
    {[-50, 0, 50].map((x, j) => <path key={j} d={`M ${x} -70 q 20 -40 0 -80 q -20 -40 0 -80`} fill="none" stroke={red(k)} strokeWidth={3}
      opacity={0.3 + 0.4 * (0.5 + 0.5 * Math.sin(f / 9 + j))} />)}
  </g>
);
const Door: React.FC<P> = ({ k, f }) => (
  <g>
    <rect x={-150} y={-220} width={300} height={440} fill="rgba(0,0,0,.4)" stroke="#8b867c" strokeWidth={3.5} />
    <polygon points="-150,-220 60,-200 60,200 -150,220" fill="rgba(40,30,12,.9)" stroke={C.gold} strokeWidth={3.5} />
    <polygon points="60,-200 150,-220 150,220 60,200" fill={k > 0.5 ? `rgba(224,80,63,${0.12 + 0.06 * Math.sin(f / 5)})` : "rgba(255,217,140,.1)"} />
    <circle cx={30} cy={10} r={10} fill="none" stroke={C.gold} strokeWidth={3} />
  </g>
);
const Gift: React.FC<P> = ({ k }) => (
  <g>
    <rect x={-170} y={-60} width={340} height={240} rx={10} {...S} stroke={C.gold} />
    <rect x={-190} y={-120} width={380} height={70} rx={10} {...S} stroke={C.gold} />
    <line x1={0} y1={-120} x2={0} y2={180} stroke={k > 0.5 ? "#ff8a78" : C.goldHi} strokeWidth={6} />
    <path d="M 0 -120 q -80 -90 -110 -20 q 40 20 110 20 q 70 0 110 -20 q -30 -70 -110 20" fill="none" stroke={k > 0.5 ? "#ff8a78" : C.goldHi} strokeWidth={4} />
  </g>
);
const Clock: React.FC<P> = ({ k, f }) => (
  <g>
    <circle r={200} {...S} stroke={C.gold} />
    {new Array(12).fill(0).map((_, j) => <line key={j} x1={0} y1={-180} x2={0} y2={-160} stroke={C.ivory} strokeWidth={3} transform={`rotate(${j * 30})`} />)}
    <line x1={0} y1={0} x2={0} y2={-110} stroke={C.ivory} strokeWidth={6} strokeLinecap="round" transform={`rotate(${f * 0.5})`} />
    <line x1={0} y1={0} x2={0} y2={-160} stroke={k > 0.5 ? "#ff8a78" : C.goldHi} strokeWidth={4} strokeLinecap="round" transform={`rotate(${f * 6})`} />
  </g>
);

const ICON: Record<string, React.FC<P>> = { office: Office, phone: Phone, chat: ChatI, dinner: Dinner, money: Money, home: Home, coffee: Coffee, door: Door, gift: Gift, clock: Clock };

export const SceneIcon: React.FC<{ sec: number }> = ({ sec }) => {
  const f = useCurrentFrame();
  const sets = evs(sec, (e) => e.k === "cap" && e.ph === "set");
  const set0 = sets[0];
  const set = sets.slice(-1)[0];
  const first = evs(sec, (e) => e.k === "you" || e.k === "them")[0];
  const I = ICON[(LAYERS[String(sec)] as { icon?: string }).icon ?? ""];
  if (!I || !set || !first || f < set0.f0 - 2 || f > first.f0 + 2) return null;
  const v = pop(f, set0.f0, 12);
  const r = set.hl[0] ?? set.f0 + 15;
  const k = hit(f, r, 8);
  const g = pulse(f, r, 10) + (f > r + 10 ? 0.4 * beatPulse(f, 1, 8) : 0);
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", opacity: clamp01(v) * out(f, first.f0 + 1, 6) }}>
      <g transform={`translate(960 470) scale(${(0.85 + 0.15 * v) * (1 + 0.02 * g)})`}>
        <I f={f} k={k} />
      </g>
    </svg>
  );
};
