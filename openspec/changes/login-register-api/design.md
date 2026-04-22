## Context

- **产品**：`product-docs/登录注册功能需求文档 v1.0.md`（邮箱密码、图形验证码、激活、登录、找回密码）。
- **技术真源**：`docs/superpowers/specs/2026-04-22-login-register-api-design.md`（JWT + MySQL + Redis；**零 Spring Security 配置**）。
- **当前代码**：`login-service` 骨架已具备统一响应壳、全局异常、health/ping；无持久化与认证业务。

## Goals / Non-Goals

**Goals:**

- 交付与设计一致的 **认证域 REST API**（路径、错误语义、安全策略）。
- **MySQL（Flyway）** 持久化用户与令牌哈希；**Redis** 承载验证码、限流、登录失败/锁定、refresh 元数据与旋转。
- **Access JWT（HS256）** + **不透明 refresh**；**`credential_version`** 在密码重置后使 refresh 全面失效。
- **`func.md` / `api-docs`** 与实现对齐；**`mvn -q test`** 在约定环境下通过（见风险节）。

**Non-Goals:**

- 任何前端页面、短信/第三方登录、运营后台、客服工单系统。
- Spring Security FilterChain / `@EnableWebSecurity`。

## Decisions

| 决策 | 选择 | 备选 | 理由 |
|------|------|------|------|
| 会话模型 | 短 TTL access + Redis refresh（含 `familyId` 推荐） | Cookie 会话 | 与独立前端、设计文档一致 |
| DB | MySQL 8 InnoDB utf8mb4 | PostgreSQL | 已评审选定 |
| 密码哈希 | `at.favre.lib:bcrypt` 封装 | `spring-security-crypto` | 满足「零 Security 配置」、避免引入配置习惯路径 |
| 激活完成 | 默认 **200 JSON** | 302 前端 | API 契约稳定；前端负责跳转 |
| 鉴权 | `OncePerRequestFilter` 校验 Bearer | Spring Security resource server | 方案三 |
| 邮件 | `JavaMailSender` + SMTP | 第三方 ESP SDK | MVP 足够；可配置 |

## Risks / Trade-offs

- **[Risk] 无 Spring Security → 易漏安全细节** → Mitigation：固定代码评审清单（常量时间比对 token hash、禁止敏感日志、CORS 白名单、JWT 密钥熵检查）；关键路径集成测试。
- **[Risk] CI 需 Docker（Testcontainers）** → Mitigation：文档写明 CI 前置；本地 `mvn test` 与 CI 一致；可选 profile 降级方案在 tasks 中明确（若采用 embedded 替代需另表）。
- **[Risk] access 内 `cv` 与 DB 短暂不一致窗口** → Mitigation：短 access TTL（默认 15m）+ refresh 强校验 `credential_version`。

## Migration Plan

1. **配置**：提供 `application.yml` 示例：`spring.datasource`、`spring.data.redis`、SMTP、`app.jwt.secret`、`app.frontend-base-url`、TTL 配置项。
2. **数据库**：Flyway **V1** 建表；生产先迁移再发版。
3. **Redis**：新 key 前缀 `login:`，与旧系统无冲突即可并行上线。
4. **回滚**：回退应用版本；DB 若已写入用户数据，回滚前需备份；Redis 键可丢弃重建。

## Open Questions

- **Captcha 图片形态**：实现与 `api-docs` 在 **Base64 JSON** 与 **`image/png` 二进制** 间最终二选一（设计允许二者之一，须在首版冻结）。
- **业务失败 HTTP 形态**：与骨架已定 **`errors.md` / Handler** 策略对齐（200+code 或 4xx），实现前对照现有探针与文档一次性冻结。
