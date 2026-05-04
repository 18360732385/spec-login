# 登录注册后端 API 设计（JWT + MySQL + Redis，零 Spring Security 配置）

**状态：** 待你审阅定稿  
**日期：** 2026-04-22  
**需求来源：** `product-docs/登录注册功能需求文档 v1.0.md`  
**工程前提：** 仓库 `spec-login` 已有 `login-service` 骨架（统一 `ApiResponse`、`ErrorCode`、`GlobalRestExceptionHandler`、`/api/v1/health` 与 `/api/v1/ping`）。本设计在其上扩展 **认证域 REST API**，**不包含**任何前端页面实现。

---

## 1. 范围边界与模块划分（方案三）

### 1.1 范围（本仓库后端）

**包含：**与产品文档一致的 **REST API**——注册（含图形验证码）、激活邮件与激活消费、登录（未激活 / 禁用 / 错误次数与临时锁定 / 条件图形验证码）、记住我（映射为 **refresh TTL 策略**）、密码找回（邮箱 + 验证码 → 重置邮件 → 消费令牌设新密码并使 **全端 refresh 失效**）、**JWT access 颁发与校验**、**refresh 轮转（Redis）**。

**不包含：**前端路由与页面、短信与第三方登录、客服工单；「联系客服」为固定错误文案占位。

### 1.2 实现路线

- **方案三：**弱化 Spring Security，以 **手写 Filter + Service** 为主线；**完全零 Spring Security 配置**（无 `@EnableWebSecurity`、无 `SecurityFilterChain`、无 Security Filter）。
- **鉴权：**1～2 个窄职责 `**OncePerRequestFilter`**（或等价），解析 `Authorization: Bearer`，校验 **access JWT**；将 `**userId`** 写入 request attribute。
- **密码哈希：**不使用 `PasswordEncoder` Bean；采用 `**at.favre.lib:bcrypt`**（或等价独立库）封装 BCrypt，**cost** 固定（建议 12），集中在一个小类中。

### 1.3 包级职责（建议）


| 模块         | 职责                                                            |
| ---------- | ------------------------------------------------------------- |
| Controller | 参数与 HTTP 编排；业务规则下沉 Service；沿用 `ApiResponse` / `BizException`。 |
| Service    | 用例与事务边界。                                                      |
| Filter     | Bearer JWT 校验；失败返回统一错误壳（或与全局异常策略对齐的单一出口）。                     |
| Mapper     | MySQL 访问。                                                     |
| Redis 访问层  | 验证码票据、限流、登录失败与锁定、refresh 元数据。                                 |
| Mail       | `JavaMailSender` + 模板；测试 profile 可 Mock。                      |


---

## 2. 数据模型（MySQL 8 + InnoDB + utf8mb4）与 Redis 键空间

### 2.1 MySQL 约定

- 引擎 **InnoDB**，字符集 **utf8mb4**，排序规则按团队规范（如 `utf8mb4_unicode_ci`）。
- 时间列统一 `**DATETIME(3)`**；应用与 DB 时区策略在实现中统一（建议 **UTC 存库**）。

### 2.2 表：`users`


| 列                           | 类型（建议）                         | 说明                                                                               |
| --------------------------- | ------------------------------ | -------------------------------------------------------------------------------- |
| `id`                        | `BIGINT` PK，自增                 | 主键                                                                               |
| `email`                     | `VARCHAR(255)` NOT NULL        | **唯一**；写入前 trim + lower                                                          |
| `password_hash`             | `VARCHAR(255)` NOT NULL        | BCrypt 串                                                                         |
| `status`                    | `TINYINT` 或 `ENUM`             | `PENDING_ACTIVATION` / `ACTIVE` / `DISABLED`；**临时锁定**走 Redis，不用 `LOCKED` 与运营禁用混淆 |
| `credential_version`        | `INT UNSIGNED NOT NULL` 默认 `0` | 密码重置成功 `**+1`**，用于批量作废 refresh                                                   |
| `created_at` / `updated_at` | `DATETIME(3)`                  | 审计                                                                               |


索引：`UNIQUE KEY uk_users_email (email)`。

### 2.3 表：`activation_tokens` / `password_reset_tokens`

同构思路：


| 列            | 说明                                                        |
| ------------ | --------------------------------------------------------- |
| `id`         | PK                                                        |
| `user_id`    | FK → `users.id`                                           |
| `token_hash` | **仅存哈希**（如 SHA-256 hex / `CHAR(64)`），明文 token 仅出现在邮件链接中一次 |
| `expires_at` | 激活建议 **24h**；重置建议 **1h**                                  |
| `used_at`    | NULL 表示未消费                                                |
| `created_at` |                                                           |


索引：`KEY idx_token_user (user_id, used_at, expires_at)`（名称以实现为准）。

### 2.4 迁移

使用 **Flyway**（或 Liquibase）管理 DDL，与骨架期风格对齐。

### 2.5 Redis 键约定（前缀 `login:`）


| 用途          | 键模式                                  | TTL / 窗口                                                                  |
| ----------- | ------------------------------------ | ------------------------------------------------------------------------- |
| 注册图形验证码     | `login:captcha:register:{ticket}`    | 3～5 分钟（可配置）                                                               |
| 登录图形验证码     | `login:captcha:login:{ticket}`       | 同上                                                                        |
| 激活邮件重发限流    | `login:rl:activation_resend:{email}` | **60s**                                                                   |
| 登录失败次数      | `login:fail_count:{email}`           | 与锁定策略一致                                                                   |
| 登录临时锁定      | `login:lock:{email}`                 | **15 分钟**（对齐需求：5 次后锁定）                                                    |
| refresh 元数据 | `login:refresh:{refresh_jti}`        | 与 refresh 过期一致；含 `userId`、`familyId`、`exp`、`cv`（`credential_version` 快照）等 |


**refresh 失效：**密码重置成功 → `users.credential_version++`；校验 refresh 时若 `**cv` 与当前 DB 不一致**则拒绝。可选 `**familyId`**：检测旧 refresh **重用**时吊销同族（推荐纳入实现，避免仅单键旋转的竞态歧义）。

---

## 3. HTTP API 白名单、端点与错误语义

### 3.1 路径前缀

- 与现有服务一致：`**/api/v1`**。
- 认证域建议：`**/api/v1/auth/****`。

### 3.2 鉴权与白名单

- **JWT 校验 Filter** 对除白名单外路径：若路径属于「需登录」列表则校验 Bearer（当前需求 **未强制**除可选未来 `/me` 外的受保护业务接口；**logout** 可走白名单 + body 携带 **refresh_token**）。
- **白名单（不校验 access JWT）：**  
  - `GET /api/v1/health`、`GET /api/v1/ping`  
  - `GET /api/v1/auth/captcha/register`  
  - `POST /api/v1/auth/register`  
  - `POST /api/v1/auth/activation/resend`  
  - `GET /api/v1/auth/activation/complete`  
  - `GET /api/v1/auth/captcha/login`  
  - `POST /api/v1/auth/login`  
  - `POST /api/v1/auth/refresh`  
  - `POST /api/v1/auth/logout`  
  - `GET /api/v1/auth/captcha/forgot-password`  
  - `POST /api/v1/auth/password/forgot`  
  - `POST /api/v1/auth/password/reset`  
  - `test` profile 下既有 `/_probe/*`（若保留）规则不变。

### 3.3 端点一览


| 方法     | 路径                                     | 说明                                                                                                                      |
| ------ | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/auth/captcha/register`        | 返回 `ticket` + 图片（Base64 或 `image/png` 二选其一，**须在 api-docs 与实现中固定**）。                                                     |
| `POST` | `/api/v1/auth/register`                | `email`、`password`、`confirmPassword`、`captchaTicket`、`captchaAnswer`（字段名可微调但须文档化）。成功：**不颁发 token**，文案对齐「注册成功，请查收激活邮件…」。 |
| `POST` | `/api/v1/auth/activation/resend`       | `email` + 图形验证码；Redis **60s** 限流。                                                                                       |
| `GET`  | `/api/v1/auth/activation/complete`     | Query 携带 **一次性 token**；成功：`ACTIVE`、消费令牌。**默认 `200` + JSON**（由前端跳转登录页）；若将来改为 `302`，须单独变更文档与契约。                           |
| `GET`  | `/api/v1/auth/captcha/login`           | 登录用验证码（与注册分路由）。                                                                                                         |
| `POST` | `/api/v1/auth/login`                   | `email`、`password`、`rememberMe`；当策略要求时必填 `captchaTicket`、`captchaAnswer`。成功返回 `access_token`、`refresh_token`（及建议的过期时刻）。 |
| `POST` | `/api/v1/auth/refresh`                 | `refresh_token`；校验 Redis + `credential_version`；**旋转** refresh。                                                         |
| `POST` | `/api/v1/auth/logout`                  | `refresh_token` → 删除/失效 Redis 中对应条目（及按 `familyId` 策略扩展）。                                                                |
| `GET`  | `/api/v1/auth/captcha/forgot-password` | 忘记密码前置验证码。                                                                                                              |
| `POST` | `/api/v1/auth/password/forgot`         | `email` + 验证码；仅已激活邮箱发信；**对外统一**「重置邮件已发送，请查收」。                                                                           |
| `POST` | `/api/v1/auth/password/reset`          | `token` + `newPassword` + `confirmPassword`；成功：更新密码、`credential_version++`、消费 reset token、使旧 refresh 失效。                |


### 3.4 用户可见文案（与产品对齐）


| 场景           | 语义                                             |
| ------------ | ---------------------------------------------- |
| 注册成功         | 注册成功，请查收激活邮件完成账户激活                             |
| 邮箱已注册        | 该邮箱已被注册                                        |
| 验证码错误        | 验证码错误                                          |
| 登录失败（含用户不存在） | 邮箱或密码错误                                        |
| 未激活          | 账户未激活，请检查邮箱激活邮件                                |
| 禁用           | 账户无法登录，请联系客服                                   |
| 临时锁定         | 登录尝试过多，请 15 分钟后再试（文案可微调，须与 `errors.md` 一致）     |
| 激活链接         | 有效 / 过期 / 已激活 三类提示与产品文档一致                      |
| 忘记密码提交后      | 重置邮件已发送，请查收                                    |
| 重置成功         | 密码重置成功；并依赖 `credential_version` 使 refresh 全面失效 |


### 3.5 HTTP 状态与统一壳

- **业务可预期失败**：与现有全局异常体系对齐——**同一风格**贯穿认证域（HTTP **200 + code≠0** 或 **4xx + 统一壳** 二选其一，**须与现有 `errors.md` 策略一致**，实现前对比骨架已定惯例后冻结）。
- **鉴权失败**（Bearer 无效/过期）：**401** + 统一壳。

---

## 4. 安全、邮件、跨域与测试

### 4.1 Access JWT

- **算法：** HS256；密钥来自配置，部署检查清单规定**最小熵**。
- **载荷：** `sub`（userId）、`cv`（`credential_version`）、`jti`、`iat`、`exp`；**不包含邮箱**。
- **TTL：** 建议 **15 分钟**（可配置）。
- **默认策略：** access 校验 **不额外查库**；短 TTL + `**/refresh` 强校验 `cv**`，控制重置密码后的会话残留窗口。

### 4.2 Refresh

- **不透明** refresh + Redis 元数据；**每次 refresh 旋转**；可选 **familyId** 检测重用并吊销同族。
- **记住我：`**rememberMe=true` → refresh **TTL = 7d**；`false` → 建议 **8h**（可配置），与前端「不勾选则不长期保存 token」配合。

### 4.3 令牌与邮件

- 激活/重置 token：**加密安全随机**；DB **仅存 hash**。
- 链接：`app.frontend-base-url` + 固定路径 + `token` query；邮件模板含按钮 URL（同链接）。
- 发信失败：对用户返回通用「请稍后重试」类信息；日志不含 SMTP 堆栈细节。

### 4.4 限流与防枚举

- 激活重发：**60s** / 邮箱。
- 登录：**3 次**失败后强制图形验证码；**5 次**失败 **15 分钟**锁定（Redis）。
- 忘记密码：无论邮箱是否存在，**对外 message 统一**。

### 4.5 CORS

- 配置允许的前端 `**Origin`** 列表；允许 `**Authorization**` header；不使用 Cookie 会话时避免 `*` + credentials 组合。

### 4.6 日志与隐私

- **禁止**记录：明文密码、验证码答案、未哈希激活/重置 token、完整 refresh。
- **建议**记录：correlation id、邮件发送结果聚合、错误码。

### 4.7 测试验收底线

- **MockMvc / WebTestClient**：注册、登录成功/失败、未激活、锁定、验证码分支、refresh 旋转、重置后 refresh 失败、`credential_version` 递增。
- **集成测试：**Testcontainers **MySQL + Redis**（推荐与生产一致）。
- **邮件：**测试 profile Mock `MailSender`，断言模板变量与调用。

---

## 5. 与现有仓库制品的同步义务

- `**func.md`：**登记新增 Controller / Service / Mapper / Redis 组件 / Filter / Mail。
- **`api-docs/modules/login-service/`：**每个新端点按 `api-docs/templates/api-doc-template.md` 补文档，错误引用 `errors.md`。
- **`openspec`：**若团队以 OpenSpec 驱动变更，另起变更单将本设计落为 delta（本文件为设计真源之一）。

---

## 6. 自检记录（定稿前已处理）

- **激活完成响应形态：**已冻结默认 `**200 JSON`**，避免纯 API 与 `302` 混用；若改 `302` 须显式变更本节与 api-docs。
- **DB 引擎与字符集：**已写明 MySQL 8 + InnoDB + utf8mb4。
- **临时锁定与 `DISABLED`：**已区分 Redis 锁定与运营禁用状态。

---

**下一步（在你书面确认本文件后）：**按 `writing-plans` 技能生成实现计划与任务拆分；在此之前不开始业务代码实现。