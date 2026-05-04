package com.ai.spec.login.controller;

import com.ai.spec.login.model.dto.ApiResponse;
import com.ai.spec.login.model.dto.PingData;
import com.ai.spec.login.service.PingService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 描述：Ping HTTP 接口。
 * 作者：spec-login
 * 创建时间：2026-04-22
 */
@RestController
@RequestMapping("/api/v1")
public class PingController {

    private final PingService pingService;

    public PingController(PingService pingService) {
        this.pingService = pingService;
    }

    @GetMapping("/ping")
    public ApiResponse<PingData> ping() {
        // 返回连通性数据
        PingData data = pingService.buildPong();
        return ApiResponse.ok("pong", data);
    }
}
