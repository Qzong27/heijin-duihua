"""heijin-duihua · BGM analysis: BPM, first bar downbeat, a bar-by-bar energy table and suggested cut points.

Usage: python analyze_bgm.py <project_dir>      (reads script.json music.file, writes build/bgm.json, prints the table)
Optional script.json music.bpm overrides the tempo (use it if the printed BPM is half / double of what you hear)."""
import json
import os
import subprocess
import sys
import numpy as np
from tools import ffmpeg_bin

SR, HOP, NFFT = 22050, 256, 1024


def stft_mag(y):
    w = np.hanning(NFFT).astype(np.float32)
    n = 1 + (len(y) - NFFT) // HOP
    idx = np.arange(NFFT)[None, :] + HOP * np.arange(n)[:, None]
    return np.abs(np.fft.rfft(y[idx] * w, axis=1)).T  # (bins, frames)


def main():
    proj = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
    S = json.load(open(os.path.join(proj, "script.json"), encoding="utf-8"))
    MU = S.get("music", {})
    path = os.path.join(proj, MU["file"])
    raw = subprocess.run([ffmpeg_bin(proj), "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    y = np.frombuffer(raw, np.float32).astype(np.float64)
    dur = len(y) / SR
    M = stft_mag(y.astype(np.float32))
    f = np.fft.rfftfreq(NFFT, 1 / SR)
    fps = SR / HOP
    flux = np.maximum(0, np.diff(np.log1p(M * 50), axis=1)).sum(0)
    low = np.maximum(0, np.diff(np.log1p(M[(f > 30) & (f < 150)].sum(0) * 50)))
    o = flux - flux.mean()
    ac = np.correlate(o, o, "full")[len(o) - 1:]
    lags = np.arange(1, len(ac)) / fps
    bpm_all = 60 / lags
    m = (bpm_all > 60) & (bpm_all < 180)
    cand = [(bpm_all[m][i], ac[1:][m][i] / ac[0]) for i in np.argsort(ac[1:][m])[::-1][:12]]
    if MU.get("bpm"):
        b0 = float(MU["bpm"])
    else:
        b0 = cand[0][0]
    best = None
    for bpm in np.arange(b0 - 1.5, b0 + 1.5, 0.01):
        per = 60 / bpm
        for ph in np.arange(0, per, 0.004):
            i = (np.arange(ph, dur - 1, per) * fps).astype(int)
            i = i[i < len(flux)]
            sc = flux[i].mean()
            if best is None or sc > best[0]:
                best = (sc, bpm, ph)
    _, bpm, ph = best
    per = 60 / bpm
    beats = np.arange(ph, dur, per)
    bi = (beats * fps).astype(int)
    bi = bi[bi < len(low)]
    kick = [float(low[bi][k::4].mean()) for k in range(4)]
    down = int(np.argmax(kick))
    t0 = ph + down * per
    nbar = int((dur - t0) / (4 * per))
    hi = M[f > 6000].sum(0)
    rows = []
    for k in range(nbar):
        a, b = t0 + k * 4 * per, t0 + (k + 1) * 4 * per
        seg = y[int(a * SR): int(b * SR)]
        rms = 20 * np.log10(np.sqrt((seg ** 2).mean()) + 1e-9)
        rows.append(dict(bar=k, beat=4 * k, t=round(float(a), 2), rms=round(float(rms), 1), hi=float(hi[int(a * fps): int(b * fps)].mean())))
    hmax = max(r["hi"] for r in rows) or 1
    for r in rows:
        r["hi"] = round(r["hi"] / hmax, 2)
    # sections: a new section starts where brightness or loudness jumps against the previous 2 bars
    secs, start = [], 0
    for k in range(2, nbar):
        ph_ = np.mean([rows[j]["hi"] for j in range(k - 2, k)])
        pr_ = np.mean([rows[j]["rms"] for j in range(k - 2, k)])
        if abs(rows[k]["hi"] - ph_) > 0.25 or abs(rows[k]["rms"] - pr_) > 3.0:
            if k - start >= 2:
                secs.append((start, k))
                start = k
    secs.append((start, nbar))
    # refine each boundary to the best bar (+-1) by the brightness step between the bar before and the bar after
    for j in range(1, len(secs)):
        a0, b0 = secs[j]
        best_k, best_d = a0, -1
        for kk in (a0 - 1, a0, a0 + 1):
            if secs[j - 1][0] + 1 <= kk <= b0 - 1 and 1 <= kk < nbar:
                d = abs(rows[kk]["hi"] - rows[kk - 1]["hi"])
                if d > best_d:
                    best_k, best_d = kk, d
        secs[j - 1] = (secs[j - 1][0], best_k)
        secs[j] = (best_k, b0)
    S_ = []
    for a, b in secs:
        rr = rows[a:b]
        hi_ = float(np.mean([r["hi"] for r in rr]))
        rms_ = float(np.mean([r["rms"] for r in rr]))
        S_.append(dict(beat0=4 * a, beat1=4 * b, t0=rows[a]["t"], t1=round(float(t0 + b * 4 * per), 2), bars=b - a, rms=round(rms_, 1), hi=round(hi_, 2)))
    top = max(s["rms"] for s in S_)
    for s in S_:
        if s["rms"] < top - 6:
            lab = "安静/铺垫/尾奏"
        elif s["hi"] >= 0.5:
            lab = "满段（鼓组全开）"
        elif s["rms"] >= top - 1.5:
            lab = "低频重的满段（更闷更沉）"
        else:
            lab = "收高频（间奏/铺垫）"
        s["label"] = lab
    merged = []
    for s in S_:  # neighbours with the same character = one section
        if merged and merged[-1]["label"] == s["label"]:
            m, nb = merged[-1], merged[-1]["bars"] + s["bars"]
            m["rms"] = round((m["rms"] * m["bars"] + s["rms"] * s["bars"]) / nb, 1)
            m["hi"] = round((m["hi"] * m["bars"] + s["hi"] * s["bars"]) / nb, 2)
            m.update(beat1=s["beat1"], t1=s["t1"], bars=nb)
        else:
            merged.append(dict(s))
    S_ = merged
    top = max(s["rms"] for s in S_)
    for s in S_:
        if s["rms"] == top:
            s["label"] += " · 全曲最响"
    drop = next((s for s in S_ if s["beat0"] >= 8 and s["hi"] >= 0.5), None)
    sug = dict(title_beat=drop["beat0"] if drop else 0)
    after = [s for s in S_ if drop and s["beat0"] > drop["beat0"] and s["rms"] >= top - 1.5]
    if after:
        sug["climax_beats"] = [s["beat0"] for s in after]
    out = dict(file=MU["file"], duration=round(dur, 3), bpm=round(float(bpm), 3), period=round(per, 5), downbeat0=round(float(t0), 4),
               kick_by_bar_pos=[round(x, 3) for x in kick], tempo_candidates=[[round(float(a), 2), round(float(b), 3)] for a, b in cand[:6]],
               sections=S_, bars=rows, suggest=sug)
    os.makedirs(os.path.join(proj, "build"), exist_ok=True)
    json.dump(out, open(os.path.join(proj, "build", "bgm.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{MU['file']}: {dur:.1f} s · BPM {bpm:.2f}（1 拍 {per:.4f} s）· 原曲第 0 拍（小节第一拍）= {t0:.3f} s")
    alt = [f"{a:.1f}" for a, _ in cand[:6] if abs(a - bpm) > 3]
    if alt:
        print(f"  其它可能的速度：{', '.join(dict.fromkeys(alt))}（如果听着是这个，script.json 写 music.bpm）")
    print("  段落（拍号都是 4 的倍数 = 小节第一拍）：")
    for s in S_:
        print(f"    原曲拍 {s['beat0']:4d}-{s['beat1']:4d} | {s['t0']:6.1f}-{s['t1']:6.1f} s | {s['bars']:2d} 小节 | {s['rms']:5.1f} dB | 亮度 {s['hi']:.2f} | {s['label']}")
    print(f"  建议：title_beat = {sug['title_beat']}（第一个 drop）" + (f"；后面的满段/最响段起点 {sug.get('climax_beats')}（可做 jumps 目标；间奏起点也可以）" if after else ""))


if __name__ == "__main__":
    main()
