## Context

- **产品输入：** `product-docs/登录注册功能需求文档 v1.0.md`（账号密码注册、激活、登录、找回密码）。
- **接口契约：** `api-docs/modules/login-service/*` 与 `errors.md`；后端已实现于 `login-service`。
- **已定稿前端设计：** `docs/superpowers/specs/2026-05-04-login-qianduan-design.md`。
- **实现计划（任务拆解）：** `docs/superpowers/plans/2026-05-04-login-qianduan.md`。
- **约束：** 不复用 `login-figma` 源码；新建 `login-qianduan/`；Figma 社区稿仅作色与组件气质参考（方案 C）。

## Goals / Non-Goals

**Goals:**

- Vite + React + TypeScript SPA，React Router，直连后端（`VITE_API_BASE_URL` 或开发期同源 `/api` 代理）。
- access JWT 仅内存；refresh 按「记住我」写入 localStorage / sessionStorage；`REMEMBER_FLAG_KEY` 与 `loginFromPair` / `applyRefreshedPair` 保证 refresh 旋转后桶一致。
- `api/client.ts`：白名单路径不加 Bearer；401 时 refresh 一次并重试原请求；`parseApiJson` 与 `ApiError`。
- 验证码三 GET 独立 `captcha.ts`；`useCaptcha` + `CaptchaField`（图可点刷新 + 独立按钮）。
- 登录在收到 **`31001`**（验证码无效/缺失，含失败≥3 次需验证码）后展示登录场景验证码并重拉图。

**Non-Goals:**

- 短信登录、第三方登录、MSW 默认、Playwright CI、修改 `login-service` OpenSpec 主规格。

## Decisions

| 决策 | 选项 | 理由 |
|------|------|------|
| 栈 | Vite + React + TS + RR + Tailwind + shadcn | 与设计 spec、实现计划一致，表单生态成熟 |
| 验证码 GET | 独立 `api/captcha.ts`，业务用 `postJson`/`getJson` | 避免与 `client` 双轨；captcha 无 Bearer |
| 首屏恢复会话 | `bootstrap.ts` 裸 `fetch` refresh + `applyRefreshedPair` | 避免 `client` 与 bootstrap 循环依赖 |
| 重置密码成功 UX | `navigate('/login', { replace: true, state: { flash } })` | 设计冻结，登录页消费 `flash` |
| 激活重发人机校验 | `GET captcha/register` | 与当前后端 `verifyAndConsumeRegister` 一致 |

## Risks / Trade-offs

| 风险 | 缓解 |
|------|------|
| 邮件链接域名与前端部署不一致 | 后端邮件模板配置；前端只保证路径与 `token` query |
| 登录失败次数与 31001 语义依赖后端 | 以 `login.md` / 联调为准；前端以 `code` 分支而非硬编码次数 |
| XSS 与 token | access 不落盘；生产 HTTPS；不在控制台打印 token |

## Migration Plan

- 新子项目：无数据迁移。部署时配置 `VITE_API_BASE_URL` 或网关反代 `/api`。
- 回滚：移除或未部署 `login-qianduan` 构建产物即可。

## Open Questions

- 无（实现细节以 `docs/superpowers/plans/2026-05-04-login-qianduan.md` 为准）。
