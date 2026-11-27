"""heijin-duihua · layout: script.json + build/bgm.json -> engine/src/timeline.json (+ the audio mix with --audio).

Usage: python layout.py <project_dir> [--audio] [-v]

Timing rules (proven on the black-gold chat series):
* reading time: caption units/7.5 + 0.55 s, bubble units/8 + 0.45 s, rounded to half beats (min 3 / 2 beats);
  解码 / 术语 captions units/6 + 0.9-1.0 s; a stamped reply holds >= 1.3 s after its stamp lands.
* every element starts on a half beat of the song; chapter cards start on whole beats and their slam (card beat + 1)
  lands on a bar downbeat. The gap a card snap creates is spread in half beats over that layer's lines (no parked screens).
* music: the song plays in order. Optional forward jumps (music.jumps {layer: song beat}) cut into a later part so that
  layer's slam lands on that song beat; a hole layer (music.holes) gets one silent beat before its slam.
  A jump may never go back into music already heard (no repeats). The title slams on music.title_beat (the drop).
"""
import json, math, os, re, sys

FPS = 30
CAP_U, CAP_T, BUB_U, BUB_T = 7.5, 0.55, 8.0, 0.45
TYPE_F = 1.6  # frames per character of the typed ✅ reply (Chat.tsx uses the same)
HOLD_S = 1.3
DEC_U, DEC_T, MECH_U, MECH_T = 6.0, 0.9, 6.0, 1.0
CN = "零一二三四五六七八九十"


class Stop(SystemExit):
    pass


def die(msg):
    print("\n!! " + msg)
    raise Stop(2)


def plain(t): return re.sub(r"\{\w+\|([^}]*)\}", r"\1", t or "")
def half(x): return round(x * 2) / 2


def units(s):
    u = 0.0
    for ch in plain(s):
        o = ord(ch)
        u += 0.2 if ch == " " else 0.45 if o < 0x2000 else 0.12 if ch in "，。？：、；！“”「」…《》（）—·|～" else 1
    return u


def clean(d): return {k: v for k, v in d.items() if v is not None}


# ------------------------------------------------------------------ script.json -> events
def build_events(S, per):
    E = []

    def ev(k, t="", **kw):
        E.append(clean(dict(k=k, t=t, **kw)))

    M = S["meta"]
    H = S["hook"]
    seen_bubble = False
    first_good_you = first_good_them = True
    for x in H["lines"]:
        if "cap" in x:
            ev("cap", x["cap"], sec=0, ph="dlg" if seen_bubble else "set", b=x.get("b"))
            continue
        seen_bubble = True
        k = "you" if x["who"] == "me" else "them"
        fx = None
        if x.get("q") == "good" and k == "you" and first_good_you:
            fx, first_good_you = [(0, "crack")], False
        elif x.get("q") == "good" and k == "them" and first_good_them:
            fx, first_good_them = [(0, "glass")], False
        ev(k, x["t"], sec=0, ph="dlg", q=x.get("q", ""), who=H.get("who", "TA"), stamp=x.get("stamp", ""), b=x.get("b"), fx=fx)
    slogan = M.get("slogan", "")
    teaser = M.get("teaser", [])
    if not slogan:
        die("meta.slogan 必填（标题卡金框里的一句话）")
    if teaser:
        tb = half(4.5 + (units("".join(teaser)) / CAP_U + 0.6) / per)
    else:
        tb = half(2.5 + (units(slogan) / CAP_U + 0.6) / per)
    ev("title", slogan, sec=0, ph="title", b=max(6, tb), fx=[(0, "drop"), (1, "pop"), (2.5, "shine")] + ([(3.5, "tick"), (4.5, "stamp")] if teaser else []))

    card_b = max(3, round(2.1 / per))
    for i, L in enumerate(S["layers"], 1):
        ev("card", sec=i, b=card_b)
        for c in L.get("set", []):
            ev("cap", c, sec=i, ph="set")
        for x in L["chat"]:
            k = "you" if x["who"] == "me" else "them"
            ev(k, x["t"], sec=i, ph="dlg", q=x.get("q", ""), who=x.get("name", L.get("who", "TA")), stamp=x.get("stamp", ""), tag=x.get("tag", ""))
        if L.get("dec"):
            ev("cap", L["dec"], sec=i, ph="dec")
        if L.get("mech"):
            ev("cap", L["mech"], sec=i, ph="mech")
        if L.get("warn"):
            ok, no = L["warn"]
            ev("warn", "边界：{gold|" + ok + "}，别{red|" + no + "}。", sec=i, ph="warn")
    NL = len(S["layers"])
    for j, t in enumerate(S.get("thesis", [])):
        ev("thesis", t, sec=NL + 1, ph="thesis", b=max(4, half((units(t) / CAP_U + 0.8) / per)), fx=[(0, "whoosh" if j == 0 else "shine")])
    SE = NL + 2
    summ = S.get("summary", [])
    if summ:
        ev("sum", "", sec=SE, ph="sum", b=max(8, len(summ) + 4), fx=[(1 + j, "node") for j in range(len(summ))])
    if S.get("close"):
        a, b = S["close"]
        ev("close", f"{a}|{b}", sec=SE, ph="close", b=max(4, half((units(a + b) / CAP_U + 0.8) / per) + 1), fx=[(0, "whoosh"), (1, "impact")])
    ev("end", "", sec=SE, ph="end", b=max(7, math.ceil(4.3 / per)), fx=[(0, "whoosh"), (1, "shine"), (2, "pop"), (3, "pop"), (5, "tick"), (6.5, "tick")])
    return E, NL


# ------------------------------------------------------------------ beat lengths
def stamp_off(e, per):
    """Beat offset where a reply's stamp lands: ❌ after one beat, ✅ half a beat after the typing ends."""
    if e["k"] != "them" or not e.get("stamp"):
        return None
    if e.get("q") == "good":
        return half(len(plain(e["t"])) * TYPE_F / FPS / per + 0.5)
    return 1.0


def beats_for(e, per):
    if "b" in e:
        return e["b"]
    u = units(e["t"]) + units(e.get("tag", "")) * 0.5
    k = e["k"]
    if k in ("you", "them"):
        s = u / BUB_U + BUB_T + (0.3 if (k == "them" and e.get("q") == "good") else 0)
        n = max(2, half(s / per))
        so = stamp_off(e, per)
        return max(n, so + half(HOLD_S / per + 0.25)) if so is not None else n
    if e.get("ph") == "dec":
        return max(3, half((u / DEC_U + DEC_T) / per))
    if e.get("ph") in ("mech", "warn"):
        return max(4, half((u / MECH_U + MECH_T) / per))
    return max(3, half((u / CAP_U + CAP_T) / per))


# ------------------------------------------------------------------ layout on the song's beat grid
def lay(E, per, s0, jumps, holes, PAD):
    ev, k, GAP = [], 0.0, {}
    segs = [(0.0, float(s0))]

    def song(kv):
        v, s = [x for x in segs if x[0] <= kv][-1]
        return s + (kv - v)

    for i, e in enumerate(E):
        if e["k"] == "card":
            sec = e["sec"]
            if k != int(k):
                ev[-1]["n"] += 0.5
                k += 0.5
            J = jumps.get(sec)
            if J is not None:
                if J % 4:
                    die(f"music.jumps[{sec}] = {J} 必须是 4 的倍数（小节第一拍）")
                cut_v, cut_s = (k + 1, J) if sec in holes else (k - 1, J - 2)
                heard = song(cut_v)
                if cut_s < heard:
                    die(f"第{CN[sec]}招/层跳到原曲第 {J} 拍，但音乐到这里已经播到第 {heard:g} 拍，会重复。"
                        f"改成 ≥ {int(math.ceil((heard + (0 if sec in holes else 2)) / 4) * 4)} 的拍号，或删掉这一跳。")
                segs.append((cut_v, float(cut_s)))
            else:
                k2 = k
                while song(k2 + 1) % 4:
                    k2 += 1
                if k2 > k:
                    ev[-1]["n"] += k2 - k
                    GAP[ev[-1]["sec"]] = GAP.get(ev[-1]["sec"], 0) + (k2 - k)
                    k = k2
        elif e["k"] in ("title", "sum", "close", "end") and k != int(k):
            ev[-1]["n"] += 0.5
            k += 0.5
        n = beats_for(e, per) + PAD.get(i, 0)
        ev.append(dict(e, i=i, b0=k, n=n))
        k += n
    return ev, segs, GAP, k, song


def solve(S, B):
    MU = S.get("music", {})
    bpm = float(MU.get("bpm") or B["bpm"])
    per = 60.0 / bpm
    t0 = float(MU.get("downbeat0", B["downbeat0"]))  # seconds of song beat 0 (a bar downbeat)
    nsong = int((B["duration"] - t0) / per) - 1
    E, NL = build_events(S, per)
    jumps = {int(a): int(b) for a, b in MU.get("jumps", {}).items()}
    holes = set(int(x) for x in MU.get("holes", []))
    for h in holes:
        if h not in jumps:
            die(f"music.holes 里的第 {h} 层没有对应的 music.jumps（空拍后要跳进新段落）")
    ti = next(i for i, e in enumerate(E) if e["k"] == "title")
    Hn = sum(beats_for(e, per) for e in E[:ti])
    tb = MU.get("title_beat", B.get("suggest", {}).get("title_beat"))
    if tb is None:
        tb = int(math.ceil(Hn / 4) * 4)
    tb = int(tb)
    if tb % 4:
        die(f"music.title_beat = {tb} 必须是 4 的倍数")
    s0 = int(math.floor((tb - Hn) / 4) * 4)
    if tb - Hn - s0 > 2 and s0 + 4 <= tb - Hn + 2:
        s0 += 4  # trim instead of padding when the hook is within 2 beats of the next bar
    if s0 < 0:
        die(f"开场有 {Hn:g} 拍，比 title_beat={tb} 还长：把 title_beat 改成 ≥ {int(math.ceil(Hn / 4) * 4)}（4 的倍数），或删短开场。")
    PAD = {}
    hook_slots = [i for i in range(ti) if E[i]["k"] in ("you", "them", "cap")]
    extra = (tb - s0) - Hn  # > 0: spread as half beats over the hook lines (last first); < 0: take half beats off the longest
    for j in range(int(round(abs(extra) * 2))):
        if extra > 0:
            i = hook_slots[(len(hook_slots) - 1 - j) % len(hook_slots)]
        else:  # never trim a stamped reply or a typed ✅ line, and at most half a beat per line
            cand = [x for x in hook_slots if PAD.get(x, 0) == 0 and not E[x].get("stamp") and E[x].get("q") != "good"
                    and beats_for(E[x], per) - 0.5 >= (2.5 if E[x]["k"] == "cap" else 2)]
            if not cand:
                die(f"开场比 title_beat={tb} 允许的长了 {-extra:g} 拍：删短开场，或把 title_beat 改成 {tb + 4}")
            i = max(cand, key=lambda x: beats_for(E[x], per))
        PAD[i] = PAD.get(i, 0) + (0.5 if extra > 0 else -0.5)
    ev, segs, GAP, END, song = lay(E, per, s0, jumps, holes, PAD)
    cards0 = [e["b0"] for e in ev if e["k"] == "card"]
    for sec, g in GAP.items():
        if sec == 0:
            continue  # the title keeps its own snap (padding the hook would move the title off the drop)
        m = int(max(0.0, g - 0.25) * 2) / 2
        slots = [i for i, e in enumerate(E) if e["sec"] == sec and (e["k"] in ("you", "them") or e.get("ph") in ("set", "dec", "mech", "warn"))]
        for j in range(int(m * 2)):
            PAD[slots[j % len(slots)]] = PAD.get(slots[j % len(slots)], 0) + 0.5
    ev, segs, GAP, END, song = lay(E, per, s0, jumps, holes, PAD)
    assert [e["b0"] for e in ev if e["k"] == "card"] == cards0, "padding moved a card"
    t_ev = next(e for e in ev if e["k"] == "title")
    assert song(t_ev["b0"]) == tb, (song(t_ev["b0"]), tb)
    if song(END) > nsong:
        die(f"歌不够长：结尾需要原曲第 {song(END):g} 拍，这首歌只有 {nsong} 拍。把最后的 jumps 往前挪，或删短后几层。")
    maxs = float(S["meta"].get("max_seconds", 180))
    dur = END * per
    if dur > maxs + 1e-6:
        L = sorted(((sum(e["n"] for e in ev if e["sec"] == s) * per, s) for s in range(1, NL + 1)), reverse=True)
        die(f"总时长 {dur:.1f} s 超过 meta.max_seconds = {maxs:g} s（多 {dur - maxs:.1f} s）。最长的几层："
            + "，".join(f"第{CN[s]}层 {t:.1f}s" for t, s in L[:3]) + "。删字（每层 ❌/✅ 各一句、对方回话最短的那句先删），或减一层。")
    return dict(ev=ev, segs=segs, END=END, per=per, t0=t0, NL=NL, jumps=jumps, holes=holes, song=song, s0=s0, tb=tb)


# ------------------------------------------------------------------ timeline.json
def highlights(e, per):
    """Beat offset where each coloured span lights: when the eye reaches it (half-beat grid)."""
    out, pos = [], 0.0
    spd = CAP_U if e["k"] in ("cap", "warn", "thesis") else BUB_U
    for m in re.finditer(r"\{(\w+)\|([^}]*)\}|([^{]+)", e["t"]):
        if m.group(1):
            out.append(min(max(0.5, half(pos / spd / per + 0.3)), max(0.5, e["n"] - 1)))
            pos += units(m.group(2))
        else:
            pos += units(m.group(3))
    return out


def strip_steps(S, R, fr, DUR):
    ev, NL = R["ev"], R["NL"]
    over = {str(k): v for k, v in (S.get("strip") or {}).items()}
    cards = {e["sec"]: e for e in ev if e["k"] == "card"}
    ends = [e for e in ev if e["sec"] > NL]
    steps = []
    hook = [e for e in ev if e["sec"] == 0 and e["k"] in ("you", "them")]
    title = next(e for e in ev if e["k"] == "title")
    M = S["meta"]
    lines0 = []
    if hook:
        lines0.append("对话开场：" + " / ".join("「" + plain(e["t"]) + "」" for e in hook[:3]) + ("……" if len(hook) > 3 else ""))
    if M.get("shield_label"):
        lines0.append(f"红盾「{M['shield_label']}」立起，✅ 那句让盾牌裂开、碎掉，人脸转金。")
    lines0.append(f"标题「{M['title']}」在第 {R['tb']} 拍 drop 砸入，金框「{plain(M['slogan'])}」。")
    steps.append(dict(name="开场", f0=0, f1=cards[1]["f0"] if 1 in cards else DUR, lines=lines0, note=f"{M.get('canvas_note', '1920×1080 · 30fps')} · {60 / R['per']:.1f} BPM · 无配音，纯字幕 + BGM"))
    for s in range(1, NL + 1):
        L = S["layers"][s - 1]
        f1 = cards[s + 1]["f0"] if s + 1 in cards else (ends[0]["f0"] if ends else DUR)
        bad = next((e for e in ev if e["sec"] == s and e["k"] == "you" and e.get("q") == "bad"), None)
        good = next((e for e in ev if e["sec"] == s and e["k"] == "you" and e.get("q") == "good"), None)
        bs = next((e.get("stamp") for e in ev if e["sec"] == s and e["k"] == "them" and e.get("q") == "bad" and e.get("stamp")), "")
        gs = next((e.get("stamp") for e in ev if e["sec"] == s and e["k"] == "them" and e.get("q") == "good" and e.get("stamp")), "")
        ln = [f"章节卡「第{CN[s]}{M.get('unit', '层')} · {L['name']}」砸入，场景「{L.get('scene', '')}」。"]
        if bad:
            ln.append(f"❌「{plain(bad['t'])}」→ 红章「{bs}」；✅ 金框「{plain(good['t']) if good else ''}」逐字打出 → 青章「{gs}」。")
        if L.get("dec"):
            ln.append("解码「" + plain(L["dec"]) + "」" + (f"，术语「{L['term']}」。" if L.get("term") else "。"))
        steps.append(dict(name=L["name"], f0=cards[s]["f0"], f1=f1, lines=ln, note=" · ".join(x for x in [L.get("term", ""), "每个元素卡在拍点", "每个气泡一个音效"] if x)))
    if ends:
        ln = []
        if S.get("thesis"):
            ln.append("总结：" + " / ".join(plain(t) for t in S["thesis"]))
        if S.get("summary"):
            ln.append("速查卡：" + " · ".join(a for a, _ in S["summary"]))
        ln.append("讨论题「" + plain(M.get("end_question", "")) + "」+ 评论按钮。")
        steps.append(dict(name="收尾", f0=ends[0]["f0"], f1=DUR, lines=ln, note=f"总长 {DUR / FPS:.1f} s · {DUR} 帧"))
    for j, st in enumerate(steps):
        o = over.get(str(j))
        if o:
            st["lines"] = o.get("lines", st["lines"])
            st["note"] = o.get("note", st["note"])
            st["name"] = o.get("name", st["name"])
    return steps


def write(S, R, proj):
    ev, per, NL = R["ev"], R["per"], R["NL"]
    END = R["END"]
    fr = lambda b: b * per * FPS
    DUR = int(round(fr(END)))
    for e in ev:
        e["f0"], e["f1"] = round(fr(e["b0"]), 3), round(fr(e["b0"] + e["n"]), 3)
        e["hl"] = [round(fr(e["b0"] + x), 3) for x in highlights(e, per)]
        so = stamp_off(e, per)
        e["sf"] = round(fr(e["b0"] + so), 3) if so is not None else -1
    M = S["meta"]
    LAY = {}
    for s, L in enumerate(S["layers"], 1):
        LAY[str(s)] = dict(name=L["name"], en=L.get("en", ""), scene=L.get("scene", ""), term=L.get("term", ""), termEn=L.get("term_en", ""), icon=L.get("icon", ""))
    meta = dict(series=M.get("series", ""), topic=M.get("topic", ""), title=M["title"], titleEn=M.get("title_en", ""), subtitle=M.get("subtitle", ""),
                teaser=M.get("teaser", []), unit=M.get("unit", "层"), faceLabel=M.get("face_label", ["TA", "松口了"]), shieldLabel=M.get("shield_label", ""),
                endKicker=M.get("end_kicker", "最后一个问题"), endQuestion=M.get("end_question", ""), endButton=M.get("end_button", "评论区说说你的看法"),
                endButtonBili=M.get("end_button_bili", "点点关注，一键三连"), watermark=M.get("watermark", ""), seriesEn=M.get("series_en", ""))
    nb = int(END) + 48
    tl = dict(
        fps=FPS, durationInFrames=DUR, outro=int(END), period=per, beats=[round(fr(b), 3) for b in range(nb)], endBeat=END, typeF=TYPE_F,
        nl=NL, meta=meta, layers=LAY, tier=[L.get("hud", L.get("scene", "")) for L in S["layers"]],
        warn={str(s): list(L["warn"]) for s, L in enumerate(S["layers"], 1) if L.get("warn")},
        summary=[dict(name=a, line=b) for a, b in S.get("summary", [])],
        reveal={str(k): v for k, v in (S.get("reveal") or {}).items()}, deep=[int(x) for x in S.get("deep", [])],
        events=[dict(i=e["i"], k=e["k"], t=e["t"], sec=e["sec"], ph=e.get("ph", ""), q=e.get("q", ""), tag=e.get("tag", ""), who=e.get("who", ""),
                     stamp=e.get("stamp", ""), sf=e["sf"], hl=e["hl"], above=0, act=0, z=1, seg=[], l2=0, l2c=-1,
                     b0=e["b0"], n=e["n"], f0=e["f0"], f1=e["f1"], fx=[[o, nm, round(fr(e["b0"] + o), 3)] for o, nm in e.get("fx", [])]) for e in ev],
    )
    tl["strip"] = strip_steps(S, R, fr, DUR)
    out = os.path.join(proj, "engine", "src", "timeline.json")
    with open(out, "w", encoding="utf-8") as fh:
        json.dump(tl, fh, ensure_ascii=False)
    return tl, DUR, fr


def report(S, R, DUR, fr, verbose):
    ev, per, NL, song = R["ev"], R["per"], R["NL"], R["song"]
    print(f"BPM {60 / per:.2f} · 1 拍 = {per:.4f} s · 开场从原曲第 {R['s0']} 拍起 · 标题在原曲第 {R['tb']} 拍")
    names = {0: "开场"} | {s: f"第{CN[s]}层 {S['layers'][s - 1]['name']}" for s in range(1, NL + 1)} | {NL + 1: "总结", NL + 2: "收尾"}
    for s in sorted(set(e["sec"] for e in ev)):
        es = [e for e in ev if e["sec"] == s]
        a, b = es[0]["b0"], es[-1]["b0"] + es[-1]["n"]
        print(f"  {names[s]:<14} 拍 {a:6.1f}-{b:6.1f}  {fr(a) / FPS:6.2f}-{fr(b) / FPS:6.2f} s ({(b - a) * per:5.1f} s)  原曲拍 {song(a):g}")
    print("音乐剪辑（片中拍 -> 原曲拍）：" + "，".join(f"{v:g}->{s:g}" for v, s in R["segs"]) + ("  空拍层：" + ",".join(map(str, sorted(R["holes"]))) if R["holes"] else ""))
    chars = sum(len(plain(e["t"]).replace("|", "")) for e in ev if e["k"] in ("cap", "you", "them", "warn", "thesis", "title", "close"))
    print(f"总时长 {DUR / FPS:.2f} s（{DUR} 帧）· 屏幕字 {chars} 字 · {chars / (DUR / FPS):.2f} 字/秒（目标 ≤ 6.5）")
    keys = [0, int(next(e["f0"] for e in ev if e["k"] == "title") + 20)]
    for s in range(1, NL + 1):
        es = [e for e in ev if e["sec"] == s]
        good = [e for e in es if e["k"] == "them" and e.get("q") == "good"]
        mech = [e for e in es if e.get("ph") == "mech"]
        keys += [int(fr(es[0]["b0"] + 2.5))] + ([int(good[0]["sf"] + 12)] if good and good[0]["sf"] > 0 else []) + ([int(mech[0]["f1"] - 6)] if mech else [])
    keys.append(DUR - 30)
    print("关键帧（拿去出静帧检查）：" + " ".join(str(k) for k in keys))
    if verbose:
        for e in ev:
            print(f"{e['b0']:6.1f} {e['f0'] / FPS:6.2f}s +{e['n']:<4} {e['k']:6s} {e.get('q', ''):4s} {e['sec']} {e.get('ph', ''):6s} {plain(e['t'])[:30]}")
    return keys


def main():
    proj = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
    with open(os.path.join(proj, "script.json"), encoding="utf-8") as fh:
        S = json.load(fh)
    with open(os.path.join(proj, "build", "bgm.json"), encoding="utf-8") as fh:
        B = json.load(fh)
    R = solve(S, B)
    tl, DUR, fr = write(S, R, proj)
    keys = report(S, R, DUR, fr, "-v" in sys.argv)
    with open(os.path.join(proj, "build", "keys.txt"), "w") as fh:
        fh.write(" ".join(map(str, keys)))
    if "--audio" in sys.argv:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import mixdown
        mixdown.render(proj, S, B, R, tl, fr, DUR)


if __name__ == "__main__":
    try:
        main()
    except Stop as s:
        sys.exit(s.code)
