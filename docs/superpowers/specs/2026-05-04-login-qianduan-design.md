# login-qianduan 前端系统设计

**日期：** 2026-05-04  
**依据：** `product-docs/登录注册功能需求文档 v1.0.md`、`api-docs/modules/login-service/*`  
**范围：** 仓库根目录新建 `login-qianduan/`，与 `login-figma` 并存；**不复用** `login-figma` 源码。

---

## 1. 背景与目标

在 `login-qianduan` 下搭建 **账号密码体系** 前端：注册（含图形验证码）、注册成功引导、激活完成（邮件链接）、激活邮件重发、登录（记住我、按失败次数条件展示登录验证码）、忘记密码、重置密码、登录后占位首页。  
**排除：** 短信登录、第三方登录、超出需求文档与认证域 API 的功能。

**已确认决策摘要**

| 主题 | 决策 |
|------|------|
| 技术栈 | **Vite + React + TypeScript**，SPA，**React Router** |
| 与 `login-figma` | **从零搭建（C）**，不参考其代码 |
| 后端联调 | **直连真实后端**，`VITE_API_BASE_URL`；开发期推荐 **Vite 代理 `/api`** |
| 登录后落地 | 成功态统一 **`/home`**（登录成功、激活成功、重置密码成功等） |
| Figma | **有**参考：[Modern Product Launch（社区文件）](https://www.figma.com/community/file/1487309170684591074/modern-product-launch)；套用方式 **C**：轻量借用配色与组件气质，**紧凑认证表单**为主 |
| Mock | **不要** MSW 首版默认 |

---

## 2. 范围与路由

### 2.1 路由表

| 路径 | 说明 |
|------|------|
| `/` | 已登录 → `/home`，否则 → `/login` |
| `/login` | 登录；链到注册、忘记密码、重发激活 |
| `/register` | 注册；**已登录**访问 → `/home` |
| `/register/success` | 注册成功，查收激活邮件 |
| `/activation/resend` | 重发激活邮件（验证码 + 限流提示） |
| `/activation/complete` | 邮件链接落地，`token` query 调激活完成接口 |
| `/forgot-password` | 忘记密码 |
| `/reset-password` | 重置密码，邮件 `token` query |
| `/home` | **需登录**，占位首页 |

### 2.2 守卫

- 已登录访问 `/register` → `/home`（与需求「已注册登录访问注册页跳转首页」一致）。  
- 未登录访问 `/home` → `/login`。  
- 根路径 `/` 按登录态分流。

---

## 3. 架构、鉴权与错误

### 3.1 目录与职责（`login-qianduan/src`）

| 区域 | 职责 |
|------|------|
| `lib/env.ts` | `VITE_API_BASE_URL` 等 |
| `api/client.ts` | `fetch`、JSON、`Authorization`、**401 → refresh → 单次重试**、结构化错误 |
| `api/auth.ts`（或按域拆分） | 与 `api-docs` 一一对应的调用封装 |
| `api/types.ts` | `ApiResponse<T>`、`fieldErrors` 等与文档一致 |
| `schemas/auth.ts` | zod：与需求文档一致的客户端校验 |
| `stores/auth.ts`（或等价） | **access 仅内存**；**refresh** 按「记住我」→ **localStorage** / **sessionStorage**；`logout`、hydrate 时 silent refresh |
| `routes/` | Router、受保护路由包装 |
| `pages/` | 页面组合 |
| `components/ui/` | shadcn 风格基础组件 |
| `hooks/` | 如 `useCaptcha(scene)`：`register` / `login` / `forgot-password` 三类 GET 与表单字段绑定 |

### 3.2 鉴权与 refresh

- 登录成功：写入 `accessToken`、`refreshToken` 及过期时间；refresh 持久化介质由 `rememberMe` 决定；access 不进持久化存储。  
- 需鉴权请求：`Authorization: Bearer <access>`（白名单接口不带）。  
- access 失效：用 refresh 调 `POST /api/v1/auth/refresh`，更新内存与（若旋转）refresh 存储；重试原请求一次；失败则清理并跳转 `/login`。  
- 登出：`POST /api/v1/auth/logout` 后清本地状态；接口失败仍清本地。

### 3.3 错误约定（对齐 `errors.md`）

- 成功：`code === 0`。  
- 失败：展示 `message`；`code === 20001` 且存在 `data.fieldErrors` 时映射到表单项。  
- 认证域 **31xxx**：优先 `message`；对「未激活」等少数场景提供跳转 **`/activation/resend`** 的入口。  
- 维护 **需分支 UI 的 code 小集合**，其余走通用提示；完整码表以前端实现时 **`errors.md`** 为准。

---

## 4. 页面与接口、边界行为

### 4.1 页面 → 接口

| 页面 | 接口 |
|------|------|
| `/register` | `GET /api/v1/auth/captcha/register` → `POST /api/v1/auth/register` |
| `/register/success` | 无强制接口 |
| `/activation/resend` | `GET /api/v1/auth/captcha/register` → `POST /api/v1/auth/activation/resend`（与当前后端 `ActivationService` 使用 **注册验证码** 消费一致） |
| `/activation/complete` | `GET /api/v1/auth/activation/complete?token=…` |
| `/login` | `POST /api/v1/auth/login`；需验证码时 `GET /api/v1/auth/captcha/login` |
| `/forgot-password` | `GET /api/v1/auth/captcha/forgot-password` → `POST /api/v1/auth/password/forgot` |
| `/reset-password` | `POST /api/v1/auth/password/reset`（token 来自 query，与邮件约定一致） |
| `/home` | 占位；可选健康检查类公共接口 |

登出：`POST /api/v1/auth/logout`。

### 4.2 业务边界

- **忘记密码**：接口对外恒成功壳（防枚举），前端**不**根据隐式信息切换文案。  
- **激活重发**：成功后可做前端 **60s** 冷却；若后端返回限流，**以后端 `message` 为准**。  
- **登录验证码**：失败次数以后端为准；收到「需验证码」类响应后拉 **`captcha/login`** 并展示字段；每次登录失败后若已展示验证码则 **刷新 ticket 图**。  
- **注册/重置密码**：前端规则与需求一致；后端 **31011** 等仍展示 `message`。

### 4.3 Figma 方案 C 在本项目中的体现

- 全站统一 **色板、字重、按钮/输入框圆角与阴影**（取自社区稿气质，非长页还原）。  
- 各认证页 **窄列单卡**；装饰不遮挡表单与验证码操作区。

---

## 5. 测试、非功能、风险

### 5.1 测试

- **单元**：zod schema、错误体 → 表单映射。  
- **可选**：少量 Vitest + Testing Library。  
- **联调**：本地后端全流程人工 checklist。  
- **首版不含**：Playwright CI、视觉回归。

### 5.2 非功能

- 中文 UI；与后端 `message` 一致处直接展示。  
- 不在控制台长期打印 token。  
- 表单 a11y：Label 关联；验证码支持点击图刷新 + **独立刷新控件**（键盘可达）。

### 5.3 风险与缓解

- 邮件链接域名与前端部署域名由 **运维/后端模板** 配置；前端保证路径与 **query 参数名** 与文档一致。  
- Figma 社区素材许可：**不**直接嵌入未授权资源；仅用风格级 token。  
- 登录验证码阈值与错误码以 **`login.md` + `errors.md` + 联调** 为准，避免前端硬编码与后端漂移。

### 5.4 实现计划阶段二选一（不阻塞设计）

- **`/reset-password` 成功后**：直达 **`/login`** 或 **经一步成功提示再跳转**——在 implementation plan 中选定一种并写死。

---

## 6. 变更记录

| 版本 | 说明 |
|------|------|
| v1.0 | 初版：brainstorming 第 1～4 节合并定稿 |
