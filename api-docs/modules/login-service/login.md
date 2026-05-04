# 用户登录

**功能描述：** 校验账号密码与状态，颁发 access JWT 与 refresh（Redis，可旋转）。JWT 白名单，调用时**无需** `Authorization: Bearer`。  
**接口地址：** /api/v1/auth/login  
**请求方式：** POST（`Content-Type: application/json`）

## 变更记录


| 版本   | 类型  | 内容      | 操作人        | 更新时间       |
| ---- | --- | ------- | ---------- | ---------- |
| v0.1 | 创建  | 从合并文档拆分 | spec-login | 2026-04-26 |


## 功能逻辑

锁定检查 → 失败次数 ≥ 阈值则校验 [captcha-login.md](./captcha-login.md) 验证码 → 校验密码与 `users.status` → 成功签发 token 对并写 Redis。

### 请求参数

```json
{
  "email": "user@example.com",
  "password": "abcd1234",
  "rememberMe": false,
  "captchaTicket": "optional",
  "captchaAnswer": "optional"
}
```


| 参数名           | 类型      | 必填  | 说明              | 示例值                                         |
| ------------- | ------- | --- | --------------- | ------------------------------------------- |
| email         | string  | 是   | 邮箱              | [user@example.com](mailto:user@example.com) |
| password      | string  | 是   | 密码              | abcd1234                                    |
| rememberMe    | boolean | 否   | 长/短 refresh TTL | false                                       |
| captchaTicket | string  | 条件  | 失败 ≥3 次时必填      | …                                           |
| captchaAnswer | string  | 条件  | 与 ticket 成对     | AB12                                        |


### 响应参数

```json
{
  "code": 0,
  "message": "登录成功",
  "data": {
    "accessToken": "eyJ…",
    "refreshToken": "url-safe-random",
    "accessExpiresAtEpochSeconds": 1710000000,
    "refreshExpiresAtEpochSeconds": 1710086400
  }
}
```


| 参数名                               | 类型     | 必填  | 说明                       | 示例值  |
| --------------------------------- | ------ | --- | ------------------------ | ---- |
| data.accessToken                  | string | 是   | JWT access               | eyJ… |
| data.refreshToken                 | string | 是   | 明文 refresh（响应 camelCase） | …    |
| data.accessExpiresAtEpochSeconds  | long   | 是   | Unix 秒                   |      |
| data.refreshExpiresAtEpochSeconds | long   | 是   | Unix 秒                   |      |


### 接口字段与表字段映射


| 接口字段     | 表字段                      | 说明                      | 操作  |
| -------- | ------------------------ | ----------------------- | --- |
| email    | users.email              | 定位                      | 查询  |
| password | users.password_hash      | 校验                      | 验证  |
| （计数）     | —                        | Redis LoginAttemptStore | 读/写 |
| JWT cv   | users.credential_version | claim                   | 读   |


## 可能错误

**[errors.md](./errors.md)**：`31005`、`31006`、`31003`、`31004`、`31001` 等。

## 文档同步规则

以下任一变更发生时，必须同步更新 API 文档：

- 入参结构变更
- 返回参数变更
- URL 地址变更
- 请求方式变更
- 接口内部发生数据库表字段操作逻辑变更

并同步 `**func.md`**、[refresh.md](./refresh.md)、[captcha-login.md](./captcha-login.md)。