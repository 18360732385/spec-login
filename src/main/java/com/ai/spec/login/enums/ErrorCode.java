package com.ai.spec.login.enums;

import org.springframework.http.HttpStatus;

/**
 * 描述：平台与业务错误码枚举，集中维护 code、默认中文文案与 HTTP 映射。
 * 作者：spec-login
 * 创建时间：2026-04-22
 * <p>
 * 分段约定：1xxxx 系统；2xxxx 请求与参数；3xxxx 业务；31xxx 认证域业务；4xxxx 资源。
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

    BIZ_SAMPLE(30001, "业务异常示例", HttpStatus.BAD_REQUEST),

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
    PASSWORD_RESET_TOKEN_INVALID(31013, "重置链接无效或已过期", HttpStatus.BAD_REQUEST);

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
