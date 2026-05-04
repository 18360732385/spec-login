# login-qianduan Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在仓库根目录创建 `**login-qianduan/`**，实现《登录注册功能需求文档 v1.0》与 `**docs/superpowers/specs/2026-05-04-login-qianduan-design.md**` 约定的认证 SPA（路由、表单、验证码、鉴权与 refresh），开发期通过 **Vite 代理** 联调 `**login-service`**。

**Architecture:** **Vite + React + TypeScript** 单页应用；**React Router v6** 声明式路由与守卫；HTTP 经单一 `**api/client.ts`**（解析 `ApiResponse`、401 时 `**POST /api/v1/auth/refresh**` 旋转 refresh、单次重试）；`**stores/auth.ts**` 持有内存 access 与 refresh 的 localStorage/sessionStorage 分流；页面只组合 **react-hook-form + zod** 与 `**hooks/useCaptcha.ts`**（三场景 GET）。**冻结：`/reset-password` 成功后** `navigate('/login', { replace: true, state: { flash: '密码重置成功，请使用新密码登录' } })`，登录页 `useEffect` 读 `location.state?.flash` 展示一次后 `replaceState` 清掉。

**Tech Stack:** Vite 6、React 18、TypeScript 5、**react-router-dom** 6、**Tailwind CSS** 3、**shadcn/ui**（CLI 安装 `button` `input` `label` `checkbox` `card` `alert`）、**zod** 3、**react-hook-form** + **@hookform/resolvers**、**Vitest** + **@testing-library/react**（可选少量 UI 测）、**clsx** + **tailwind-merge**（随 shadcn）。

**权威文档：** `docs/superpowers/specs/2026-05-04-login-qianduan-design.md`、`product-docs/登录注册功能需求文档 v1.0.md`、`api-docs/modules/login-service/auth-index.md` 及各单页 md、`api-docs/modules/login-service/errors.md`。

**Worktree：** Superpowers 建议在独立 worktree 执行；本仓库可直接在 `**d:\git\ai-project\spec-login`** 根下新增 `login-qianduan/`，勿修改 `login-figma/` 源码。

---

## 文件结构（`login-qianduan/` 创建 / 修改一览）


| 路径                                                    | 职责                                                                                       |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `login-qianduan/package.json`                         | scripts：`dev` `build` `preview` `test`；依赖见 Task 1                                        |
| `login-qianduan/vite.config.ts`                       | `@` 别名、`server.proxy['/api']` → `http://localhost:8080`                                  |
| `login-qianduan/tsconfig.json` / `tsconfig.app.json`  | `paths`: `@/*` → `./src/*`                                                               |
| `login-qianduan/tailwind.config.ts`                   | content 扫描 `src`；可扩展 CSS 变量主题                                                            |
| `login-qianduan/postcss.config.js`                    | tailwind + autoprefixer                                                                  |
| `login-qianduan/index.html`                           | 根挂载 `#root`                                                                              |
| `login-qianduan/src/main.tsx`                         | `createRoot`、`<BrowserRouter>`、全局样式                                                      |
| `login-qianduan/src/index.css`                        | Tailwind 指令 + **Figma 方案 C** 色板 CSS 变量（紧凑 SaaS）                                          |
| `login-qianduan/src/lib/env.ts`                       | `getApiBaseUrl()`：优先 `import.meta.env.VITE_API_BASE_URL`，空串则 `''`（走同源 `/api` 代理）         |
| `login-qianduan/src/lib/utils.ts`                     | `cn()`（`clsx` + `tailwind-merge`）                                                        |
| `login-qianduan/src/api/types.ts`                     | `ApiResponse<T>`、`FieldErrors`、`TokenPair` 等                                             |
| `login-qianduan/src/api/errors.ts`                    | `ApiError` class、`parseApiJson`                                                          |
| `login-qianduan/src/api/captcha.ts`                   | 三场景验证码 GET（`useCaptcha` 专用）                                                              |
| `login-qianduan/src/api/client.ts`                    | `apiRequest<T>`、白名单、401→refresh→重试                                                       |
| `login-qianduan/src/stores/auth.ts`                   | access 内存、refresh 存储键、`loginFromPair`、`logoutLocal`、`getRefreshToken`、`silentRefresh` 委托 |
| `login-qianduan/src/schemas/auth.ts`                  | 注册/登录/重发/忘记/重置的 zod schema                                                               |
| `login-qianduan/src/schemas/auth.test.ts`             | schema 单测                                                                                |
| `login-qianduan/src/lib/field-errors.ts`              | `data.fieldErrors` → RHF `setError` 字段名映射                                                |
| `login-qianduan/src/lib/field-errors.test.ts`         | 映射单测                                                                                     |
| `login-qianduan/src/hooks/useCaptcha.ts`              | `scene: 'register' | 'login' | 'forgot'` → 对应 GET + `imageBase64` + refresh              |
| `login-qianduan/src/routes/index.tsx`                 | `createBrowserRouter` 子路由表                                                               |
| `login-qianduan/src/routes/guards.tsx`                | `RequireAuth` / `RedirectIfAuthed`                                                       |
| `login-qianduan/src/layouts/AuthCardLayout.tsx`       | 窄列卡片外壳（标题插槽 + 子内容）                                                                       |
| `login-qianduan/src/pages/RootRedirect.tsx`           | `/` 分流                                                                                   |
| `login-qianduan/src/pages/LoginPage.tsx`              | 登录 + **31001** 触发登录验证码                                                                   |
| `login-qianduan/src/pages/RegisterPage.tsx`           | 注册                                                                                       |
| `login-qianduan/src/pages/RegisterSuccessPage.tsx`    | 注册成功                                                                                     |
| `login-qianduan/src/pages/ActivationResendPage.tsx`   | 重发 + **60s** 冷却 UI                                                                       |
| `login-qianduan/src/pages/ActivationCompletePage.tsx` | `token` query → GET complete                                                             |
| `login-qianduan/src/pages/ForgotPasswordPage.tsx`     | 忘记密码（防枚举文案）                                                                              |
| `login-qianduan/src/pages/ResetPasswordPage.tsx`      | 重置 + 成功后跳转 `/login`                                                                      |
| `login-qianduan/src/pages/HomePage.tsx`               | 占位 + 登出                                                                                  |
| `login-qianduan/src/components/ui/*`                  | shadcn 生成文件                                                                              |
| `login-qianduan/src/components/CaptchaField.tsx`      | 图 + 输入 + 刷新按钮（a11y）                                                                      |
| `login-qianduan/.env.example`                         | `VITE_API_BASE_URL=` 注释说明代理模式                                                            |
| `login-qianduan/README.md`                            | 安装、代理、`npm run dev`、联调 checklist                                                         |
| `login-qianduan/vitest.config.ts`                     | `environment: 'jsdom'`、`globals: true`                                                   |
| `func.md`                                             | 在「项目结构」节增加 `**login-qianduan/`** 一行说明                                                    |


---

### Task 1: 脚手架与依赖

**Files:**

- Create: `login-qianduan/`（Vite `react-ts` 模板）
- Modify: `login-qianduan/package.json`
- **Step 1.1：创建项目**

在仓库根执行：

```bash
cd d:\git\ai-project\spec-login
npm create vite@latest login-qianduan -- --template react-ts
cd login-qianduan
npm install react-router-dom zod react-hook-form @hookform/resolvers clsx tailwind-merge
npm install -D tailwindcss postcss autoprefixer vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
npx tailwindcss init -p
```

- **Step 1.2：`package.json` 的 `scripts` 确保包含**

```json
"scripts": {
  "dev": "vite",
  "build": "tsc -b && vite build",
  "preview": "vite preview",
  "test": "vitest run"
}
```

- **Step 1.2b：新建 `vitest.config.ts`**

```typescript
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
});
```

新建 `src/test-setup.ts`：`import '@testing-library/jest-dom/vitest';`

- **Step 1.3：运行 TypeScript 构建冒烟**

```bash
cd d:\git\ai-project\spec-login\login-qianduan
npm run build
```

Expected: 成功（此时尚未配 Tailwind 可能仍过；若失败先完成 Task 2 再重跑）。

- **Step 1.4：Commit**

```bash
git add login-qianduan
git commit -m "chore(login-qianduan): scaffold Vite React TS"
```

---

### Task 2: Tailwind、路径别名与 Vite 代理

**Files:**

- Modify: `login-qianduan/vite.config.ts`
- Modify: `login-qianduan/tsconfig.app.json`
- Modify: `login-qianduan/src/index.css`
- Modify: `login-qianduan/src/main.tsx`
- **Step 2.1：`vite.config.ts` 完整内容**

```typescript
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
});
```

- **Step 2.2：`tsconfig.app.json` 增加 paths**

```json
"compilerOptions": {
  "baseUrl": ".",
  "paths": {
    "@/*": ["./src/*"]
  }
}
```

（与 Vite `alias` 一致。）

- **Step 2.3：`src/index.css` 顶部**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222 47% 11%;
    --card: 0 0% 100%;
    --primary: 222 47% 20%;
    --primary-foreground: 210 40% 98%;
    --muted: 210 40% 96%;
    --border: 214 32% 91%;
    --radius: 0.75rem;
  }
  body {
    @apply bg-[hsl(var(--muted))] text-[hsl(var(--foreground))] antialiased;
  }
}
```

- **Step 2.4：`tailwind.config.ts` content**

```typescript
import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: { extend: {} },
  plugins: [],
} satisfies Config;
```

- **Step 2.5：`main.tsx` 引入 `./index.css`**

```tsx
import './index.css';
```

- **Step 2.6：验证 dev 启动**

```bash
npm run dev
```

浏览器打开终端提示的 URL，Expected: 无报错白屏或默认 Vite 页。

- **Step 2.7：Commit**

```bash
git add login-qianduan/vite.config.ts login-qianduan/tsconfig.app.json login-qianduan/src/index.css login-qianduan/src/main.tsx login-qianduan/tailwind.config.ts login-qianduan/postcss.config.js
git commit -m "chore(login-qianduan): tailwind, alias, api proxy"
```

---

### Task 3: shadcn/ui 初始化与基础组件

**Files:**

- Create: `login-qianduan/components.json`（由 CLI 生成）
- Create: `login-qianduan/src/components/ui/*.tsx`
- **Step 3.1：在 `login-qianduan` 目录执行 shadcn init**

```bash
cd d:\git\ai-project\spec-login\login-qianduan
npx shadcn@latest init
```

选择：**New York**、**Zinc**、CSS variables **yes**、路径默认 `**@/components`**、**React Server Components no**（Vite SPA）。

- **Step 3.2：添加组件**

```bash
npx shadcn@latest add button input label checkbox card alert
```

- **Step 3.3：确认 `src/components/ui/button.tsx` 等存在且 `npm run build` 通过**

```bash
npm run build
```

Expected: PASS。

- **Step 3.4：Commit**

```bash
git add login-qianduan/components.json login-qianduan/src/components/ui
git commit -m "feat(login-qianduan): shadcn ui primitives"
```

---

### Task 4: `lib/env.ts` 与 `.env.example`

**Files:**

- Create: `login-qianduan/src/lib/env.ts`
- Create: `login-qianduan/.env.example`
- **Step 4.1：新建 `src/lib/env.ts`**

```typescript
/**
 * API 根 URL，不含尾斜杠。开发期留空则请求同源 `/api/...`，走 Vite 代理。
 */
export function getApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (raw == null || String(raw).trim() === '') {
    return '';
  }
  return String(raw).replace(/\/$/, '');
}
```

- **Step 4.2：`.env.example`**

```env
# 留空：浏览器请求 /api/v1/...，由 vite 代理到 http://localhost:8080
# 填写完整 origin：例如 https://api.example.com（无尾斜杠）
VITE_API_BASE_URL=
```

- **Step 4.3：Commit**

```bash
git add login-qianduan/src/lib/env.ts login-qianduan/.env.example
git commit -m "feat(login-qianduan): env helper and env example"
```

---

### Task 5: API 类型与 `ApiError`（TDD）

**Files:**

- Create: `login-qianduan/src/api/types.ts`
- Create: `login-qianduan/src/api/errors.ts`
- Create: `login-qianduan/src/api/errors.test.ts`
- **Step 5.1：先写失败测试 `src/api/errors.test.ts`**

```typescript
import { describe, expect, it } from 'vitest';
import { ApiError, parseApiJson } from './errors';

describe('parseApiJson', () => {
  it('throws ApiError on business failure', () => {
    const body = { code: 31006, message: '邮箱或密码错误', data: {} };
    expect(() => parseApiJson(body)).toThrow(ApiError);
    try {
      parseApiJson(body);
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError);
      expect((e as ApiError).code).toBe(31006);
      expect((e as ApiError).message).toBe('邮箱或密码错误');
    }
  });

  it('returns data on code 0', () => {
    const body = { code: 0, message: 'ok', data: { a: 1 } };
    expect(parseApiJson(body)).toEqual({ a: 1 });
  });
});
```

- **Step 5.2：运行测试应失败（模块未实现）**

```bash
cd d:\git\ai-project\spec-login\login-qianduan
npm run test
```

Expected: FAIL（找不到 `errors.ts` 或 export）。

- **Step 5.3：实现 `src/api/types.ts`**

```typescript
export type ApiResponse<T> = {
  code: number;
  message: string;
  data: T;
};

export type FieldErrors = Record<string, string>;

export type TokenPair = {
  accessToken: string;
  refreshToken: string;
  accessExpiresAtEpochSeconds: number;
  refreshExpiresAtEpochSeconds: number;
};
```

- **Step 5.4：实现 `src/api/errors.ts`**

```typescript
import type { ApiResponse, FieldErrors } from './types';

export class ApiError extends Error {
  readonly code: number;
  readonly data: Record<string, unknown>;

  constructor(code: number, message: string, data: Record<string, unknown> = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.data = data;
  }

  get fieldErrors(): FieldErrors | undefined {
    const fe = this.data.fieldErrors;
    if (!fe || typeof fe !== 'object') return undefined;
    const out: FieldErrors = {};
    for (const [k, v] of Object.entries(fe as Record<string, unknown>)) {
      if (typeof v === 'string') out[k] = v;
    }
    return Object.keys(out).length ? out : undefined;
  }
}

export function parseApiJson<T>(json: unknown): T {
  const body = json as ApiResponse<T>;
  if (!body || typeof body.code !== 'number') {
    throw new ApiError(-1, '响应格式无效', {});
  }
  if (body.code !== 0) {
    const d =
      body.data && typeof body.data === 'object' && !Array.isArray(body.data)
        ? (body.data as Record<string, unknown>)
        : {};
    throw new ApiError(body.code, body.message ?? '请求失败', d);
  }
  return body.data as T;
}
```

- **Step 5.5：再跑测试**

```bash
npm run test
```

Expected: PASS。

- **Step 5.6：Commit**

```bash
git add login-qianduan/src/api/types.ts login-qianduan/src/api/errors.ts login-qianduan/src/api/errors.test.ts
git commit -m "feat(login-qianduan): ApiResponse types and ApiError"
```

---

### Task 6: `stores/auth.ts` 与 refresh 存储

**Files:**

- Create: `login-qianduan/src/stores/auth.ts`
- Create: `login-qianduan/src/stores/auth.test.ts`
- **Step 6.1：测试 `src/stores/auth.test.ts`**

```typescript
import { beforeEach, describe, expect, it } from 'vitest';
import {
  REFRESH_KEY_REMEMBER,
  REFRESH_KEY_SESSION,
  clearStoredRefresh,
  readStoredRefresh,
  writeStoredRefresh,
} from './auth';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe('refresh storage', () => {
  it('writes remember to localStorage', () => {
    writeStoredRefresh(true, 'rt1');
    expect(localStorage.getItem(REFRESH_KEY_REMEMBER)).toBe('rt1');
    expect(sessionStorage.getItem(REFRESH_KEY_SESSION)).toBeNull();
  });

  it('writes session to sessionStorage', () => {
    writeStoredRefresh(false, 'rt2');
    expect(sessionStorage.getItem(REFRESH_KEY_SESSION)).toBe('rt2');
    expect(localStorage.getItem(REFRESH_KEY_REMEMBER)).toBeNull();
  });

  it('readStoredRefresh prefers remember bucket', () => {
    writeStoredRefresh(true, 'a');
    expect(readStoredRefresh()).toBe('a');
  });

  it('clearStoredRefresh removes both', () => {
    writeStoredRefresh(true, 'x');
    writeStoredRefresh(false, 'y');
    clearStoredRefresh();
    expect(readStoredRefresh()).toBeNull();
  });
});
```

- **Step 6.2：运行测试至 FAIL**

```bash
npm run test
```

- **Step 6.3：实现 `src/stores/auth.ts`**

```typescript
export const REFRESH_KEY_REMEMBER = 'login-qianduan:refresh:remember';
export const REFRESH_KEY_SESSION = 'login-qianduan:refresh:session';

let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function writeStoredRefresh(rememberMe: boolean, refreshToken: string): void {
  clearStoredRefresh();
  if (rememberMe) {
    localStorage.setItem(REFRESH_KEY_REMEMBER, refreshToken);
  } else {
    sessionStorage.setItem(REFRESH_KEY_SESSION, refreshToken);
  }
}

export function readStoredRefresh(): string | null {
  return localStorage.getItem(REFRESH_KEY_REMEMBER) ?? sessionStorage.getItem(REFRESH_KEY_SESSION);
}

export function clearStoredRefresh(): void {
  localStorage.removeItem(REFRESH_KEY_REMEMBER);
  sessionStorage.removeItem(REFRESH_KEY_SESSION);
}

export function clearSession(): void {
  setAccessToken(null);
  clearStoredRefresh();
}
```

- **Step 6.4：测试 PASS 后 Commit**

```bash
git add login-qianduan/src/stores/auth.ts login-qianduan/src/stores/auth.test.ts
git commit -m "feat(login-qianduan): refresh storage and access memory"
```

---

### Task 7: `api/captcha.ts`（仅 GET 三接口）

**Files:**

- Create: `login-qianduan/src/api/captcha.ts`
- **Step 7.1：创建 `src/api/captcha.ts`**

```typescript
import { getApiBaseUrl } from '@/lib/env';

function build(path: string): string {
  return `${getApiBaseUrl()}${path}`;
}

async function parseCaptcha(res: Response): Promise<{ ticket: string; imageBase64: string }> {
  const json = (await res.json()) as {
    code: number;
    message: string;
    data: { ticket: string; imageBase64: string };
  };
  if (json.code !== 0) throw new Error(json.message);
  return json.data;
}

export async function getCaptchaRegister(): Promise<{ ticket: string; imageBase64: string }> {
  return parseCaptcha(await fetch(build('/api/v1/auth/captcha/register')));
}

export async function getCaptchaLogin(): Promise<{ ticket: string; imageBase64: string }> {
  return parseCaptcha(await fetch(build('/api/v1/auth/captcha/login')));
}

export async function getCaptchaForgotPassword(): Promise<{ ticket: string; imageBase64: string }> {
  return parseCaptcha(await fetch(build('/api/v1/auth/captcha/forgot-password')));
}
```

- **Step 7.2：`npm run build`**

Expected: PASS。

- **Step 7.3：Commit**

```bash
git add login-qianduan/src/api/captcha.ts
git commit -m "feat(login-qianduan): captcha GET helpers"
```

---

### Task 8: `stores/auth.ts` 扩展 + `api/client.ts`

**Files:**

- Modify: `login-qianduan/src/stores/auth.ts`
- Modify: `login-qianduan/src/stores/auth.test.ts`
- Create: `login-qianduan/src/api/client.ts`
- **Step 8.1：扩展 `stores/auth.ts`**（在 Task 6 基础上追加；`TokenPair` 从 `@/api/types` import；`clearSession` 须 `sessionStorage.removeItem(REMEMBER_FLAG_KEY)`）

```typescript
import type { TokenPair } from '@/api/types';

export const REMEMBER_FLAG_KEY = 'login-qianduan:rememberMe';

export function readRememberFlag(): boolean {
  return sessionStorage.getItem(REMEMBER_FLAG_KEY) === '1';
}

export function loginFromPair(pair: TokenPair, rememberMe: boolean): void {
  setAccessToken(pair.accessToken);
  sessionStorage.setItem(REMEMBER_FLAG_KEY, rememberMe ? '1' : '0');
  writeStoredRefresh(rememberMe, pair.refreshToken);
}

export function applyRefreshedPair(pair: TokenPair): void {
  const remember = readRememberFlag();
  setAccessToken(pair.accessToken);
  writeStoredRefresh(remember, pair.refreshToken);
}
```

- **Step 8.2：扩展 `stores/auth.test.ts`** — 断言 `loginFromPair` 后 `readRememberFlag()` 与 refresh 所在桶一致；`applyRefreshedPair` 不改变 `REMEMBER_FLAG_KEY` 且新 refresh 写入原桶。
- **Step 8.3：实现 `src/api/client.ts`**（`tryRefresh` 成功则 `**applyRefreshedPair**`；`catch` 则 `**clearSession()**`）

```typescript
import { getApiBaseUrl } from '@/lib/env';
import * as authStore from '@/stores/auth';
import { ApiError, parseApiJson } from './errors';
import type { ApiResponse, TokenPair } from './types';

const JSON_HDR = { 'Content-Type': 'application/json' };

const AUTH_WHITELIST_PREFIXES = [
  '/api/v1/auth/register',
  '/api/v1/auth/login',
  '/api/v1/auth/refresh',
  '/api/v1/auth/logout',
  '/api/v1/auth/captcha/',
  '/api/v1/auth/activation/resend',
  '/api/v1/auth/activation/complete',
  '/api/v1/auth/password/forgot',
  '/api/v1/auth/password/reset',
  '/api/v1/health',
  '/api/v1/ping',
];

function buildUrl(path: string): string {
  return `${getApiBaseUrl()}${path}`;
}

function isWhitelisted(path: string): boolean {
  return AUTH_WHITELIST_PREFIXES.some((p) => path.startsWith(p));
}

async function tryRefresh(): Promise<boolean> {
  const rt = authStore.readStoredRefresh();
  if (!rt) return false;
  try {
    const res = await fetch(buildUrl('/api/v1/auth/refresh'), {
      method: 'POST',
      headers: JSON_HDR,
      body: JSON.stringify({ refresh_token: rt }),
    });
    const json = (await res.json()) as ApiResponse<TokenPair>;
    const pair = parseApiJson<TokenPair>(json);
    authStore.applyRefreshedPair(pair);
    return true;
  } catch {
    authStore.clearSession();
    return false;
  }
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit & { skipAuth?: boolean } = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (!init.skipAuth && !isWhitelisted(path)) {
    const at = authStore.getAccessToken();
    if (at) headers.set('Authorization', `Bearer ${at}`);
  }

  const doFetch = () =>
    fetch(buildUrl(path), {
      ...init,
      headers,
    });

  let res = await doFetch();
  if (res.status === 401 && !path.startsWith('/api/v1/auth/refresh')) {
    const ok = await tryRefresh();
    if (ok) {
      const at2 = authStore.getAccessToken();
      if (at2) headers.set('Authorization', `Bearer ${at2}`);
      res = await doFetch();
    }
  }

  const json = await res.json().catch(() => ({}));
  if (!res.ok && (json as ApiResponse<unknown>).code === undefined) {
    throw new ApiError(res.status, res.statusText, {});
  }
  return parseApiJson<T>(json);
}

export async function postJson<T>(path: string, body: unknown): Promise<T> {
  return apiRequest<T>(path, { method: 'POST', body: JSON.stringify(body) });
}

export async function getJson<T>(path: string): Promise<T> {
  return apiRequest<T>(path, { method: 'GET' });
}
```

- **Step 8.4：`npm run test` 与 `npm run build`**
- **Step 8.5：Commit**

```bash
git add login-qianduan/src/stores/auth.ts login-qianduan/src/stores/auth.test.ts login-qianduan/src/api/client.ts
git commit -m "feat(login-qianduan): remember flag, applyRefreshedPair, api client"
```

---

### Task 9: zod schemas 与单测

**Files:**

- Create: `login-qianduan/src/schemas/auth.ts`
- Create: `login-qianduan/src/schemas/auth.test.ts`
- **Step 9.1：写失败测试**（密码 7 位应失败）

`src/schemas/auth.test.ts`：

```typescript
import { describe, expect, it } from 'vitest';
import { registerSchema } from './auth';

describe('registerSchema', () => {
  it('rejects short password', () => {
    const r = registerSchema.safeParse({
      email: 'a@b.co',
      password: 'abc12',
      confirmPassword: 'abc12',
      captchaTicket: 't',
      captchaAnswer: 'ABCD',
    });
    expect(r.success).toBe(false);
  });
});
```

- **Step 9.2：`npm run test`** → FAIL
- **Step 9.3：实现 `src/schemas/auth.ts`**

```typescript
import { z } from 'zod';

const passwordRule = z
  .string()
  .min(8, '密码需8-20位，且包含字母和数字')
  .max(20, '密码需8-20位，且包含字母和数字')
  .regex(/^(?=.*[A-Za-z])(?=.*\d).{8,20}$/, '密码需8-20位，且包含字母和数字');

export const registerSchema = z
  .object({
    email: z.string().email('请输入您的邮箱'),
    password: passwordRule,
    confirmPassword: z.string(),
    captchaTicket: z.string().min(1, '请输入右侧验证码'),
    captchaAnswer: z.string().min(1, '请输入右侧验证码'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: '请再次输入密码',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: z.string().email('请输入您的注册邮箱'),
  password: z.string().min(1, '请输入密码'),
  rememberMe: z.boolean().optional(),
  captchaTicket: z.string().optional(),
  captchaAnswer: z.string().optional(),
});

export const activationResendSchema = z.object({
  email: z.string().email('请输入您的邮箱'),
  captchaTicket: z.string().min(1),
  captchaAnswer: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('请输入您的注册邮箱'),
  captchaTicket: z.string().min(1),
  captchaAnswer: z.string().min(1),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, '链接无效'),
    newPassword: passwordRule,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: '请再次输入密码',
    path: ['confirmPassword'],
  });
```

- **Step 9.4：补全测试**（成功路径、`resetPasswordSchema`）
- **Step 9.5：`npm run test`** → PASS
- **Step 9.6：Commit**

```bash
git add login-qianduan/src/schemas/auth.ts login-qianduan/src/schemas/auth.test.ts
git commit -m "feat(login-qianduan): zod auth schemas"
```

---

### Task 10: `field-errors` 映射

**Files:**

- Create: `login-qianduan/src/lib/field-errors.ts`
- Create: `login-qianduan/src/lib/field-errors.test.ts`
- **Step 10.1：测试**

```typescript
import { describe, expect, it } from 'vitest';
import { applyFieldErrors } from './field-errors';

describe('applyFieldErrors', () => {
  it('calls setError for each field', () => {
    const calls: string[] = [];
    const setError = (name: string, opt: { message: string }) => {
      calls.push(`${name}:${opt.message}`);
    };
    applyFieldErrors(setError as any, { email: '无效', password: '太短' });
    expect(calls).toContain('email:无效');
    expect(calls).toContain('password:太短');
  });
});
```

- **Step 10.2：实现 `applyFieldErrors(setError, fieldErrors)`**（遍历 `Object.entries`）
- **Step 10.3：`npm run test`**
- **Step 10.4：Commit**

```bash
git add login-qianduan/src/lib/field-errors.ts login-qianduan/src/lib/field-errors.test.ts
git commit -m "feat(login-qianduan): fieldErrors to RHF helper"
```

---

### Task 11: `useCaptcha` hook

**Files:**

- Create: `login-qianduan/src/hooks/useCaptcha.ts`
- **Step 11.1：实现**（从 `@/api/captcha` import 三个 getter；暴露 `{ ticket, imageSrc, refresh, loading, error }`，`imageSrc` 为 `data:image/png;base64,` + 后端字段）

```typescript
import { useCallback, useState } from 'react';
import * as CaptchaApi from '@/api/captcha';

export type CaptchaScene = 'register' | 'login' | 'forgot';

export function useCaptcha(scene: CaptchaScene) {
  const [ticket, setTicket] = useState('');
  const [imageSrc, setImageSrc] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data =
        scene === 'register'
          ? await CaptchaApi.getCaptchaRegister()
          : scene === 'login'
            ? await CaptchaApi.getCaptchaLogin()
            : await CaptchaApi.getCaptchaForgotPassword();
      setTicket(data.ticket);
      setImageSrc(`data:image/png;base64,${data.imageBase64}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : '验证码加载失败');
    } finally {
      setLoading(false);
    }
  }, [scene]);

  return { ticket, imageSrc, refresh, loading, error };
}
```

- **Step 11.2：Commit**

```bash
git add login-qianduan/src/hooks/useCaptcha.ts
git commit -m "feat(login-qianduan): useCaptcha hook"
```

---

### Task 12: `CaptchaField` 组件

**Files:**

- Create: `login-qianduan/src/components/CaptchaField.tsx`
- **Step 12.1：实现**（`img` 可点击刷新 + `type="button"` 刷新钮；`Input` + `Label`）
- **Step 12.2：Commit**

```bash
git add login-qianduan/src/components/CaptchaField.tsx
git commit -m "feat(login-qianduan): CaptchaField a11y"
```

---

### Task 13: 路由与守卫

**Files:**

- Create: `login-qianduan/src/routes/guards.tsx`
- Create: `login-qianduan/src/routes/index.tsx`
- Modify: `login-qianduan/src/main.tsx`
- **Step 13.1：`guards.tsx`**

```tsx
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getAccessToken } from '@/stores/auth';

export function RequireAuth() {
  const loc = useLocation();
  if (!getAccessToken()) {
    return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  }
  return <Outlet />;
}

export function RedirectIfAuthed({ children }: { children: React.ReactNode }) {
  if (getAccessToken()) {
    return <Navigate to="/home" replace />;
  }
  return <>{children}</>;
}
```

- **Step 13.1b：新建 `src/bootstrap.ts`**（裸 `fetch` + `parseApiJson`，避免在 `client` 未就绪时循环依赖）

```typescript
import { getApiBaseUrl } from '@/lib/env';
import { parseApiJson } from '@/api/errors';
import type { ApiResponse, TokenPair } from '@/api/types';
import * as authStore from '@/stores/auth';

export async function bootstrapAuth(): Promise<void> {
  const rt = authStore.readStoredRefresh();
  if (!rt) return;
  const res = await fetch(`${getApiBaseUrl()}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: rt }),
  });
  const json = (await res.json()) as ApiResponse<TokenPair>;
  const pair = parseApiJson<TokenPair>(json);
  authStore.applyRefreshedPair(pair);
}
```

`main.tsx`：`await bootstrapAuth()` 后再 `**createRoot(document.getElementById('root')!).render(<RouterProvider ... />）**`。

- **Step 13.2：`routes/index.tsx`** 定义 `createBrowserRouter`：子路由与 design 文档 §2.1 一致；`/home` 嵌套在 `RequireAuth` 下。
- **Step 13.3：`main.tsx`** 使用 `RouterProvider`。
- **Step 13.4：`npm run build`**
- **Step 13.5：Commit**

```bash
git add login-qianduan/src/routes login-qianduan/src/bootstrap.ts login-qianduan/src/main.tsx
git commit -m "feat(login-qianduan): router, guards, bootstrap auth"
```

---

### Task 14: `LoginPage.tsx`

**Files:**

- Create: `login-qianduan/src/pages/LoginPage.tsx`
- Modify: `login-qianduan/src/routes/index.tsx`
- **Step 14.1：** `useForm` + `zodResolver(loginSchema)`；字段 `email` `password` `rememberMe`（Checkbox）；初始 **不**拉登录验证码。
- **Step 14.2：** 提交调用 `postJson<TokenPair>('/api/v1/auth/login', { ... })`；成功执行 `**loginFromPair(data, values.rememberMe)`** 后 `**navigate('/home')**`。
- **Step 14.3：** `catch` 若 `ApiError`：`fieldErrors` 则 `applyFieldErrors`；`**code === 31001**` 时 `setShowLoginCaptcha(true)` 并 `useCaptcha('login')` 的 `refresh()`；`**code === 31003**` 时在 Alert 内放 `**Link` 到 `/activation/resend**`；每次 **31006** 且已展示验证码时再 `captcha.refresh()`。
- **Step 14.4：** `location.state?.flash`（来自重置密码）用 `Alert` 展示一次后 `navigate('.', { replace: true, state: {} })` 清除。
- **Step 14.5：** `npm run build`；Commit：`feat(login-qianduan): login page`

---

### Task 15: `RegisterPage.tsx`

**Files:**

- Create: `login-qianduan/src/pages/RegisterPage.tsx`
- Modify: `login-qianduan/src/routes/index.tsx`
- **Step 15.1：** 路由外包 `**RedirectIfAuthed**`（已登录 → `/home`）。
- **Step 15.2：** `useCaptcha('register')` + `CaptchaField`；`useForm` + `registerSchema`；提交 `**postJson('/api/v1/auth/register', body)**`。
- **Step 15.3：** 成功 `**navigate('/register/success')**`；失败处理 `ApiError` + `fieldErrors`。
- **Step 15.4：** `npm run build`；Commit：`feat(login-qianduan): register page`

---

### Task 16: `RegisterSuccessPage.tsx`

**Files:**

- Create: `login-qianduan/src/pages/RegisterSuccessPage.tsx`
- Modify: `login-qianduan/src/routes/index.tsx`
- **Step 16.1：** 展示需求文案；`**Link**` 到 `/activation/resend`、/login。
- **Step 16.2：** `npm run build`；Commit：`feat(login-qianduan): register success page`

---

### Task 17: `ActivationResendPage.tsx`

**Files:**

- Create: `login-qianduan/src/pages/ActivationResendPage.tsx`
- Modify: `login-qianduan/src/routes/index.tsx`
- **Step 17.1：** `**useCaptcha('register')**`（与后端消费注册验证码一致）。
- **Step 17.2：** 提交 `**postJson('/api/v1/auth/activation/resend', { email, captchaTicket, captchaAnswer })**`；成功启动 `**Date.now()+60000**` 的本地冷却状态，按钮 `disabled`；`**code === 31009**` 时额外展示 `e.message`。
- **Step 17.3：** `npm run build`；Commit：`feat(login-qianduan): activation resend page`

---

### Task 18: `ActivationCompletePage.tsx`

**Files:**

- Create: `login-qianduan/src/pages/ActivationCompletePage.tsx`
- Modify: `login-qianduan/src/routes/index.tsx`
- **Step 18.1：** `useSearchParams().get('token')`；缺失则 Alert + 链到重发/登录。
- **Step 18.2：** `useEffect` 调 `**getJson<Record<string, never>>(\`/api/v1/auth/activation/complete?token=${encodeURIComponent(token)})`**（`getJson` 来自 `client.ts`）；成功 `**navigate('/login', { replace: true, state: { flash: '账户激活成功，请登录' } })`**。
- **Step 18.3：** 失败展示 `ApiError.message`；链到 `/activation/resend`、`/login`。
- **Step 18.4：** `npm run build`；Commit：`feat(login-qianduan): activation complete page`

---

### Task 19: `ForgotPasswordPage.tsx`

**Files:**

- Create: `login-qianduan/src/pages/ForgotPasswordPage.tsx`
- Modify: `login-qianduan/src/routes/index.tsx`
- **Step 19.1：** `useCaptcha('forgot')`（`getCaptchaForgotPassword`）；`forgotPasswordSchema`。
- **Step 19.2：** `**postJson('/api/v1/auth/password/forgot', body)`**；无论后端隐式结果，成功 UI **恒** 显示 `**重置邮件已发送，请查收`**（`password-forgot.md`）。
- **Step 19.3：** `npm run build`；Commit：`feat(login-qianduan): forgot password page`

---

### Task 20: `ResetPasswordPage.tsx`

**Files:**

- Create: `login-qianduan/src/pages/ResetPasswordPage.tsx`
- Modify: `login-qianduan/src/routes/index.tsx`
- **Step 20.1：** 从 `useSearchParams` 读 `**token`**；合并进 `resetPasswordSchema` 默认值或单独 state。
- **Step 20.2：** `**postJson('/api/v1/auth/password/reset', { token, newPassword, confirmPassword })`**；成功 `**navigate('/login', { replace: true, state: { flash: '密码重置成功，请使用新密码登录' } })**`（设计冻结）。
- **Step 20.3：** `npm run build`；Commit：`feat(login-qianduan): reset password page`

---

### Task 21: `HomePage.tsx` 与 `RootRedirect.tsx`

**Files:**

- Create: `login-qianduan/src/pages/HomePage.tsx`
- Create: `login-qianduan/src/pages/RootRedirect.tsx`
- Modify: `login-qianduan/src/routes/index.tsx`
- **Step 21.1：** `HomePage`：`postJson('/api/v1/auth/logout', { refresh_token: readStoredRefresh() })`（从 `stores/auth` import）；`**finally`** `**clearSession()**`；按钮回 `/login`。
- **Step 21.2：** `RootRedirect`：`getAccessToken()` 真则 `/home` 否则 `/login`。
- **Step 21.3：** `npm run build`；Commit：`feat(login-qianduan): home and root redirect`

---

### Task 22: `AuthCardLayout` 与 Figma 方案 C 微调

**Files:**

- Create: `login-qianduan/src/layouts/AuthCardLayout.tsx`
- **Step 22.1：** `max-w-md mx-auto p-6`、`Card` 包裹、`CardHeader` 标题/副标题 props。
- **Step 22.2：Commit**

```bash
git add login-qianduan/src/layouts/AuthCardLayout.tsx
git commit -m "feat(login-qianduan): auth card layout"
```

---

### Task 23: `func.md` 与 `login-qianduan/README.md`

**Files:**

- Modify: `func.md`
- Create / Modify: `login-qianduan/README.md`
- **Step 23.1：`func.md`「readme.md / 项目结构」节增加一条**

```markdown
- **前端（千端）：** `login-qianduan/`（Vite + React + TS，账号密码认证 SPA；见该目录 `README.md`）
```

- **Step 23.2：`login-qianduan/README.md` 必含** — 环境变量说明、**先起 `login-service` 于 8080**、`npm install`、`npm run dev`、人工 checklist：注册→邮件/日志 token→激活→登录→`/home`→登出→忘记密码→重置→登录。
- **Step 23.3：Commit**

```bash
git add func.md login-qianduan/README.md
git commit -m "docs: login-qianduan readme and func.md entry"
```

---

### Task 24: 全量校验

- **Step 24.1**

```bash
cd d:\git\ai-project\spec-login\login-qianduan
npm run test
npm run build
```

Expected: 全部 PASS。

- **Step 24.2：联调**（后端 `mvn spring-boot:run` 或已有实例）

按 `README.md` checklist 手跑一遍，记录异常到 issue 或修正代码。

- **Step 24.3：Commit（若有修复）**

```bash
git commit -am "fix(login-qianduan): manual QA adjustments"
```

---

## 计划自检（对照 spec）


| Spec 章节                 | 覆盖 Task                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------- |
| 路由与守卫                   | Task 13、14～21                                                                         |
| access/refresh、401 重试   | Task 6、8、13 bootstrap                                                                 |
| 错误与 fieldErrors         | Task 5、10、Task 14～20                                                                  |
| 页面→接口映射                 | Task 7 captcha、Task 14～21；**重发用 register captcha** → Task 17 `useCaptcha('register')` |
| 登录验证码 **31001**         | Task 14 `LoginPage`                                                                   |
| 忘记密码防枚举                 | Task 19                                                                               |
| 重置成功 → `/login` + flash | Task 20                                                                               |
| Figma C 紧凑卡片            | Task 2 CSS + Task 22                                                                  |
| 单测                      | Task 5、6、9、10                                                                         |
| func / README           | Task 23                                                                               |


**已修正：** Task 7 仅为 `**captcha.ts`**；Task 8 含 `**loginFromPair` / `applyRefreshedPair` / `tryRefresh**` 完整语义；Task 14～21 为逐页可执行步骤（无「共用模式」占位）。

---

**Plan complete and saved to `docs/superpowers/plans/2026-05-04-login-qianduan.md`. Two execution options:**

1. **Subagent-Driven（推荐）** — 每个 Task 派生子代理，任务间审查，迭代快。需使用 **superpowers:subagent-driven-development**。
2. **Inline Execution** — 本会话内按 **superpowers:executing-plans** 批量执行并设检查点。

你想用哪一种？