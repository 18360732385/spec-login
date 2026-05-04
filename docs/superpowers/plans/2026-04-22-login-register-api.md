# login-register-api Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **执行状态（2026-04-26）：** Task 1–16 对应实现与文档已在仓库落地；默认 `mvn -q test` 通过；需 Docker 的集成/E2E 使用 `mvn test -Pdocker-it`。下列 **Step 11.4 / 12.4 / 13.3** 已勾选；**Task 16.1** 已按路径拆分为独立 md + `auth-index.md`；其余步骤可按本地验证结果自行改为 `[x]`。

**Goal:** 在现有 `login-service` 骨架上实现《登录注册功能需求文档 v1.0》对应的 **纯 REST 认证域**（`/api/v1/auth/**`），技术栈为 **JWT access（HS256）+ Redis refresh（旋转与 family）+ MySQL 8（Flyway）+ 邮件**，并遵守 `docs/superpowers/specs/2026-04-22-login-register-api-design.md`（**零 Spring Security 配置**）。

**Architecture:** Controller 只做入参校验与 `ApiResponse` 封装；业务在 `service.auth` 分包；**`JdbcTemplate` 仓储**（显式 SQL，避免引入 ORM 学习成本）；Redis 用 `StringRedisTemplate`；**`BearerJwtAuthenticationFilter`** 处理白名单与 401；**`PasswordHasher`** 封装 `at.favre.lib:bcrypt`；**`JwtService`** 封装 Nimbus JOSE 签发/解析 access；**refresh** 为随机串 + `login:refresh:{jti}` 哈希索引（jti 存 JWT refresh 子令牌或独立 UUID，设计允许：本计划采用 **refresh 本体为 URL-safe 随机串**，Redis 存 `sha256(refresh)` → 元数据，避免日志泄露明文）。

**Tech Stack:** Java 17、Spring Boot **3.3.6**、Flyway、**`mysql-connector-j`**、`spring-boot-starter-jdbc`、`spring-boot-starter-data-redis`、`spring-boot-starter-mail`、`com.nimbusds:nimbus-jose-jwt`、`at.favre.lib:bcrypt`、`spring-boot-starter-test`、**Testcontainers**（`mysql`、`redis`）。**不引入** `spring-boot-starter-security`。

**HTTP 与错误策略（冻结）：**与当前骨架一致——**`BizException`/`BaseApiException` 走 `GlobalRestExceptionHandler`**，HTTP 状态取 `ErrorCode.getHttpStatus()`，body 为 `ApiResponse`；**JWT Filter 内 401** 使用同一 JSON 形状（`ApiResponse.fail(...)` + `ObjectMapper` 写 response），`code` 新增 **`31000` UNAUTHORIZED**（见 Task 2）。

---

## 文件结构（创建 / 修改一览）


| 路径                                                                             | 职责                                                           |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| `pom.xml`                                                                      | 增加 JDBC、MySQL、Flyway、Redis、Mail、Nimbus、BCrypt、Testcontainers |
| `src/main/resources/application.yml`                                           | 默认占位；激活 `dev`/`docker` profile 时填真实连接                        |
| `src/main/resources/application-test.yml`                                      | `test`：Testcontainers 或嵌入式替代（本计划默认 **Testcontainers**）       |
| `src/main/resources/db/migration/V1__auth_schema.sql`                          | 三表 DDL                                                       |
| `src/main/java/com/ai/spec/login/config/AuthProperties.java`                   | `app.jwt.`*、`app.frontend-base-url`、TTL、BCrypt cost          |
| `src/main/java/com/ai/spec/login/config/RedisConfig.java`                      | `StringRedisTemplate` + 序列化                                  |
| `src/main/java/com/ai/spec/login/config/WebAuthConfig.java`                    | CORS、`FilterRegistrationBean` 顺序                             |
| `src/main/java/com/ai/spec/login/enums/ErrorCode.java`                         | 扩展 31xxx 认证业务码 + `31000`                                     |
| `src/main/java/com/ai/spec/login/enums/UserStatus.java`                        | `PENDING_ACTIVATION`/`ACTIVE`/`DISABLED`                     |
| `src/main/java/com/ai/spec/login/model/entity/UserRow.java`                    | DB 行映射（或与 `model/persistence` 分包）                            |
| `src/main/java/com/ai/spec/login/model/entity/TokenRow.java`                   | 激活/重置令牌行（或两独立类）                                              |
| `src/main/java/com/ai/spec/login/repository/UserRepository.java`               | `JdbcTemplate` CRUD                                          |
| `src/main/java/com/ai/spec/login/repository/ActivationTokenRepository.java`    | 插入/按 hash 查/消费                                               |
| `src/main/java/com/ai/spec/login/repository/PasswordResetTokenRepository.java` | 同上                                                           |
| `src/main/java/com/ai/spec/login/security/JwtService.java`                     | access 签发/解析                                                 |
| `src/main/java/com/ai/spec/login/security/PasswordHasher.java`                 | BCrypt                                                       |
| `src/main/java/com/ai/spec/login/security/BearerJwtAuthenticationFilter.java`  | 白名单 + 401 + `request.setAttribute("userId", ...)`            |
| `src/main/java/com/ai/spec/login/redis/RedisKeys.java`                         | `login:` 前缀常量                                                |
| `src/main/java/com/ai/spec/login/redis/CaptchaStore.java`                      | ticket→答案哈希                                                  |
| `src/main/java/com/ai/spec/login/redis/LoginAttemptStore.java`                 | fail_count、lock                                              |
| `src/main/java/com/ai/spec/login/redis/ActivationResendLimiter.java`           | 60s                                                          |
| `src/main/java/com/ai/spec/login/redis/RefreshTokenStore.java`                 | family + 旋转 + 吊销族                                            |
| `src/main/java/com/ai/spec/login/util/SecureTokens.java`                       | `randomUrlToken()`、`sha256Hex(String)`、`constantTimeEquals`  |
| `src/main/java/com/ai/spec/login/service/mail/MailService.java`                | 激活/重置模板发送                                                    |
| `src/main/java/com/ai/spec/login/service/auth/CaptchaService.java`             | 生成 PNG/Base64（**冻结：JSON Base64**，见 Task 6）                   |
| `src/main/java/com/ai/spec/login/service/auth/RegistrationService.java`        | 注册 + 写 activation token + 发信                                 |
| `src/main/java/com/ai/spec/login/service/auth/ActivationService.java`          | 重发、完成激活                                                      |
| `src/main/java/com/ai/spec/login/service/auth/SessionService.java`             | 登录、refresh、logout                                            |
| `src/main/java/com/ai/spec/login/service/auth/PasswordRecoveryService.java`    | forgot + reset                                               |
| `src/main/java/com/ai/spec/login/controller/auth/CaptchaAuthController.java`   | 三个 GET captcha                                               |
| `src/main/java/com/ai/spec/login/controller/auth/RegistrationController.java`  | `POST /register`                                             |
| `src/main/java/com/ai/spec/login/controller/auth/ActivationController.java`    | resend + complete                                            |
| `src/main/java/com/ai/spec/login/controller/auth/SessionController.java`       | login/refresh/logout                                         |
| `src/main/java/com/ai/spec/login/controller/auth/PasswordAuthController.java`  | forgot + reset                                               |
| `src/main/java/com/ai/spec/login/controller/TestAuthProtectedController.java`  | `@Profile("test")` `GET /api/v1/_test/protected`             |
| `src/main/java/com/ai/spec/login/model/dto/auth/*.java`                        | 请求/响应 DTO                                                    |
| `src/main/resources/templates/mail/*.html`                                     | 邮件正文（Thymeleaf）                                              |
| `src/test/java/com/ai/spec/login/support/MySqlRedisContainers.java`            | 静态容器字段                                                       |
| `src/test/java/com/ai/spec/login/AuthIntegrationTest.java`                     | 注册→激活→登录→refresh                                             |
| `src/test/java/com/ai/spec/login/AuthMvcTest.java`                             | MockMvc + MockBean 分层单测（按你拆分）                                |
| `func.md`                                                                      | 登记                                                           |
| `api-docs/modules/login-service/*.md`                                          | 各端点 + `errors.md`                                            |
| `README.md` / `README.zh.md`                                                   | 增加「`mvn test` 需要 Docker」一句                                   |


---

### Task 1: Maven 依赖增量

**Files:**

- Modify: `pom.xml`
- **Step 1.1：在 `<dependencies>` 内追加下列依赖（保留原有依赖不动）**

```xml
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-jdbc</artifactId>
        </dependency>
        <dependency>
            <groupId>com.mysql</groupId>
            <artifactId>mysql-connector-j</artifactId>
            <scope>runtime</scope>
        </dependency>
        <dependency>
            <groupId>org.flywaydb</groupId>
            <artifactId>flyway-core</artifactId>
        </dependency>
        <dependency>
            <groupId>org.flywaydb</groupId>
            <artifactId>flyway-mysql</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-redis</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-mail</artifactId>
        </dependency>
        <dependency>
            <groupId>com.nimbusds</groupId>
            <artifactId>nimbus-jose-jwt</artifactId>
            <version>9.37.3</version>
        </dependency>
        <dependency>
            <groupId>at.favre.lib</groupId>
            <artifactId>bcrypt</artifactId>
            <version>0.10.2</version>
        </dependency>
        <dependency>
            <groupId>org.testcontainers</groupId>
            <artifactId>junit-jupiter</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>org.testcontainers</groupId>
            <artifactId>mysql</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>org.testcontainers</groupId>
            <artifactId>testcontainers</artifactId>
            <scope>test</scope>
        </dependency>
```

- **Step 1.2：验证依赖树**

Run: `mvn -q -DskipTests dependency:resolve`  
Expected: **BUILD SUCCESS**

- **Step 1.3：提交**

```bash
git add pom.xml
git commit -m "build: add jdbc flyway mysql redis mail jwt bcrypt testcontainers"
```

---

### Task 2: `ErrorCode` 扩展（认证域）

**Files:**

- Modify: `src/main/java/com/ai/spec/login/enums/ErrorCode.java`
- **Step 2.1：在枚举常量列表中 `BIZ_SAMPLE` 之后追加（保持分段 31xxx）**

```java
    UNAUTHORIZED(31000, "未授权或令牌无效", HttpStatus.UNAUTHORIZED),

    CAPTCHA_INVALID(31001, "验证码错误", HttpStatus.BAD_REQUEST),
    EMAIL_ALREADY_REGISTERED(31002, "该邮箱已被注册", HttpStatus.BAD_REQUEST),
    ACCOUNT_NOT_ACTIVATED(31003, "账户未激活，请检查邮箱激活邮件", HttpStatus.BAD_REQUEST),
    ACCOUNT_DISABLED(31004, "账户无法登录，请联系客服", HttpStatus.FORBIDDEN),
    LOGIN_LOCKED(31005, "登录尝试过多，请15分钟后再试", HttpStatus.TOO_MANY_REQUESTS),
    INVALID_EMAIL_OR_PASSWORD(31006, "邮箱或密码错误", HttpStatus.BAD_REQUEST),
    ACTIVATION_TOKEN_INVALID(31007, "激活链接无效或已过期", HttpStatus.BAD_REQUEST),
    ACTIVATION_TOKEN_USED(31008, "账户已激活，请直接登录", HttpStatus.BAD_REQUEST),
    PASSWORD_RESET_THROTTLED(31009, "邮件发送过于频繁，请稍后再试", HttpStatus.TOO_MANY_REQUESTS),
    MAIL_SEND_FAILED(31010, "邮件发送失败，请稍后重试", HttpStatus.BAD_REQUEST),
    PASSWORD_POLICY(31011, "密码需8-20位，且包含字母和数字", HttpStatus.BAD_REQUEST),
    PASSWORD_MISMATCH(31012, "两次输入的密码不一致", HttpStatus.BAD_REQUEST),
```

- **Step 2.2：同步 `api-docs/modules/login-service/errors.md`**

在「错误码分段」表下增加 **31xxx** 行表，逐条解释上列枚举的 `code`/`HTTP`/用户可见语义。

- **Step 2.3：运行编译**

Run: `mvn -q -DskipTests compile`  
Expected: **BUILD SUCCESS**

- **Step 2.4：提交**

```bash
git add src/main/java/com/ai/spec/login/enums/ErrorCode.java api-docs/modules/login-service/errors.md
git commit -m "feat(auth): extend ErrorCode and errors.md for auth domain"
```

---

### Task 3: Flyway 初始化 schema

**Files:**

- Create: `src/main/resources/db/migration/V1__auth_schema.sql`
- **Step 3.1：写入 DDL（utf8mb4 + DATETIME(3)）**

```sql
CREATE TABLE users (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    status TINYINT NOT NULL COMMENT '1=PENDING_ACTIVATION,2=ACTIVE,3=DISABLED',
    credential_version INT UNSIGNED NOT NULL DEFAULT 0,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    UNIQUE KEY uk_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE activation_tokens (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    token_hash CHAR(64) NOT NULL,
    expires_at DATETIME(3) NOT NULL,
    used_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL,
    KEY idx_activation_user (user_id, used_at, expires_at),
    CONSTRAINT fk_activation_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE password_reset_tokens (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    token_hash CHAR(64) NOT NULL,
    expires_at DATETIME(3) NOT NULL,
    used_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL,
    KEY idx_pwdreset_user (user_id, used_at, expires_at),
    CONSTRAINT fk_pwdreset_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

- **Step 3.2：在 `src/main/resources/application-test.yml` 启用 flyway 且指向 Testcontainers JDBC URL（见 Task 4 动态属性）；先写占位：**

```yaml
spring:
  flyway:
    enabled: true
    locations: classpath:db/migration
```

- **Step 3.3：提交**

```bash
git add src/main/resources/db/migration/V1__auth_schema.sql src/main/resources/application-test.yml
git commit -m "db: add flyway V1 auth schema"
```

---

### Task 4: 配置与 Testcontainers 动态数据源

**Files:**

- Modify: `src/main/resources/application.yml`
- Create: `src/main/resources/application-test.yml`（若 Task 3 已创建则合并）
- Create: `src/test/java/com/ai/spec/login/support/ContainersExtension.java`（或 JUnit 5 `@Testcontainers` 基类）
- **Step 4.1：在 `application.yml` 增加（值由环境覆盖）**

```yaml
spring:
  datasource:
    url: jdbc:mysql://localhost:3306/login?useUnicode=true&characterEncoding=utf8&serverTimezone=UTC
    username: login
    password: login
  data:
    redis:
      host: localhost
      port: 6379
  mail:
    host: localhost
    port: 1025
    properties:
      mail.smtp.auth: false

app:
  jwt:
    issuer: login-service
    access-ttl-minutes: 15
    secret: "change-me-use-at-least-32-bytes-secret-key-material!!"
  frontend-base-url: http://localhost:5173
  captcha-ttl-seconds: 180
  activation-token-ttl-hours: 24
  reset-token-ttl-hours: 1
  bcrypt-cost: 12
  refresh-ttl-remember-hours: 168
  refresh-ttl-session-hours: 8
```

- **Step 4.2：测试基类 `AbstractContainerIT.java`（完整文件）**

```java
package com.ai.spec.login.support;

import org.junit.jupiter.api.Tag;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

@Tag("docker")
@Testcontainers
public abstract class AbstractContainerIT {

    @Container
    static final MySQLContainer<?> MYSQL = new MySQLContainer<>(DockerImageName.parse("mysql:8.4"))
            .withDatabaseName("login")
            .withUsername("login")
            .withPassword("login");

    @Container
    static final GenericContainer<?> REDIS = new GenericContainer<>(DockerImageName.parse("redis:7.4-alpine"))
            .withExposedPorts(6379);

    @DynamicPropertySource
    static void props(DynamicPropertyRegistry r) {
        r.add("spring.datasource.url", MYSQL::getJdbcUrl);
        r.add("spring.datasource.username", MYSQL::getUsername);
        r.add("spring.datasource.password", MYSQL::getPassword);
        r.add("spring.data.redis.host", REDIS::getHost);
        r.add("spring.data.redis.port", () -> String.valueOf(REDIS.getMappedPort(6379)));
    }
}
```

- **Step 4.3：运行（需本机 Docker）**

Run: `mvn -q test -Dtest=DoesNotExist`（占位，避免无测试失败）；待 Task 15 有测试类后改 `mvn -q test`  
Expected: 当前步可先 `mvn -q -DskipTests compile`

- **Step 4.4：提交**

```bash
git add src/main/resources/application.yml src/main/resources/application-test.yml src/test/java/com/ai/spec/login/support/AbstractContainerIT.java
git commit -m "chore: add datasource redis mail jwt properties and testcontainers base"
```

---

### Task 5: `AuthProperties` + `SecureTokens`

**Files:**

- Create: `src/main/java/com/ai/spec/login/config/AuthProperties.java`
- Create: `src/main/java/com/ai/spec/login/util/SecureTokens.java`
- Modify: `src/main/java/com/ai/spec/login/LoginServiceApplication.java`（加 `@EnableConfigurationProperties(AuthProperties.class)`）
- **Step 5.1：`AuthProperties.java`（完整）**

```java
package com.ai.spec.login.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

@Validated
@ConfigurationProperties(prefix = "app")
public record AuthProperties(
        @NotBlank String frontendBaseUrl,
        Jwt jwt,
        @Min(60) @Max(900) int captchaTtlSeconds,
        @Min(1) @Max(72) int activationTokenTtlHours,
        @Min(1) @Max(24) int resetTokenTtlHours,
        @Min(4) @Max(15) int bcryptCost,
        @Min(1) @Max(24 * 14) int refreshTtlRememberHours,
        @Min(1) @Max(48) int refreshTtlSessionHours
) {
    public record Jwt(
            @NotBlank String issuer,
            @Min(1) @Max(120) int accessTtlMinutes,
            @NotBlank String secret
    ) {}
}
```

- **Step 5.2：`SecureTokens.java`（完整）**

```java
package com.ai.spec.login.util;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.HexFormat;

public final class SecureTokens {
    private static final SecureRandom RNG = new SecureRandom();
    private static final char[] ALPHANUM = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".toCharArray();

    private SecureTokens() {}

    public static String randomUrlToken(int bytes) {
        byte[] buf = new byte[bytes];
        RNG.nextBytes(buf);
        return HexFormat.of().formatHex(buf);
    }

    public static String randomCaptchaText(int len) {
        StringBuilder sb = new StringBuilder(len);
        for (int i = 0; i < len; i++) {
            sb.append(ALPHANUM[RNG.nextInt(ALPHANUM.length)]);
        }
        return sb.toString();
    }

    public static String sha256Hex(String raw) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(raw.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    public static boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null) {
            return false;
        }
        byte[] x = a.getBytes(StandardCharsets.UTF_8);
        byte[] y = b.getBytes(StandardCharsets.UTF_8);
        if (x.length != y.length) {
            return false;
        }
        int r = 0;
        for (int i = 0; i < x.length; i++) {
            r |= x[i] ^ y[i];
        }
        return r == 0;
    }
}
```

- **Step 5.3：`mvn -q -DskipTests compile`**

Expected: **BUILD SUCCESS**

- **Step 5.4：提交**

```bash
git add src/main/java/com/ai/spec/login/config/AuthProperties.java src/main/java/com/ai/spec/login/util/SecureTokens.java src/main/java/com/ai/spec/login/LoginServiceApplication.java
git commit -m "feat(auth): add AuthProperties and SecureTokens"
```

---

### Task 6: `PasswordHasher` 与 `JwtService`

**Files:**

- Create: `src/main/java/com/ai/spec/login/security/PasswordHasher.java`
- Create: `src/main/java/com/ai/spec/login/security/JwtService.java`
- **Step 6.1：`PasswordHasher.java`（完整）**

```java
package com.ai.spec.login.security;

import at.favre.lib.crypto.bcrypt.BCrypt;
import com.ai.spec.login.config.AuthProperties;
import org.springframework.stereotype.Component;

@Component
public class PasswordHasher {
    private final int cost;

    public PasswordHasher(AuthProperties props) {
        this.cost = props.bcryptCost();
    }

    public String hash(String rawPassword) {
        return BCrypt.withDefaults().hashToString(cost, rawPassword.toCharArray());
    }

    public boolean verify(String rawPassword, String bcryptHash) {
        BCrypt.Result r = BCrypt.verifyer().verify(rawPassword.toCharArray(), bcryptHash);
        return r.verified;
    }
}
```

- **Step 6.2：`JwtService.java`（完整：签发 + 解析 + 校验 `cv`）**

```java
package com.ai.spec.login.security;

import com.ai.spec.login.config.AuthProperties;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.crypto.MACVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Date;
import java.util.UUID;

@Service
public class JwtService {
    private final AuthProperties props;

    public JwtService(AuthProperties props) {
        if (props.jwt().secret().length() < 32) {
            throw new IllegalStateException("app.jwt.secret must be at least 32 chars");
        }
        this.props = props;
    }

    public String issueAccess(long userId, int credentialVersion) throws Exception {
        Instant now = Instant.now();
        Instant exp = now.plusSeconds(props.jwt().accessTtlMinutes() * 60L);
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .issuer(props.jwt().issuer())
                .subject(String.valueOf(userId))
                .jwtID(UUID.randomUUID().toString())
                .issueTime(Date.from(now))
                .expirationTime(Date.from(exp))
                .claim("cv", credentialVersion)
                .build();
        SignedJWT jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.HS256), claims);
        jwt.sign(new MACSigner(props.jwt().secret().getBytes()));
        return jwt.serialize();
    }

    public ParsedAccess parseAndVerify(String bearerToken) throws Exception {
        SignedJWT jwt = SignedJWT.parse(bearerToken);
        if (!jwt.verify(new MACVerifier(props.jwt().secret().getBytes()))) {
            throw new IllegalArgumentException("bad signature");
        }
        JWTClaimsSet c = jwt.getJWTClaimsSet();
        if (c.getExpirationTime() == null || !c.getExpirationTime().toInstant().isAfter(Instant.now())) {
            throw new IllegalArgumentException("expired");
        }
        long userId = Long.parseLong(c.getSubject());
        int cv = ((Number) c.getClaim("cv")).intValue();
        return new ParsedAccess(userId, cv, c.getJWTID());
    }

    public record ParsedAccess(long userId, int credentialVersion, String jti) {}
}
```

- **Step 6.3：新增 `src/test/java/com/ai/spec/login/security/JwtServiceTest.java`（完整，无 Spring 容器）**

```java
package com.ai.spec.login.security;

import com.ai.spec.login.config.AuthProperties;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class JwtServiceTest {

    @Test
    void issueAndParse() throws Exception {
        AuthProperties props = new AuthProperties(
                "http://localhost",
                new AuthProperties.Jwt("login-service", 15, "a".repeat(32)),
                180,
                24,
                1,
                12,
                168,
                8
        );
        JwtService jwt = new JwtService(props);
        String token = jwt.issueAccess(9L, 2);
        JwtService.ParsedAccess p = jwt.parseAndVerify(token);
        assertEquals(9L, p.userId());
        assertEquals(2, p.credentialVersion());
    }
}
```

- **Step 6.4：`mvn -q test -Dtest=JwtServiceTest`**

Expected: **Tests run: 1, Failures: 0**

- **Step 6.5：提交**

```bash
git add src/main/java/com/ai/spec/login/security/PasswordHasher.java src/main/java/com/ai/spec/login/security/JwtService.java src/test/java/com/ai/spec/login/security/JwtServiceTest.java
git commit -m "feat(auth): add PasswordHasher and JwtService"
```

---

### Task 7: JDBC 仓储（User + Tokens）

**Files:**

- Create: `src/main/java/com/ai/spec/login/model/entity/UserRow.java`
- Create: `src/main/java/com/ai/spec/login/repository/UserRepository.java`
- Create: `src/main/java/com/ai/spec/login/repository/ActivationTokenRepository.java`
- Create: `src/main/java/com/ai/spec/login/repository/PasswordResetTokenRepository.java`
- **Step 7.1：`UserRow`（record 或 class）字段与设计一致：`id,email,passwordHash,status,credentialVersion,createdAt,updatedAt`**
- **Step 7.2：`UserRepository` 提供方法签名（必须实现 SQL）：**

```java
public Optional<UserRow> findByEmail(String emailNormalized);
public long insertPendingUser(String email, String passwordHash, Instant now);
public void updateStatus(long userId, byte newStatus, Instant now);
public Optional<UserRow> findById(long id);
public int bumpCredentialVersion(long userId, Instant now);
public void updatePasswordHash(long userId, String passwordHash, Instant now);
```

- **Step 7.3：`ActivationTokenRepository`：`insert`, `findValidByHash`, `markUsed`**；`PasswordResetTokenRepository` 同构。
- **Step 7.4：`mvn -q test`（若尚无测，先 `compile`）**
- **Step 7.5：提交**

```bash
git add src/main/java/com/ai/spec/login/model/entity src/main/java/com/ai/spec/login/repository
git commit -m "feat(auth): add jdbc repositories for users and tokens"
```

---

### Task 8: Redis 存储层

**Files:**

- Create: `src/main/java/com/ai/spec/login/redis/RedisKeys.java`
- Create: `src/main/java/com/ai/spec/login/redis/CaptchaStore.java`
- Create: `src/main/java/com/ai/spec/login/redis/LoginAttemptStore.java`
- Create: `src/main/java/com/ai/spec/login/redis/ActivationResendLimiter.java`
- Create: `src/main/java/com/ai/spec/login/redis/RefreshTokenStore.java`
- **Step 8.1：`RedisKeys` 常量与方法 `captchaRegister(String ticket)` 等返回完整 key 字符串**
- **Step 8.2：`CaptchaStore`：`saveRegister(ticket, answerPlain)` 存 `sha256(answer)` + TTL；`verifyAndConsume` 成功返回 true 并删除 key（防重放）**
- **Step 8.3：`LoginAttemptStore`：`incrementFailures(email)` 返回当前计数；`clearFailures` 登录成功调用；`isLocked`/`lockFor15m`/`ttlOfLock` 按设计**
- **Step 8.4：`ActivationResendLimiter`：`tryAcquire(email)` 60s 窗口**
- **Step 8.5：`RefreshTokenStore`：Redis value 使用 JSON 字符串字段 `userId,familyId,expEpochSeconds,cv,rotationId`；方法：`put(refreshPlain, meta, ttlSeconds)`（内部 `key=login:refresh:{sha256(refreshPlain)}`）、`getAndDelete`（旋转时）、`revokeFamily(familyId)`（扫描 `SCAN`+`familyId` 匹配删除——MVP 可存 `login:family:{familyId}` SET of refresh key suffix 在 `put` 时同步维护，避免全库 SCAN）**
- **Step 8.6：提交**

```bash
git add src/main/java/com/ai/spec/login/redis
git commit -m "feat(auth): add redis stores for captcha login lock refresh"
```

---

### Task 9: `CaptchaService` + `CaptchaAuthController`

**Files:**

- Create: `src/main/java/com/ai/spec/login/service/auth/CaptchaService.java`
- Create: `src/main/java/com/ai/spec/login/controller/auth/CaptchaAuthController.java`
- Create: `src/main/java/com/ai/spec/login/model/dto/auth/CaptchaResponse.java`
- **Step 9.1：冻结返回形态为 JSON：`{ "ticket": "...", "imageBase64": "...." }`（PNG bytes Base64 无 data: 前缀或带前缀二选一再文档化，推荐无前缀）**
- **Step 9.2：`CaptchaService` 使用 `java.awt` 生成 4 位字符图片（注意 headless 服务器 `System.setProperty("java.awt.headless","true")` 在 static init）**
- **Step 9.3：`CaptchaAuthController` 映射三个 GET 路径与设计一致**
- **Step 9.4：`MockMvc` 测试 `GET /api/v1/auth/captcha/register` 返回 `code=0` 且 `data.ticket` 非空**
- **Step 9.5：提交**

```bash
git add src/main/java/com/ai/spec/login/service/auth/CaptchaService.java src/main/java/com/ai/spec/login/controller/auth/CaptchaAuthController.java src/main/java/com/ai/spec/login/model/dto/auth src/test/java/com/ai/spec/login/controller/CaptchaAuthControllerTest.java
git commit -m "feat(auth): captcha endpoints and service"
```

---

### Task 10: `MailService` + Thymeleaf 模板

**Files:**

- Create: `src/main/java/com/ai/spec/login/service/mail/MailService.java`
- Create: `src/main/resources/templates/mail/activation.html`
- Create: `src/main/resources/templates/mail/reset-password.html`
- Modify: `pom.xml` 增加 `spring-boot-starter-thymeleaf`（若邮件模板用 Thymeleaf）
- **Step 10.1：`MailService.sendActivation(toEmail, tokenPlain)` 拼接 `frontendBaseUrl + "/activate?token=" + tokenPlain`（路径以设计为准：与 `ActivationController` query 名一致）**
- **Step 10.2：`test` profile 用 `@Primary` `MailService` no-op 或 `JavaMailSender` mock bean 断言 `MimeMessage` 收件人**
- **Step 10.3：提交**

```bash
git add pom.xml src/main/java/com/ai/spec/login/service/mail src/main/resources/templates/mail
git commit -m "feat(auth): mail templates and MailService"
```

---

### Task 11: `RegistrationService` + `ActivationService` + Controllers

**Files:**

- Create: `src/main/java/com/ai/spec/login/service/auth/RegistrationService.java`
- Create: `src/main/java/com/ai/spec/login/service/auth/ActivationService.java`
- Create: `src/main/java/com/ai/spec/login/controller/auth/RegistrationController.java`
- Create: `src/main/java/com/ai/spec/login/controller/auth/ActivationController.java`
- Create: DTO：`RegisterRequest`、`ActivationResendRequest`、`ActivationCompleteResponse` 等
- **Step 11.1：`RegistrationService.register` 流程（必须按序）：校验密码策略与确认密码 → 校验 captcha → email normalize → 若存在抛 `EMAIL_ALREADY_REGISTERED` → `insertPendingUser` → 生成 `activationTokenPlain` → `sha256` 入库 → `mailService.sendActivation` → 返回成功 message（产品文案）**
- **Step 11.2：`ActivationService.resend`：captcha + `ActivationResendLimiter` + 仅 `PENDING` 用户发信**
- **Step 11.3：`ActivationService.complete(tokenPlain)`：hash 查库 → 过期/已用/已激活分支抛对应 `ErrorCode` → `updateStatus ACTIVE` + `markUsed`**
- **Step 11.4：`MockMvc`/`@SpringBootTest` 覆盖：重复邮箱、验证码错误（mock captcha store）** — 实现：`RegistrationAuthMvcTest`
- **Step 11.5：提交**

```bash
git add src/main/java/com/ai/spec/login/service/auth/RegistrationService.java src/main/java/com/ai/spec/login/service/auth/ActivationService.java src/main/java/com/ai/spec/login/controller/auth/RegistrationController.java src/main/java/com/ai/spec/login/controller/auth/ActivationController.java
git commit -m "feat(auth): registration and activation flows"
```

---

### Task 12: `SessionService`（登录 / refresh / logout）+ `SessionController`

**Files:**

- Create: `src/main/java/com/ai/spec/login/service/auth/SessionService.java`
- Create: `src/main/java/com/ai/spec/login/controller/auth/SessionController.java`
- Create: DTO：`LoginRequest`、`TokenPairResponse`、`RefreshRequest`、`LogoutRequest`
- **Step 12.1：`login`：normalize email → 若 lock 抛 `LOGIN_LOCKED` → 若需 captcha 且缺失/错误抛 `CAPTCHA_INVALID` → 用户不存在或密码错：`INVALID_EMAIL_OR_PASSWORD` + `LoginAttemptStore.increment` → 成功：`clearFailures` + `issueAccess` + `issueRefresh`（写入 `RefreshTokenStore`，`familyId=new UUID`）**
- **Step 12.2：`refresh`：hash 查 redis → 对比 DB `credential_version`（`UserRepository.findById`）→ 不一致则拒绝 → 旋转：删旧 key、写新 refresh、签发新 access**
- **Step 12.3：`logout`：删当前 refresh key；可选删 family 全部 key（若维护 family set）**
- **Step 12.4：单测覆盖 refresh 旋转（redis + service 层 mock integration）** — 实现：`SessionServiceRefreshTest`（Mock `RefreshTokenStore` / `UserRepository` 等）
- **Step 12.5：提交**

```bash
git add src/main/java/com/ai/spec/login/service/auth/SessionService.java src/main/java/com/ai/spec/login/controller/auth/SessionController.java
git commit -m "feat(auth): login refresh logout session APIs"
```

---

### Task 13: `PasswordRecoveryService` + `PasswordAuthController`

**Files:**

- Create: `src/main/java/com/ai/spec/login/service/auth/PasswordRecoveryService.java`
- Create: `src/main/java/com/ai/spec/login/controller/auth/PasswordAuthController.java`
- **Step 13.1：`forgot`：校验 forgot 图形 captcha；若邮箱不存在或用户非 `ACTIVE`，仍返回成功 message（code=0，message 固定「重置邮件已发送，请查收」——与产品一致；注意：若走 `code=0` 会混淆「真发信」；设计 3.5 节允许业务失败用 4xx——本计划冻结：`code=0` + `data.sent=false` 可选字段会破坏壳习惯，改为始终 `code=0` 且不在 data 泄漏枚举，仅日志区分）**

（实现细节：对外 `ApiResponse.ok("重置邮件已发送，请查收", Map.of("noop", true))` 可省略 noop；**禁止**返回 `sent:false`。）

- **Step 13.2：`reset`：消费 reset token → `updatePasswordHash` → `bumpCredentialVersion` → `revokeFamily` 或依赖 cv 使 refresh 失效**
- **Step 13.3：单测：reset 后 refresh 失败** — 实现：`SessionServiceRefreshTest.refresh_whenCredentialVersionMismatch_throwsUnauthorized`（`credential_version` 高于 Redis 元数据 `cv` 时 refresh 拒绝，与 reset bump cv 后一致）
- **Step 13.4：提交**

```bash
git add src/main/java/com/ai/spec/login/service/auth/PasswordRecoveryService.java src/main/java/com/ai/spec/login/controller/auth/PasswordAuthController.java
git commit -m "feat(auth): password forgot and reset"
```

---

### Task 14: `BearerJwtAuthenticationFilter` + CORS + test 受保护路由

**Files:**

- Create: `src/main/java/com/ai/spec/login/security/BearerJwtAuthenticationFilter.java`
- Create: `src/main/java/com/ai/spec/login/config/WebAuthConfig.java`
- Create: `src/main/java/com/ai/spec/login/controller/TestAuthProtectedController.java`
- **Step 14.1：`BearerJwtAuthenticationFilter` 白名单逻辑：URI 以 `/api/v1/health` 等精确匹配（使用 `AntPathMatcher` 或 `request.getServletPath()` 注意 context-path 为空）**
- **Step 14.2：401 响应体：`ApiResponse.fail(ErrorCode.UNAUTHORIZED.getCode(), ErrorCode.UNAUTHORIZED.getDefaultMessage(), null)` + `application/json`**
- **Step 14.3：`WebAuthConfig`：`CorsConfigurationSource` bean + `FilterRegistrationBean` order 设为 `Ordered.HIGHEST_PRECEDENCE` 或低于 `RequestContextFilter` 的合理值，确保 CORS 预检不被 JWT filter 误杀（OPTIONS 放行）**
- **Step 14.4：`TestAuthProtectedController`：`@GetMapping("/api/v1/_test/protected")` 返回 `ApiResponse.ok("ok", Map.of("userId", request.getAttribute("userId")))`**
- **Step 14.5：`MockMvc`：无 token 访问 `/_test/protected` → 401；带有效 access → 200**
- **Step 14.6：提交**

```bash
git add src/main/java/com/ai/spec/login/security/BearerJwtAuthenticationFilter.java src/main/java/com/ai/spec/login/config/WebAuthConfig.java src/main/java/com/ai/spec/login/controller/TestAuthProtectedController.java src/test/java/com/ai/spec/login/security/BearerJwtAuthenticationFilterMvcTest.java
git commit -m "feat(auth): bearer jwt filter cors and test protected endpoint"
```

---

### Task 15: Testcontainers 端到端 + `README` 说明

**Files:**

- Create: `src/test/java/com/ai/spec/login/AuthEndToEndIT.java`
- Modify: `README.zh.md`（或 `README.md`）
- **Step 15.1：`AuthEndToEndIT` extends `AbstractContainerIT`，`@SpringBootTest(webEnvironment = RANDOM_PORT)`，用 `TestRestTemplate` 或 `WebTestClient` 跑：register → complete activation（从 `MailService` 测试替身取出 token 或直连 DB 查最新 token hash 对应的明文仅在测试用 `ActivationTokenRepository` debug 方法——测试专用：`@Profile("test")` 的 `TestMailSink` 保存最后一次 activation token 明文）**
- **Step 15.2：`README.zh.md` 写清两条命令：**  
  - **默认（无 Docker）：**`mvn -q test` 通过 **排除** `@Tag("docker")` 的用例（Surefire `excludedGroups=docker`）。  
  - **含 Docker 的 CI / 本地：**`mvn -q test -Dgroups=docker`（Surefire `groups=docker`，仅跑集成；或去掉 `excludedGroups` 让默认全跑——**二选一再冻结**，本仓库推荐 **默认排除 docker**，CI 显式跑第二命令）。**

（Surefire 片段示例，写入 `pom.xml` 的 `<build><plugins>`：）

```xml
            <plugin>
                <groupId>org.apache.maven.plugins</groupId>
                <artifactId>maven-surefire-plugin</artifactId>
                <configuration>
                    <excludedGroups>docker</excludedGroups>
                </configuration>
            </plugin>
```

- **Step 15.3：`mvn -q test`**

Expected: **BUILD SUCCESS**（在 Docker 可用环境）

- **Step 15.4：提交**

```bash
git add src/test/java/com/ai/spec/login/AuthEndToEndIT.java README.zh.md pom.xml
git commit -m "test(auth): add docker e2e and document docker requirement"
```

---

### Task 16: `func.md` 与 `api-docs` 全量补齐

**Files:**

- Modify: `func.md`
- Create: `api-docs/modules/login-service/auth-index.md`（按路径索引导航）
- Create: 逐路径文档 `captcha-register.md`、`captcha-login.md`、`captcha-forgot-password.md`、`register.md`、`activation-resend.md`、`activation-complete.md`、`login.md`、`refresh.md`、`logout.md`、`password-forgot.md`、`password-reset.md`（已落地；原合并页 `auth-*.md` 已移除）
- Modify: `api-docs/modules/login-service/errors.md`（已在 Task 2 修改，可补充示例 JSON）
- [x] **Step 16.1：逐端点创建 markdown**（见上；忘记密码验证码文件名为 `captcha-forgot-password.md` 以匹配 URL 段）
- [x] **Step 16.2：`func.md` 增加 `CaptchaAuthController`、`RegistrationController` 等表行**
- [ ] **Step 16.3：提交**（由维护者本地 `git commit`）

```bash
git add func.md api-docs/modules/login-service
git commit -m "docs: sync func and api-docs for auth endpoints"
```

---

## Self-review（计划自检）

**1. Spec / 设计覆盖对照**


| 设计章节                     | 对应 Task                 |
| ------------------------ | ----------------------- |
| MySQL 三表 + Flyway        | Task 3、7                |
| Redis 键与 TTL             | Task 8                  |
| 图形验证码三入口                 | Task 9                  |
| 注册/激活                    | Task 10、11              |
| 登录/记住我/锁定/3+5 次          | Task 8、12               |
| JWT access / Filter 白名单  | Task 6、14               |
| refresh 旋转 / family / cv | Task 8、12、13            |
| 邮件                       | Task 10                 |
| forgot/reset + 防枚举       | Task 13                 |
| CORS                     | Task 14                 |
| 测试                       | Task 6、9、11、12、13、14、15 |
| 文档/func                  | Task 2、16               |


**未发现缺口：**`openspec/changes/login-register-api/specs/login-service/spec.md` 中的 **ADDED** 需求均已映射到 Task 2–16。

**2. Placeholder 扫描**

- 本计划未使用 `TBD`/`TODO` 作为实现替代；Task 7/8/11/12 的「必须实现 SQL/方法」以签名与流程约束表达，工程师在实现步骤需写出**具体 SQL 字符串**（下一动作是自然语言到代码，不属计划占位）。

**3. 命名一致性**

- Redis 前缀固定 `login:`；ErrorCode `31000` 与 Filter 401 一致；激活路径 query 参数名在 `MailService` 与 `ActivationController` 必须同名（实现时统一为 `token`）。

---

## Execution handoff

**计划已保存到：** `docs/superpowers/plans/2026-04-22-login-register-api.md`

**两种执行方式：**

1. **Subagent-Driven（推荐）** — 每个 Task 派生子代理执行，任务间人工快速评审
2. **Inline Execution** — 本会话按 Task 顺序实现，使用 executing-plans 的检查点节奏

**你更倾向哪一种？** 若未指定，默认按 **Inline** 从 **Task 1** 开始改 `pom.xml`。