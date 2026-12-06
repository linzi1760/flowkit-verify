# FlowKit Verify

[![CI](https://github.com/linzi1760/flowkit-verify/actions/workflows/ci.yml/badge.svg)](https://github.com/linzi1760/flowkit-verify/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/linzi1760/flowkit-verify)](https://github.com/linzi1760/flowkit-verify/releases/latest)
[![License](https://img.shields.io/github/license/linzi1760/flowkit-verify)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)

**面向 AI Agent 任务交付的证据化验收工具。**

FlowKit Verify 用于检查 AI Agent 声称完成的任务，是否有可以在本地实际核验的文件和证据支持。它是一个轻量、无第三方依赖的 Node.js 命令行工具，可在 Agent 执行结束后使用。

[English README](README.md) · [技术规范](docs/SPEC.md) · [安全政策](SECURITY.md) · [路线图](docs/ROADMAP.md)

## 为什么需要它？

Agent 说“完成了”，不等于任务真的完成。

FlowKit Verify 提供以下确定性检查：
- 必需文件和交付物路径。
- 声明的允许路径范围。
- 实际文件字节的 SHA-256 哈希。
- 指定文本是否准确存在。
- JSON 语法是否有效。

工具返回三种机器可读状态：

| 状态 | 含义 |
|---|---|
| `PASS` | 当前版本支持的所有必需检查均已通过。 |
| `FAIL` | 至少有一项必需检查失败。 |
| `INCOMPLETE` | 必需证据缺失，或当前版本不支持某项检查。 |

## 快速开始

环境要求：Node.js 20 或更高版本。

```bash
git clone https://github.com/linzi1760/flowkit-verify.git
cd flowkit-verify
npm install -g .
flowkit-verify verify ./examples/task.zh-CN.json \
  --workspace ./examples/workspace \
  --locale zh-CN
```

运行英文示例：

```bash
flowkit-verify verify ./examples/task.en.json \
  --workspace ./examples/workspace \
  --locale en
```

运行自动化测试：

```bash
npm test
```

本地验收不需要模型 API Key、数据库、网络连接或第三方 npm 依赖。

## 它不声称能够做什么

v0.1.0 有意保持较小的功能范围。

- 不执行 Shell 命令，也不运行 AI Agent。
- 不会仅因为 JSON 文件记录了命令结果，就把该结果当成独立验证证据。
- 不判断交付物的业务语义是否正确。
- 不证明用户允许范围之外没有发生文件修改。
- 不是操作系统沙箱、访问控制系统或数字签名服务。

`PASS` 仅表示任务文件定义的必需检查已经通过，不代表整个项目在所有方面都正确。

## 支持的检查类型

| 类型 | 检查内容 |
|---|---|
| `file-exists` | 目标是工作区及允许路径范围内的普通文件。 |
| `sha256` | 实际文件字节的 SHA-256 与 `expectedSha256` 一致。 |
| `text-contains` | UTF-8 文本包含完全一致的 `expectedText`。 |
| `json-valid` | 目标文件是有效的 UTF-8 JSON。 |

不支持的检查类型返回 `INCOMPLETE`，不会返回 `PASS`。

## 设计原则

1. **先有证据，再有结论。** 不把模型自我报告的成功当作独立证明。
2. **失败关闭。** 不安全路径、符号链接、缺失文件和不支持的检查都不能产生虚假的 `PASS`。
3. **本地优先。** 验收在用户自己的工作区执行。
4. **双语原生支持。** 命令行帮助和可读报告支持英文与简体中文。
5. **保持小而可靠。** 不依赖模型 API、不执行任意命令、不引入运行时第三方依赖。

## 项目状态

`v0.1.0` 是首个参考实现，演示一组有限的确定性交付物检查。浏览器行为、命令执行、Git diff 审计、语义评估、数字签名和企业策略管理均未实现。

下一步计划见[路线图](docs/ROADMAP.md)。

## 演示与推广素材

- [演示字幕和配音稿](docs/demo/README.md)
- [中英文推广素材与社区发布说明](docs/launch/LAUNCH-KIT.md)

可下载的 30 秒视频是动画式 CLI 功能演示，不是实时屏幕录制。FAIL 和 INCOMPLETE 画面为说明性场景，并非另外录制的独立测试运行。

## 技术文章

**为什么 AI Agent 说“完成了”，不代表任务真正交付？**

阅读[简体中文文章](docs/为什么Agent说完成不等于真正交付.md)，或查看[English version](docs/why-agent-done-is-not-delivery.md)，了解项目解决的问题、v0.1.0 已实现的检查，以及当前版本明确不承诺解决的边界。

## 参与贡献

欢迎提交问题、可复现的缺陷报告、文档改进和聚焦的 Pull Request。请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可证

Apache-2.0，详见 [LICENSE](LICENSE)。
