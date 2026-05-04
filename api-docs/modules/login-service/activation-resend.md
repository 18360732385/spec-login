# 激活邮件重发

**功能描述：** 待激活用户再次请求激活邮件；需图形验证码与 Redis 限流（如 60s）。JWT 白名单，无需 `Authorization`。  
**接口地址：** /api/v1/auth/activation/resend  
**请求方式：** POST（`Content-Type: application/json`）

## 变更记录


| 版本   | 类型  | 内容      | 操作人        | 更新时间       |
| ---- | --- | ------- | ---------- | ---------- |
| v0.1 | 创建  | 从合并文档拆分 | spec-login | 2026-04-26 |


## 功能逻辑

校验验证码 → 邮箱定位用户 → 仅 `PENDING` 等允许状态发信；写入/轮换 `activation_tokens` 策略以实现为准。

### 请求参数

```json
{
  "email": "user@example.com",
  "captchaTicket": "ticket",
  "captchaAnswer": "AB12"
}
```


| 参数名           | 类型     | 必填  | 说明           | 示例值                                         |
| ------------- | ------ | --- | ------------ | ------------------------------------------- |
| email         | string | 是   | 邮箱           | [user@example.com](mailto:user@example.com) |
| captchaTicket | string | 是   | 图形验证码 ticket | …                                           |
| captchaAnswer | string | 是   | 明文答案         | AB12                                        |


### 响应参数

```json
{
  "code": 0,
  "message": "激活邮件已发送，请查收",
  "data": {}
}
```


| 参数名     | 类型     | 必填  | 说明   | 示例值      |
| ------- | ------ | --- | ---- | -------- |
| code    | int    | 是   | 0    | 0        |
| message | string | 是   | 文案   | 激活邮件已发送… |
| data    | object | 是   | `{}` | {}       |


### 接口字段与表字段映射


| 接口字段     | 表字段               | 说明    | 操作  |
| -------- | ----------------- | ----- | --- |
| email    | users.email       | 定位    | 查询  |
| （令牌行）    | activation_tokens | 新激活令牌 | 插入  |
| captcha* | —                 | Redis | 消费  |


## 可能错误

**[errors.md](./errors.md)**：`31001`、`31009`、用户状态相关等。

## 文档同步规则

以下任一变更发生时，必须同步更新 API 文档：

- 入参结构变更
- 返回参数变更
- URL 地址变更
- 请求方式变更
- 接口内部发生数据库表字段操作逻辑变更

并同步 `**func.md*`*、邮件模板、[register.md](./register.md)、[activation-complete.md](./activation-complete.md)。