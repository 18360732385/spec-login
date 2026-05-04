# 用户登出

**功能描述：** 撤销当前 refresh（删除 Redis 键）。请求体字段 **`refresh_token`**（snake_case）。JWT 白名单，无需 `Authorization: Bearer`。  
**接口地址：** /api/v1/auth/logout  
**请求方式：** POST（`Content-Type: application/json`）

## 变更记录

| 版本 | 类型 | 内容 | 操作人 | 更新时间 |
|---|---|---|---|---|
| v0.1 | 创建 | 从合并文档拆分 | spec-login | 2026-04-26 |

## 功能逻辑

根据 refresh 明文定位并删除 Redis 中对应条目（实现细节见 `RefreshTokenStore`）。

### 请求参数

```json
{
  "refresh_token": "refresh-to-revoke"
}
```

| 参数名 | 类型 | 必填 | 说明 | 示例值 |
|---|---|---|---|---|
| refresh_token | string | 是 | 要撤销的 refresh 明文 | … |

### 响应参数

```json
{
  "code": 0,
  "message": "已登出",
  "data": {}
}
```

| 参数名 | 类型 | 必填 | 说明 | 示例值 |
|---|---|---|---|---|
| code | int | 是 | 0 | 0 |
| message | string | 是 | 已登出 | 已登出 |
| data | object | 是 | `{}` | {} |

### 接口字段与表字段映射

| 接口字段 | 表字段 | 说明 | 操作 |
|---|---|---|---|
| refresh_token | — | Redis 键删除 | 删除 |

## 可能错误

**[errors.md](./errors.md)**（若实现将异常映射为业务码时同步更新）。

## 文档同步规则

以下任一变更发生时，必须同步更新 API 文档：

- 入参结构变更
- 返回参数变更
- URL 地址变更
- 请求方式变更
- 接口内部发生数据库表字段操作逻辑变更

并同步 **`func.md`**、[refresh.md](./refresh.md)。
