package com.ai.spec.login.exception;

import com.ai.spec.login.enums.ErrorCode;

import java.util.Map;

/**
 * 描述：通用业务异常，供业务代码显式抛出。
 * 作者：spec-login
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
