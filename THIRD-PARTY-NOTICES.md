# 星芽奇旅第三方许可说明

以下说明适用于实际包含对应组件或内容的版本。项目的代码双重许可和游戏素材许可均不替代第三方条款。

## 角色形象与配音

**第三方素材请直接向对应的版权公司或其他权利人申请授权。** 项目作者无权代为许可，也不代办申请。「仅供学习」的提示不代表已获第三方许可，免费发布也应核对使用权限。

### 「酷霸之子」的角色形象

游戏中「酷霸之子」的形象（`sprout/assets/jr.webp`）对应任天堂的 [Bowser Jr.（库巴 Jr.）](https://play.nintendo.com/themes/friends/bowser-jr/)。如需在游戏、截图、宣传视频或其他产品中使用该形象，请向任天堂或其有权许可该用途的代理方确认权限。若未获所需许可，请移除或替换相关内容。参见[任天堂知识产权说明](https://en-americas-support.nintendo.com/app/answers/detail/a_id/55888/)。

### 「酷霸之子」的合成配音

本项目的[配音脚本](sprout/make-jrvoices.mjs)使用本地合成样声生成角色台词、读题和讲解音频（`jrvoices.mp3`、`jrreading*.mp3`、`jranswers*.mp3`）。请分别核对样声、录音和语音模型的许可。请勿将这些音频标为任天堂官方配音，或将角色形象授权视为配音授权。

## 第三方组件

| 组件 | 文件 | 适用条款 |
| --- | --- | --- |
| [Tween.js 25.0.0](https://github.com/tweenjs/tween.js) | [sprout/tween.js](sprout/tween.js) | MIT。保留文件头的版权、许可和免责声明，包括缓动公式的署名。 |
| [霞鹜 975 圆体](https://github.com/lxgw/975Yuan) 网页字体子集 | [sprout/assets/yuan.woff2](sprout/assets/yuan.woff2) | SIL Open Font License 1.1。随字体保留[完整版权声明、保留字体名、附加许可和协议](sprout/assets/FontLicense.txt)。 |

## 普通话预录音频

[普通话生成脚本](sprout/make-mandarin.mjs)使用 macOS 系统语音 Tingting 生成 `sprout/assets/mandarin.mp3`。本项目不授予该录音的公开分享或再分发权。[macOS Tahoe 软件许可协议第 2.F 条](https://www.apple.com/legal/sla/docs/macOSTahoe.pdf)对系统语音的使用和发布有限制。请核对制作时适用的许可，在没有相应授权时，从公开版本、试听和打包产物中移除该录音或换用允许再分发的音频。

## 构建工具

Node.js、FFmpeg、Playwright 和用于生成配音的模型等由开发者自行安装或提供。请分别遵守所用版本的许可，发布前核对参考音频及生成内容的使用权限。
