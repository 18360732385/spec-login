package com.ai.spec.login.model.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * 描述：校验探针请求体。
 * 作者：spec-login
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
