# login-service：Spring Boot 3.x + JDK 17 最小骨架与全局异常设计

**状态：** 已评审定稿（失败时 `data` 固定为 `{}`）  
**日期：** 2026-04-22  
**范围：** 仓库根目录 Maven 工程、双 GET 示例接口、统一响应与完整异常体系、与 `func.md` / `api-docs` 同步约束对齐。

---

## 1. 背景与目标

在 `spec-login` 仓库根目录引入 **Spring Boot 3.x**、**JDK 17**、**Maven** 后端骨架（`artifactId=login-service`），满足：

- 可运行、可测试、目录边界清晰（A 档：无真实登录业务）。
- 遵守仓库 **`.cursor/rules/11-func-sync-rules.mdc`**（`func.md`、分层、注释与阿里手册）与 **`.cursor/rules/12-api-doc-sync-rules.mdc`**（`api-docs/modules`、模板、与 func 联动）。
- 对外 JSON 与 **`api-docs/templates/api-doc-template.md`** 的 `code` / `message` / `data` 形态一致；**失败时无附加字段则 `data` 为 `{}`（非 `null`）**。

---

## 2. Maven 与工程坐标

| 项 | 值 |
|----|-----|
| `groupId` | `com.ai.spec` |
| `artifactId` | `login-service` |
| JDK | 17 |
| Spring Boot | 3.x（实现时锁定具体补丁版本） |
| 构建 | Maven，`pom.xml` 位于仓库根目录 |
| 根包 | `com.ai.spec.login` |

**依赖（骨架期最小集）：**

- `spring-boot-starter-web`
- `spring-boot-starter-test`（scope test）
- `spring-boot-starter-validation`（支撑全局校验异常处理与后续接口扩展）

**不包含：** Spring Boot Actuator（健康检查为自写接口）。

---

## 3. 包分层（与 func.md 同构）

根包 **`com.ai.spec.login`**，与 `func.md` 中 **Service / Manager / Mapper / 枚举 / 工具组件** 登记一一对应。

| func.md 分层 | Java 包 | 骨架期说明 |
|--------------|---------|------------|
| 接口层 | `com.ai.spec.login.controller` | **按模块拆多个 Controller**：`HealthController`、`PingController`，便于 func 按模块登记 |
| Service | `com.ai.spec.login.service` | 接口：`HealthService`、`PingService` |
| Service 实现 | `com.ai.spec.login.service.impl` | 对应实现类，避免逻辑堆在 Controller |
| Manager | `com.ai.spec.login.manager` | 无实现；`package-info.java` 说明跨资源编排职责 |
| Mapper | `com.ai.spec.login.mapper` | 无接口；未引入持久化前不加 MyBatis/JPA |
| 模型 | `com.ai.spec.login.model.dto` | 成功/统一响应体、错误附加结构等 DTO |
| 枚举 | `com.ai.spec.login.enums` | **`ErrorCode`** 等；禁止无意义魔法常量 |
| 异常 | `com.ai.spec.login.exception` | `BaseApiException`、`BizException` 等 |
| 全局处理 | `com.ai.spec.login.handler` | `GlobalRestExceptionHandler`（`@RestControllerAdvice`） |
| 配置 | `com.ai.spec.login.config` | Web/Jackson 等配置入口 |
| 工具组件 | `com.ai.spec.login.utils` | 无类时可仅 `package-info.java` |

**启动类：** `com.ai.spec.login.LoginServiceApplication`（位于根包，扫描上述子包）。

---

## 4. HTTP 接口与数据流（第 2 节定稿）

**前缀：** `/api/v1`  
**约定：** 简单只读使用 **GET**（与规则 11「简单参数可用 GET」一致）；后续业务接口以 **POST 为主**。

### 4.1 健康检查

- **URL：** `GET /api/v1/health`
- **流：** `HealthController` → `HealthService`（`impl`）→ 组装 DTO
- **`data` 建议字段：** `status`（如 `UP`）、`service`（如 `login-service`）、`timestamp`（ISO-8601 字符串）

### 4.2 Ping

- **URL：** `GET /api/v1/ping`
- **流：** `PingController` → `PingService`（`impl`）→ 组装 DTO
- **`data` 建议字段：** `pong`、`timestamp`

### 4.3 统一成功响应

- `code = 0`，`message` 为中文说明，`data` 为对象（字段与 `api-docs` 表一致；JSON 命名策略在实现中统一，必要时 `@JsonProperty` 对齐文档）。

---

## 5. 异常体系与全局处理（第 3 节定稿）

### 5.1 统一响应壳（成功与失败）

- **`code`：** `int`，`0` 成功，非 `0` 失败。
- **`message`：** `string`；失败时为人可读中文（骨架期不做 i18n）。
- **`data`：** `object`；**失败且无附加信息时为 `{}`**（用户已定稿）；校验失败等场景携带结构化子字段（见下）。

### 5.2 HTTP 与 body 的关系

- **推荐：** 使用真实 **HTTP 4xx/5xx** 表达协议/路由/服务器问题；**业务语义**仍由 body 的 **`code`**（`ErrorCode`）表达。
- 若未来团队强制「HTTP 恒 200」，需单独变更本设计并同步 `api-docs`。

### 5.3 `ErrorCode` 枚举

- 每常量包含：**`int code`**、**`String defaultMessage`（中文）**、**`HttpStatus httpStatus`**。
- **分段约定（实现时写在枚举类注释中）：**
  - `0`：成功（可由 `ApiResponse` 工厂处理，不必占枚举项）。
  - `1xxxx`：系统/未预期（内部错误、依赖故障占位等）。
  - `2xxxx`：请求与参数（JSON 损坏、校验失败、缺参、类型不匹配等）。
  - `3xxxx`：业务规则（登录相关后续增量；骨架期仅少量占位或暂不添加未使用码）。
  - `4xxxx`：资源（不存在、冲突等，后续扩展）。

### 5.4 异常类型

- **`BaseApiException`**（`RuntimeException`）：携带 `ErrorCode`、可选 `overrideMessage`、可选 `Map<String, Object> details`（进入 `data` 子结构，与「无细节时 `data` 为 `{}`」兼容：有 `details` 时 `data` 内放 `details` 或展开字段，在实现计划中固定一种形状）。
- **`BizException`**：通用业务异常，继承 `BaseApiException`。
- 子类仅在需要区分 catch 类型时增加，避免类爆炸。

### 5.5 `GlobalRestExceptionHandler`

- 使用 **`@RestControllerAdvice`**，集中 **`@ExceptionHandler`**，**禁止**用未文档化的「拦截器」替代该模式。
- 所有 handler 最终经私有方法 **`buildErrorBody(...)`** 构造响应，统一日志级别：**客户端/参数类 WARN，未知错误 ERROR**；生产环境响应中**不回传堆栈与内部异常消息**；开发环境可通过 profile 控制是否附加 `debug` 字段（若增加，必须在 `api-docs` 声明且默认关闭）。

### 5.6 异常映射表（须实现覆盖）

| 异常类型 | HTTP | body.code | `data` 建议 |
|----------|------|-------------|-------------|
| `BaseApiException` / `BizException` | 来自 `ErrorCode` | 来自 `ErrorCode` | `details` 或 `{}` |
| `MethodArgumentNotValidException` | 400 | `2xxxx` | `fieldErrors[]`：`field`, `rejected`, `message` |
| `ConstraintViolationException` | 400 | `2xxxx` | 同上简化 |
| `HttpMessageNotReadableException` | 400 | `2xxxx` | `hint`（简短固定说明） |
| `MissingServletRequestParameterException` | 400 | `2xxxx` | `parameter` |
| `MethodArgumentTypeMismatchException` | 400 | `2xxxx` | `parameter`, `value` |
| `NoResourceFoundException` | 404 | `4xxxx` | `path` |
| `HttpRequestMethodNotSupportedException` | 405 | `2xxxx` | `method`, `supported` |
| `HttpMediaTypeNotSupportedException` / 相关 | 415 等 | `2xxxx` | `contentType` |
| `DataAccessException`（未来引入 DB） | 500 | `1xxxx` | 不暴露 SQL |
| `Exception`（兜底） | 500 | `1xxxx` | `{}`（生产） |

**预留：** 引入 Spring Security 后补充 `AuthenticationException`、`AccessDeniedException` 等 handler，并同步 `ErrorCode` 与文档。

### 5.7 成功响应工厂

- **`ApiResponse<T>`**（或项目内统一命名）提供 `ok(data)`、`fail(...)`，Controller 与异常处理器共用，避免手写 Map。

---

## 6. 文档与 func.md（交付不可分割）

### 6.1 `func.md`（新建）

- 分层列出：**Controller（按类）**、**Service**、**Manager（预留）**、**Mapper（预留）**、**枚举（ErrorCode）**、**工具组件（utils）**、**全局异常处理（GlobalRestExceptionHandler）**。
- 每次新增/修改对外能力须同步更新（规则 11）。

### 6.2 `api-docs`

- 模板：**`api-docs/templates/api-doc-template.md`**。
- **按模块：**
  - `api-docs/modules/login-service/health.md`
  - `api-docs/modules/login-service/ping.md`
  - `api-docs/modules/login-service/errors.md`（或 `global-exception.md`）：统一错误壳、`code` 分段、与 HTTP 关系、校验时 `data.fieldErrors` 子字段表、**失败无附加信息时 `data` 为 `{}`**。
- 各接口文档须含「可能错误」并引用全局错误文档（规则 12）。

### 6.3 发布核对

变更说明中可核对：**「API 文档已同步」「func.md 已同步」**（规则 12 与 11）。

---

## 7. 测试与验收标准

### 7.1 测试

- `spring-boot-starter-test`：`MockMvc` 或 `WebTestClient`。
- 覆盖：`GET /api/v1/health`、`GET /api/v1/ping` 成功路径；**404**（不存在路径）；至少一条 **`BizException`** 路径（可通过测试专用 stub、或直接测 handler 的最小策略，在实现计划中选定并避免污染生产路由）。
- 若全局处理器包含校验类分支：至少一条 **`@Valid` 失败**用例（可为最小 POST 探针接口，或纯单元测试触发）。

### 7.2 验收

1. `mvn -q test` 通过。  
2. `mvn spring-boot:run` 后，两个 GET 返回与 `api-docs` 一致的 **`code/message/data`**。  
3. 故意触发映射表中的至少一类异常，响应 HTTP、`code`、`message` 符合 `errors.md`，且**无附加信息时 `data` 为 `{}`**。  
4. `func.md` 与 `api-docs/modules/login-service/` 已创建并与实现一致。  
5. 实现阶段遵守规则 11：开发前查阅 `func.md`、中文注释与《Java 开发手册》等要求。

---

## 8. 自检记录（规格一致性）

- [x] 无 TBD：失败 `data` 已定为 `{}`。  
- [x] 与规则 11/12、`api-doc` 模板字段要求一致。  
- [x] 包分层与 func 登记方式一致；Controller 按模块拆分已写入。  
- [x] 范围限于骨架 + 全局异常，未扩散登录业务实现。

---

## 9. 后续工作（不在本设计实现范围内）

- 经用户书面批准本设计文档后，使用 **`writing-plans`** 技能生成实现计划，再进入编码。
