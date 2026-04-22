## 1. 依赖与配置骨架

- [ ] 1.1 在 `pom.xml` 增加 MySQL 驱动、Flyway、Redis、JavaMail、JWT（如 Nimbus/jjwt）、BCrypt（`at.favre.lib:bcrypt`）、Testcontainers（MySQL+Redis）等依赖，版本与 Spring Boot 3.3 兼容
- [ ] 1.2 增加 `application-dev.yml` / 示例配置：`datasource`、`data.redis`、SMTP、`app.jwt.secret`、`app.frontend-base-url`、各 TTL 与成本因子
- [ ] 1.3 增加 `test` profile 下 Mail Mock 与 Redis/MySQL Testcontainers 基类（或 `@DynamicPropertySource`）确保 **`mvn -q test`** 可重复运行

## 2. 持久化与领域模型

- [ ] 2.1 编写 Flyway 脚本创建 **`users`**、**`activation_tokens`**、**`password_reset_tokens`**（索引、`DATETIME(3)`、`credential_version`）
- [ ] 2.2 实现持久化访问层（**MyBatis** 或 **Spring Data JDBC/JPA**，择一并写入 `func.md`）+ 实体与枚举 **`UserStatus`**，封装 email 规范化（trim+lower）
- [ ] 2.3 实现令牌生成与 **`token_hash`（SHA-256）** 校验工具，常量时间比对

## 3. Redis 与限流组件

- [ ] 3.1 封装 Redis Repository：`captcha:*`、`rl:activation_resend:*`、`fail_count:*`、`lock:*`、`refresh:*` 键读写与 TTL
- [ ] 3.2 实现图形验证码生成与校验（4 位字符、不区分大小写、点击刷新＝新 ticket），注册/登录/忘记密码分键前缀
- [ ] 3.3 实现登录失败计数与 **15 分钟**锁定、**3 次**后强制需要登录验证码策略

## 4. 邮件

- [ ] 4.1 配置 `JavaMailSender` 与 Thymeleaf/FreeMarker 模板（激活 24h、重置 1h 文案与按钮链接）
- [ ] 4.2 实现 `MailService`：异步或同步发送、错误映射为通用 **`BizException`**，禁止泄漏 SMTP 细节

## 5. JWT、密码与过滤器

- [ ] 5.1 实现 `JwtService`：签发/解析 access（HS256，`sub`/`cv`/`jti`/`exp`），密钥长度校验
- [ ] 5.2 实现 `PasswordHasher`（BCrypt cost=12）与注册/登录/重置中的使用
- [ ] 5.3 实现 `BearerJwtAuthenticationFilter` + 白名单路径匹配；`test` profile 注册 **`GET /api/v1/_test/protected`** 用于 401 断言
- [ ] 5.4 实现 refresh 签发、Redis 写入（含 **`familyId`**）、旋转与重用检测吊销策略

## 6. 业务服务与 Controller

- [ ] 6.1 实现注册、激活重发、激活完成、`POST /auth/login`、`/refresh`、`/logout`
- [ ] 6.2 实现忘记密码、重置密码（`credential_version++`、消费 reset token）
- [ ] 6.3 实现所有 `GET/POST` auth Controller，请求 DTO 校验（`jakarta.validation`），错误语义对齐产品文档
- [ ] 6.4 配置 CORS（允许 Origin 列表 + `Authorization`），与过滤器顺序无冲突

## 7. 文档与 func 同步

- [ ] 7.1 更新 `func.md` 登记新 Controller/Service/Mapper/Redis/Mail/Filter
- [ ] 7.2 为每个认证端点新增 `api-docs/modules/login-service/*.md`，冻结 captcha 返回形态（Base64 或 `image/png`）
- [ ] 7.3 扩展 `errors.md` 与 `ErrorCode`，与 `GlobalRestExceptionHandler` 行为一致

## 8. 测试与收尾

- [ ] 8.1 MockMvc/WebTestClient：注册成功、重复邮箱、验证码错误、登录成功/密码错误/未激活/锁定、refresh 旋转、重置后 refresh 失败
- [ ] 8.2 Testcontainers 集成测试覆盖 MySQL+Redis 至少一条 happy path（注册→激活→登录→refresh）
- [ ] 8.3 全量 `mvn -q test` 通过；在 `README` 或 `docs` 说明 CI 是否需要 Docker
