# heijin-duihua · 黑金对话视频技能

制作「黑金对话」风格话术/沟通技巧短视频的 Agent Skill：无配音，纯字幕 + BGM 卡点，聊天气泡 ❌/✅ 对比，可选下方分镜条。输入文案 + BGM，输出 1920×1080 或 1920×1440（带分镜条）MP4。

> 技能入口与完整工作流见 [`SKILL.md`](./SKILL.md)，脚本格式见 [`references/script_format.md`](./references/script_format.md)。

## 环境要求

- Python 3.9+（依赖 numpy）
- Node.js 18+
- ffmpeg（可选；缺失时自动使用 Remotion 自带版本）

## 快速开始

```bash
# 1. 建项目
python make.py init ./my-video --example

# 2. 进入项目，放入 BGM 后装依赖
cd my-video
python make.py install

# 3. 分析音乐、写好 script.json 后排版混音
python make.py analyze
python make.py build

# 4. 静帧检查 → 渲染 → QC
python make.py stills
python make.py render
python make.py qc ./成片.mp4
```

## 目录结构

```
heijin-duihua/
├── SKILL.md          # Agent 技能入口（frontmatter + 工作流）
├── make.py           # 统一命令入口（init/install/build/render/qc）
├── engine/           # Remotion 渲染引擎（React + TypeScript）
│   ├── public/       # 字体文件
│   └── src/          # 场景、气泡、卡片、字幕组件
├── scripts/          # Python 排版、混音、BGM 分析、QC 脚本
├── references/       # 脚本格式与文案规则
└── examples/         # 示例 script.json
```

## 字体授权

- Source Han Serif SC（思源宋体）：SIL Open Font License 1.1
- Cormorant Garamond：SIL Open Font License 1.1

字体随仓库分发符合 OFL 协议要求。代码部分采用 MIT 协议，见 [LICENSE](./LICENSE)。
