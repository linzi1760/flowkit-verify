# FlowKit Verify Specification / 技术规范

## English

### Report statuses
- `PASS`: every required criterion was evaluated and passed.
- `FAIL`: at least one required criterion failed.
- `INCOMPLETE` applies when nothing required failed, but there are only optional checks or a required check could not be evaluated.

A missing file fails a supported required check. A required unsupported check on an allowed path or a file over the size limit yields incomplete evidence. Optional checks contribute to counts only. A task must have at least one check. See the [reference plan](ARCHITECTURE.md) for dependency handling. `BLOCKED` only appears on plan nodes.

### Scope rules
- Artifact paths must be relative.
- Absolute paths, drive-qualified paths, `.` and `..` segments are rejected.
- Every artifact path must match one entry in `allowedPaths`.
- An allowed path ending in `/` is treated as a directory prefix.
- Symbolic links are rejected at every path component.
- The resolved file must remain inside the canonical workspace root.

### Check types
- `file-exists`: regular file exists.
- `sha256`: actual file bytes match a declared digest.
- `text-contains`: valid UTF-8 file contains an exact string.
- `json-valid`: valid UTF-8 JSON parses successfully.

### Exit codes
- `0`: PASS
- `1`: FAIL
- `2`: INCOMPLETE
- `64`: invalid usage, task, or workspace
- `70`: unexpected internal error

### Report integrity
The JSON report is a local evaluation record. v0.1.0 does not sign reports, attest to the identity of the evaluator, or provide tamper-proof remote verification.

## 简体中文

### 验收状态
- `PASS`：所有必需检查均已执行并通过。
- `FAIL`：至少一项必需检查失败。
- `INCOMPLETE` 适用于没有必需项失败，但只有可选项或有必需项无法评估的情况。

对支持的必需检查，文件缺失会判失败。路径合规但检查类型不支持，或文件超出检查上限，视为证据不足。可选项只计入统计。一个任务至少要有一项检查。依赖处理见[参考架构](ARCHITECTURE.zh-CN.md)，只有计划中的节点会标为 `BLOCKED`。

### 范围规则
- 交付物路径必须是相对路径。
- 拒绝绝对路径、带盘符路径、`.` 和 `..` 路径段。
- 每个交付物路径必须匹配 `allowedPaths` 中的一项。
- 以 `/` 结尾的允许路径按目录前缀处理。
- 路径中的每一级符号链接都会被拒绝。
- 解析后的文件必须位于规范化后的工作区根目录内。

### 检查类型
- `file-exists`：普通文件存在。
- `sha256`：实际文件字节与声明哈希一致。
- `text-contains`：有效 UTF-8 文件包含指定的精确文本。
- `json-valid`：有效 UTF-8 JSON 可以成功解析。

### 退出码
- `0`：PASS
- `1`：FAIL
- `2`：INCOMPLETE
- `64`：用法、任务或工作区无效
- `70`：未预期的内部错误

### 报告完整性
JSON 报告是本地验收记录。v0.1.0 不对报告签名，不证明验收者身份，也不提供防篡改的远程验证。
