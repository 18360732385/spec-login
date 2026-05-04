package com.ai.spec.login.service.impl;

import com.ai.spec.login.model.dto.HealthData;
import com.ai.spec.login.service.HealthService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.format.DateTimeFormatter;

/**
 * 描述：健康检查业务实现。
 * 作者：spec-login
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
