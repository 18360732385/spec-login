# 重置密码

**功能描述：** 使用邮件中的明文 `token` 设置新密码；更新 `users.password_hash` 并 **`credential_version` 递增**，使旧 refresh 在刷新时因 cv 不一致而失败。JWT 白名单，无需 `Authorization`。  
**接口地址：** /api/v1/auth/password/reset  
**请求方式：** POST（`Content-Type: application/json`）

## 变更记录

| 版本 | 类型 | 内容 | 操作人 | 更新时间 |
|---|---|---|---|---|
| v0.1 | 创建 | 从合并文档拆分 | spec-login | 2026-04-26 |

## 功能逻辑

密码策略与确认 → `token` SHA-256 查 `password_reset_tokens` 有效行 → 更新密码哈希 → `bumpCredentialVersion` → `markUsed`。

### 请求参数

```json
{
  "token": "plain-token-from-email",
  "newPassword": "newpwd12",
  "confirmPassword": "newpwd12"
}
```

| 参数名 | 类型 | 必填 | 说明 | 示例值 |
|---|---|---|---|---|
| token | string | 是 | 邮件明文令牌 | … |
| newPassword | string | 是 | 新密码（31011） | newpwd12 |
| confirmPassword | string | 是 | 与 newPassword 一致 | newpwd12 |

### 响应参数

```json
{
  "code": 0,
  "message": "密码重置成功",
  "data": {}
}
```

| 参数名 | 类型 | 必填 | 说明 | 示例值 |
|---|---|---|---|---|
| code | int | 是 | 0 | 0 |
| message | string | 是 | 与实现一致 | 密码重置成功 |
| data | object | 是 | `{}` | {} |

### 接口字段与表字段映射

| 接口字段 | 表字段 | 说明 | 操作 |
|---|---|---|---|
| token → hash | password_reset_tokens.token_hash | 查有效 | 查询 |
| newPassword | users.password_hash | BCrypt | 更新 |
| （cv） | users.credential_version | +1 | 更新 |
| （used） | password_reset_tokens.used_at | 标记 | 更新 |

## 可能错误

**[errors.md](./errors.md)**：`31011`、`31012`、`31013` 等。

## 文档同步规则

以下任一变更发生时，必须同步更新 API 文档：

- 入参结构变更
- 返回参数变更
- URL 地址变更
- 请求方式变更
- 接口内部发生数据库表字段操作逻辑变更

并同步 **`func.md`**、[password-forgot.md](./password-forgot.md)、`PasswordRecoveryService`。
