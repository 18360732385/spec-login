# QA 报告 — login-service（diff 感知 / 自动化）

## 元数据


| 字段   | 值                                         |
| ---- | ----------------------------------------- |
| 日期   | 2026-05-04                                |
| 分支   | `cursor/login-register-api`               |
| 基线分支 | `master`（本地存在）                            |
| 模式   | diff 感知（无目标 URL）+ **Maven 集成/单元测试**（无浏览器） |
| 命令   | `mvn test`                                |
| 持续时间 | ~40s（单次完整跑）                               |


## 执行状态（gstack /qa 对齐）

**STATUS: DONE_WITH_CONCERNS**

### 已满足

- **JUnit / Spring Boot 测试**：`BUILD SUCCESS`，`Tests run: 15, Failures: 0, Errors: 0, Skipped: 0`。
- **变更范围**：`master...HEAD` 含 `src/` 认证 REST、`api-docs/`、`pom.xml`、`func.md`、`.cursor/` 与 `docs/superpowers/` 等；本报告以 **自动化回归** 为主验证手段。

### 阻塞 / 偏差（须知晓）

1. **工作区不「干净」**（`git status --porcelain` 非空）：未跟踪 `openspec/`、`product-docs/`。严格按 `/qa` 规则应先 **提交 / `git stash -u` / 手动清理** 再跑带修循环的 QA；本次 **未** 做浏览器与修循环，仅跑测试，故未违反「一 bug 一 commit」前提，但 **与 skill 的「干净树」门闸不一致**。
2. **gstack `browse` 未安装**：`%USERPROFILE%\.claude\skills\gstack` 不存在，`browse/dist/browse` **NEEDS_SETUP**。无法在真实浏览器里点表单、抓控制台、截对比图。
3. **无 `origin` 远程**：无法从 PR/预览环境自动解析 URL；若需端到端 HTTP，请提供 `http://localhost:端口` 或预览链接后再跑一轮。

## 测试证据（Maven）

```
Tests run: 15, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
```

**按类分布（来自 Surefire 日志）：**


| 测试类                                    | Tests |
| -------------------------------------- | ----- |
| `CaptchaAuthControllerTest`            | 1     |
| `RegistrationAuthMvcTest`              | 2     |
| `LoginServiceApplicationTests`         | 5     |
| `ApiResponseJsonTests`                 | 2     |
| `BearerJwtAuthenticationFilterMvcTest` | 2     |
| `JwtServiceTest`                       | 1     |
| `SessionServiceRefreshTest`            | 2     |


**说明：** 日志中出现的 `BizException` 栈与 `GlobalRestExceptionHandler` WARN 来自 **用例触发的预期错误路径**（例如验证码无效返回业务码），与 **BUILD SUCCESS** 不矛盾。

## 浏览器 / 可视化健康分

**未执行**（无 `$B` / 无本地已探测到的运行中前端 URL）。

若需按 skill 的加权表打分，请安装 gstack browse 并启动服务后重跑 `/qa` 或提供 `--quick` 目标 URL。

## PR 一句话摘要

> 自动化层：`mvn test` 15/15 通过；浏览器与截图 QA 因缺少 gstack browse 与工作区门闸未执行。

## 建议的下一步

1. 清理或纳入版本控制：`openspec/`、`product-docs/`（或 `git stash push -u -m "wip before qa"`）。
2. 安装 gstack 并构建 browse：`~/.claude/skills/gstack` + 按官方 `setup` 构建 `browse`。
3. 配置 `git remote add origin <url>` 后推送分支，便于预览环境链接与 Draft PR 复测。

