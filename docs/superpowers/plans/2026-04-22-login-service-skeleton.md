# login-service-skeleton Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在仓库根目录交付可运行的 Spring Boot 3.x + JDK 17 Maven 工程 `login-service`，包含 `GET /api/v1/health`、`GET /api/v1/ping`、统一 `ApiResponse`、完整 `GlobalRestExceptionHandler` 与 `func.md` / `api-docs/modules/login-service/` 文档，且 `mvn -q test` 通过。

**Architecture:** 经典分层（Controller → Service → Impl），错误域集中在 `ErrorCode` + `BaseApiException`/`BizException`，HTTP 语义与 body 内 `code` 双轨；`@RestControllerAdvice` 统一出口。仅 **`spring.profiles.active=test`** 时注册用于抛出 `BizException` 与触发校验的探测 Controller，默认 profile 不暴露。

**Tech Stack:** Java 17、Maven、Spring Boot **3.3.6**（BOM 锁定）、`spring-boot-starter-web`、`spring-boot-starter-validation`、`spring-boot-starter-test`；为编译期处理 **`DataAccessException`** 增加 **`org.springframework:spring-tx`**（由 Boot BOM 管版本，不启用 JDBC 自动配置）。

---

## 文件结构（创建 / 修改一览）

| 路径 | 职责 |
|------|------|
| `pom.xml` | Maven 坐标、Java 17、Spring Boot BOM、依赖 |
| `.gitignore` | `target/`、IDE |
| `src/main/resources/application.yml` | 端口、`spring.application.name`、`mvc.throw-exception-if-no-handler-found` |
| `src/main/java/com/ai/spec/login/LoginServiceApplication.java` | 启动类 |
| `src/main/java/com/ai/spec/login/model/dto/ApiResponse.java` | 统一响应壳与工厂方法 |
| `src/main/java/com/ai/spec/login/model/dto/HealthData.java` | health 的 `data` |
| `src/main/java/com/ai/spec/login/model/dto/PingData.java` | ping 的 `data` |
| `src/main/java/com/ai/spec/login/enums/ErrorCode.java` | 错误码枚举 |
| `src/main/java/com/ai/spec/login/exception/BaseApiException.java` | 业务异常基类 |
| `src/main/java/com/ai/spec/login/exception/BizException.java` | 通用业务异常 |
| `src/main/java/com/ai/spec/login/handler/GlobalRestExceptionHandler.java` | 全局异常处理 |
| `src/main/java/com/ai/spec/login/service/HealthService.java` | 健康检查服务接口 |
| `src/main/java/com/ai/spec/login/service/PingService.java` | Ping 服务接口 |
| `src/main/java/com/ai/spec/login/service/impl/HealthServiceImpl.java` | 实现 |
| `src/main/java/com/ai/spec/login/service/impl/PingServiceImpl.java` | 实现 |
| `src/main/java/com/ai/spec/login/controller/HealthController.java` | `GET /api/v1/health` |
| `src/main/java/com/ai/spec/login/controller/PingController.java` | `GET /api/v1/ping` |
| `src/main/java/com/ai/spec/login/controller/TestProbeController.java` | **`@Profile("test")`**：抛出 `BizException`、校验失败用例 |
| `src/main/java/com/ai/spec/login/model/dto/EchoRequest.java` | 校验探针请求体 |
| `src/main/java/com/ai/spec/login/manager/package-info.java` | 中文包说明 |
| `src/main/java/com/ai/spec/login/mapper/package-info.java` | 中文包说明 |
| `src/main/java/com/ai/spec/login/utils/package-info.java` | 中文包说明 |
| `src/main/java/com/ai/spec/login/config/package-info.java` | 可选；或留空包不加也可——本计划用 **config 包占位** |
| `src/test/java/com/ai/spec/login/LoginServiceApplicationTests.java` | `MockMvc` 集成测试 |
| `func.md` | 功能资产登记 |
| `api-docs/modules/login-service/health.md` | 接口文档 |
| `api-docs/modules/login-service/ping.md` | 接口文档 |
| `api-docs/modules/login-service/errors.md` | 全局错误与 `fieldErrors` 约定 |

---

### Task 1: Maven 与 `.gitignore`

**Files:**

- Create: `pom.xml`
- Create: `.gitignore`
- Test: （本步无单测；命令验证构建）

- [ ] **Step 1.1：写入 `pom.xml`**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.3.6</version>
        <relativePath/>
    </parent>

    <groupId>com.ai.spec</groupId>
    <artifactId>login-service</artifactId>
    <version>0.0.1-SNAPSHOT</version>
    <name>login-service</name>
    <description>login-service skeleton</description>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-validation</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework</groupId>
            <artifactId>spring-tx</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>
```

- [ ] **Step 1.2：写入 `.gitignore`**

```gitignore
/target/
.idea/
*.iml
.classpath
.project
.settings/
```

- [ ] **Step 1.3：运行 Maven（应 SUCCESS，可能 0 tests）**

Run: `mvn -q -f pom.xml test`

Expected: `BUILD SUCCESS`

- [ ] **Step 1.4：提交**

```bash
git add pom.xml .gitignore
git commit -m "chore: add Maven project and gitignore for login-service"
```

---

### Task 2: 启动类与 `application.yml`

**Files:**

- Create: `src/main/java/com/ai/spec/login/LoginServiceApplication.java`
- Create: `src/main/resources/application.yml`

- [ ] **Step 2.1：写入 `LoginServiceApplication.java`**

```java
package com.ai.spec.login;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * 描述：login-service 应用入口，负责启动 Spring Boot 容器。
 * 作者：实现者
 * 创建时间：2026-04-22
 */
@SpringBootApplication
public class LoginServiceApplication {

    public static void main(String[] args) {
        // 启动 Spring 应用上下文
        SpringApplication.run(LoginServiceApplication.class, args);
    }
}
```

- [ ] **Step 2.2：写入 `application.yml`**

```yaml
spring:
  application:
    name: login-service
  mvc:
    throw-exception-if-no-handler-found: true

server:
  port: 8080
```

- [ ] **Step 2.3：运行测试（仍可能 0 tests）**

Run: `mvn -q test`

Expected: `BUILD SUCCESS`

- [ ] **Step 2.4：提交**

```bash
git add src/main/java/com/ai/spec/login/LoginServiceApplication.java src/main/resources/application.yml
git commit -m "feat: add Spring Boot entrypoint and application.yml"
```

---

### Task 3：`ApiResponse` 与 `HealthData` / `PingData`

**Files:**

- Create: `src/main/java/com/ai/spec/login/model/dto/ApiResponse.java`
- Create: `src/main/java/com/ai/spec/login/model/dto/HealthData.java`
- Create: `src/main/java/com/ai/spec/login/model/dto/PingData.java`
- Test: `src/test/java/com/ai/spec/login/model/dto/ApiResponseJsonTests.java`（新建）

- [ ] **Step 3.1：先写失败单测（序列化形状）**

Create: `src/test/java/com/ai/spec/login/model/dto/ApiResponseJsonTests.java`

```java
package com.ai.spec.login.model.dto;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;

import java.util.Collections;
import java.util.Map;

/**
 * 描述：校验 ApiResponse 的 JSON 形状。
 * 作者：实现者
 * 创建时间：2026-04-22
 */
class ApiResponseJsonTests {

    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void failUsesEmptyObjectData() throws Exception {
        ApiResponse<Map<String, Object>> body = ApiResponse.fail(1, "x", Collections.emptyMap());
        String json = mapper.writeValueAsString(body);
        Assertions.assertTrue(json.contains("\"data\":{}"));
    }

    @Test
    void okUsesNonNullData() throws Exception {
        ApiResponse<HealthData> body = ApiResponse.ok("ok", new HealthData("UP", "login-service", "2026-04-22T00:00:00Z"));
        String json = mapper.writeValueAsString(body);
        Assertions.assertTrue(json.contains("\"code\":0"));
        Assertions.assertFalse(json.contains("\"data\":null"));
    }
}
```

Run: `mvn -q -Dtest=ApiResponseJsonTests test`

Expected: **FAIL**（类不存在）

- [ ] **Step 3.2：实现 `ApiResponse.java`**

Create: `src/main/java/com/ai/spec/login/model/dto/ApiResponse.java`

```java
package com.ai.spec.login.model.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;

/**
 * 描述：统一 REST 响应壳，包含 code、message、data。
 * 作者：实现者
 * 创建时间：2026-04-22
 *
 * @param <T> data 载荷类型
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiResponse<T> {

    private final int code;
    private final String message;
    private final T data;

    private ApiResponse(int code, String message, T data) {
        this.code = code;
        this.message = message;
        this.data = data;
    }

    public static <T> ApiResponse<T> ok(String message, T data) {
        Objects.requireNonNull(data, "data");
        return new ApiResponse<>(0, message, data);
    }

    /**
     * 失败响应：无结构化附加信息时使用空对象 {} 作为 data。
     */
    public static <T> ApiResponse<T> fail(int code, String message, T data) {
        if (data == null) {
            @SuppressWarnings("unchecked")
            T empty = (T) new LinkedHashMap<String, Object>();
            return new ApiResponse<>(code, message, empty);
        }
        return new ApiResponse<>(code, message, data);
    }

    public int getCode() {
        return code;
    }

    public String getMessage() {
        return message;
    }

    public T getData() {
        return data;
    }
}
```

- [ ] **Step 3.3：实现 `HealthData.java`**

```java
package com.ai.spec.login.model.dto;

import java.util.Objects;

/**
 * 描述：健康检查接口返回的 data 载荷。
 * 作者：实现者
 * 创建时间：2026-04-22
 */
public class HealthData {

    private final String status;
    private final String service;
    private final String timestamp;

    public HealthData(String status, String service, String timestamp) {
        this.status = Objects.requireNonNull(status, "status");
        this.service = Objects.requireNonNull(service, "service");
        this.timestamp = Objects.requireNonNull(timestamp, "timestamp");
    }

    public String getStatus() {
        return status;
    }

    public String getService() {
        return service;
    }

    public String getTimestamp() {
        return timestamp;
    }
}
```

- [ ] **Step 3.4：实现 `PingData.java`**

```java
package com.ai.spec.login.model.dto;

import java.util.Objects;

/**
 * 描述：Ping 接口返回的 data 载荷。
 * 作者：实现者
 * 创建时间：2026-04-22
 */
public class PingData {

    private final String pong;
    private final String timestamp;

    public PingData(String pong, String timestamp) {
        this.pong = Objects.requireNonNull(pong, "pong");
        this.timestamp = Objects.requireNonNull(timestamp, "timestamp");
    }

    public String getPong() {
        return pong;
    }

    public String getTimestamp() {
        return timestamp;
    }
}
```

- [ ] **Step 3.5：运行单测**

Run: `mvn -q -Dtest=ApiResponseJsonTests test`

Expected: **PASS**

- [ ] **Step 3.6：提交**

```bash
git add src/main/java/com/ai/spec/login/model/dto src/test/java/com/ai/spec/login/model/dto
git commit -m "feat: add ApiResponse and health/ping DTOs"
```

---

### Task 4：`ErrorCode` 枚举

**Files:**

- Create: `src/main/java/com/ai/spec/login/enums/ErrorCode.java`

- [ ] **Step 4.1：实现 `ErrorCode.java`**

```java
package com.ai.spec.login.enums;

import org.springframework.http.HttpStatus;

/**
 * 描述：平台与业务错误码枚举，集中维护 code、默认中文文案与 HTTP 映射。
 * 作者：实现者
 * 创建时间：2026-04-22
 * <p>
 * 分段约定：1xxxx 系统；2xxxx 请求与参数；3xxxx 业务；4xxxx 资源。
 */
public enum ErrorCode {

    INTERNAL_ERROR(10001, "系统内部错误", HttpStatus.INTERNAL_SERVER_ERROR),
    VALIDATION_FAILED(20001, "参数校验失败", HttpStatus.BAD_REQUEST),
    JSON_PARSE_ERROR(20002, "请求体无法解析", HttpStatus.BAD_REQUEST),
    MISSING_PARAMETER(20003, "缺少必要参数", HttpStatus.BAD_REQUEST),
    TYPE_MISMATCH(20004, "参数类型不匹配", HttpStatus.BAD_REQUEST),
    METHOD_NOT_ALLOWED(20005, "HTTP 方法不允许", HttpStatus.METHOD_NOT_ALLOWED),
    MEDIA_TYPE_NOT_SUPPORTED(20006, "Content-Type 不支持", HttpStatus.UNSUPPORTED_MEDIA_TYPE),
    NOT_ACCEPTABLE(20007, "不可接受的 Accept", HttpStatus.NOT_ACCEPTABLE),
    DATA_ACCESS_ERROR(10002, "数据访问失败", HttpStatus.INTERNAL_SERVER_ERROR),

    NOT_FOUND(40001, "资源不存在", HttpStatus.NOT_FOUND),

    BIZ_SAMPLE(30001, "业务异常示例", HttpStatus.BAD_REQUEST);

    private final int code;
    private final String defaultMessage;
    private final HttpStatus httpStatus;

    ErrorCode(int code, String defaultMessage, HttpStatus httpStatus) {
        this.code = code;
        this.defaultMessage = defaultMessage;
        this.httpStatus = httpStatus;
    }

    public int getCode() {
        return code;
    }

    public String getDefaultMessage() {
        return defaultMessage;
    }

    public HttpStatus getHttpStatus() {
        return httpStatus;
    }
}
```

- [ ] **Step 4.2：提交**

```bash
git add src/main/java/com/ai/spec/login/enums/ErrorCode.java
git commit -m "feat: add ErrorCode enum"
```

---

### Task 5：`BaseApiException` 与 `BizException`

**Files:**

- Create: `src/main/java/com/ai/spec/login/exception/BaseApiException.java`
- Create: `src/main/java/com/ai/spec/login/exception/BizException.java`

- [ ] **Step 5.1：实现 `BaseApiException.java`**

```java
package com.ai.spec.login.exception;

import com.ai.spec.login.enums.ErrorCode;

import java.util.Collections;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/**
 * 描述：带 ErrorCode 的运行时异常基类，可携带覆盖文案与 details。
 * 作者：实现者
 * 创建时间：2026-04-22
 */
public class BaseApiException extends RuntimeException {

    private final ErrorCode errorCode;
    private final String overrideMessage;
    private final Map<String, Object> details;

    protected BaseApiException(ErrorCode errorCode, String overrideMessage, Map<String, Object> details, Throwable cause) {
        super(cause);
        this.errorCode = Objects.requireNonNull(errorCode, "errorCode");
        this.overrideMessage = overrideMessage;
        this.details = details == null ? Collections.emptyMap() : Map.copyOf(details);
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }

    public String resolveMessage() {
        return Optional.ofNullable(overrideMessage).filter(s -> !s.isBlank()).orElseGet(errorCode::getDefaultMessage);
    }

    public Map<String, Object> getDetails() {
        return details;
    }

    public boolean hasDetails() {
        return !details.isEmpty();
    }
}
```

- [ ] **Step 5.2：实现 `BizException.java`**

```java
package com.ai.spec.login.exception;

import com.ai.spec.login.enums.ErrorCode;

import java.util.Map;

/**
 * 描述：通用业务异常，供业务代码显式抛出。
 * 作者：实现者
 * 创建时间：2026-04-22
 */
public class BizException extends BaseApiException {

    public BizException(ErrorCode errorCode) {
        this(errorCode, null, null, null);
    }

    public BizException(ErrorCode errorCode, String overrideMessage) {
        this(errorCode, overrideMessage, null, null);
    }

    public BizException(ErrorCode errorCode, String overrideMessage, Map<String, Object> details) {
        this(errorCode, overrideMessage, details, null);
    }

    public BizException(ErrorCode errorCode, String overrideMessage, Map<String, Object> details, Throwable cause) {
        super(errorCode, overrideMessage, details, cause);
    }
}
```

- [ ] **Step 5.3：提交**

```bash
git add src/main/java/com/ai/spec/login/exception
git commit -m "feat: add BaseApiException and BizException"
```

---

### Task 6：`GlobalRestExceptionHandler`

**Files:**

- Create: `src/main/java/com/ai/spec/login/handler/GlobalRestExceptionHandler.java`

- [ ] **Step 6.1：实现处理器（单类完整粘贴）**

Create: `src/main/java/com/ai/spec/login/handler/GlobalRestExceptionHandler.java`

```java
package com.ai.spec.login.handler;

import com.ai.spec.login.enums.ErrorCode;
import com.ai.spec.login.exception.BaseApiException;
import com.ai.spec.login.model.dto.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpMediaTypeNotAcceptableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Arrays;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.core.env.Environment;
import org.springframework.beans.factory.annotation.Autowired;

/**
 * 描述：全局 REST 异常处理，将异常映射为统一 ApiResponse。
 * 作者：实现者
 * 创建时间：2026-04-22
 */
@RestControllerAdvice
public class GlobalRestExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalRestExceptionHandler.class);

    private final Environment environment;

    @Autowired
    public GlobalRestExceptionHandler(Environment environment) {
        this.environment = environment;
    }

    @ExceptionHandler(BaseApiException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleBaseApi(BaseApiException ex, HttpServletRequest request) {
        log.warn("业务异常: path={} code={}", request.getRequestURI(), ex.getErrorCode().getCode(), ex);
        return build(ex.getErrorCode(), ex.resolveMessage(), detailsBody(ex));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleBind(MethodArgumentNotValidException ex, HttpServletRequest request) {
        log.warn("参数校验失败: path={}", request.getRequestURI(), ex);
        List<Map<String, Object>> fieldErrors = new ArrayList<>();
        for (FieldError fe : ex.getBindingResult().getFieldErrors()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("field", fe.getField());
            row.put("rejected", fe.getRejectedValue());
            row.put("message", fe.getDefaultMessage());
            fieldErrors.add(row);
        }
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("fieldErrors", fieldErrors);
        return build(ErrorCode.VALIDATION_FAILED, ErrorCode.VALIDATION_FAILED.getDefaultMessage(), data);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleConstraint(ConstraintViolationException ex, HttpServletRequest request) {
        log.warn("约束校验失败: path={}", request.getRequestURI(), ex);
        List<Map<String, Object>> fieldErrors = ex.getConstraintViolations().stream().map(v -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("field", v.getPropertyPath() == null ? null : v.getPropertyPath().toString());
            row.put("rejected", v.getInvalidValue());
            row.put("message", v.getMessage());
            return row;
        }).collect(Collectors.toList());
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("fieldErrors", fieldErrors);
        return build(ErrorCode.VALIDATION_FAILED, ErrorCode.VALIDATION_FAILED.getDefaultMessage(), data);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleNotReadable(HttpMessageNotReadableException ex, HttpServletRequest request) {
        log.warn("请求体不可读: path={}", request.getRequestURI(), ex);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("hint", "JSON 语法错误或类型不匹配");
        return build(ErrorCode.JSON_PARSE_ERROR, ErrorCode.JSON_PARSE_ERROR.getDefaultMessage(), data);
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleMissingParam(MissingServletRequestParameterException ex) {
        log.warn("缺少参数: {}", ex.getParameterName(), ex);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("parameter", ex.getParameterName());
        return build(ErrorCode.MISSING_PARAMETER, ErrorCode.MISSING_PARAMETER.getDefaultMessage(), data);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        log.warn("参数类型不匹配: {}", ex.getName(), ex);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("parameter", ex.getName());
        data.put("value", ex.getValue());
        return build(ErrorCode.TYPE_MISMATCH, ErrorCode.TYPE_MISMATCH.getDefaultMessage(), data);
    }

    @ExceptionHandler({NoResourceFoundException.class, NoHandlerFoundException.class})
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleNotFound(Exception ex, HttpServletRequest request) {
        log.warn("资源不存在: path={}", request.getRequestURI(), ex);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("path", request.getRequestURI());
        return build(ErrorCode.NOT_FOUND, ErrorCode.NOT_FOUND.getDefaultMessage(), data);
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleMethodNotAllowed(HttpRequestMethodNotSupportedException ex) {
        log.warn("方法不允许: {}", ex.getMethod(), ex);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("method", ex.getMethod());
        String[] sm = ex.getSupportedMethods();
        data.put("supported", sm == null ? List.of() : Arrays.asList(sm));
        return build(ErrorCode.METHOD_NOT_ALLOWED, ErrorCode.METHOD_NOT_ALLOWED.getDefaultMessage(), data);
    }

    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleMediaNotSupported(HttpMediaTypeNotSupportedException ex) {
        log.warn("媒体类型不支持", ex);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("contentType", String.valueOf(ex.getContentType()));
        return build(ErrorCode.MEDIA_TYPE_NOT_SUPPORTED, ErrorCode.MEDIA_TYPE_NOT_SUPPORTED.getDefaultMessage(), data);
    }

    @ExceptionHandler(HttpMediaTypeNotAcceptableException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleNotAcceptable(HttpMediaTypeNotAcceptableException ex) {
        log.warn("不可接受的 Accept", ex);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("contentType", mediaTypesToString(ex.getSupportedMediaTypes()));
        return build(ErrorCode.NOT_ACCEPTABLE, ErrorCode.NOT_ACCEPTABLE.getDefaultMessage(), data);
    }

    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleDataAccess(DataAccessException ex, HttpServletRequest request) {
        log.error("数据访问异常: path={}", request.getRequestURI(), ex);
        return build(ErrorCode.DATA_ACCESS_ERROR, ErrorCode.DATA_ACCESS_ERROR.getDefaultMessage(), new LinkedHashMap<>());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Map<String, Object>>> handleAny(Exception ex, HttpServletRequest request) {
        log.error("未处理异常: path={}", request.getRequestURI(), ex);
        boolean dev = isDevProfile();
        Map<String, Object> data = new LinkedHashMap<>();
        if (dev) {
            data.put("debug", Optional.ofNullable(ex.getMessage()).orElse(""));
        }
        return build(ErrorCode.INTERNAL_ERROR, ErrorCode.INTERNAL_ERROR.getDefaultMessage(), data.isEmpty() ? new LinkedHashMap<>() : data);
    }

    private boolean isDevProfile() {
        for (String p : environment.getActiveProfiles()) {
            if ("dev".equalsIgnoreCase(p) || "local".equalsIgnoreCase(p)) {
                return true;
            }
        }
        return false;
    }

    private Map<String, Object> detailsBody(BaseApiException ex) {
        if (!ex.hasDetails()) {
            return new LinkedHashMap<>();
        }
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("details", ex.getDetails());
        return data;
    }

    private ResponseEntity<ApiResponse<Map<String, Object>>> build(ErrorCode code, String message, Map<String, Object> data) {
        HttpStatusCode status = code.getHttpStatus();
        return ResponseEntity.status(status).body(ApiResponse.fail(code.getCode(), message, data));
    }

    private String mediaTypesToString(List<MediaType> types) {
        if (types == null || types.isEmpty()) {
            return "";
        }
        return types.stream().map(MediaType::toString).collect(Collectors.joining(","));
    }
}
```

- [ ] **Step 6.2：编译**

Run: `mvn -q -DskipTests compile`

Expected: `BUILD SUCCESS`

- [ ] **Step 6.3：提交**

```bash
git add src/main/java/com/ai/spec/login/handler/GlobalRestExceptionHandler.java
git commit -m "feat: add global REST exception handler"
```

---

### Task 7：Service / Controller（health、ping）与 `TestProbeController`

**Files:**

- Create: `src/main/java/com/ai/spec/login/service/HealthService.java`
- Create: `src/main/java/com/ai/spec/login/service/PingService.java`
- Create: `src/main/java/com/ai/spec/login/service/impl/HealthServiceImpl.java`
- Create: `src/main/java/com/ai/spec/login/service/impl/PingServiceImpl.java`
- Create: `src/main/java/com/ai/spec/login/controller/HealthController.java`
- Create: `src/main/java/com/ai/spec/login/controller/PingController.java`
- Create: `src/main/java/com/ai/spec/login/controller/TestProbeController.java`
- Create: `src/main/java/com/ai/spec/login/model/dto/EchoRequest.java`

- [ ] **Step 7.1：`HealthService.java`**

```java
package com.ai.spec.login.service;

import com.ai.spec.login.model.dto.HealthData;

/**
 * 描述：健康检查业务接口。
 * 作者：实现者
 * 创建时间：2026-04-22
 */
public interface HealthService {

    /**
     * 构建健康检查结果。
     *
     * @return 健康数据
     */
    HealthData buildHealth();
}
```

- [ ] **Step 7.2：`PingService.java`**

```java
package com.ai.spec.login.service;

import com.ai.spec.login.model.dto.PingData;

/**
 * 描述：Ping 业务接口。
 * 作者：实现者
 * 创建时间：2026-04-22
 */
public interface PingService {

    /**
     * 构建 ping 结果。
     *
     * @return ping 数据
     */
    PingData buildPong();
}
```

- [ ] **Step 7.3：`HealthServiceImpl.java`**

```java
package com.ai.spec.login.service.impl;

import com.ai.spec.login.model.dto.HealthData;
import com.ai.spec.login.service.HealthService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.format.DateTimeFormatter;

/**
 * 描述：健康检查业务实现。
 * 作者：实现者
 * 创建时间：2026-04-22
 */
@Service
public class HealthServiceImpl implements HealthService {

    private static final DateTimeFormatter ISO = DateTimeFormatter.ISO_INSTANT;

    @Value("${spring.application.name:login-service}")
    private String applicationName;

    @Override
    public HealthData buildHealth() {
        // 组装健康检查数据
        String ts = ISO.format(Instant.now());
        return new HealthData("UP", applicationName, ts);
    }
}
```

- [ ] **Step 7.4：`PingServiceImpl.java`**

```java
package com.ai.spec.login.service.impl;

import com.ai.spec.login.model.dto.PingData;
import com.ai.spec.login.service.PingService;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.format.DateTimeFormatter;

/**
 * 描述：Ping 业务实现。
 * 作者：实现者
 * 创建时间：2026-04-22
 */
@Service
public class PingServiceImpl implements PingService {

    private static final DateTimeFormatter ISO = DateTimeFormatter.ISO_INSTANT;

    @Override
    public PingData buildPong() {
        // 组装 ping 数据
        String ts = ISO.format(Instant.now());
        return new PingData("pong", ts);
    }
}
```

- [ ] **Step 7.5：`HealthController.java`**

```java
package com.ai.spec.login.controller;

import com.ai.spec.login.model.dto.ApiResponse;
import com.ai.spec.login.model.dto.HealthData;
import com.ai.spec.login.service.HealthService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 描述：健康检查 HTTP 接口。
 * 作者：实现者
 * 创建时间：2026-04-22
 */
@RestController
@RequestMapping("/api/v1")
public class HealthController {

    private final HealthService healthService;

    public HealthController(HealthService healthService) {
        this.healthService = healthService;
    }

    @GetMapping("/health")
    public ApiResponse<HealthData> health() {
        // 查询健康状态
        HealthData data = healthService.buildHealth();
        return ApiResponse.ok("服务正常", data);
    }
}
```

- [ ] **Step 7.6：`PingController.java`**

```java
package com.ai.spec.login.controller;

import com.ai.spec.login.model.dto.ApiResponse;
import com.ai.spec.login.model.dto.PingData;
import com.ai.spec.login.service.PingService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 描述：Ping HTTP 接口。
 * 作者：实现者
 * 创建时间：2026-04-22
 */
@RestController
@RequestMapping("/api/v1")
public class PingController {

    private final PingService pingService;

    public PingController(PingService pingService) {
        this.pingService = pingService;
    }

    @GetMapping("/ping")
    public ApiResponse<PingData> ping() {
        // 返回连通性数据
        PingData data = pingService.buildPong();
        return ApiResponse.ok("pong", data);
    }
}
```

- [ ] **Step 7.7：`EchoRequest.java`**

```java
package com.ai.spec.login.model.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * 描述：校验探针请求体。
 * 作者：实现者
 * 创建时间：2026-04-22
 */
public class EchoRequest {

    @NotBlank(message = "message 不能为空")
    private String message;

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
```

- [ ] **Step 7.8：`TestProbeController.java`（仅 test profile）**

```java
package com.ai.spec.login.controller;

import com.ai.spec.login.enums.ErrorCode;
import com.ai.spec.login.exception.BizException;
import com.ai.spec.login.model.dto.ApiResponse;
import com.ai.spec.login.model.dto.EchoRequest;
import jakarta.validation.Valid;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 描述：测试用探针接口，仅在 spring.profiles.active 包含 test 时注册。
 * 作者：实现者
 * 创建时间：2026-04-22
 */
@Profile("test")
@RestController
@RequestMapping("/api/v1/_probe")
public class TestProbeController {

    @GetMapping("/biz")
    public ApiResponse<String> biz() {
        // 故意抛出业务异常用于集成测试
        throw new BizException(ErrorCode.BIZ_SAMPLE);
    }

    @PostMapping("/validate")
    public ApiResponse<String> validate(@Valid @RequestBody EchoRequest ignored) {
        return ApiResponse.ok("ok", "ok");
    }
}
```

- [ ] **Step 7.9：编译**

Run: `mvn -q -DskipTests compile`

Expected: `BUILD SUCCESS`

- [ ] **Step 7.10：提交**

```bash
git add src/main/java/com/ai/spec/login/service src/main/java/com/ai/spec/login/controller src/main/java/com/ai/spec/login/model/dto/EchoRequest.java
git commit -m "feat: add health/ping services and controllers plus test probes"
```

---

### Task 8：`package-info.java` 占位包

**Files:**

- Create: `src/main/java/com/ai/spec/login/manager/package-info.java`
- Create: `src/main/java/com/ai/spec/login/mapper/package-info.java`
- Create: `src/main/java/com/ai/spec/login/utils/package-info.java`
- Create: `src/main/java/com/ai/spec/login/config/package-info.java`

- [ ] **Step 8.1：写入四个 `package-info.java`（示例其一）**

```java
/**
 * 描述：Manager 层，用于跨资源编排与外部系统聚合；骨架期无实现类。
 * 作者：实现者
 * 创建时间：2026-04-22
 */
package com.ai.spec.login.manager;
```

（其余三个包分别把 `package` 改为 `mapper`、`utils`、`config`，描述文字按层调整。）

- [ ] **Step 8.2：提交**

```bash
git add src/main/java/com/ai/spec/login/manager/package-info.java src/main/java/com/ai/spec/login/mapper/package-info.java src/main/java/com/ai/spec/login/utils/package-info.java src/main/java/com/ai/spec/login/config/package-info.java
git commit -m "docs: add package-info placeholders for manager, mapper, utils, config"
```

---

### Task 9：集成测试 `LoginServiceApplicationTests`

**Files:**

- Create: `src/test/java/com/ai/spec/login/LoginServiceApplicationTests.java`

- [ ] **Step 9.1：写入测试类**

```java
package com.ai.spec.login;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.aMapWithSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * 描述：应用级 MockMvc 集成测试，覆盖 health/ping/404/业务异常/校验失败。
 * 作者：实现者
 * 创建时间：2026-04-22
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class LoginServiceApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void healthOk() throws Exception {
        mockMvc.perform(get("/api/v1/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0))
                .andExpect(jsonPath("$.data.status").value("UP"))
                .andExpect(jsonPath("$.data.service").value("login-service"))
                .andExpect(jsonPath("$.data.timestamp").exists());
    }

    @Test
    void pingOk() throws Exception {
        mockMvc.perform(get("/api/v1/ping"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0))
                .andExpect(jsonPath("$.data.pong").value("pong"))
                .andExpect(jsonPath("$.data.timestamp").exists());
    }

    @Test
    void notFoundUsesUnifiedBody() throws Exception {
        mockMvc.perform(get("/api/v1/not-found-route"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value(40001))
                .andExpect(jsonPath("$.data.path").exists());
    }

    @Test
    void bizExceptionUsesUnifiedBody() throws Exception {
        mockMvc.perform(get("/api/v1/_probe/biz"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(30001))
                .andExpect(jsonPath("$.data", aMapWithSize(0)));
    }

    @Test
    void validationFailed() throws Exception {
        String body = "{}";
        mockMvc.perform(post("/api/v1/_probe/validate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(20001))
                .andExpect(jsonPath("$.data.fieldErrors[0].field").exists());
    }
}
```

- [ ] **Step 9.2：运行全部测试**

Run: `mvn -q test`

Expected: **PASS**

- [ ] **Step 9.3：提交**

```bash
git add src/test/java/com/ai/spec/login/LoginServiceApplicationTests.java
git commit -m "test: add MockMvc integration tests for login-service skeleton"
```

---

### Task 10：`func.md` 与 `api-docs`

**Files:**

- Create: `func.md`
- Create: `api-docs/modules/login-service/health.md`
- Create: `api-docs/modules/login-service/ping.md`
- Create: `api-docs/modules/login-service/errors.md`

- [ ] **Step 10.1：按 `api-docs/templates/api-doc-template.md` 手工填写三份接口文档**

字段必须与实现一致：`code`、`message`、`data.status` / `data.service` / `data.timestamp` / `data.pong`；`errors.md` 写明：

- 成功壳与失败壳字段名一致；
- 失败无附加信息时 **`data` 为 `{}`**；
- 校验失败时 **`data.fieldErrors[]`** 子字段 `field` / `rejected` / `message`；
- `NOT_FOUND` 时 **`data.path`**；
- HTTP 状态与 `ErrorCode` 映射表（与 `ErrorCode` 枚举一致）。

`health.md` / `ping.md` 末尾增加「可能错误」并链接 **`errors.md`**。

- [ ] **Step 10.2：编写 `func.md`**

分层登记：`HealthController`、`PingController`、`TestProbeController`（注明仅 `test` profile）、`HealthService`/`PingService` 及实现类、`ErrorCode`、`GlobalRestExceptionHandler`、`manager`/`mapper`/`utils` 预留说明。

- [ ] **Step 10.3：提交**

```bash
git add func.md api-docs/modules/login-service
git commit -m "docs: add func.md and login-service API docs"
```

---

## 自检（对照 `openspec/.../specs/login-service/spec.md`）

1. **Spec coverage：** health、ping、统一壳、全局异常（含校验与 404、BizException）、文档、`mvn -q test` 均有对应任务。`DataAccessException` 由 `GlobalRestExceptionHandler` + `spring-tx` 覆盖；无 JDBC 时可通过 **单测 mock** 或 **后续** 补集成触发——若你希望本计划也包含 `DataAccessException` 的 `MockMvc` 触发，可在实现时加一个 **test 配置 H2**（当前计划 **YAGNI** 未加）。
2. **Placeholder scan：** 无 TBD；`func.md` 与三份 `api-docs` 在 Task 10 要求「手工填写」但已给出必须出现的字段清单与文件路径。
3. **类型一致性：** `ErrorCode` 数值与测试中断言 **40001/30001/20001** 与枚举一致；`application.name` 默认 `login-service` 与 `health` 断言一致。

---

## 执行交接

**Plan complete and saved to `docs/superpowers/plans/2026-04-22-login-service-skeleton.md`. Two execution options:**

1. **Subagent-Driven（推荐）** — 每个 Task 派生子代理，Task 间人工/代理复核，迭代快  
2. **Inline Execution** — 本会话按 Task 顺序直接改仓库，设检查点分批验收  

**Which approach?**
