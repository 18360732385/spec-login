package com.ai.spec.login.model.dto;

import java.util.Objects;

/**
 * 描述：Ping 接口返回的 data 载荷。
 * 作者：spec-login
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
