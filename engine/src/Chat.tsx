import React from "react";
import { useCurrentFrame } from "remotion";
import { C, Ev, HAN, OK, TYPE_F, beatPulse, bh, clamp01, ems, evs, fxAt, hit, out, parse, plain, pop, pulse } from "./lib";

// Chat panel with two pages per layer:
//   dlg0 (the provocation) stays on top the whole time;
//   page 1 = dlg1 (❌ reply + their reaction), page 2 = dlg2 (✅ reply + their reaction) replaces page 1.
// Your bubbles right (gold), theirs left (grey; gold when the ✅ lands). `sys` = centred grey pill.
const FS0 = 54;
const LH = 1.32;
const PADX = 32;
const PADY = 18;
const TFS = 36;
const TAGH = 52;
const GAP = 20;
const SYSH = 66;
const DECH = 118; // room the 解码条 opens under the 口头禅 bubble
const DFS = 50;

export type Stamp = { text: string; col: string; fs?: number };
export type ChatOpts = {
  sec: number;
  left?: number;
  right?: number;
  maxW?: number;
  me?: boolean; // show your avatar
  noTags?: boolean;
  top?: number;
  bottom?: number;
  until?: number;
  fs?: number;
  bad?: Stamp; // red stamp on your ❌ reply during mech1
  good?: Stamp; // teal stamp on their ✅ reaction
  reject?: Stamp; // red stamp ON their grey brush-off (fx "rstamp")
  shake?: number; // px, whole panel
  noAvatar?: boolean;
};

type Row = {
  e: Ev;
  page: 0 | 1 | 2 | 3;
  side: "L" | "R" | "C";
  tag: string;
  tagCol: string;
  icon?: "x" | "ok";
  w: number;
  h: number;
  tagAbove: boolean;
  y: number;
  brk: number;
};

const ATFS = 47; // action tag (同事抢答 / 拍桌施压): +30%, bordered chip
const tagW = (t: string, icon?: string, act = false) => (t ? (act ? ems(t) * ATFS + 56 : ems(t) * TFS + (icon ? 48 : 0) + 8) : 0);

export const chatLayout = (o: ChatOpts) => {
  const FS = o.fs ?? FS0;
  const left = o.left ?? 250;
  const right = o.right ?? 1560;
  const maxW = o.maxW ?? 1250;
  const top = o.top ?? 168;
  const bottom = o.bottom ?? 820;
  // v2 (第一期 format): every bubble of a layer on ONE page (ph "dlg" -> page 0); ❌ dims and stays when ✅ arrives
  const list = evs(o.sec, (e) => (e.k === "you" || e.k === "them" || e.k === "sys") && /^dlg[0-3]?$/.test(e.ph));
  const rows: Row[] = [];
  let okDone = false;
  for (const e of list) {
    const page = (Number(e.ph.slice(3)) || 0) as 0 | 1 | 2 | 3;
    const side = e.k === "sys" ? "C" : e.k === "you" ? "R" : "L";
    let tag = "";
    let tagCol: string = C.dim;
    let icon: Row["icon"];
    if (!o.noTags && e.k !== "sys") {
      if (e.k === "you" && e.q === "bad" && !rows.some((r) => r.e.k === "you" && r.e.q === "bad")) {
        tag = e.tag ? "常见做法 · " + e.tag : "常见做法";
        tagCol = C.red;
        icon = "x";
      } else if (e.k === "you" && e.q === "good" && !okDone) {
        tag = "这样说" + (e.tag ? " · " + e.tag : "");
        tagCol = C.goldHi;
        icon = "ok";
        okDone = true;
      } else if (e.tag) {
        tag = e.tag;
        tagCol = e.act ? (e.fx.some((x) => x[1] === "slam") ? "#ff9a86" : "#f2b850") : e.k === "you" ? C.gold : "#a9a49a";
      }
    }
    const p = plain(e.t);
    const FSr = FS * (e.z || 1);
    let w = 0;
    let h = SYSH;
    let brk = -1;
    if (e.k !== "sys") {
      const inner = maxW - 2 * PADX;
      const tw = ems(p) * FSr * 1.02;
      if (tw > inner) {
        let bd = 1e9;
        for (let i = 1; i < p.length - 1; i++) {
          if ("，。？：！……".includes(p[i]) && !"…".includes(p[i + 1])) {
            const d = Math.abs(i + 1 - p.length / 2);
            if (d < bd) {
              bd = d;
              brk = i + 1;
            }
          }
        }
        if (brk < 0) brk = Math.ceil(p.length / 2);
      }
      const lines = brk > 0 ? 2 : 1;
      const lw = brk > 0 ? Math.max(ems(p.slice(0, brk)), ems(p.slice(brk))) * FSr * 1.02 : tw;
      w = lw + 2 * PADX + 8;
      h = lines * FSr * LH + 2 * PADY;
    }
    const tagAbove = !!tag && (!!e.above || w + tagW(tag, icon, !!e.act) + 30 > right - left);
    rows.push({ e, page, side, tag, tagCol, icon, w, h, tagAbove, y: 0, brk });
  }
  // y: dlg0 from 0, then each page continues below dlg0 independently
  let y = 0;
  for (const r of rows.filter((r) => r.page === 0)) {
    if (r.tagAbove) y += TAGH + (r.e.act ? 18 : 0);
    r.y = y;
    y += r.h + GAP;
  }
  const dec = evs(o.sec, (e) => e.k === "dec")[0];
  const decRow = [...rows].reverse().find((r) => r.page === 0 && r.side === "L");
  const decY = decRow ? decRow.y + decRow.h + 16 : 0;
  const y0 = y + (dec && decRow ? DECH : 0);
  let H = Math.max(0, y0 - GAP);
  for (const pg of [1, 2, 3]) {
    let yy = y0;
    for (const r of rows.filter((r) => r.page === pg)) {
      if (r.tagAbove) yy += TAGH + (r.e.act ? 18 : 0);
      r.y = yy;
      yy += r.h + GAP;
    }
    H = Math.max(H, yy - GAP);
  }
  const avail = bottom - top;
  const s = Math.min(1, avail / Math.max(1, H));
  // arrival order; page 2's first row is the gate where page 1 leaves
  const p2 = rows.find((r) => r.page === 2)?.e.f0 ?? 1e9;
  // page 1 leaves when page 2 starts — or, in the hook, when the rewind brings in the 解码条 first
  const gate = dec && decRow && dec.f0 < p2 ? dec.f0 : p2;
  const gate3 = rows.find((r) => r.page === 3)?.e.f0 ?? 1e9; // page 3 (第六层 v4) replaces page 2
  const decAt = dec && decRow ? dec.f0 : 1e9;
  // rows below the strip sit DECH higher until it opens (then slide down to make room)
  const lift = (r: Row, f: number) => (r.page > 0 && decAt < 1e9 ? -DECH * (1 - hit(f, decAt, 10)) : 0);
  // re-centre the block on every arrival (rows + the strip opening)
  const marks = [...rows.map((r) => r.e.f0), ...(decAt < 1e9 ? [decAt] : [])].sort((a, b) => a - b);
  const bottomAt = (t: number) => {
    const page = t >= gate3 ? 3 : t >= gate ? 2 : 1;
    const vis = rows.filter((x) => x.e.f0 <= t && (x.page === 0 || x.page === page));
    const opened = t >= decAt;
    return Math.max(...vis.map((x) => x.y + x.h - (x.page > 0 && !opened ? DECH : 0)), opened ? decY + DECH - 30 : 0);
  };
  const offs = marks.map((t) => Math.max(0, (avail - bottomAt(t) * s) / 2));
  const yAt = (f: number) => {
    let o2 = offs[0];
    for (let i = 1; i < marks.length; i++) o2 += (offs[i] - offs[i - 1]) * hit(f, marks[i], 10);
    return top + o2;
  };
  return { rows, H, s, yAt, left, right, maxW, FS, gate, gate3, dec: dec && decRow ? dec : undefined, decRow, decY, lift };
};

const Icon: React.FC<{ kind: "x" | "ok"; s: number }> = ({ kind, s }) => (
  <svg width={s} height={s} viewBox="0 0 40 40" style={{ display: "inline-block", verticalAlign: "-0.15em", marginRight: 10 }}>
    <circle cx={20} cy={20} r={17} fill="none" stroke={kind === "x" ? C.red : C.goldHi} strokeWidth={3} />
    {kind === "x" ? (
      <path d="M13 13 L27 27 M27 13 L13 27" stroke={C.red} strokeWidth={3.6} strokeLinecap="round" />
    ) : (
      <path d="M11.5 20.5 L18 27 L29 14" fill="none" stroke={C.goldHi} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
    )}
  </svg>
);

const Avatar: React.FC<{ x: number; y: number; me: boolean; label: string; v: number }> = ({ x, y, me, label, v }) => (
  <div
    style={{
      position: "absolute",
      left: x - 34,
      top: y - 34,
      width: 68,
      height: 68,
      borderRadius: 34,
      border: `3px solid ${me ? C.gold : "#8e8a83"}`,
      background: me ? "rgba(226,180,92,.14)" : "rgba(255,255,255,.06)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: HAN,
      fontWeight: 600,
      fontSize: label.length > 2 ? 18 : label.length > 1 ? 24 : 30,
      letterSpacing: label.length > 2 ? "-0.04em" : undefined,
      whiteSpace: "nowrap",
      color: me ? C.goldHi : "#c9c4ba",
      opacity: v,
      scale: `${0.6 + 0.4 * v}`,
    }}
  >
    {label}
  </div>
);

/** Text with markup; `n` = chars visible (hidden rest keeps the layout); line break at plain index `brk`. */
const Typed: React.FC<{ t: string; n: number; glow: number; brk: number; typed: boolean; f?: number; strikes?: number[] }> = ({ t, n, glow, brk, typed, f = 0, strikes = [] }) => {
  let used = 0;
  let wk = -1;
  const out: React.ReactNode[] = [];
  parse(t).forEach((s, i) => {
    const chars = [...s.text];
    if (s.color === "weak") {
      // hedge word: plain until the pen strikes it (mech1 "strike" fx), then grey with a gold line through it
      wk += 1;
      const at = strikes[wk] ?? 1e9;
      const k = clamp01((f - at + 1) / 5);
      if (brk > used && brk < used + chars.length) out.push(<br key={`wb${i}`} />);
      const wv = Math.max(0, Math.min(chars.length, n - used));
      out.push(
        <span key={`w${i}`} style={{ position: "relative", color: k > 0.3 ? "#8b867c" : C.ivory, display: "inline-block", scale: `${1 + 0.1 * pulse(f, at, 6)}` }}>
          {chars.slice(0, wv).join("")}
          <span style={{ visibility: "hidden" }}>{chars.slice(wv).join("")}</span>
          {k > 0 && <span style={{ position: "absolute", left: -4, right: -4, top: "52%", height: 5, borderRadius: 3, background: C.goldHi, transformOrigin: "0 50%", scale: `${k} 1`, boxShadow: "0 0 10px rgba(255,217,140,.7)" }} />}
        </span>,
      );
      used += chars.length;
      if (brk === used && brk > 0 && i < parse(t).length - 1) out.push(<br key={`we${i}`} />);
      return;
    }
    const gold = !!s.color;
    const red = s.color === "red";
    const st: React.CSSProperties = gold
      ? red
        ? { color: "#ff8a78", fontWeight: 600 }
        : { color: C.goldHi, fontWeight: 600, textShadow: typed ? `0 0 ${10 + 22 * glow}px rgba(255,217,140,${0.35 + 0.5 * glow})` : undefined }
      : {};
    // split this segment at the break if it falls inside
    const parts: string[][] = brk > used && brk < used + chars.length ? [chars.slice(0, brk - used), chars.slice(brk - used)] : [chars];
    parts.forEach((pc, k) => {
      if (k === 1) out.push(<br key={`b${i}`} />);
      const start = used;
      const vis = Math.max(0, Math.min(pc.length, n - start));
      out.push(
        <span key={`${i}-${k}`} style={st}>
          {pc.slice(0, vis).join("")}
          <span style={{ visibility: "hidden" }}>{pc.slice(vis).join("")}</span>
        </span>,
      );
      used += pc.length;
    });
    if (brk === used && brk > 0 && i < parse(t).length - 1) out.push(<br key={`e${i}`} />);
  });
  return <>{out}</>;
};


const StampEl: React.FC<{ f: number; at: number; s: Stamp; x: number; y: number; rot: number; anchor: string; crack?: number }> = ({ f, at, s, x, y, rot, anchor, crack = 1e9 }) => {
  const v = pop(f, at, 8);
  if (v <= 0.001) return null;
  // 六层破怨 hook: the red stamp cracks down the middle and the halves fall apart (jagged clip line)
  const ck = clamp01((f - crack) / 14);
  if (ck >= 1) return null;
  if (f >= crack) {
    const flash = Math.exp(-(f - crack) / 3);
    const L = "polygon(0 0, 52% 0, 46% 30%, 55% 52%, 44% 74%, 50% 100%, 0 100%)";
    const Rr = "polygon(52% 0, 100% 0, 100% 100%, 50% 100%, 44% 74%, 55% 52%, 46% 30%)";
    const half = (clip: string, dir: number) => (
      <div style={{ position: "absolute", left: x, top: y, translate: anchor, rotate: `${rot + dir * 14 * ck}deg`, clipPath: clip,
        transform: `translate(${dir * 46 * ck}px, ${70 * ck * ck}px)`, opacity: 1 - ck,
        border: `5px solid ${s.col}`, borderRadius: 10, padding: "4px 20px", fontFamily: HAN, fontWeight: 600, fontSize: s.fs ?? 50,
        letterSpacing: "0.08em", color: s.col, background: "rgba(8,8,10,.78)", whiteSpace: "nowrap",
        boxShadow: `0 0 ${16 + 40 * flash}px rgba(255,240,220,${0.6 * flash})` }}>
        {s.text}
      </div>
    );
    return <>{half(L, -1)}{half(Rr, 1)}</>;
  }
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        translate: anchor,
        rotate: `${rot}deg`,
        scale: `${(1.8 - 0.8 * clamp01(v)) * (1 + (f > at + 12 ? 0.04 * beatPulse(f, 1, 7) : 0))}`,
        opacity: clamp01(v * 1.6),
        border: `5px solid ${s.col}`,
        borderRadius: 10,
        padding: "4px 20px",
        fontFamily: HAN,
        fontWeight: 600,
        fontSize: s.fs ?? 50,
        letterSpacing: "0.08em",
        color: s.col,
        background: anchor === "-50% -50%" ? "rgba(40,8,6,.16)" : "rgba(8,8,10,.78)",
        whiteSpace: "nowrap",
        boxShadow: `0 0 ${16 + 20 * pulse(f, at, 10) + (f > at + 12 ? 18 * beatPulse(f, 1, 7) : 0)}px ${s.col}${f > at + 12 ? "88" : "55"}`,
      }}
    >
      {s.text}
    </div>
  );
};

/** Centred grey pill for system lines (counts, lists, time skips). */
const SysRow: React.FC<{ f: number; e: Ev; y: number; v: number }> = ({ f, e, y, v }) => {
  const p = plain(e.t);
  const divider = p.startsWith("——");
  const m = p.match(/^(.*?)(\d+)(.*)$/);
  const list = p.includes("：") ? p.split("：") : null;
  let body: React.ReactNode = p;
  if (m && !list) {
    // the count ticks up across its fx pops
    const pops = e.fx.filter((x) => x[1] === "pop").map((x) => x[2]);
    const n = Number(m[2]);
    const k = pops.filter((a) => f >= a - 1).length;
    const shown = pops.length ? Math.max(2, Math.round((n * k) / pops.length)) : n;
    body = (
      <>
        {m[1]}
        <span style={{ color: C.red, fontSize: 60, display: "inline-block", scale: `${1 + 0.25 * pulse(f, pops[Math.max(0, k - 1)] ?? e.f0, 5)}` }}>{shown}</span>
        {m[3]}
      </>
    );
  }
  if (list) {
    const items = list[1].split(" · ");
    const stop = list[0] === "停掉";
    const fxs = e.fx.map((x) => x[2]);
    body = (
      <>
        <span style={{ color: stop ? "#ff8a78" : C.teal }}>{list[0]}：</span>
        {items.map((it, j) => {
          const a = fxs[j] ?? e.f0;
          const lit = hit(f, a, 6);
          return (
            <span key={j} style={{ position: "relative", margin: "0 14px", color: lit > 0.5 ? (stop ? "#8b867c" : C.teal) : C.ivory, display: "inline-block", scale: `${1 + 0.12 * pulse(f, a, 6)}` }}>
              {it}
              {stop && <span style={{ position: "absolute", left: -4, right: -4, top: "54%", height: 4, background: C.red, transformOrigin: "0 50%", scale: `${lit} 1` }} />}
            </span>
          );
        })}
      </>
    );
  }
  return (
    <div style={{ position: "absolute", left: 0, width: 1920, top: y, height: SYSH, display: "flex", justifyContent: "center", alignItems: "center", opacity: v }}>
      <div
        style={{
          fontFamily: HAN,
          fontWeight: 600,
          fontSize: divider ? 44 : 42,
          color: divider ? C.gold : "#c9c4ba",
          letterSpacing: divider ? "0.2em" : "0.02em",
          padding: divider ? 0 : "6px 30px",
          borderRadius: 40,
          background: divider ? "none" : "rgba(255,255,255,.07)",
          border: divider ? "none" : "2px solid rgba(255,255,255,.16)",
          whiteSpace: "nowrap",
          scale: `${0.8 + 0.2 * v}`,
        }}
      >
        {body}
      </div>
    </div>
  );
};

export const Chat: React.FC<ChatOpts> = (o) => {
  const f = useCurrentFrame();
  const L = chatLayout(o);
  if (!L.rows.length) return null;
  const first = L.rows[0].e.f0;
  const m2 = evs(o.sec, (e) => e.ph === "mech")[0];
  const until = o.until ?? m2?.f0 ?? 1e9;
  if (f < first - 2 || f > until + 1) return null;
  const m1 = evs(o.sec, (e) => e.ph === "mech1")[0];
  const exit = out(f, until, 8);
  const badRow = L.rows.find((r) => r.page === 1 && r.e.k === "you" && r.e.q === "bad");
  const goodThem = [...L.rows].reverse().find((r) => r.e.k === "them" && r.e.q === "good");
  const goodYou = L.rows.find((r) => r.e.k === "you" && r.e.q === "good");
  // 解码 caption (ph "dec"): everything but the gold reply (and its stamp) dims, like 第一期's leak caption
  const decE = evs(o.sec, (e) => e.ph === "dec")[0];
  const decDim = decE ? hit(f, decE.f0, 8) : 0;
  const inM1 = m1 ? hit(f, m1.f0, 8) * (1 - hit(f, L.gate, 6)) : 0;
  const strikes = m1 ? m1.fx.filter((x) => x[1] === "strike").map((x) => x[2]) : [];
  return (
    <div
      style={{
        position: "absolute",
        left: o.shake ?? 0,
        top: L.yAt(f),
        width: 1920,
        height: L.H,
        transformOrigin: "960px 0px",
        scale: `${L.s}`,
        opacity: exit,
        translate: `0px ${(1 - exit) * -30}px`,
      }}
    >
      {L.rows.map((r, idx) => {
        const e = r.e;
        const a = e.f0;
        if (f < a - 1) return null;
        // page 1 leaves when page 2 starts
        const leave = r.page === 1 ? hit(f, L.gate - 4, 8) : r.page === 2 ? hit(f, L.gate3 - 4, 8) : 0;
        if (leave >= 0.999) return null;
        const v = a <= 0.5 ? 1 : pop(f, a, 10); // frame-0 bubble is fully there on the first frame (feed thumbnail / 2 s hold)
        const R = r.side === "R";
        if (r.side === "C") return <SysRow key={idx} f={f} e={e} y={r.y} v={clamp01(v) * (1 - leave)} />;
        const x = R ? L.right - r.w : L.left;
        const isGood = e.q === "good";
        let dim = 1;
        const stamped = e.fx.some((x) => x[1] === "rstamp");
        if (inM1 > 0 && r !== badRow && !stamped) dim = 1 - 0.45 * inM1;
        // ❌ pair dims (and stays on screen) once the ✅ line arrives; then the 解码 caption dims all but the gold reply
        if (!isGood && goodYou && f >= goodYou.e.f0 - 1) dim = 1 - (e.q === "bad" ? 0.64 : 0.38) * hit(f, goodYou.e.f0, 8);
        if (decDim > 0 && r !== goodThem) dim *= 1 - 0.55 * decDim;
        if (L.dec && o.sec > 0) {
          const dv = hit(f, L.dec.f0, 8);
          if (r.page === 0) dim = dim + (1 - dim) * dv;
          else dim *= 1 - 0.35 * dv;
        }
        const slamAt = e.fx.find((x) => x[1] === "slam")?.[2];
        const shake =
          (e.q === "bad" && e.k === "them" ? Math.sin((f - e.f0) * 2.4) * 12 * pulse(f, e.f0, 5) : 0) +
          (slamAt !== undefined ? Math.sin((f - slamAt) * 2.9) * 18 * pulse(f, slamAt, 7) : 0);
        let bg = "rgba(255,255,255,.06)";
        let bd = "2px solid rgba(255,255,255,.22)";
        let col: string = C.ivory;
        let glow = "none";
        if (e.k === "you") {
          if (e.q === "bad") {
            bg = "rgba(224,80,63,.10)";
            bd = "2px solid rgba(224,80,63,.6)";
          } else if (isGood) {
            bg = "rgba(226,180,92,.16)";
            bd = `2px solid ${C.goldHi}`;
            glow = `0 0 ${18 + 24 * pulse(f, e.f0, 10)}px rgba(255,217,140,.35)`;
          }
        } else if (e.q === "bad") {
          bg = "rgba(120,120,128,.12)";
          bd = "2px dashed rgba(170,170,178,.5)";
          col = "#aaa69f";
        } else if (isGood) {
          bg = "linear-gradient(135deg, rgba(226,180,92,.22), rgba(120,84,30,.16))";
          bd = `2px solid ${C.goldHi}`;
          glow = `0 0 ${20 + 30 * pulse(f, e.f0, 12)}px rgba(255,217,140,.4)`;
        }
        if (L.dec && r === L.decRow && f >= L.dec.f0 - 1) {
          const sg = pulse(f, L.dec.f0, 14) + (f > L.dec.f0 + 14 && f < (o.until ?? 1e9) ? 0.35 * beatPulse(f, 1, 8) : 0);
          bd = `2px solid rgba(255,217,140,${0.5 + 0.4 * hit(f, L.dec.f0, 8)})`;
          glow = `0 0 ${14 + 30 * sg}px rgba(255,217,140,${0.25 + 0.3 * sg})`;
        }
        const nxt = L.rows[idx + 1];
        const newest = !nxt ? f >= e.f0 : f >= e.f0 && f < nxt.e.f0;
        const breathe = newest && f > e.f0 + 14 ? beatPulse(f, 1, 7) : 0;
        if (breathe > 0.01) glow = `0 0 ${18 + 26 * breathe}px ${e.q === "bad" ? "rgba(224,80,63,.35)" : "rgba(255,217,140,.4)"}${glow !== "none" ? ", " + glow : ""}`;
        // clause reveal (layout.py seg: [plain end index, frame]); their ✅ reply types inside each clause
        let typedN = 99;
        let segAt = -1;
        if (e.seg.length) {
          let k0 = 0;
          typedN = 0;
          for (const [end, at] of e.seg) {
            if (f >= at - 1) {
              segAt = at;
              typedN = e.k === "them" && isGood ? Math.min(end, k0 + Math.floor((f - at + 1) / 1.4) + 1) : end;
            }
            k0 = end;
          }
        } else if (e.k === "them" && isGood) typedN = Math.floor((f - e.f0 + 1) / TYPE_F) + 1;
        const segKick = segAt > e.f0 + 1 ? pulse(f, segAt, 6) : 0;
        const tagV = r.tag ? hit(f, a, 8) : 0;
        const act = !!e.act && !!r.tag;
        const tv = act ? pop(f, a, 10) : tagV;
        const tagStyle: React.CSSProperties = act
          ? {
              position: "absolute", fontFamily: HAN, fontWeight: 600, fontSize: ATFS, color: r.tagCol, whiteSpace: "nowrap", opacity: clamp01(tv),
              border: `2.5px solid ${r.tagCol}`, borderRadius: 10, padding: "2px 18px", background: `${r.tagCol}1f`,
              scale: `${0.7 + 0.3 * tv}`, transformOrigin: R ? "100% 50%" : "0% 50%", boxShadow: `0 0 ${10 + 20 * pulse(f, a, 10)}px ${r.tagCol}55`,
            }
          : { position: "absolute", fontFamily: HAN, fontWeight: 600, fontSize: TFS, color: r.tagCol, whiteSpace: "nowrap", opacity: tagV };
        const tagEl = r.tag ? (
          <div
            style={
              r.tagAbove
                ? { ...tagStyle, top: r.y - TAGH + 4 - (act ? 22 : 0), ...(R ? { right: 1920 - L.right } : { left: L.left }) }
                : { ...tagStyle, top: r.y + r.h / 2 - (act ? ATFS * 0.82 : TFS * 0.7), ...(R ? { right: 1920 - (L.right - r.w - 26) } : { left: L.left + r.w + 26 }) }
            }
          >
            {r.icon && <Icon kind={r.icon} s={40} />}
            {r.tag}
          </div>
        ) : null;
        const stampAt = stamped && o.reject ? fxAt(e, "rstamp") : o.bad && r === badRow && m1 ? m1.f0 : o.good && r === goodThem ? fxAt(e, "gstamp") : 1e9;
        const tagFade = 1 - hit(f, stampAt - 2, 6);
        return (
          <div key={idx} style={{ opacity: dim * (1 - leave), translate: `0px ${-24 * leave + L.lift(r, f)}px` }}>
            {!o.noAvatar && (R ? o.me !== false : true) && <Avatar x={R ? L.right + 62 : L.left - 62} y={r.y + r.h / 2} me={R} label={R ? "我" : e.who || "TA"} v={v} />}
            <div style={{ opacity: tagFade }}>{tagEl}</div>
            <div
              style={{
                position: "absolute",
                left: x,
                top: r.y,
                width: r.w,
                minHeight: r.h,
                boxSizing: "border-box",
                padding: `${PADY}px ${PADX}px`,
                borderRadius: R ? "28px 8px 28px 28px" : "8px 28px 28px 28px",
                background: bg,
                border: bd,
                boxShadow: glow,
                fontFamily: HAN,
                fontWeight: 500,
                fontSize: L.FS * (e.z || 1),
                lineHeight: LH,
                color: col,
                whiteSpace: "nowrap",
                opacity: v,
                scale: `${(0.85 + 0.15 * v) * (1 + 0.012 * breathe + 0.025 * segKick)}`,
                transformOrigin: R ? "100% 50%" : "0% 50%",
                translate: `${(a <= 0.5 ? 0 : 1 - hit(f, a, 8)) * (R ? 50 : -50) + shake}px 0px`,
              }}
            >
              <Typed t={e.t} n={typedN} glow={0} brk={r.brk} typed={e.k === "them" && isGood} f={f} strikes={r === badRow ? strikes : []} />
            </div>
            {o.bad && r === badRow && m1 && <StampEl f={f} at={m1.f0} s={o.bad} x={x - 30} y={r.y + r.h / 2} rot={-8} anchor="-100% -50%" />}
            {/* v2: the stamp comes from the event (stamp / sf): red beside the brush-off, teal beside the ✅ reply */}
            {e.stamp && e.sf >= 0 && (() => {
              const s: Stamp = { text: e.stamp, col: isGood ? OK : C.red, fs: e.stamp.length > 4 ? 44 : 50 };
              const crack = !e.q && goodThem?.e.stamp ? goodThem.e.sf - 4 : 1e9; // 破怨 hook: 拉你下水 breaks as 全身而退 lands
              const sw = e.stamp.length * (s.fs ?? 50) * 1.1 + 60;
              const over = R ? x - 28 - sw < 40 : x + r.w + 28 + sw > 1880;
              if (over) return <StampEl f={f} at={e.sf} s={s} x={R ? x + 20 : x + r.w - 20} y={r.y - 6} rot={R ? -8 : 7} anchor={R ? "0 -50%" : "-100% -50%"} crack={crack} />;
              return <StampEl f={f} at={e.sf} s={s} x={R ? x - 28 : x + r.w + 28} y={r.y + r.h / 2} rot={R ? 7 : -7} anchor={R ? "-100% -50%" : "0 -50%"} crack={crack} />;
            })()}
            {o.reject && stamped && (
              <StampEl f={f} at={fxAt(e, "rstamp")} s={o.reject} x={R ? x - 28 : x + r.w + 28} y={r.y + r.h / 2} rot={R ? 7 : -7} anchor={R ? "-100% -50%" : "0 -50%"} />
            )}
            {o.good && r === goodThem && <StampEl f={f} at={fxAt(e, "gstamp")} s={o.good} x={x + r.w + 30} y={r.y + r.h / 2} rot={6} anchor="0 -50%" />}
          </div>
        );
      })}
      {L.dec && L.decRow && <DecodeStrip f={f} e={L.dec} x={L.left} y={L.decY} />}
    </div>
  );
};

/** 解码条: hairline from the 口头禅 bubble, a strip slides open, 潜台词 label, the subtext types in with a scan light. */
const DecodeStrip: React.FC<{ f: number; e: Ev; x: number; y: number }> = ({ f, e, x, y }) => {
  const a = e.f0;
  if (f < a - 1) return null;
  const open = hit(f, a, 9);
  const p = plain(e.t);
  const t0 = a + 7;
  const n = Math.max(0, Math.floor((f - t0 + 1) / 1.5) + 1);
  const LABW = 188;
  const w = LABW + ems(p) * DFS + 64;
  const scan = clamp01((f - t0) / Math.max(1, p.length * 1.5));
  const g = pulse(f, a, 12) + (f > t0 + p.length * 1.5 + 6 ? 0.4 * beatPulse(f, 1, 8) : 0);
  return (
    <>
      <svg width={1920} height={y + 120} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <path d={`M ${x + 34} ${y - 16} L ${x + 34} ${y + 44} L ${x + 34 + 26 * open} ${y + 44}`} fill="none" stroke={C.goldHi} strokeWidth={3} opacity={0.8 * open} />
      </svg>
      <div
        style={{
          position: "absolute", left: x + 64, top: y, height: 88, width: w, boxSizing: "border-box",
          clipPath: `inset(0 ${(1 - open) * 100}% 0 0 round 14px)`,
          borderRadius: 14, border: "2px solid rgba(255,217,140,.75)", borderLeft: `8px solid ${C.goldHi}`,
          background: "linear-gradient(90deg, rgba(58,42,14,.92), rgba(18,15,10,.9))",
          boxShadow: `0 0 ${18 + 36 * g}px rgba(255,217,140,${0.22 + 0.3 * g})`,
          display: "flex", alignItems: "center", gap: 22, padding: "0 30px 0 20px", overflow: "hidden",
        }}
      >
        <div style={{ flexShrink: 0, width: LABW - 40, textAlign: "center", fontFamily: HAN, fontWeight: 600, fontSize: 34, color: "#1a140a", background: C.goldHi, borderRadius: 30, padding: "3px 0", letterSpacing: "0.12em" }}>
          潜台词
        </div>
        <div style={{ fontFamily: HAN, fontWeight: 600, fontSize: DFS, color: C.ivory, whiteSpace: "nowrap", lineHeight: 1 }}>
          <Typed t={e.t} n={n} glow={0} brk={-1} typed={true} />
        </div>
        {scan > 0 && scan < 1 && (
          <div style={{ position: "absolute", top: 0, bottom: 0, left: LABW + (w - LABW) * scan - 40, width: 80, background: "linear-gradient(90deg, rgba(255,240,200,0), rgba(255,240,200,.35), rgba(255,240,200,0))" }} />
        )}
      </div>
    </>
  );
};

export { plain, bh };
