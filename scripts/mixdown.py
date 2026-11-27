"""heijin-duihua · audio: BGM cut by the music map + synthesised SFX on the beat clock + light hats + sidechain duck,
loudness-normalised to engine/public/mix.wav (-14 LUFS, peak about -3 dBFS). numpy + ffmpeg only."""
import os
import subprocess
import numpy as np
import sfx
from tools import ffmpeg_bin

SR, FADE = 48000, 2.4
FX_SND = {"badge": "shine", "node": "tick", "rstamp": "stamp", "gstamp": "stamp"}
LEVELS = {"mute": 0.0, "low": 10 ** (-20 / 20), "back": 10 ** (-1 / 20), "full": 1.0}


def cues(ev, bf, big, holes, NL):
    out = []
    lastset = {}
    for e in ev:
        if e["k"] == "cap" and e.get("ph") == "set":
            lastset[e["sec"]] = e["i"]
    for e in ev:
        f0, kd, q, ph = e["f0"], e["k"], e.get("q"), e.get("ph")
        if kd == "title":
            out += [(f0, "impact", 1.0), (bf(e["b0"] - 2), "riser", 0.8)]
        elif kd == "card":
            slam = bf(e["b0"] + 1)
            if e["sec"] in holes:  # reverse swell into the silent beat, one low landing on the slam, stamp half a beat later
                out += [(slam - 1.05 * 30, "swell", 1.0), (slam, "boom", 0.75), (bf(e["b0"] + 2), "stamp", 0.8)]
            else:
                b = e["sec"] in big
                out += [(f0, "whoosh", 1.0), (slam, "hit", 0.5 if b else 0.9), (slam - 1.05 * 30, "swell", 1.0 if b else 0.6)]
                if b:
                    out += [(slam, "boom", 0.6), (slam + 1, "impact", 0.35)]
        elif kd == "you":
            out.append((f0, "send", 1.0))
        elif kd == "them":
            out.append((f0, "clank" if q == "bad" else "shine" if q == "good" else "recv", 0.9))
        elif kd == "cap" and ph == "set" and f0 > 0 and lastset.get(e["sec"]) == e["i"]:
            out.append((f0, "pop", 0.7))
        elif kd == "cap" and ph == "dec":
            out.append((f0, "tick", 0.6))
        elif kd == "cap" and ph == "mech":
            out += [(f0, "shine", 1.0), (f0 + 10, "strike", 0.8)]
            if e["hl"]:
                out += [(e["hl"][-1], "pop", 0.9), (e["hl"][-1] + 8, "stamp", 0.7)]
        elif kd == "warn":
            out.append((f0, "warn", 1.0))
        if e.get("sf", -1) >= 0:
            out.append((e["sf"], "stamp", 0.9))
        for off, name, _ in e.get("fx", []):
            if name in LEVELS or name == "drop":
                continue
            out.append((bf(e["b0"] + off), FX_SND.get(name, name), 1.0))
        for j, hf in enumerate(e.get("hl", [])):
            if kd == "warn":
                out.append((hf, "pop", 1.0))
    return sorted(out)


def decode(path, ff):
    raw = subprocess.run([ff, "-v", "error", "-i", path, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2)


def render(proj, S, B, R, tl, fr, DUR):
    ff = ffmpeg_bin(proj)
    song = decode(os.path.join(proj, S["music"]["file"]), ff)
    per, t0, segs, holes, NL = R["per"], R["t0"], R["segs"], R["holes"], R["NL"]
    ev = tl["events"]
    bf = lambda b: fr(b)
    n = int(round(DUR / 30 * SR))
    t = np.arange(n) / SR
    bgm = np.zeros((n, 2))
    XF, LEAD = int(0.012 * SR), 0.03
    for j, (v0, s0) in enumerate(segs):  # each music segment at its video time; joins 30 ms early with a 12 ms crossfade
        v1 = segs[j + 1][0] if j + 1 < len(segs) else None
        lead = 0 if j == 0 else LEAD
        dst0 = int(round((v0 * per - lead) * SR))
        src0 = int(round((t0 + s0 * per - lead) * SR))
        dst1 = n if v1 is None else int(round((v1 * per - LEAD) * SR)) + XF
        L = min(dst1 - dst0, len(song) - src0)
        if L <= 0:
            continue
        piece = song[src0: src0 + L].astype(np.float64).copy()
        if j > 0:
            piece[:XF] *= np.linspace(0, 1, XF)[:, None]
        if v1 is not None and L == dst1 - dst0:
            piece[-XF:] *= np.linspace(1, 0, XF)[:, None]
        bgm[dst0: dst0 + L] += piece
    MX = S.get("mix", {})
    bgm *= np.clip((DUR / 30 - t) / FADE, 0, 1)[:, None] * float(MX.get("bgm_gain", 0.60))
    cards = {e["sec"]: e for e in ev if e["k"] == "card"}
    pts = [(bf(e["b0"] + o), nm) for e in ev for o, nm, _ in e.get("fx", []) if nm in LEVELS]
    for h in holes:  # one silent beat right before the hole layer's slam
        pts += [(bf(cards[h]["b0"]) + 2, "mute"), (bf(cards[h]["b0"] + 1), "full")]
    gain = np.ones(n)
    cur, last = 1.0, 0
    for fr_, nm in sorted(pts):
        a = int(round((fr_ / 30 - 0.02) * SR))
        gain[last:a] = cur
        r = int(0.04 * SR)
        gain[a:a + r] = np.linspace(cur, LEVELS[nm], r)
        cur, last = LEVELS[nm], a + r
    gain[last:] = cur
    bgm *= gain[:, None]
    jl = sorted(R["jumps"])
    hf = int(S.get("music", {}).get("hats_from", jl[0] if jl else max(1, NL - 1)))
    big = set(jl) - holes
    perc = np.zeros(n)
    if hf in cards:
        hat = sfx.bank_one("hat", SR)
        stop = next((e["b0"] for e in ev if e["sec"] > NL), R["END"])
        hb = {cards[h]["b0"] for h in holes}
        lh = max(hb) if hb else 1e9
        kv = int(cards[hf]["b0"]) + 1
        while kv < stop:
            if kv not in hb:
                a = int(round(bf(kv + 0.5) / 30 * SR))
                seg = hat[: max(0, n - a)]
                perc[a: a + len(seg)] += seg * (0.16 if kv > lh else 0.3)
            kv += 1
    perc *= np.clip((DUR / 30 - t) / FADE, 0, 1)
    bank = sfx.bank(SR)
    bus = np.zeros_like(bgm)
    duck = np.zeros(n)
    SG = float(MX.get("sfx_gain", 1.7))
    for f_, s_, v_ in cues(ev, bf, big, holes, NL):
        s = bank[s_]
        a = max(0, int(round(f_ / 30 * SR)))
        seg = s[: max(0, n - a)]
        bus[a: a + len(seg)] += seg * min(v_ * sfx.LEVEL[s_] * SG, 0.8)
        depth = 4 + 4 * min(1.0, sfx.LEVEL[s_] / 0.45)  # sidechain: BGM dips 4-8 dB under every cue
        st = max(0, a - int(0.01 * SR))
        kk = np.arange(int(0.32 * SR)) / SR
        env = np.where(kk < 0.01, kk / 0.01, np.where(kk < 0.09, 1.0, np.exp(-(kk - 0.09) / 0.09)))[: max(0, n - st)] * depth
        duck[st: st + len(env)] = np.maximum(duck[st: st + len(env)], env)
    dg = 10 ** (-duck * float(MX.get("duck", 1.0)) / 20)
    mix = bgm * dg[:, None] + bus + (perc * dg)[:, None]
    os.makedirs(os.path.join(proj, "build"), exist_ok=True)
    raw = os.path.join(proj, "build", "mix_raw.f32")
    mix.astype(np.float32).tofile(raw)
    pub = os.path.join(proj, "engine", "public")
    AF = "alimiter=limit=0.6:level=false,loudnorm=I=-14:TP=-4:LRA=11,lowpass=f=16000,alimiter=limit=0.5:level=false:attack=1:release=80"
    for name in ("mix.wav", "mix_bili.wav"):
        subprocess.run([ff, "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", raw, "-af", AF, "-ar", str(SR), "-c:a", "pcm_s16le",
                        os.path.join(pub, name)], check=True)
    os.remove(raw)
    print(f"音频：{os.path.join('engine', 'public', 'mix.wav')}（BGM {len(segs)} 段，{len(cues(ev, bf, big, holes, NL))} 个音效，原始峰值 {float(np.abs(mix).max()):.2f}）")
