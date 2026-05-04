## ADDED Requirements

### Requirement: Project scaffold and build

千端子项目 MUST 位于仓库根目录 `login-qianduan/`，使用 Vite（React + TypeScript 模板），MUST 能通过 `npm run build` 与 `npm run test`（Vitest）在 CI/本地执行。

#### Scenario: Developer installs and builds

- **WHEN** 开发者在 `login-qianduan/` 执行 `npm install` 后执行 `npm run build`
- **THEN** 构建 MUST 成功且无 TypeScript 错误

### Requirement: API base URL and dev proxy

系统 MUST 通过 `getApiBaseUrl()` 读取 `VITE_API_BASE_URL`；当值为空时，浏览器请求 MUST 使用相对路径 `/api/...` 以命中 Vite `server.proxy` 将 `/api` 转发至 `http://localhost:8080`。

#### Scenario: Local dev without explicit base URL

- **WHEN** 未设置 `VITE_API_BASE_URL` 且本地启动 Vite dev
- **THEN** 对 `/api/v1/auth/login` 的 `fetch` MUST 经代理到达后端

### Requirement: Unified API error handling

前端 MUST 将响应体解析为 `code` / `message` / `data`；当 `code !== 0` 时 MUST 抛出 `ApiError`（含 `code`、`message`、`data`）；当 `code === 20001` 且 `data.fieldErrors` 存在时，`ApiError` MUST 暴露可映射到表单字段的结构。

#### Scenario: Validation error on register

- **WHEN** 后端返回 `code` 为 20001 且 `data.fieldErrors` 含 `email`
- **THEN** 注册页 MUST 能将该错误绑定到邮箱输入控件

### Requirement: Access and refresh token handling

系统 MUST 将 access JWT 仅保存在内存变量中；MUST 将 refresh token 按登录时「记住我」写入 `localStorage` 或 `sessionStorage` 的约定键；MUST 使用 `sessionStorage` 中的 `REMEMBER_FLAG_KEY` 记录布尔「记住我」以供 refresh 旋转后写回正确存储桶；MUST 提供 `loginFromPair`、`applyRefreshedPair`、`clearSession`（清除 access、两桶 refresh、`REMEMBER_FLAG_KEY`）。

#### Scenario: User logs in with remember me

- **WHEN** 用户登录成功且勾选「记住我」
- **THEN** refresh token MUST 出现在 `localStorage` 约定键中且 `REMEMBER_FLAG_KEY` 为真

#### Scenario: Refresh rotates tokens

- **WHEN** `POST /api/v1/auth/refresh` 成功返回新 token 对
- **THEN** 前端 MUST 调用 `applyRefreshedPair` 更新内存 access 与新 refresh，且存储桶与 `REMEMBER_FLAG_KEY` 一致

### Requirement: HTTP client with 401 refresh retry

`apiRequest` MUST 对非白名单路径在请求头携带 `Authorization: Bearer <access>`；当响应 HTTP 状态为 401 且请求路径不是 `/api/v1/auth/refresh` 时，MUST 尝试一次 refresh；refresh 成功 MUST 重发原请求一次；refresh 失败 MUST `clearSession`。

#### Scenario: Protected call after access expiry

- **WHEN** 某需鉴权请求返回 401 且本地存在有效 refresh
- **THEN** 客户端 MUST 自动 refresh 后重试并成功返回业务 `data`

### Requirement: Bootstrap session on load

应用首屏渲染前 MUST `await bootstrapAuth()`：若存在 `readStoredRefresh()`，则以裸 `fetch` 调用 `POST /api/v1/auth/refresh` 并 `parseApiJson`，成功则 `applyRefreshedPair`；失败则 MUST 静默失败（不清除用户已输入内容以外的全局状态时可仅 `clearSession`）。

#### Scenario: Page reload with valid refresh

- **WHEN** 用户已登录且刷新页面
- **THEN** `getAccessToken()` 在 `bootstrapAuth` 完成后 MUST 非空（refresh 仍有效时）

### Requirement: Routing and guards

系统 MUST 提供路由：`/`、`/login`、`/register`、`/register/success`、`/activation/resend`、`/activation/complete`、`/forgot-password`、`/reset-password`、`/home`。已登录用户访问 `/register` MUST 重定向至 `/home`；未登录用户访问 `/home` MUST 重定向至 `/login`；`/` MUST 按登录态分流至 `/home` 或 `/login`。

#### Scenario: Authenticated user opens register

- **WHEN** `getAccessToken()` 非空且用户导航至 `/register`
- **THEN** 应用 MUST 重定向到 `/home`

### Requirement: Register flow

注册页 MUST 使用注册场景验证码（`GET /api/v1/auth/captcha/register`）；提交 MUST `POST /api/v1/auth/register`；成功 MUST 导航至 `/register/success`；客户端 MUST 使用 zod 校验邮箱格式与密码 8–20 位且含字母与数字及确认密码一致。

#### Scenario: Successful registration

- **WHEN** 用户提交合法表单且后端返回 `code` 0
- **THEN** 应用 MUST 导航到 `/register/success`

### Requirement: Activation resend flow

重发激活页 MUST 使用注册场景验证码拉取与消费（与后端一致）；提交 MUST `POST /api/v1/auth/activation/resend`；成功时 SHOULD 启用前端 60 秒发送冷却 UI；当后端返回 `31009` 时 MUST 展示后端 `message`。

#### Scenario: Rate limited resend

- **WHEN** 后端返回 `code` 31009
- **THEN** 页面 MUST 向用户展示返回的 `message`

### Requirement: Activation complete flow

激活完成页 MUST 从 URL query 读取 `token` 并 `GET /api/v1/auth/activation/complete?token=...`；成功 MUST `navigate('/login', { replace: true, state: { flash: 成功文案 } })`；失败 MUST 展示 `message` 并提供链向重发页与登录页。

#### Scenario: Activation succeeds

- **WHEN** 后端返回 `code` 0
- **THEN** 应用 MUST 将用户带至登录页并携带一次性成功提示状态

### Requirement: Login flow with conditional captcha

登录页 MUST `POST /api/v1/auth/login` 并提交 `rememberMe`；初始 MUST NOT 请求登录验证码；当捕获 `ApiError` 且 `code === 31001` 时 MUST 展示登录验证码区域并 `GET /api/v1/auth/captcha/login`；当 `code === 31003` 时 MUST 提供导向 `/activation/resend` 的入口；登录成功 MUST `loginFromPair` 并 `navigate('/home')`。

#### Scenario: Captcha required after failures

- **WHEN** 登录失败导致后端返回 31001
- **THEN** 页面 MUST 显示验证码输入与图片且后续提交附带 `captchaTicket` 与 `captchaAnswer`

### Requirement: Forgot password anti-enumeration

忘记密码页 MUST `GET captcha/forgot-password` 与 `POST /api/v1/auth/password/forgot`；无论邮箱是否存在，成功响应 UI MUST 仅展示固定文案「重置邮件已发送，请查收」（与 `password-forgot.md` 一致）。

#### Scenario: Forgot password submitted

- **WHEN** 用户提交表单且 HTTP 成功且 `code` 为 0
- **THEN** 页面 MUST 显示上述固定成功文案且不得区分「邮箱不存在」

### Requirement: Reset password completion

重置密码页 MUST 从 query 读取 `token` 并 `POST /api/v1/auth/password/reset`；成功 MUST `navigate('/login', { replace: true, state: { flash: '密码重置成功，请使用新密码登录' } })`。

#### Scenario: Reset succeeds

- **WHEN** 后端返回 `code` 0
- **THEN** 应用 MUST 使用 `replace` 导航到登录页并携带 `flash` 状态

### Requirement: Home and logout

`/home` MUST 仅在有 access 时可访问；登出 MUST `POST /api/v1/auth/logout` 请求体含当前 `refresh_token`；无论接口成功与否，前端 MUST `clearSession` 并导航至 `/login`。

#### Scenario: User clicks logout

- **WHEN** 用户点击登出
- **THEN** 本地 MUST 无 access 与 refresh 残留且位于登录页

### Requirement: Accessibility for captcha

验证码 MUST 提供可键盘聚焦的「刷新」控件；验证码图片点击 MAY 触发与刷新按钮相同的刷新逻辑。

#### Scenario: Keyboard user refreshes captcha

- **WHEN** 用户聚焦刷新按钮并激活
- **THEN** MUST 加载新的验证码 ticket 与图片

### Requirement: Repository documentation sync

根目录 `func.md` MUST 在「项目结构」类章节中增加对 `login-qianduan/` 的说明；`login-qianduan/README.md` MUST 描述环境变量、代理、启动命令与联调 checklist。

#### Scenario: New contributor reads README

- **WHEN** 阅读 `login-qianduan/README.md`
- **THEN** MUST 能找到如何启动后端与前端及基本联调顺序
