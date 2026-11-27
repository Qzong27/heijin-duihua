"""heijin-duihua · one entry point. Run inside a project folder (created by `init`).

  python make.py init <project_dir> [--example]   copy engine + scripts (+ the example script.json) into a new project
  python make.py install                          npm ci in engine/ (npmmirror first, then npmjs)
  python make.py analyze                          BGM -> build/bgm.json (BPM, downbeat, sections, suggested beats)
  python make.py build [-v]                       script.json -> timeline + audio mix (prints timing, key frames)
  python make.py stills [frame ...]               JPG stills into build/stills (default: key frames from build)
  python make.py render [--comp Strip|Film|FilmBili] [--range a-b] [--out name.mp4]
  python make.py qc [video.mp4]                   timeline + video checks
  python make.py all                              build + render + qc
"""
import json
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))


def run(cmd, cwd=None):
    print("$ " + " ".join(cmd))
    r = subprocess.run(cmd, cwd=cwd)
    if r.returncode:
        sys.exit(r.returncode)


def tool(name):
    p = shutil.which(name) or shutil.which(name + ".cmd")
    if not p:
        sys.exit(f"!! 找不到 {name}（需要 Node.js 18+，装好后重开终端）")
    return p


def proj():
    p = os.getcwd()
    if not os.path.exists(os.path.join(p, "script.json")):
        sys.exit("!! 当前文件夹没有 script.json：先 cd 到项目文件夹（python make.py init <文件夹> 创建）")
    return p


def comp_default(p):
    S = json.load(open(os.path.join(p, "script.json"), encoding="utf-8"))
    return "Strip" if S["meta"].get("canvas", "film") == "strip" else "Film"


def main():
    a = sys.argv[1:]
    if not a:
        print(__doc__)
        return
    cmd = a[0]
    if cmd == "init":
        dst = os.path.abspath(a[1])
        os.makedirs(dst, exist_ok=True)
        ign = shutil.ignore_patterns("node_modules", "timeline.json", "mix*.wav", "__pycache__")
        for d in ("engine", "scripts"):
            shutil.copytree(os.path.join(HERE, d), os.path.join(dst, d), dirs_exist_ok=True, ignore=ign)
        shutil.copy(os.path.join(HERE, "make.py"), dst)
        os.makedirs(os.path.join(dst, "build"), exist_ok=True)
        if "--example" in a and not os.path.exists(os.path.join(dst, "script.json")):
            shutil.copy(os.path.join(HERE, "examples", "script.example.json"), os.path.join(dst, "script.json"))
        print(f"项目已建好：{dst}\n下一步：把 BGM 放进这个文件夹，写好 script.json（music.file = BGM 文件名），然后 cd 进去运行 python make.py install")
        return
    p = proj()
    py = sys.executable
    eng = os.path.join(p, "engine")
    if cmd == "install":
        npm = tool("npm")
        for verb in ("ci", "install"):  # the lockfile was made on Windows x64; other systems fall back to npm install
            for reg in ("https://registry.npmmirror.com", "https://registry.npmjs.org"):
                r = subprocess.run([npm, verb, "--no-audit", "--no-fund", "--loglevel=error", f"--registry={reg}"], cwd=eng)
                if r.returncode == 0:
                    print("依赖装好了。")
                    return
        sys.exit("!! npm ci 失败（网络？）。可以把一个已装好的 node_modules（同版本 Remotion 4.0.537）复制到 engine/ 下。")
    if cmd == "analyze":
        run([py, os.path.join(p, "scripts", "analyze_bgm.py"), p])
    elif cmd == "build":
        if not os.path.exists(os.path.join(p, "build", "bgm.json")):
            run([py, os.path.join(p, "scripts", "analyze_bgm.py"), p])
        run([py, os.path.join(p, "scripts", "layout.py"), p, "--audio"] + (["-v"] if "-v" in a else []))
    elif cmd == "stills":
        fr = [x for x in a[1:] if x.isdigit()]
        if not fr:
            fr = open(os.path.join(p, "build", "keys.txt")).read().split()
        comp = a[a.index("--comp") + 1] if "--comp" in a else comp_default(p)
        run([tool("node"), "render.mjs", "stills", comp, os.path.join(p, "build", "stills")] + fr, cwd=eng)
    elif cmd in ("render", "all"):
        if cmd == "all":
            run([py, os.path.join(p, "scripts", "layout.py"), p, "--audio"])
        comp = a[a.index("--comp") + 1] if "--comp" in a else comp_default(p)
        S = json.load(open(os.path.join(p, "script.json"), encoding="utf-8"))
        name = a[a.index("--out") + 1] if "--out" in a else f"{S['meta']['title']}_{comp}.mp4"
        out = os.path.join(p, name)
        extra = [a[a.index("--range") + 1]] if "--range" in a else []
        run([tool("node"), "render.mjs", "video", comp, out] + extra, cwd=eng)
        if cmd == "all" or "--qc" in a:
            subprocess.run([py, os.path.join(p, "scripts", "qc.py"), p, out])
    elif cmd == "qc":
        vid = [x for x in a[1:] if x.endswith(".mp4")]
        r = subprocess.run([py, os.path.join(p, "scripts", "qc.py"), p] + vid)
        sys.exit(r.returncode)
    else:
        print(__doc__)


if __name__ == "__main__":
    main()
