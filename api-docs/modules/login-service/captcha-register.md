# 注册图形验证码

**功能描述：** 为注册流程生成图形验证码；答案存 Redis（哈希），响应 `ticket` + `imageBase64`（PNG Base64，无 `data:` 前缀）。JWT 白名单，无需 `Authorization`。  
**接口地址：** /api/v1/auth/captcha/register  
**请求方式：** GET

## 变更记录

| 版本 | 类型 | 内容 | 操作人 | 更新时间 |
|---|---|---|---|---|
| v0.1 | 创建 | 从合并文档拆分 | spec-login | 2026-04-26 |

## 功能逻辑

生成 ticket 与答案明文，将答案 SHA-256 写入 Redis TTL；返回 ticket 与 PNG Base64。`POST /api/v1/auth/register` 提交 `captchaTicket` / `captchaAnswer` 校验并消费（防重放）。

### 请求参数

无请求体；无 Query。

| 参数名 | 类型 | 必填 | 说明 | 示例值 |
|---|---|---|---|---|
| （无） | — | — | — | — |

### 响应参数

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "ticket": "a1b2c3d4e5f6…",
    "imageBase64": "iVBORw0KGgoAAAANSUhEUgAA…"
  }
}
```

| 参数名 | 类型 | 必填 | 说明 | 示例值 |
|---|---|---|---|---|
| code | int | 是 | 成功为 0 | 0 |
| message | string | 是 | 提示 | ok |
| data.ticket | string | 是 | 提交注册时原样带上 | … |
| data.imageBase64 | string | 是 | PNG Base64，无 data: 前缀 | iVBORw0… |

### 接口字段与表字段映射

| 接口字段 | 表字段 | 说明 | 操作 |
|---|---|---|---|
| data.ticket | — | Redis 验证码键组成部分 | 写/删 |
| （答案） | — | 仅存哈希于 Redis | 校验 |

## 可能错误

见 **[errors.md](./errors.md)**。成功路径 HTTP 200、`code=0`。

## 文档同步规则

以下任一变更发生时，必须同步更新 API 文档：

- 入参结构变更
- 返回参数变更
- URL 地址变更
- 请求方式变更
- 接口内部发生数据库表字段操作逻辑变更

并同步 **[register.md](./register.md)**、`func.md` 与 `CaptchaStore` 实现。
