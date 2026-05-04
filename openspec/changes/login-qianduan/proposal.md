## Why

仓库已有 `login-service` 后端与 `api-docs` 认证域文档，但缺少与需求文档对齐的 **独立前端交付物**（`login-figma` 为另一套实现，本变更不复用其代码）。需要在 `login-qianduan/` 下新增 Vite+React+TS SPA，直连后端联调，满足《登录注册功能需求文档 v1.0》与已定稿的前端设计。

## What Changes

- 在仓库根目录新增 **`login-qianduan/`** 子项目：Vite、React、TypeScript、React Router、Tailwind、shadcn/ui 风格组件、zod + react-hook-form。
- 实现认证相关路由与页面：注册、注册成功、激活完成、激活重发、登录、忘记密码、重置密码、占位首页 `/home`；根路径按登录态分流。
- 实现 **`api/client.ts`**：统一 `ApiResponse` 解析、白名单、`401` 时 refresh 旋转与单次重试；**`stores/auth.ts`**：access 内存、refresh 按「记住我」持久化、`loginFromPair` / `applyRefreshedPair`。
- 开发期 **`vite` 代理 `/api` → `http://localhost:8080`**；`README.md` 与根 **`func.md`** 登记千端子项目。
- **不修改** `login-service` 业务语义与 `openspec/specs/login-service/spec.md` 中的后端需求（本变更为 **新增前端能力规格**，非后端 delta）。

## Capabilities

### New Capabilities

- **`login-qianduan`**：千端认证 SPA 的路由、表单校验、验证码三场景、鉴权与 refresh、错误与 `fieldErrors` 映射、与 `api-docs/modules/login-service` 对齐的调用面；视觉轻量对齐 Figma 社区稿（方案 C）。

### Modified Capabilities

- （无）后端 `login-service` 规格不随本变更修改。

## Impact

- **新增目录：** `login-qianduan/`（`package.json`、源码、测试、Tailwind/shadcn 配置）。
- **文档：** `func.md` 增加一行；`docs/superpowers/specs/2026-05-04-login-qianduan-design.md` 与 `docs/superpowers/plans/2026-05-04-login-qianduan.md` 为权威输入（本 OpenSpec 变更与之对齐）。
- **运行时依赖：** 本地或部署的 `login-service`（默认 `8080`）供联调；邮件链接域名由后端/运维配置，前端保证路径与 query 名与文档一致。
