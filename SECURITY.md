# Security Policy / 安全政策

## English

### Local work records
Keep the ledger in a trusted, single-writer directory with hard-link support. The host chooses the inputs, review flags and content. Project names separate lookups only. Stored JSON includes plain text, rejected attempts and decisions. Use synthetic examples for public issues and keep real records outside source control.

### Supported security boundary in v0.1.0
- The verifier does not execute shell commands.
- The verifier does not call model APIs or access the network.
- Artifact paths must be relative and inside `allowedPaths`.
- Symbolic links are rejected.
- Files larger than the configured size limit are not inspected.
- Reports omit the absolute workspace path.

### Important limitations
This tool is not a sandbox. It does not monitor all filesystem writes and cannot prove that an agent did not modify files outside the declared scope. Run untrusted agents in an OS-level sandbox or isolated environment.

A command result copied into a task file is a declaration, not independent proof. v0.1.0 does not accept command-result declarations as a passing check.

### Reporting a vulnerability
Please do not publish secrets, private customer data, or exploit details in a public issue. Use the repository's private vulnerability reporting feature when enabled. Until then, contact the maintainers privately before disclosure.

## 简体中文

### 本地工作记录
请使用可信、支持硬链接的本地目录，同一时间只由一个写入者维护。输入版本、核对标记和记录内容由调用方决定。项目名称只区分查询范围。工作记录会明文保存，包括失败尝试和决策理由。请勿将实际记录提交到源码仓库，公开讨论时只使用虚构案例。

### v0.1.0 已实现的安全边界
- 验收器不会执行 Shell 命令。
- 验收器不会调用模型 API，也不会访问网络。
- 交付物路径必须是相对路径，且位于 `allowedPaths` 范围内。
- 拒绝符号链接。
- 超过配置大小上限的文件不会被读取检查。
- 报告不会记录工作区绝对路径。

### 重要限制
本工具不是沙箱。它不会监控所有文件系统写入，也不能证明 Agent 没有修改声明范围以外的文件。运行不可信 Agent 时，仍应使用操作系统级沙箱或隔离环境。

写入任务文件中的命令执行结果只是声明，不是独立证据。v0.1.0 不会把这类声明作为通过条件。

### 漏洞报告
请勿在公开 Issue 中发布密钥、客户隐私数据或可直接利用的漏洞细节。若仓库启用了私密漏洞报告功能，请使用该功能；在此之前，请先私下联系维护者。
