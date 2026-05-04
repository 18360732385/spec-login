package com.ai.spec.login.exception;

import com.ai.spec.login.enums.ErrorCode;

import java.util.Collections;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/**
 * 描述：带 ErrorCode 的运行时异常基类，可携带覆盖文案与 details。
 * 作者：spec-login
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

    /**
     * 解析对外展示文案：优先覆盖文案，否则枚举默认文案。
     */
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
