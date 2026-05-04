## 1. 脚手架与工具链

- [ ] 1.1 使用 Vite `react-ts` 创建 `login-qianduan/`，安装 react-router-dom、zod、react-hook-form、@hookform/resolvers、Tailwind、Vitest、Testing Library
- [ ] 1.2 配置 `vitest.config.ts`、`src/test-setup.ts` 与 `package.json` scripts（含 `test`）
- [ ] 1.3 配置 `vite.config.ts` 别名 `@` 与 `server.proxy['/api']` → `http://localhost:8080`
- [ ] 1.4 配置 Tailwind（`tailwind.config.ts`、`postcss.config.js`、`src/index.css` 主题变量）

## 2. UI 与工具库

- [ ] 2.1 `npx shadcn@latest init` 并 `add button input label checkbox card alert`
- [ ] 2.2 创建 `src/lib/env.ts`、`.env.example`、`src/lib/utils.ts`（`cn`）

## 3. API 层与鉴权存储

- [ ] 3.1 实现 `src/api/types.ts`、`src/api/errors.ts` 与 `errors.test.ts`（TDD）
- [ ] 3.2 实现 `src/stores/auth.ts`（refresh 桶、access 内存、测试）并扩展 `REMEMBER_FLAG_KEY`、`loginFromPair`、`applyRefreshedPair`、`clearSession` 含 flag 清理
- [ ] 3.3 实现 `src/api/captcha.ts`（三 GET）
- [ ] 3.4 实现 `src/api/client.ts`（白名单、401→refresh、postJson、getJson）

## 4. Schema、字段错误与验证码 UI

- [ ] 4.1 实现 `src/schemas/auth.ts` 与 `auth.test.ts`
- [ ] 4.2 实现 `src/lib/field-errors.ts` 与测试
- [ ] 4.3 实现 `src/hooks/useCaptcha.ts`、`src/components/CaptchaField.tsx`

## 5. 路由、守卫与首屏 bootstrap

- [ ] 5.1 实现 `src/routes/guards.tsx`、`src/routes/index.tsx`（路由表对齐设计）
- [ ] 5.2 实现 `src/bootstrap.ts` 与 `main.tsx` 中 `await bootstrapAuth()` + `RouterProvider`

## 6. 页面

- [ ] 6.1 `LoginPage.tsx`（31001 验证码、31003 链、flash、`loginFromPair`）
- [ ] 6.2 `RegisterPage.tsx`（`RedirectIfAuthed`、注册 captcha、`postJson` register）
- [ ] 6.3 `RegisterSuccessPage.tsx`
- [ ] 6.4 `ActivationResendPage.tsx`（`useCaptcha('register')`、60s 冷却、31009）
- [ ] 6.5 `ActivationCompletePage.tsx`（`getJson` complete、成功态跳转登录）
- [ ] 6.6 `ForgotPasswordPage.tsx`（防枚举固定文案）
- [ ] 6.7 `ResetPasswordPage.tsx`（成功后 `navigate` 带 `flash`）
- [ ] 6.8 `HomePage.tsx` 与 `RootRedirect.tsx`（登出、`clearSession`）

## 7. 布局与文档

- [ ] 7.1 `src/layouts/AuthCardLayout.tsx` 并套用到各认证页
- [ ] 7.2 `login-qianduan/README.md` 联调说明
- [ ] 7.3 根 `func.md` 增加 `login-qianduan/` 一行

## 8. 验证

- [ ] 8.1 `npm run test` 与 `npm run build` 全通过
- [ ] 8.2 按 README 对 `login-service` 手跑联调 checklist
