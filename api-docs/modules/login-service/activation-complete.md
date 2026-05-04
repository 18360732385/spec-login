# 完成账户激活

**功能描述：** 用户点击邮件链接，携带明文 `token` 完成激活。JWT 白名单，无需 `Authorization`。  
**接口地址：** /api/v1/auth/activation/complete  
**请求方式：** GET

## 变更记录


| 版本   | 类型  | 内容      | 操作人        | 更新时间       |
| ---- | --- | ------- | ---------- | ---------- |
| v0.1 | 创建  | 从合并文档拆分 | spec-login | 2026-04-26 |


## 功能逻辑

对 `token` 做 SHA-256 查 `activation_tokens`；校验未过期、未使用；将 `users.status` 置为已激活并 `markUsed`。

### 请求参数

Query：`token`（邮件链接明文，与 `MailService` 与 [register.md](./register.md) 约定一致）。


| 参数名   | 类型     | 必填  | 说明         | 示例值 |
| ----- | ------ | --- | ---------- | --- |
| token | string | 是   | 激活明文 token | …   |


无请求体。

### 响应参数

```json
{
  "code": 0,
  "message": "账户激活成功，请登录",
  "data": {}
}
```


| 参数名     | 类型     | 必填  | 说明   | 示例值     |
| ------- | ------ | --- | ---- | ------- |
| code    | int    | 是   | 0    | 0       |
| message | string | 是   | 文案   | 账户激活成功… |
| data    | object | 是   | `{}` | {}      |


### 接口字段与表字段映射


| 接口字段         | 表字段                          | 说明   | 操作  |
| ------------ | ---------------------------- | ---- | --- |
| token → hash | activation_tokens.token_hash | 查有效行 | 查询  |
| （状态）         | users.status                 | 已激活  | 更新  |
| （used）       | activation_tokens.used_at    | 已用   | 更新  |


## 可能错误

**[errors.md](./errors.md)**：`31007`、`31008` 等。

## 文档同步规则

以下任一变更发生时，必须同步更新 API 文档：

- 入参结构变更
- 返回参数变更
- URL 地址变更
- 请求方式变更
- 接口内部发生数据库表字段操作逻辑变更

并同步 `**func.md`**、邮件模板、[register.md](./register.md)。