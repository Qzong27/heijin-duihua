"""Shared helpers: find ffmpeg / ffprobe (PATH, $FFMPEG, or the copy Remotion ships in node_modules)."""
import glob
import os
import shutil


def _find(proj, name):
    env = os.environ.get(name.upper())
    if env and os.path.exists(env):
        return env
    p = shutil.which(name)
    if p:
        return p
    exe = name + (".exe" if os.name == "nt" else "")
    for pat in ("engine/node_modules/@remotion/compositor-*/" + exe, "engine/node_modules/@remotion/compositor-*/**/" + exe):
        hits = glob.glob(os.path.join(proj, pat), recursive=True)
        if hits:
            return hits[0]
    raise SystemExit(f"!! 找不到 {name}。装一个 ffmpeg（加进 PATH），或设环境变量 {name.upper()}=完整路径，或先运行 make.py install。")


def ffmpeg_bin(proj="."):
    return _find(proj, "ffmpeg")


def ffprobe_bin(proj="."):
    return _find(proj, "ffprobe")
