# 项目功能资产（func）

> 与 `.cursor/rules/11-func-sync-rules.mdc` 对齐：新增/修改能力须同步本文档。

## readme.md / 项目结构

- **构建：** 仓库根目录 Maven，`mvn -q test` / `mvn spring-boot:run`
- **根包：** `com.ai.spec.login`
- **JDK / Spring Boot：** 17 / 3.3.6
- **DB 迁移：** Flyway，`src/main/resources/db/migration/`；默认 `**application.yml`** 启用 Flyway（需本地 MySQL）；`**test` profile** 见 `application-test.yml`。
- **集成测试基类：** `com.ai.spec.login.support.AbstractContainerIT`（MySQL + Redis Testcontainers + `DynamicPropertySource`）；示例 `**FlywayMigrationIT`**、`AuthEndToEndIT`（`@Tag("docker")`，默认 Surefire **排除** `docker` 组；需容器时：`mvn test -Pdocker-it`，即仅匹配 `*IT.java`）；`**LoginServiceApplicationTests`** / `**BearerJwtAuthenticationFilterMvcTest**` / `**RegistrationAuthMvcTest**` 通过属性排除 JDBC/Redis/Flyway/Mail 并配合 `@MockBean` 拉起无外部依赖的上下文；`**SessionServiceRefreshTest**`（纯 Mockito）覆盖 refresh 旋转与 `credential_version` 不一致时的拒绝（对应计划 Task 12.4 / 13.3）。
- **REST API 文档：** `api-docs/modules/login-service/`；认证域按 HTTP 路径拆分，入口索引 **[auth-index.md](api-docs/modules/login-service/auth-index.md)**；全局错误约定 **[errors.md](api-docs/modules/login-service/errors.md)**。
- **前端（千端）：** `login-qianduan/`（Vite + React + TypeScript，账号密码认证 SPA；安装与联调见该目录 `README.md`）。

## Controller 层


| 类                                                          | 说明                                                                           |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `com.ai.spec.login.controller.HealthController`            | `GET /api/v1/health` 健康检查                                                    |
| `com.ai.spec.login.controller.PingController`              | `GET /api/v1/ping` 连通性                                                       |
| `com.ai.spec.login.controller.TestProbeController`         | **仅 `test` profile**：`/api/v1/_probe/*` 探针（业务异常、校验），生产默认不注册                  |
| `com.ai.spec.login.controller.TestAuthProtectedController` | **仅 `test` profile**：`GET /api/v1/_test/protected`，校验 JWT 过滤器写入的 `userId`    |
| `com.ai.spec.login.controller.auth.CaptchaAuthController`  | `GET` 注册/登录/忘记密码图形验证码                                                        |
| `com.ai.spec.login.controller.auth.RegistrationController` | `POST /api/v1/auth/register`                                                 |
| `com.ai.spec.login.controller.auth.ActivationController`   | `POST /api/v1/auth/activation/resend`、`GET /api/v1/auth/activation/complete` |
| `com.ai.spec.login.controller.auth.SessionController`      | `POST /api/v1/auth/login`、`/refresh`、`/logout`                               |
| `com.ai.spec.login.controller.auth.PasswordAuthController` | `POST /api/v1/auth/password/forgot`、`/reset`                                 |


## Service 层


| 接口                        | 实现                  | 方法                                                |
| ------------------------- | ------------------- | ------------------------------------------------- |
| `HealthService`           | `HealthServiceImpl` | `HealthData buildHealth()`                        |
| `PingService`             | `PingServiceImpl`   | `PingData buildPong()`                            |
| `CaptchaService`          | （类）                 | 生成验证码 ticket + PNG Base64                         |
| `RegistrationService`     | （类）                 | 注册、写激活令牌、发激活邮件                                    |
| `ActivationService`       | （类）                 | 重发激活邮件、完成激活                                       |
| `SessionService`          | （类）                 | 登录、refresh 旋转、logout                              |
| `PasswordRecoveryService` | （类）                 | 忘记密码、重置密码                                         |
| `MailService`             | （类）                 | Thymeleaf 邮件：`sendActivation`、`sendPasswordReset` |


## Manager 层

- **预留**，无实现。见 `com.ai.spec.login.manager` 包说明。

## Mapper 层

- **预留**，无接口。见 `com.ai.spec.login.mapper` 包说明。

## 枚举类


| 枚举                                  | 说明                                     |
| ----------------------------------- | -------------------------------------- |
| `com.ai.spec.login.enums.ErrorCode` | HTTP 与业务错误码、默认中文文案（含 **31xxx** 认证域预留码） |


## 异常与全局处理


| 类                                                      | 说明                             |
| ------------------------------------------------------ | ------------------------------ |
| `com.ai.spec.login.exception.BaseApiException`         | 带 `ErrorCode` 的异常基类            |
| `com.ai.spec.login.exception.BizException`             | 通用业务异常                         |
| `com.ai.spec.login.handler.GlobalRestExceptionHandler` | `@RestControllerAdvice` 统一异常响应 |


## 工具组件层


| 类                                      | 说明                           |
| -------------------------------------- | ---------------------------- |
| `com.ai.spec.login.util.SecureTokens`  | 随机 token、SHA-256 十六进制、常量时间比较 |
| `com.ai.spec.login.util.Emails`        | 邮箱规范化                        |
| `com.ai.spec.login.util.PasswordRules` | 注册/重置密码策略                    |


- 另见 `com.ai.spec.login.utils` 包（预留）。

## 模型 DTO


| 类                         | 说明                             |
| ------------------------- | ------------------------------ |
| `ApiResponse<T>`          | 统一 `code` / `message` / `data` |
| `HealthData` / `PingData` | health / ping 的 `data`         |
| `EchoRequest`             | 探针校验请求体                        |
| `model.dto.auth.*`        | 注册/登录/令牌/验证码等请求响应 DTO          |


## 安全与配置


| 类                               | 说明                                             |
| ------------------------------- | ---------------------------------------------- |
| `BearerJwtAuthenticationFilter` | 白名单路径放行；其余需 `Authorization: Bearer` access JWT |
| `JwtService`                    | HS256 access 签发与校验（含 `cv`）                     |
| `PasswordHasher`                | BCrypt 封装                                      |
| `AuthProperties`                | `app.*` JWT、TTL、CORS 等                         |
| `WebAuthConfig`                 | CORS（`/api/`**）                                |
| `repository.*`                  | `JdbcTemplate` 用户与令牌表                          |
| `redis.*`                       | 验证码、登录锁定、激活重发限流、refresh 族与旋转                   |


