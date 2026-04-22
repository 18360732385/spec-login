## Why

产品已定义邮箱密码注册、激活、登录与密码找回流程（见 `product-docs/登录注册功能需求文档 v1.0.md`），且已有经评审的后端技术设计（`docs/superpowers/specs/2026-04-22-login-register-api-design.md`）。当前 `login-service` 仅有健康检查与 ping 骨架，**缺少可验收的认证域能力与规格增量**，需要以 OpenSpec 变更固化契约，便于实现与回归对齐。

## What Changes

- 在 **`login-service`** 上新增 **认证域 REST API**（`/api/v1/auth/**`）：图形验证码、注册、激活重发与完成、登录（含条件验证码与失败锁定）、JWT access、refresh 旋转、logout、忘记密码与重置密码。
- 引入 **MySQL 8**（Flyway 迁移：`users`、`activation_tokens`、`password_reset_tokens`）与 **Redis**（验证码、限流、登录失败/锁定、refresh 元数据）。
- **不引入 Spring Security 配置**；鉴权以 **手写 Filter + JWT（HS256）** 与独立 **BCrypt** 库实现；密码重置通过 **`credential_version`** 使全端 refresh 失效。
- 同步 **`func.md`**、**`api-docs/modules/login-service/`**（逐端点文档与 `errors.md` 扩展）、以及 **`pom.xml`** 依赖（MySQL、Redis、Flyway、邮件、JWT、BCrypt 等，以设计为准）。
- **BREAKING（运维/本地）**：运行与 CI 需可用的 **MySQL** 与 **Redis**（或 Testcontainers）；默认不再「零外部依赖即可 `mvn test`」除非测试 profile 显式嵌入/容器化。

## Capabilities

### New Capabilities

- （无）认证能力作为 **`login-service`** 规格增量交付，不拆分为独立顶层 capability 名称。

### Modified Capabilities

- `login-service`: 在保留既有 health/ping/统一响应/全局错误处理等需求的前提下，**新增**注册、激活、登录与会话（access/refresh）、密码找回相关 **MUST** 需求与场景；并与 `api-docs` 字段级一致。

## Impact

- **代码**：新增 Controller/Service/Mapper/Redis 访问/Mail/Filter 与配置类；可能新增 `src/main/resources/db/migration`。
- **依赖**：MySQL 驱动、Redis 客户端、Flyway、JavaMail、JWT 库、BCrypt 库等。
- **测试**：MockMvc/WebTestClient 覆盖关键路径；集成测试推荐 **Testcontainers（MySQL + Redis）**；邮件 Mock。
- **规格**：`openspec/specs/login-service/spec.md` 将在归档阶段合并本变更 delta；当前变更内先写 `changes/login-register-api/specs/login-service/spec.md`。
