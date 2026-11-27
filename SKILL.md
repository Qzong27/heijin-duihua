---
name: heijin-duihua
description: 制作「黑金对话」风格的话术/沟通技巧短视频（无配音，纯字幕 + BGM，卡点）。用户要做"X 层/X 招话术""优雅拒绝/套话/谈钱/高情商回话"这类对话教学视频，或要求做成黑金风格、聊天气泡 ❌/✅ 对比、带下方分镜条的商单视频时使用。输入文案 + BGM，输出 1920×1080 或 1920×1440（带分镜条）的 MP4。
---

# 黑金对话视频

一条片子 = 开场（人脸 + 红盾 + 一组短对话）→ 标题卡（砸在音乐 drop 上）→ 3–6 层/招（每层一屏聊天：❌ 常见做法 → 对方回话 + 红章，✅ 这样说 → 对方回话 + 青章，解码字幕）→ 收尾（速查卡 / 一句话 / 讨论题 + 评论按钮）。

画面、动效、音效、卡点、混音都在 `engine/` 和 `scripts/` 里写好了。**你的工作是写 `script.json` 和定音乐剪辑点，然后跑命令。不要改 `engine/src/` 里的动效代码**，除非用户明确要求改画面。

## 环境

- Python 3.9+ 和 numpy（`pip install numpy`）
- Node.js 18+（`node -v` 能跑）
- ffmpeg：有就用；没有的话 `make.py install` 之后会自动用 Remotion 自带的那份
- 要在**本地电脑**运行（需要读写项目文件夹、跑 Node 渲染）

## 流程

1. **确认输入。** 选题、层数、时长上限（商单常见 ≤90 秒）、BGM 文件、画幅（普通 = film，带分镜条 = strip）。
2. **建项目：** `python <技能目录>/make.py init <项目文件夹>`（加 `--example` 会放一份示例 script.json）。把 BGM 复制进项目文件夹。之后所有命令都在项目文件夹里运行。
3. **装依赖（每个项目一次）：** `python make.py install`
4. **分析音乐：** 先在 script.json 里写 `music.file`，然后 `python make.py analyze`。它打印 BPM、每一段的原曲拍号（都是 4 的倍数）、哪段是满段/间奏/最响，以及建议的 `title_beat`。
5. **写 script.json。** 格式见 `references/script_format.md`，文案规则见 `references/content_rules.md`（必读）。音乐剪辑点的定法见下面「音乐」。
6. **排版 + 混音：** `python make.py build`。它打印每层起止秒、音乐剪辑表、总时长、阅读速度和一组关键帧。报错（`!!` 开头）时按提示改 script.json 再跑，常见的是：
   - 总时长超过 `meta.max_seconds` → 删字或减一层（它会告诉你最长的三层）
   - 跳转会重复已经播过的音乐 → 换成它建议的更晚的拍号，或删掉这一跳
   - 歌不够长 → 把最后的跳转往前挪
7. **出静帧检查：** `python make.py stills`（默认出 build 打印的关键帧，图在 `build/stills/`）。逐张看：字有没有出框、有没有重叠、气泡是否都看得清。
8. **渲染：** `python make.py render`（默认按 `meta.canvas` 选画幅；`--comp Film` / `FilmBili` / `Strip` 可指定；`--range 0-703` 只渲一段做样片）。
9. **QC：** `python make.py qc <成片.mp4>`。全部 ✓ 才交付；有 `!` 的项先修。

## 音乐

整片按歌的原顺序播放。`music.title_beat` 定标题砸在哪一拍（一般 = analyze 建议的第一个 drop）。想让某一层换一段音乐，在 `music.jumps` 写 `{"层号": 原曲拍号}`：这一层的章节卡会正好砸在那一拍上，前面的音乐在章节卡前 2 拍切过去。规则：

- 拍号必须是 4 的倍数，而且必须**晚于**已经播到的位置（build 会检查，不会让音乐重复）。
- 推荐结构：前几层在主段；中间一层跳到**间奏**（更安静）；倒数第二层跳回**鼓组全开的满段**；最后一层跳到**最响/最不一样的一段**，并把这一层写进 `music.holes`（章节卡前静音 1 拍再砸进来）。
- 每一层听到的音乐要不一样；同一段音乐不能播两次。
- 不要变速。BPM 有小数没关系，引擎按真实拍长对齐每一帧。如果 analyze 报的 BPM 听着是实际的一半/两倍，在 `music.bpm` 里写正确的值再 analyze。

## 常见问题

- **浏览器组件下载失败：** 设环境变量 `REMOTION_BROWSER` = 本机 chrome-headless-shell（或 Chrome）的完整路径，再渲染。
- **`npm ci` 失败：** install 会自动换 `npm install` 和备用源；还不行就把一个装好的同版本 `node_modules`（Remotion 4.0.537）复制进 `engine/`。
- **渲染时浏览器连接超时：** render 会自动重试 3 次。
- **想改字号/颜色/位置：** 先问用户。确实要改时只改对应组件（Chat.tsx 气泡、Cards.tsx 章节卡/标题、End.tsx 收尾、Strip.tsx 分镜条），改完重新出静帧检查。

## 交付

告诉用户：成片路径、总时长、QC 结果，以及音乐剪辑表（片中第几秒用了原曲哪一段）。
