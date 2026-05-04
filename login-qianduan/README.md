# login-qianduan（千端）

与 `product-docs/登录注册功能需求文档 v1.0.md` 及 `api-docs/modules/login-service` 对齐的认证前端（注册、激活、登录、忘记密码、重置密码）。

## 环境要求

- Node.js 18+
- 本地已启动 **login-service**（默认 `http://localhost:8080`）

## 安装与启动

```bash
cd login-qianduan
npm install
npm run dev
```

浏览器访问终端打印的本地 URL（默认 `http://localhost:5173`）。

## 环境变量

复制 `.env.example` 为 `.env`（可选）：

- **`VITE_API_BASE_URL` 留空**：浏览器请求 `/api/v1/...`，由 Vite 开发服务器代理到 `http://localhost:8080`（见 `vite.config.ts`）。
- **填写完整后端 origin**（无尾斜杠）：例如生产网关地址，则不走本地代理。

## 联调 checklist（手工）

1. 启动后端：`mvn spring-boot:run`（仓库根目录，端口与 `application.yml` 一致，默认 8080）。
2. **注册**：`/register` → 成功后到「注册成功」页。
3. **激活**：从邮件或后端日志取得激活链接 → `/activation/complete?token=...` → 应跳转登录并提示成功。
4. **登录**：`/login` → `/home`；**退出登录** 回到 `/login`。
5. **连续输错密码**：约第 4 次起需图形验证码（后端 `31001`），页面应出现验证码区。
6. **忘记密码** → 重置邮件 → `/reset-password?token=...` → 成功后跳转登录。

## 脚本

| 命令 | 说明 |
|------|------|
| `npm run dev` | 开发服务器 |
| `npm run build` | 生产构建 |
| `npm run test` | Vitest 单测 |
| `npm run preview` | 预览构建产物 |

## 设计参考

见 `docs/superpowers/specs/2026-05-04-login-qianduan-design.md` 与实现计划 `docs/superpowers/plans/2026-05-04-login-qianduan.md`。
