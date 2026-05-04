package com.ai.spec.login.service.impl;

import com.ai.spec.login.model.dto.PingData;
import com.ai.spec.login.service.PingService;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.format.DateTimeFormatter;

/**
 * 描述：Ping 业务实现。
 * 作者：spec-login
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
