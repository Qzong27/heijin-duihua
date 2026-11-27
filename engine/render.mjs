// heijin-duihua · render. Run from the project's engine/ folder (make.py does this):
//   node ../scripts/render.mjs video <Composition> <out.mp4> [from-to]
//   node ../scripts/render.mjs stills <Composition> <outDir> <frame> [frame ...]
// Browser: $REMOTION_BROWSER (path to chrome-headless-shell / chrome), else Remotion downloads chrome-headless-shell once.
import { bundle } from "@remotion/bundler";
import { ensureBrowser, renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const [mode, id, out, ...rest] = process.argv.slice(2);
const browserExecutable = process.env.REMOTION_BROWSER || null;
const say = (s) => process.stdout.write(s + "\n");
const killChrome = () => {
  if (process.platform === "win32") spawnSync("taskkill", ["/F", "/IM", "chrome-headless-shell.exe"], { stdio: "ignore" });
};

if (!browserExecutable) {
  try {
    await ensureBrowser();
  } catch (e) {
    say("!! 浏览器组件下载失败：" + e.message);
    say("   解决：下载 chrome-headless-shell（与 Remotion 4.0.537 匹配的版本），设置环境变量 REMOTION_BROWSER=它的完整路径，再运行一次。");
    process.exit(2);
  }
}
say("打包工程……");
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const comp = await selectComposition({ serveUrl, id, browserExecutable, timeoutInMilliseconds: 120000 });

if (mode === "stills") {
  fs.mkdirSync(out, { recursive: true });
  for (const fr of rest.map(Number)) {
    const file = path.join(out, `${id}_${String(fr).padStart(5, "0")}.jpg`);
    await renderStill({ serveUrl, composition: comp, frame: Math.min(fr, comp.durationInFrames - 1), output: file, imageFormat: "jpeg", jpegQuality: 88,
      browserExecutable, inputProps: { audio: false }, timeoutInMilliseconds: 120000 });
    say("  " + file);
  }
  process.exit(0);
}

const range = rest[0] ? rest[0].split("-").map(Number) : null;
for (let attempt = 1; attempt <= 3; attempt++) {
  killChrome();
  try {
    let last = -1;
    await renderMedia({
      serveUrl, composition: comp, codec: "h264", outputLocation: out, crf: 18, pixelFormat: "yuv420p", audioCodec: "aac", audioBitrate: "320k",
      jpegQuality: 92, browserExecutable, timeoutInMilliseconds: 120000, frameRange: range ? [range[0], Math.min(range[1], comp.durationInFrames - 1)] : null,
      onProgress: ({ progress }) => {
        const p = Math.floor(progress * 20);
        if (p !== last) { last = p; say(`  渲染 ${Math.round(progress * 100)}%`); }
      },
    });
    killChrome();
    say("完成：" + out);
    process.exit(0);
  } catch (e) {
    say(`!! 第 ${attempt} 次渲染失败：${String(e.message).slice(0, 400)}`);
    if (!/Timed out|connect to the browser|Target closed/i.test(String(e.message)) || attempt === 3) process.exit(1);
    say("   浏览器连接超时，重试……");
  }
}
