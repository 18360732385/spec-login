package com.ai.spec.login.model.dto;

import java.util.Objects;

/**
 * 描述：健康检查接口返回的 data 载荷。
 * 作者：spec-login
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
