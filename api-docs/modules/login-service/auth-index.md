# login-service · 认证域 API 索引

按 **HTTP 路径** 拆分的文档（Task 16.1）；统一错误约定见 **[errors.md](./errors.md)**。


| 方法   | 路径                                     | 文档                                                         |
| ---- | -------------------------------------- | ---------------------------------------------------------- |
| GET  | `/api/v1/auth/captcha/register`        | [captcha-register.md](./captcha-register.md)               |
| GET  | `/api/v1/auth/captcha/login`           | [captcha-login.md](./captcha-login.md)                     |
| GET  | `/api/v1/auth/captcha/forgot-password` | [captcha-forgot-password.md](./captcha-forgot-password.md) |
| POST | `/api/v1/auth/register`                | [register.md](./register.md)                               |
| POST | `/api/v1/auth/activation/resend`       | [activation-resend.md](./activation-resend.md)             |
| GET  | `/api/v1/auth/activation/complete`     | [activation-complete.md](./activation-complete.md)         |
| POST | `/api/v1/auth/login`                   | [login.md](./login.md)                                     |
| POST | `/api/v1/auth/refresh`                 | [refresh.md](./refresh.md)                                 |
| POST | `/api/v1/auth/logout`                  | [logout.md](./logout.md)                                   |
| POST | `/api/v1/auth/password/forgot`         | [password-forgot.md](./password-forgot.md)                 |
| POST | `/api/v1/auth/password/reset`          | [password-reset.md](./password-reset.md)                   |


非认证公共接口：[health.md](./health.md)、[ping.md](./ping.md)。

## 变更记录


| 版本   | 类型  | 内容          | 操作人        | 更新时间       |
| ---- | --- | ----------- | ---------- | ---------- |
| v0.1 | 创建  | 按路径拆分后的索引导航 | spec-login | 2026-04-26 |


## 文档同步规则

新增或变更认证路径时，须更新本表、对应单页文档、`func.md` 与 **[errors.md](./errors.md)**。