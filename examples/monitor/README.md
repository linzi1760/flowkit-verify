# Cross-model task monitoring / 跨模型任务监控

[简体中文](#简体中文) · [English](#english) · [HTML](../../docs/demo/monitor.html) · [Source](monitor.mjs) · [Tests](../../test/monitor.test.mjs)

## 简体中文

**Codex、Gemini 和 Grok 各有两项任务，哪一项需要我先处理？**

在 [HTML 文件页](../../docs/demo/monitor.html)点击下载图标，用浏览器打开下载的文件。你会看到一份软件选型项目的任务队列。示例用真实的工具名称模拟任务分工和交接。无需安装或登录，页面不会连接任何模型账号。

1. **找到等你处理的两项任务。** 点“待我处理”。Grok 在等你选定比价方式，Codex 的测试结果在等你验收。点“全部状态”，可以看到 Gemini 的年费测算在等你答复 Grok。
2. **回答会影响其他任务的问题。** 在“确认比价方式”中选“按含税价比较”。Gemini 的任务从“等待前置任务”变为“可继续”，其他四项任务的进度不变。点“计算两家年费”后才会出现测算结果。
3. **换一组条件，检查方法能否复用。** 第一家每席月费 100 元，至少买 10 席。第二家每席月费 120 元，按实际人数收费。8 人时第二家便宜，12 人时第一家便宜。换成按量计费，页面会停用按席位核价的公式。试算不会改写原来的 8 人报价。
4. **只转交一项工作。** 点 Codex，选“修复报价表导入错误”。先暂停、继续，再转交给 Claude Code。最低购买量测试仍由 Codex 负责。接收 Codex 的迟到回复后，旧补丁只会出现在执行记录里。模拟更新中断时，状态变为“待核实”，页面保留上次确认的进展。

**接入已有工作。** 在仓库根目录用 Node.js 20 或更高版本运行下列命令。第一条回放完整场景。第二条用示例生成器模拟外部程序，向监控器逐行发送任务进展。

```sh
node examples/monitor/demo.mjs --zh
node examples/monitor/demo.mjs --events | node examples/monitor/demo.mjs --stdin --zh
```

- **浏览器**　点击“导出示例记录”，再用“打开记录”选取文件，即可查看只读快照。单个项目、UTF-8 JSONL、最多 2 MB 和 2,000 行。文件更新后需重新打开。页面不上传文件，刷新后回到示例。
- **命令行**　用自己的程序替换管道左侧的生成器。`--stdin` 每收到一条记录就输出一次当前状态，加 `--json` 可供程序读取。收到无效记录会报告行号并停止。修正后从完整记录重放。
- **边界**　由接入程序提供有权查看的项目记录、检查时间、任务状态和验收结论。只有收到 `unknown` 记录才会标为待核实。示例不会自行登录模型平台、推断超时、执行工作或核验交付。交付证据另见[文件验收](../../docs/DELIVERY.zh-CN.md)。

## English

**Codex, Gemini and Grok each have two tasks. Which one needs me first?**

Use the download icon on the [HTML file page](../../docs/demo/monitor.html) and open the file in a browser. This software selection project uses simulated assignments, handoffs and timestamps. It needs no installation, login or connection to a provider.

1. **Find the two tasks that need you.** Choose **Needs attention**. Grok has a pricing question and Codex has test results to review. Select **All states** to see why Gemini needs your answer to Grok.
2. **Resolve the dependency.** Open **Choose a price basis** and select **Include tax**. The Gemini comparison moves from **Blocked** to **Ready**. Four independent tasks keep their progress. Select **Calculate annual costs** to see the estimate.
3. **Check the rule with different inputs.** Vendor 1 charges ¥100 per seat per month with a ten-seat minimum. Vendor 2 charges ¥120 for each actual user. Vendor 2 costs less for eight people. Vendor 1 costs less for twelve. Usage pricing invalidates the rule. The original eight-person quote stays unchanged.
4. **Hand off a single task.** Select Codex, then **Fix quote imports**. Pause and resume the fix before handing it to Claude Code. The seat test stays with Codex. Receive the late Codex reply. The earlier patch appears only in the history. Simulate a missed update to see when the last confirmed progress occurred.

Run these commands from the repository root with Node.js 20 or later. The second command uses the example as a stand-in for a host sending updates.

```sh
node examples/monitor/demo.mjs
node examples/monitor/demo.mjs --events | node examples/monitor/demo.mjs --stdin
```

- **Browser** · Export the sample log, then choose **Open log** for a read-only snapshot. Use a single project's UTF-8 JSONL file up to 2 MB and 2,000 lines. Reopen to see changes. The page never uploads the file. Reloading returns to the demo.
- **CLI** · Replace the generator on the left with your producer. `--stdin` emits a snapshot after each event. Add `--json` for machine-readable output. A malformed record stops the stream with a line number. Fix it and replay the log.
- **Scope** · The host supplies authorized project events, check times, states and review outcomes. Only an explicit `unknown` event marks a missed observation. The example never connects to providers, infers timeouts, runs tasks or verifies delivery. See [file verification](../../docs/DELIVERY.md) for a separate check.

## Event format / 记录格式

```jsonl
{"project":"demo","task":"tax","title":"Choose a price basis","model":"Grok","run":1,"seq":1,"state":"decision","at":"2026-06-01T10:08:00Z","note":"Choose whether to include tax"}
{"project":"demo","task":"fees","title":"Compare annual costs","model":"Gemini","run":1,"seq":1,"state":"waiting","after":"tax","at":"2026-06-01T10:10:00Z","note":"Quotes received"}
{"project":"demo","task":"tax","title":"Choose a price basis","model":"Grok","run":1,"seq":2,"state":"done","at":"2026-06-01T10:15:00Z","note":"Include tax"}
```

| Field | English | 简体中文 |
| --- | --- | --- |
| `project`, `task` | One project per stream. Stable task ID across handoffs. | 每条输入流只接收一个项目。同一任务换模型后保留任务标识。 |
| `title`, `model`, `note` | Task name, model or agent label and a short observation. | 任务名、模型或智能体的名称和简短进展。 |
| `run`, `seq` | Positive integers. Increase the run on retry or handoff. Increase the sequence within that run. | 正整数。重试或交接时增加执行轮次，同一轮内递增消息序号。 |
| `at` | UTC observation time, to the second, ending in `Z`. | 本次观察时间，UTC，精确到秒，以 `Z` 结尾。 |
| `state` | `running`, `decision`, `waiting`, `paused`, `review`, `done`, `failed`, `unknown` | 依次为进行中、等我确认、等待前置任务、已暂停、待验收、已完成、执行失败、待核实。 |
| `after` | Only for `waiting`. Name one prerequisite task. Its `done` makes this row `ready` until a new event reports work. | 仅在等待时填写一个前置任务标识。前置任务完成后显示“可继续”，等新消息确认是否已开工。 |

`createMonitor(project)` → `observe(event)` · `snapshot()` · `history(task)`

Order comes from `run` and `seq`. Late messages stay in history. Identical retries are ignored. Conflicting versions of the same event are rejected. The monitor keeps the log in memory for the session. Use short, trusted streams and avoid including confidential data. Keep real logs outside the repository.

按执行轮次和消息序号判断先后。迟到的消息只留在历史里。重复记录不会重复写入，同一编号的不同内容会被拒绝。记录仅保存在本次运行的内存中，适合短时、可信的输入流。请勿写入敏感资料，实际记录保存在仓库之外。

After editing either shared module, run `node examples/monitor/embed.mjs` to refresh the offline page. 修改共享模块后，运行这条命令同步离线页面。
