# 用户注册

**功能描述：** 新用户提交邮箱、密码与注册图形验证码；通过后写入待激活用户、激活令牌并发激活邮件。JWT 白名单，无需 `Authorization`。  
**接口地址：** /api/v1/auth/register  
**请求方式：** POST（`Content-Type: application/json`）

## 变更记录


| 版本   | 类型  | 内容      | 操作人        | 更新时间       |
| ---- | --- | ------- | ---------- | ---------- |
| v0.1 | 创建  | 从合并文档拆分 | spec-login | 2026-04-26 |


## 功能逻辑

密码策略与确认一致 → 校验并消费 [captcha-register.md](./captcha-register.md) 所获验证码 → 邮箱规范化查重 → BCrypt → 插入 `users`（待激活）、`activation_tokens`（token 哈希）→ 发信（链接 query `token` 与 [activation-complete.md](./activation-complete.md) 一致）。

### 请求参数

```json
{
  "email": "user@example.com",
  "password": "abcd1234",
  "confirmPassword": "abcd1234",
  "captchaTicket": "ticket-from-captcha-register",
  "captchaAnswer": "AB12"
}
```


| 参数名             | 类型     | 必填  | 说明            | 示例值                                         |
| --------------- | ------ | --- | ------------- | ------------------------------------------- |
| email           | string | 是   | 邮箱            | [user@example.com](mailto:user@example.com) |
| password        | string | 是   | 密码（31011）     | abcd1234                                    |
| confirmPassword | string | 是   | 与 password 一致 | abcd1234                                    |
| captchaTicket   | string | 是   | 注册验证码 ticket  | …                                           |
| captchaAnswer   | string | 是   | 验证码明文         | AB12                                        |


### 响应参数

```json
{
  "code": 0,
  "message": "注册成功，请查收激活邮件完成账户激活",
  "data": {}
}
```


| 参数名     | 类型     | 必填  | 说明    | 示例值   |
| ------- | ------ | --- | ----- | ----- |
| code    | int    | 是   | 成功为 0 | 0     |
| message | string | 是   | 产品文案  | 注册成功… |
| data    | object | 是   | `{}`  | {}    |


### 接口字段与表字段映射


| 接口字段     | 表字段                          | 说明          | 操作    |
| -------- | ---------------------------- | ----------- | ----- |
| email    | users.email                  | 规范化唯一       | 插入    |
| password | users.password_hash          | BCrypt      | 插入    |
| （状态）     | users.status                 | 待激活         | 插入    |
| （令牌）     | activation_tokens.token_hash | SHA-256(明文) | 插入    |
| captcha* | —                            | Redis       | 校验并消费 |


## 可能错误

**[errors.md](./errors.md)**：`31001`、`31002`、`31011`、`31012`、`31010` 等。

## 文档同步规则

以下任一变更发生时，必须同步更新 API 文档：

- 入参结构变更
- 返回参数变更
- URL 地址变更
- 请求方式变更
- 接口内部发生数据库表字段操作逻辑变更

并同步 `**func.md*`*、`MailService`、[activation-resend.md](./activation-resend.md)、[activation-complete.md](./activation-complete.md)。