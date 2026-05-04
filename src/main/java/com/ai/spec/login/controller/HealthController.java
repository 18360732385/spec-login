package com.ai.spec.login.controller;

import com.ai.spec.login.model.dto.ApiResponse;
import com.ai.spec.login.model.dto.HealthData;
import com.ai.spec.login.service.HealthService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 描述：健康检查 HTTP 接口。
 * 作者：spec-login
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
