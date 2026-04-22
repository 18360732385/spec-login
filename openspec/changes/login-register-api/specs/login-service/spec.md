## ADDED Requirements

### Requirement: MySQL persistence for auth domain

系统 MUST 使用 **MySQL 8**（**InnoDB**、**utf8mb4**）并通过 **Flyway** 管理 schema；MUST 至少包含表 **`users`**、**`activation_tokens`**、**`password_reset_tokens`**，语义与 `docs/superpowers/specs/2026-04-22-login-register-api-design.md` 第 2 节一致（含 **`credential_version`**、**`token_hash` 仅存哈希**、时间列 **`DATETIME(3)`**）。

#### Scenario: Migrations create core tables

- **WHEN** 应用启动且 Flyway 执行
- **THEN** 数据库 MUST 存在 **`users`**、**`activation_tokens`**、**`password_reset_tokens`** 表结构且 **`users.email`** 具备唯一约束

### Requirement: Redis usage for ephemeral auth state

系统 MUST 使用 **Redis** 存储短生命周期与限流状态；键前缀 MUST 为 **`login:`**；MUST 至少覆盖：注册/登录/忘记密码图形验证码票据、激活邮件重发限流（**60s**）、登录失败计数、登录临时锁定（**15 分钟**）、refresh 元数据（含 **`cv`/`familyId`/`exp`** 等设计字段）。

#### Scenario: Captcha ticket expires

- **WHEN** 客户端使用过期的 **`captchaTicket`** 提交注册
- **THEN** 系统 MUST 拒绝且返回与 **`errors.md`** 一致的验证码错误语义

### Requirement: Registration captcha endpoint

系统 MUST 提供 **`GET /api/v1/auth/captcha/register`**，返回 **`ticket`** 与图形验证码载体（**Base64 JSON** 或 **`image/png`** 响应体二选一，**须在 `api-docs` 与实现中一致冻结**）。

#### Scenario: Client obtains register captcha

- **WHEN** 客户端请求 **`GET /api/v1/auth/captcha/register`**
- **THEN** HTTP 状态码 MUST 为 **200**
- **AND** 响应 MUST 可被客户端用于随后 **`POST /api/v1/auth/register`** 的验证码校验

### Requirement: User registration

系统 MUST 提供 **`POST /api/v1/auth/register`**；请求 MUST 校验邮箱格式、密码规则（**8–20** 且含字母与数字）、确认密码一致、邮箱唯一、**`captchaTicket`/`captchaAnswer` 正确**；成功时 MUST 创建 **`PENDING_ACTIVATION`** 用户、写入激活令牌哈希、发送激活邮件；成功响应 MUST **不颁发** access/refresh；**`message` MUST** 对齐「注册成功，请查收激活邮件完成账户激活」。

#### Scenario: Register duplicate email

- **WHEN** 客户端使用已存在邮箱注册
- **THEN** 系统 MUST 拒绝注册
- **AND** **`message` MUST** 为「该邮箱已被注册」

#### Scenario: Register success

- **WHEN** 客户端使用未占用邮箱且验证码正确且密码满足规则
- **THEN** HTTP 响应 MUST 使用统一成功壳且 **`code` 为 0**
- **AND** MUST 触发激活邮件发送流程（测试 profile 允许 Mock 断言）

### Requirement: Account activation resend and completion

系统 MUST 提供 **`POST /api/v1/auth/activation/resend`**（邮箱 + 图形验证码）与 **`GET /api/v1/auth/activation/complete`（query token）**；重发 MUST 受 Redis **60s** 限流；激活成功 MUST 将用户置为 **`ACTIVE`** 并消费令牌；过期/已使用/已激活 MUST 返回与产品文档一致的中文提示。

#### Scenario: Activation completes successfully

- **WHEN** 客户端使用未过期且未使用的激活 token 调用完成接口
- **THEN** 用户状态 MUST 变为 **`ACTIVE`**
- **AND** HTTP MUST 为 **200** 且返回 JSON（默认不使用 **302**）

### Requirement: Login captcha endpoint

系统 MUST 提供 **`GET /api/v1/auth/captcha/login`**，用于登录流程在需要图形验证码时获取 **`ticket`** 与图片载体。

#### Scenario: Client obtains login captcha

- **WHEN** 客户端请求 **`GET /api/v1/auth/captcha/login`**
- **THEN** HTTP 状态码 MUST 为 **200**

### Requirement: User login and account guards

系统 MUST 提供 **`POST /api/v1/auth/login`**；MUST 校验邮箱格式与密码非空；若用户 **未激活** MUST 返回「账户未激活，请检查邮箱激活邮件」语义；若用户 **`DISABLED`** MUST 返回「账户无法登录，请联系客服」语义；若 Redis 锁定存在 MUST 拒绝登录并返回「登录尝试过多…」类语义；密码校验失败 MUST 返回「邮箱或密码错误」；**连续错误 3 次**后 MUST 要求图形验证码；**连续错误 5 次** MUST 触发 **15 分钟**锁定（Redis）；成功 MUST 返回 **`access_token`** 与 **`refresh_token`**（及过期信息字段，字段名以 `api-docs` 为准）；**`rememberMe=true` MUST** 映射更长 refresh TTL（**7d**），**`false` MUST** 使用较短 refresh TTL（默认建议 **8h**，可配置）。

#### Scenario: Login success returns tokens

- **WHEN** **`ACTIVE`** 用户使用正确密码登录且满足验证码/锁定策略
- **THEN** **`data` MUST** 包含 **`access_token`** 与 **`refresh_token`**

#### Scenario: Login wrong password is generic

- **WHEN** 用户密码错误
- **THEN** **`message` MUST** 为「邮箱或密码错误」

### Requirement: JWT access validation filter

系统 MUST 提供 **Bearer JWT** 校验过滤器（**非 Spring Security 配置**）；access MUST 使用 **HS256**；载荷 MUST 至少包含 **`sub`（userId）**、**`cv`（`credential_version`）**、**`jti`**、**`exp`**；**MVP 白名单路径**（不校验 access）MUST 至少包含：**`GET /api/v1/health`**、**`GET /api/v1/ping`**、**`GET /api/v1/auth/captcha/register`**、**`GET /api/v1/auth/captcha/login`**、**`GET /api/v1/auth/captcha/forgot-password`**、**`POST /api/v1/auth/register`**、**`POST /api/v1/auth/activation/resend`**、**`GET /api/v1/auth/activation/complete`**、**`POST /api/v1/auth/login`**、**`POST /api/v1/auth/refresh`**、**`POST /api/v1/auth/logout`**、**`POST /api/v1/auth/password/forgot`**、**`POST /api/v1/auth/password/reset`** 及测试 profile 探针路径；对配置为需保护的接口，校验失败 MUST 返回 **401** 且统一错误壳；过滤器 MUST 支持后续增加受保护路由而不影响白名单；过滤器 MUST 将有效 token 的 **`userId`** 写入 request 属性供后续使用。

#### Scenario: Missing bearer returns 401 for protected route

- **WHEN** 在 **`test` profile** 下存在一条用于断言的受保护路由（例如 **`GET /api/v1/_test/protected`**，仅测试注册）且客户端未提供有效 Bearer
- **THEN** HTTP 状态码 MUST 为 **401**

### Requirement: Token refresh and logout

系统 MUST 提供 **`POST /api/v1/auth/refresh`** 与 **`POST /api/v1/auth/logout`**；refresh MUST 为不透明 token 且 **每次 refresh 旋转**；MUST 校验 Redis 元数据与 DB **`credential_version`** 一致性；检测到旧 refresh **重用**时 MUST 按设计吊销同 **`familyId`**（若实现启用 family）；logout MUST 能撤销传入 refresh 对应会话（及族策略若启用）。

#### Scenario: Refresh rotates refresh token

- **WHEN** 客户端使用有效 **`refresh_token`** 调用刷新
- **THEN** 响应 MUST 返回新的 **`access_token`** 与新的 **`refresh_token`**
- **AND** 旧 refresh MUST 无法再使用

### Requirement: Forgot password captcha and flow

系统 MUST 提供 **`GET /api/v1/auth/captcha/forgot-password`** 与 **`POST /api/v1/auth/password/forgot`**；**`forgot` MUST** 校验图形验证码；无论邮箱是否存在，对外 **`message` MUST** 统一为「重置邮件已发送，请查收」；仅当邮箱存在且 **`ACTIVE`** 时 MUST 实际发送重置邮件并写入 **`password_reset_tokens`**；重置链接 MUST 使用配置项 **`app.frontend-base-url`** 拼接。

#### Scenario: Forgot password does not enumerate emails

- **WHEN** 客户端对不存在邮箱调用 **`POST /api/v1/auth/password/forgot`**
- **THEN** 响应 **`message` MUST** 仍为「重置邮件已发送，请查收」

### Requirement: Reset password completes and invalidates sessions

系统 MUST 提供 **`POST /api/v1/auth/password/reset`**；MUST 校验 token、密码规则与确认密码一致；成功 MUST 更新密码哈希、**`credential_version++`**、消费 reset token；**`message` MUST** 对齐「密码重置成功」语义；此后旧 refresh MUST 因 **`cv` 不一致**被拒绝。

#### Scenario: After reset refresh fails

- **WHEN** 用户已完成密码重置且尝试使用旧 **`refresh_token`**
- **THEN** 系统 MUST 拒绝刷新

### Requirement: Outbound mail for activation and reset

系统 MUST 通过 **SMTP** 发送激活邮件与重置邮件；邮件 MUST 包含一次性链接（激活默认 **24h**、重置默认 **1h**，可配置）；发信失败 MUST 对用户返回通用可重试错误且 MUST NOT 泄漏 SMTP 细节。

#### Scenario: Mail uses configured frontend base URL

- **WHEN** 系统生成激活或重置链接
- **THEN** 链接 MUST 以 **`app.frontend-base-url`** 为前缀

### Requirement: CORS configuration for browser clients

系统 MUST 提供可配置的 **允许 Origin 列表**；MUST 允许浏览器携带 **`Authorization`** header；MUST NOT 使用 `*` 与 credentials 的不安全组合（本项目默认无 Cookie 会话）。

#### Scenario: Preflight includes authorization header permission

- **WHEN** 浏览器对认证域发起跨域预检且 Origin 在白名单内
- **THEN** 响应 MUST 允许 **`Authorization`**（具体头名以实现为准，但 MUST 覆盖 Bearer 用法）

### Requirement: Auth domain documentation and func registry

系统 MUST 更新 **`func.md`** 登记认证相关 **Controller/Service/Mapper/Redis/Mail/Filter**；MUST 在 **`api-docs/modules/login-service/`** 为每个认证端点新增/更新 Markdown，结构 MUST 符合 **`api-docs/templates/api-doc-template.md`**；错误码 MUST 与 **`errors.md`** 同步扩展。

#### Scenario: Each auth endpoint has api doc

- **WHEN** 审查者枚举本规格 **ADDED** 中涉及的认证 HTTP 路径（`/api/v1/auth/**` 与 captcha/forgot 等）
- **THEN** **`api-docs`** MUST 存在对应说明且 **`data` 对象子字段 MUST 展开**

### Requirement: Auth domain automated verification

系统 MUST 扩展自动化测试覆盖至少：**注册成功**、**登录成功**、**登录失败（含未激活/锁定分支之一）**、**refresh 旋转**、**密码重置后 refresh 失败**；集成测试 SHOULD 使用 **Testcontainers** 运行 **MySQL 与 Redis**；邮件 MUST 在测试 profile 使用 Mock；执行 **`mvn -q test` MUST** 在仓库声明的默认测试环境下通过（若默认依赖 Docker，MUST 在 `README` 或 `docs` 中说明）。

#### Scenario: CI test command passes

- **WHEN** 在默认 CI 环境执行 **`mvn -q test`**
- **THEN** 所有测试 MUST 通过
