package com.ai.spec.login.model.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;

/**
 * 描述：统一 REST 响应壳，包含 code、message、data。
 * 作者：spec-login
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

    /**
     * 构造成功响应。
     */
    public static <T> ApiResponse<T> ok(String message, T data) {
        Objects.requireNonNull(data, "data");
        return new ApiResponse<>(0, message, data);
    }

    /**
     * 构造失败响应；无结构化附加信息时传入 null 或空 Map，序列化为 data: {}。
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
