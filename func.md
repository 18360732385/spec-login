# 项目功能资产（func）

> 与 `.cursor/rules/11-func-sync-rules.mdc` 对齐：新增/修改能力须同步本文档。

## readme.md / 项目结构

- **构建：** 仓库根目录 Maven，`mvn -q test` / `mvn spring-boot:run`
- **根包：** `com.ai.spec.login`
- **JDK / Spring Boot：** 17 / 3.3.6
- **DB 迁移：** Flyway，`src/main/resources/db/migration/`；默认 **`application.yml`** 启用 Flyway（需本地 MySQL）；**`test` profile** 见 `application-test.yml`。
- **集成测试基类：** `com.ai.spec.login.support.AbstractContainerIT`（MySQL + Redis Testcontainers + `DynamicPropertySource`）；示例 **`FlywayMigrationIT`**（`@Tag("docker")`，默认 Surefire **排除** `docker` 组）；骨架 **`LoginServiceApplicationTests`** 通过属性排除 JDBC/Redis/Flyway/Mail 自动配置。

## Controller 层

| 类 | 说明 |
|----|------|
| `com.ai.spec.login.controller.HealthController` | `GET /api/v1/health` 健康检查 |
| `com.ai.spec.login.controller.PingController` | `GET /api/v1/ping` 连通性 |
| `com.ai.spec.login.controller.TestProbeController` | **仅 `test` profile**：`/api/v1/_probe/*` 探针（业务异常、校验），生产默认不注册 |

## Service 层

| 接口 | 实现 | 方法 |
|------|------|------|
| `HealthService` | `HealthServiceImpl` | `HealthData buildHealth()` |
| `PingService` | `PingServiceImpl` | `PingData buildPong()` |

## Manager 层

- **预留**，无实现。见 `com.ai.spec.login.manager` 包说明。

## Mapper 层

- **预留**，无接口。见 `com.ai.spec.login.mapper` 包说明。

## 枚举类

| 枚举 | 说明 |
|------|------|
| `com.ai.spec.login.enums.ErrorCode` | HTTP 与业务错误码、默认中文文案（含 **31xxx** 认证域预留码） |

## 异常与全局处理

| 类 | 说明 |
|----|------|
| `com.ai.spec.login.exception.BaseApiException` | 带 `ErrorCode` 的异常基类 |
| `com.ai.spec.login.exception.BizException` | 通用业务异常 |
| `com.ai.spec.login.handler.GlobalRestExceptionHandler` | `@RestControllerAdvice` 统一异常响应 |

## 工具组件层

- **预留**，见 `com.ai.spec.login.utils` 包说明。

## 模型 DTO

| 类 | 说明 |
|----|------|
| `ApiResponse<T>` | 统一 `code` / `message` / `data` |
| `HealthData` / `PingData` | health / ping 的 `data` |
| `EchoRequest` | 探针校验请求体 |
