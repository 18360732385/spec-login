# 登录图形验证码

**功能描述：** 为登录流程生成图形验证码；当某邮箱登录失败次数达到阈值后，`POST /api/v1/auth/login` 须携带本接口获取的 `captchaTicket` / `captchaAnswer`。JWT 白名单，无需 `Authorization`。  
**接口地址：** /api/v1/auth/captcha/login  
**请求方式：** GET

## 变更记录

| 版本 | 类型 | 内容 | 操作人 | 更新时间 |
|---|---|---|---|---|
| v0.1 | 创建 | 从合并文档拆分 | spec-login | 2026-04-26 |

## 功能逻辑

同 [captcha-register.md](./captcha-register.md)，区别为 Redis 键空间/消费入口对应「登录」验证码，由 `CaptchaStore` 区分实现。

### 请求参数

无请求体；无 Query。

| 参数名 | 类型 | 必填 | 说明 | 示例值 |
|---|---|---|---|---|
| （无） | — | — | — | — |

### 响应参数

形状与 [captcha-register.md](./captcha-register.md) 成功响应一致（`ticket`、`imageBase64`）。

### 接口字段与表字段映射

同注册验证码：不落库，仅存 Redis。详见 **[captcha-register.md](./captcha-register.md)** 映射表。

## 可能错误

见 **[errors.md](./errors.md)**。成功路径 HTTP 200、`code=0`。

## 文档同步规则

以下任一变更发生时，必须同步更新 API 文档：

- 入参结构变更
- 返回参数变更
- URL 地址变更
- 请求方式变更
- 接口内部发生数据库表字段操作逻辑变更

并同步 **[login.md](./login.md)**、`func.md`。
