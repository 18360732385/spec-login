# login-figma

`login-service` 的前端认证中心，Vite + React 19 + TypeScript + Tailwind + shadcn 风格组件。

## 设计参考

视觉语言来自 [Figma · Login 登录页 (Community)](https://www.figma.com/design/JiiEJIZF34TiDgMNvivYpH) 的 `Login1` 分栏（白底表单 + `#E2F0FF` 蓝色插画面板）。设计令牌：

- 品牌主色 `#165DFF`（Arco 系蓝）
- 强调文字 `#0A1B39`
- 右侧面板 `#E2F0FF`，顶部渐变 `linear-gradient(93deg, #E2F0FF → #FFFFFF)`
- 标题字号 `36 / 44` PingFang SC Medium
- 按钮 `rounded-md`（6px）、`padding 12 16`

详见 `tailwind.config.ts`。

## 接口来源

所有请求基于 `api-docs/modules/login-service/*.md` 的 11 个端点：

- captcha × 3（register / login / forgot-password）
- register、activation/resend、activation/complete
- login、refresh、logout
- password/forgot、password/reset

DTO 请求用 camelCase，`refresh` 与 `logout` 的请求体使用 snake_case（`refresh_token`）。
错误码对齐 `api-docs/modules/login-service/errors.md` 的 `31xxx` 认证域。

## 脚本

```bash
npm install        # 装依赖
npm run dev        # 本地开发，默认 5173，/api 反代到 http://localhost:8080
npm run build      # 类型检查 + 生产构建
npm run lint       # ESLint
npm run preview    # 预览 dist
```

## 目录

```
src/
├── api/            client.ts（fetch 拦截器 + 401 refresh 旋转）、auth.ts、types.ts、errors.ts
├── stores/auth.ts  Zustand：tokens / hydrate / setTokens / signOut
├── schemas/auth.ts Zod：邮箱、密码策略（8-20 含字母与数字）、确认密码
├── routes/         createBrowserRouter + RequireAuth / RedirectIfAuth
├── layouts/        AuthLayout（分栏）、AppLayout（登录后壳）
├── components/     BrandLogo、AuthIllustration、PasswordField、CaptchaField、ui/*
├── hooks/          useCaptcha
└── pages/          Login / Register / ActivationResend / ActivationComplete / ForgotPassword / ResetPassword / Home / RootRedirect
```

## 关键行为

- **401 刷新**：`api/client.ts` 检测到 401 或 `code=31000` 时，单例 Promise 拉 `/auth/refresh`，成功则自动重放原请求；失败清 store 跳 `/login`。
- **登录验证码**：默认不拉；服务端返回 `31001` 时再开启 CaptchaField 并刷新票据（对齐 `fail_count >= 3`）。
- **rememberMe**：勾选时本地记住邮箱并请求后端签发 7d refresh；未勾选默认 8h。
- **激活重发**：本地 60s 倒计时；后端 `31009` 时同步启动倒计时。
- **密码重置**：成功后 `credential_version++`，旧 refresh 因 `cv` 不一致在下一次 refresh 时被拒。
- **插画**：`AuthIllustration` 用 SVG grid + Tailwind 渐变向量还原；如需替换成 Figma 导出的 3D 图，放到 `src/assets/auth-illustration.png` 后在该组件里挂上即可。

## 后端联调

1. 后端 `login-service` 启动在 `http://localhost:8080`。
2. 前端 `npm run dev`，打开 `http://localhost:5173`。
3. `vite.config.ts` 已把 `/api/*` 代理到后端，避免 CORS 问题。
