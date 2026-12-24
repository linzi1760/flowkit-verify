# Demo Assets / 演示素材

## Tasks across models / 跨模型任务监控

[Download the HTML file](monitor.html) to try six simulated tasks across Codex, Gemini and Grok. Filter by tool or status. See how your answer to Grok unblocks Gemini, then hand one Codex task to Claude Code. The page also opens a local JSONL file as a read-only snapshot. [Instructions and event format](../../examples/monitor/README.md#english)

下载[离线页面](monitor.html)后用浏览器打开。这里模拟了 Codex、Gemini 和 Grok 各处理两项任务的场景。按工具或状态筛选，看看你对 Grok 的答复如何让 Gemini 继续比价，再把 Codex 的一项修复转交给 Claude Code。页面也能读取你选择的本地 JSONL 文件，显示只读快照。[操作说明和记录格式](../../examples/monitor/README.md#简体中文)

## Project files / 项目共享文件

[Download the offline demo](project-files.html) and open it in a browser. Compare the five requests to see when the local copy wins, when the project share is used and when lookup stops. The replay uses synthetic results from `node examples/project-files/demo.mjs --json`. It never reads the files on your device.

[下载离线演示](project-files.html)后在浏览器中打开。切换五个请求，观察当前文件、项目共享文件和明确指定的其他项目文件各自何时生效。演示只使用命令行示例生成的模拟结果，不读取设备上的项目文件。

[Source](../../examples/project-files/project-files.mjs) · [使用规则](../ARCHITECTURE.zh-CN.md#项目级共享资产管理)

## English

The 30-second FlowKit Verify video is an **animated CLI walkthrough**, not a live screen recording. It uses the documented v0.1.0 command shape and the existing passing example. The FAIL and INCOMPLETE panels are illustrative scenarios based on the verifier's supported result states; they are not presented as separately recorded test runs.

### Included assets
- `FlowKit-Verify-Demo-EN-ZH.srt`: bilingual English + Simplified Chinese subtitles.
- `FlowKit-Verify-Demo-EN-ZH.vtt`: WebVTT subtitle version.
- `FlowKit-Verify-Voiceover-EN.txt`: English voiceover script.
- `FlowKit-Verify-Voiceover-ZH.txt`: Simplified Chinese voiceover script.

The MP4 and poster are distributed separately with the project launch materials. Before publishing a video, keep this disclosure with the video description or post caption.

## 简体中文

30 秒 FlowKit Verify 视频是**动画式 CLI 功能演示**，不是实时屏幕录制。视频采用 v0.1.0 文档中的命令形式，并使用仓库中已有的通过示例。FAIL 和 INCOMPLETE 画面是根据当前支持的结果状态制作的说明性场景，不代表另外录制过的独立测试运行。

### 仓库内字幕与配音稿
- `FlowKit-Verify-Demo-EN-ZH.srt`：英文 + 简体中文字幕。
- `FlowKit-Verify-Demo-EN-ZH.vtt`：WebVTT 字幕。
- `FlowKit-Verify-Voiceover-EN.txt`：英文配音稿。
- `FlowKit-Verify-Voiceover-ZH.txt`：简体中文配音稿。

MP4 视频和封面图通过项目发布素材单独提供。公开发布视频时，请在视频说明或帖子正文中保留上述披露。
