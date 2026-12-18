# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

星芽奇旅 3.0 —— 面向一个孩子（六六）的中文离线单文件乘法冒险游戏。图画、文字、配乐、字体全部内联进一个 HTML 文件，双击即可离线游玩，无服务器、无网络依赖。所有文档、注释、界面文案和提交信息均使用中文。

**隐私约束：** 完整版内含孩子的真人照片与卡通形象，仅限家庭使用；独立试玩版（`星桥救援试玩.html`）由 `build.mjs` 用裁剪过的资源清单构建，**必须保持不含照片和存档数据**。

## 常用命令

无 package.json、无 npm 依赖、无 linter，全部用 Node 脚本（Node ≥ 18）：

```bash
# 构建单文件产物（在仓库根目录执行）：
node sprout/build.mjs          # 重新生成 ./index.html 和 ./星桥救援试玩.html

# 单元测试（node:test，源码在 VM 中执行，canvas 已桩化）：
node --test sprout/tests/*.test.cjs             # 全部
node --test sprout/tests/field.test.cjs          # 单个文件（物理测试用模拟帧时钟）

# 集成测试（Playwright，驱动构建出的 index.html）：
node sprout/tests/journey3.cjs                   # 默认目标：根目录 index.html
node sprout/tests/mobilecontrols.cjs index.html  # 显式指定目标
# 环境开关：SPROUT_WEBKIT=1（webkit 引擎）、SPROUT_SHOTS=<目录>（存截图）、
#           SPROUT_DRIVER=<路径>（覆盖 playwright 解析位置）

# 重新生成音频（各自依赖 ffmpeg；普通话音频还需 macOS say 的婷婷声音）：
node sprout/make-mandarin.mjs   # 重建 sprout/mandarin.js 与 assets/mandarin.mp3（生成物，勿手改）
node sprout/music/render.mjs    # 重建主题曲（六六，出发啦！.mp3）与游戏内循环
```

Playwright 由 `sprout/tests/browser.cjs` 解析：优先本地安装，回退到 `../../prototype`，并非声明式依赖。

## 架构

### 源码与构建产物

- `sprout/` 是源码目录（JS、CSS、HTML、webp/mp3/woff2 资源、文档、测试）。
- 根目录的 `index.html`（约 10 MB）和 `星桥救援试玩.html` 是**构建产物**——不要手改；改 `sprout/` 源码后重跑 `build.mjs`。测试针对构建产物运行，所以改源码后要先重建再测试。
- `sprout/index.html` 的 link/script 引用偶尔会领先于文件创建（并行开发节奏）：`build.mjs` 报 ENOENT 通常意味着被引用的 css/js 还没写出来，而不是路径写错。

### 模块系统

游戏本体没有打包器，也没有 ES 模块依赖图。每个 `sprout/*.js` 都是一个 IIFE，把全局对象挂到 `window` 上（`window.Lessons`、`window.SproutSound`、`window.SproutPad`、`window.SproutForge`、`window.Expedition`、`window.SproutKingdom` 等），而 **`sprout/index.html` 中的脚本顺序就是依赖顺序**——一个模块只能引用更早脚本定义的全局。`game.js` 最后加载，是唯一入口；`build.mjs` 在它之前注入 `window.sproutArt`（名称 → base64 data URI 的映射）。音频文件（`mandarin.mp3`、`sunrun.mp3`）同样在构建时 base64 内联。

只有构建与音频生成脚本（`build.mjs`、`make-mandarin.mjs`、`music/*.mjs`）是 ES 模块。

### 核心模块（示例，非完整清单）

- `lessons.js` —— 课程核心：九九口诀、出题、应用题，几乎所有玩法共用。
- `game.js` —— 入口与顶层状态机；持有 localStorage 存档键 `starseed.v1` 及存档下载/导入。
- `field.js` + `motion.js` —— 平台跳跃物理与关卡场地，单元测试用模拟帧时钟。
- `battle.js` + `charms.js` + `transform.js` —— 战斗/首领战、能力与变身系统。
- `forge.js`/`workshop.js`/`weapon*.js` —— 工坊与武器装备（装备编号写入存档，不随展示顺序改变）。
- `kingdom.js`/`royals.js` —— 星狮王国 9 × 19 进阶篇，独立进度，不写入口算成绩。
- `spirits.js`/`spiritlab.js` —— 灵宠系统，按关卡进度解锁，直接读取已有星章。
- `pad.js`/`practice.js` —— 儿童大按键、手机操作设置与操作训练场。
- `audio.js`/`narrator.js`/`mandarin.js` —— 音乐、语音合成、预录普通话音频索引（生成物）。

### 测试模式

- 单元测试（`*.test.cjs`）拼接源码文件，在 `node:vm` 中用桩化的 `document`/`canvas` 执行，对 window 全局断言。
- 集成测试（其余 `*.cjs`）用 Playwright 打开构建后的 HTML，通过真实触摸事件/CDP 交互，断言 `localStorage['starseed.v1']` 和页面状态，只写临时存档；部分可用 `SPROUT_WEBKIT=1` 跑 webkit。

## 约定

- 提交信息：`feat: <中文描述>` 等约定式格式，正文用中文。
- 工作流：改 `sprout/` 源码 → `node sprout/build.mjs` → 对重建产物跑相关测试。
- `mandarin.js` 是生成文件；改朗读文案要去改 `make-mandarin.mjs` 再重新生成。
- 仓库当前未配置 git 远端；`.idea/` 与 `output/六六的冒险/`（个人视频素材）已在 `.gitignore` 中忽略，绝不能入库。
