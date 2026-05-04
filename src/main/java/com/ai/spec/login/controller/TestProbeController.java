package com.ai.spec.login.controller;

import com.ai.spec.login.enums.ErrorCode;
import com.ai.spec.login.exception.BizException;
import com.ai.spec.login.model.dto.ApiResponse;
import com.ai.spec.login.model.dto.EchoRequest;
import jakarta.validation.Valid;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 描述：测试用探针接口，仅在 spring.profiles.active 包含 test 时注册。
 * 作者：spec-login
 * 创建时间：2026-04-22
 */
@Profile("test")
@RestController
@RequestMapping("/api/v1/_probe")
public class TestProbeController {

    @GetMapping("/biz")
    public ApiResponse<String> biz() {
        // 故意抛出业务异常用于集成测试
        throw new BizException(ErrorCode.BIZ_SAMPLE);
    }

    @PostMapping("/validate")
    public ApiResponse<String> validate(@Valid @RequestBody EchoRequest ignored) {
        return ApiResponse.ok("ok", "ok");
    }
}
