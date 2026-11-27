// Timeline helpers. Every event starts on a whole beat (layout.py); motion keys off event frames, so it lands on the music.
import TL from "./timeline.json";

export const FPS = TL.fps;
export const DUR = TL.durationInFrames;
export const BF: number[] = TL.beats;
export const OUTRO: number = TL.outro;

export type Ev = {
  i: number; k: string; t: string; sec: number; ph: string; q: string; tag: string; who: string; hl: number[]; above: number; act: number; z: number; seg: [number, number][]; l2: number; l2c: number;
  b0: number; n: number; f0: number; f1: number; fx: [number, string, number][];
  stamp: string; sf: number; // v2: stamp text on a reply + the frame it lands (-1 = none)
};
export const EV = TL.events as unknown as Ev[];
/** Frames per character of the typed ✅ reply (layout.py times the stamp from the same number). */
export const TYPE_F: number = (TL as { typeF?: number }).typeF ?? 1.6;
export const LAYERS = TL.layers as Record<string, { name: string; en: string; scene: string; term: string; termEn: string }>;
export const SUMMARY = TL.summary as { name: string; line: string }[];
export type Meta = {
  series: string; topic: string; title: string; titleEn: string; subtitle: string; teaser: string[]; unit: string;
  faceLabel: [string, string]; shieldLabel: string; endKicker: string; endQuestion: string; endButton: string; endButtonBili: string;
  watermark: string; seriesEn: string;
};
/** Per-film words (script.json meta) — every on-screen label that is not an event. */
export const META = (TL as unknown as { meta: Meta }).meta;
/** Number of layers; thesis section = NL + 1, end section = NL + 2. */
export const NL: number = (TL as unknown as { nl: number }).nl;
export const SEC_T = NL + 1;
export const SEC_E = NL + 2;
/** Layers whose chapter card carries a stamp (e.g. 开头那招) and/or a darker look. */
export const REVEAL = (TL as unknown as { reveal: Record<string, string> }).reveal;
export const DEEP: number[] = (TL as unknown as { deep: number[] }).deep;
export const CN = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
export const WARN = TL.warn as unknown as Record<string, [string, string]>;

/** Events of a section, optionally filtered by kind / phase. */
export const evs = (sec: number, pred: (e: Ev) => boolean = () => true) => EV.filter((e) => e.sec === sec && pred(e));
export const secStart = (sec: number) => evs(sec)[0].f0;
export const secEnd = (sec: number) => {
  const l = evs(sec);
  return l[l.length - 1].f1;
};
/** First frame of a phase inside a section (or section end). */
export const phStart = (sec: number, ph: string) => evs(sec, (e) => e.ph === ph)[0]?.f0 ?? secEnd(sec);
/** Frame of beat `k` after event `e` starts. */
export const bt = (e: Ev, k: number) => BF[e.b0 + k] ?? e.f1;
/** Fractional beat -> frame (beat grid interpolation). */
export const bf = (x: number) => {
  const i = Math.max(0, Math.min(BF.length - 2, Math.floor(x)));
  return BF[i] + (BF[i + 1] - BF[i]) * (x - i);
};
/** Frame of beat `k` (may be fractional) after event `e` starts. */
export const bh = (e: Ev, k: number) => bf(e.b0 + k);
/** Event by section + nth match on text. */
export const findK = (sec: number, k: string, nth = 0) => {
  const e = EV.filter((x) => x.sec === sec && x.k === k)[nth];
  if (!e) throw new Error(`no event ${sec} ${k} ${nth}`);
  return e;
};
export const find = (sec: number, key: string) => {
  const e = EV.find((x) => x.sec === sec && x.t.replace(/\{\w+\|([^}]*)\}/g, "$1").includes(key));
  if (!e) throw new Error(`no event ${sec} ${key}`);
  return e;
};
export const fxAt = (e: Ev, name: string, nth = 0) => e.fx.filter((x) => x[1] === name)[nth]?.[2] ?? e.f0;

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOutBack = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const LEAD = 1; // motion reaches its first visible frame one frame before the beat, peak lands on/just after it
const prog = (f: number, at: number, dur: number) => clamp01((f - (at - LEAD)) / dur);

export const hit = (f: number, at: number, dur = 8) => easeOutCubic(prog(f, at, dur));
export const pop = (f: number, at: number, dur = 10) => (f < at - LEAD ? 0 : easeOutBack(prog(f, at, dur)));
export const glide = (f: number, a: number, b: number) => easeInOut(clamp01((f - a) / Math.max(1, b - a)));
export const pulse = (f: number, at: number, decay = 6) => {
  const d = f - (at - LEAD);
  return d < 0 ? 0 : Math.exp(-d / decay);
};
/** 1 until `at - dur`, then fades to 0 at `at`. */
export const out = (f: number, at: number, dur = 6) => 1 - clamp01((f - (at - dur)) / dur);
export const win = (f: number, a: number, b: number, inDur = 8, outDur = 6) => hit(f, a, inDur) * out(f, b, outDur);

/** Most recent beat (on a `step` grid) pulse. */
export const beatPulse = (f: number, step = 1, decay = 6) => {
  let k = -1;
  for (let i = 0; i < BF.length && BF[i] <= f + LEAD; i += step) k = i;
  return k < 0 ? 0 : pulse(f, BF[k], decay);
};

export const C = {
  bg: "#06070a",
  ivory: "#efe8da",
  dim: "#8b867c",
  faint: "#3a3d45",
  grey: "#6d6f76",
  gold: "#e2b45c",
  goldHi: "#ffd98c",
  goldDeep: "#a8742c",
  teal: "#3fc4b2",
  red: "#e0503f",
  redDeep: "#8e2a22",
  blue: "#6f93d8",
  violet: "#ad8ff2",
} as const;
export type ColorKey = keyof typeof C;

export const HAN = "Han, 'Noto Serif CJK SC', serif";
export const CORM = "Corm, 'Noto Serif CJK SC', serif";

export const GOLD_TEXT = {
  backgroundImage: "linear-gradient(180deg, #fff0c8 0%, #ffd98c 32%, #e2b45c 64%, #a8742c 100%)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
} as const;

// markup {gold|..}
export type Seg = { text: string; color?: string };
export const parse = (s: string): Seg[] => {
  const o: Seg[] = [];
  const re = /\{(\w+)\|([^}]*)\}/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > last) o.push({ text: s.slice(last, m.index) });
    o.push({ text: m[2], color: m[1] });
    last = m.index + m[0].length;
  }
  if (last < s.length) o.push({ text: s.slice(last) });
  return o;
};
export const plain = (s: string) => s.replace(/\{\w+\|([^}]*)\}/g, "$1");
/** Width of a string in em (CJK = 1, latin ~0.55, space 0.3). */
export const ems = (s: string) =>
  [...plain(s)].reduce((w, ch) => w + (ch === " " ? 0.3 : ch.charCodeAt(0) < 0x2000 ? 0.55 : 1), 0);

export const coral = "#ef8a6a";
/** ✅ stamp colour (teal, reads against the gold bubbles). */
export const OK = "#5fe0cc";
export const rose = "#e98aa6";
