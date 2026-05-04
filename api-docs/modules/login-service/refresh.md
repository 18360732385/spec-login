# 刷新访问令牌

**功能描述：** 使用当前 refresh 明文换取**新** access + **新** refresh（旋转）；旧 refresh 作废。请求体字段 `**refresh_token`**（snake_case）。JWT 白名单，无需 `Authorization: Bearer`。  
**接口地址：** /api/v1/auth/refresh  
**请求方式：** POST（`Content-Type: application/json`）

## 变更记录


| 版本   | 类型  | 内容      | 操作人        | 更新时间       |
| ---- | --- | ------- | ---------- | ---------- |
| v0.1 | 创建  | 从合并文档拆分 | spec-login | 2026-04-26 |


## 功能逻辑

`getAndRemove` 读 Redis 元数据 → 校验未过期 → `UserRepository.findById` 对比 `credential_version` 与元数据 `cv` → 一致则写入新 refresh 并签发新 access；否则拒绝（如密码重置后 cv 已升）。

### 请求参数

```json
{
  "refresh_token": "current-refresh-plain"
}
```


| 参数名           | 类型     | 必填  | 说明                             | 示例值 |
| ------------- | ------ | --- | ------------------------------ | --- |
| refresh_token | string | 是   | 当前 refresh 明文（JSON snake_case） | …   |


### 响应参数

与 [login.md](./login.md) 成功 `data` 形状相同：`accessToken`、**新** `refreshToken`、`accessExpiresAtEpochSeconds`、`refreshExpiresAtEpochSeconds`。

### 接口字段与表字段映射


| 接口字段          | 表字段                      | 说明                             | 操作    |
| ------------- | ------------------------ | ------------------------------ | ----- |
| refresh_token | —                        | Redis `login:refresh:{sha256}` | 读/删/写 |
| meta.cv       | users.credential_version | 须一致                            | 查询    |


## 可能错误

**[errors.md](./errors.md)**：`31000` 等（无效/过期/版本不一致）。

## 文档同步规则

以下任一变更发生时，必须同步更新 API 文档：

- 入参结构变更
- 返回参数变更
- URL 地址变更
- 请求方式变更
- 接口内部发生数据库表字段操作逻辑变更

并同步 `**func.md`**、`RefreshTokenStore`、`SessionService`。