"""heijin-duihua · QC. Usage: python qc.py <project_dir> [video.mp4]
Timeline checks (always): reading speed, gap between landings, longest idle screen, card slams on bar downbeats.
Video checks (if a video is given): frame count, black frames, frozen stretches, loudness / true peak."""
import json
import os
import re
import subprocess
import sys
import numpy as np
from tools import ffmpeg_bin, ffprobe_bin

OKS, WARNS = [], []


def ok(m): OKS.append(m)
def warn(m): WARNS.append(m)
def plain(t): return re.sub(r"\{\w+\|([^}]*)\}", r"\1", t or "")


def timeline(proj):
    tl = json.load(open(os.path.join(proj, "engine", "src", "timeline.json"), encoding="utf-8"))
    ev, fps, dur = tl["events"], tl["fps"], tl["durationInFrames"]
    chars = sum(len(plain(e["t"]).replace("|", "")) for e in ev if e["k"] in ("cap", "you", "them", "warn", "thesis", "title", "close"))
    cps = chars / (dur / fps)
    (ok if cps <= 6.5 else warn)(f"阅读速度 {cps:.2f} 字/秒（≤ 6.5）")
    lands = sorted(set([e["f0"] for e in ev] + [e["sf"] for e in ev if e["sf"] >= 0] + [h for e in ev for h in e["hl"]] + [x[2] for e in ev for x in e["fx"]]))
    g = np.diff(lands) / fps
    g = g[g > 0.05]
    med = float(np.median(g))
    (ok if med >= 1.0 else warn)(f"落点间隔中位数 {med:.2f} s（≥ 1.0；太密 = 看不清）")
    title = next(e for e in ev if e["k"] == "title")
    gl = [lands[i] for i in range(len(lands) - 1) if lands[i + 1] - lands[i] > 0.05 * fps]
    # the title card is a designed hold (title + sub + slogan + teaser on one screen): allowed up to 4 s
    big = [(gl[i] / fps, float(g[i])) for i in range(len(g)) if g[i] > (4.0 if title["f0"] <= gl[i] < title["f1"] else 2.8)]
    (ok if not big else warn)("最长停留 %.2f s" % float(g.max()) + ("" if not big else "；超过 2.8 s 的位置：" + "，".join(f"{a:.1f}s 停 {b:.1f}s" for a, b in big[:6])))
    per = tl["period"]
    bad = []
    for e in ev:
        if e["k"] == "card":
            slam_f = tl["beats"][int(e["b0"]) + 1]
            beat_idx = round(slam_f / fps / per)
            if abs(slam_f / fps / per - beat_idx) > 0.02:
                bad.append(e["sec"])
    (ok if not bad else warn)("章节卡重拍对齐" + ("" if not bad else f"：第 {bad} 层没对上"))
    ok(f"时间轴 {dur} 帧 = {dur / fps:.2f} s，{len(ev)} 个事件")
    return tl


def video(proj, path, tl):
    ff, fp = ffmpeg_bin(proj), ffprobe_bin(proj)
    pr = subprocess.run([fp, "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets,width,height",
                         "-of", "csv=p=0", path], capture_output=True, text=True).stdout.strip().split(",")
    w, h, nf = int(pr[0]), int(pr[1]), int(pr[2])
    (ok if nf == tl["durationInFrames"] else warn)(f"视频 {w}×{h}，{nf} 帧（时间轴 {tl['durationInFrames']}）")
    r = subprocess.run([ff, "-hide_banner", "-i", path, "-vf", "crop=1920:1080:0:0,blackdetect=d=0.4:pix_th=0.06:pic_th=0.995,freezedetect=n=0.0008:d=1.6",
                        "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    blacks = re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", r)
    blacks = [(float(a), float(b)) for a, b in blacks if float(a) < tl["durationInFrames"] / 30 - 1.2]
    (ok if not blacks else warn)("黑场" + ("：无" if not blacks else "：" + "，".join(f"{a:.1f}-{b:.1f}s" for a, b in blacks)))
    fz = re.findall(r"freeze_start: ([\d.]+)[\s\S]*?freeze_duration: ([\d.]+)", r)
    fz = [(float(a), float(b)) for a, b in fz]
    (ok if not fz else warn)("画面冻结（≥1.6 s 完全不动）" + ("：无" if not fz else "：" + "，".join(f"{a:.1f}s 冻 {b:.1f}s" for a, b in fz[:6])))
    I = re.findall(r"I:\s+(-?[\d.]+) LUFS", r)
    P = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)
    if I:
        li, pk = float(I[-1]), float(P[-1]) if P else 0.0
        (ok if -15.5 <= li <= -12.5 and pk <= -1.0 else warn)(f"响度 {li:.1f} LUFS，真峰值 {pk:.1f} dBFS（目标 -14 / ≤ -1）")


def main():
    proj = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
    tl = timeline(proj)
    if len(sys.argv) > 2:
        video(proj, sys.argv[2], tl)
    for m in OKS:
        print("  ✓ " + m)
    for m in WARNS:
        print("  ! " + m)
    print("QC 通过" if not WARNS else f"QC：{len(WARNS)} 项要看")
    sys.exit(0 if not WARNS else 1)


if __name__ == "__main__":
    main()
