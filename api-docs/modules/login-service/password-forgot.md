# 申请密码重置邮件

**功能描述：** 校验忘记密码图形验证码；若邮箱存在且为活跃用户则发重置邮件。**对外始终** `code=0` 与固定成功文案（防枚举）。JWT 白名单，无需 `Authorization`。  
**接口地址：** /api/v1/auth/password/forgot  
**请求方式：** POST（`Content-Type: application/json`）

## 变更记录

| 版本 | 类型 | 内容 | 操作人 | 更新时间 |
|---|---|---|---|---|
| v0.1 | 创建 | 从合并文档拆分 | spec-login | 2026-04-26 |

## 功能逻辑

消费 [captcha-forgot-password.md](./captcha-forgot-password.md) 验证码 → 查用户；不存在或非 `ACTIVE` 则不发信但仍返回成功文案。

### 请求参数

```json
{
  "email": "user@example.com",
  "captchaTicket": "from-captcha-forgot-password",
  "captchaAnswer": "AB12"
}
```

| 参数名 | 类型 | 必填 | 说明 | 示例值 |
|---|---|---|---|---|
| email | string | 是 | 邮箱 | user@example.com |
| captchaTicket | string | 是 | 忘记密码验证码 ticket | … |
| captchaAnswer | string | 是 | 明文 | AB12 |

### 响应参数

```json
{
  "code": 0,
  "message": "重置邮件已发送，请查收",
  "data": {}
}
```

| 参数名 | 类型 | 必填 | 说明 | 示例值 |
|---|---|---|---|---|
| code | int | 是 | 恒为成功壳 0 | 0 |
| message | string | 是 | 固定文案 | 重置邮件已发送，请查收 |
| data | object | 是 | `{}` | {} |

### 接口字段与表字段映射

| 接口字段 | 表字段 | 说明 | 操作 |
|---|---|---|---|
| email | users.email | 条件发信 | 查询 |
| （行） | password_reset_tokens | 插入哈希 | 插入 |
| captcha* | — | Redis | 消费 |

## 可能错误

**[errors.md](./errors.md)**：`31001`、`31009`、`31010`（发送失败时）等。

## 文档同步规则

以下任一变更发生时，必须同步更新 API 文档：

- 入参结构变更
- 返回参数变更
- URL 地址变更
- 请求方式变更
- 接口内部发生数据库表字段操作逻辑变更

并同步 **`func.md`**、[captcha-forgot-password.md](./captcha-forgot-password.md)、[password-reset.md](./password-reset.md)。
