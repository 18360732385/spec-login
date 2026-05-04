package com.ai.spec.login.controller.auth;

import com.ai.spec.login.model.dto.ApiResponse;
import com.ai.spec.login.model.dto.auth.PasswordForgotRequest;
import com.ai.spec.login.model.dto.auth.PasswordResetRequest;
import com.ai.spec.login.service.auth.PasswordRecoveryService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth/password")
public class PasswordAuthController {

    private final PasswordRecoveryService passwordRecoveryService;

    public PasswordAuthController(PasswordRecoveryService passwordRecoveryService) {
        this.passwordRecoveryService = passwordRecoveryService;
    }

    @PostMapping("/forgot")
    public ApiResponse<Map<String, Object>> forgot(@Valid @RequestBody PasswordForgotRequest req) {
        passwordRecoveryService.requestForgot(req);
        return ApiResponse.ok("重置邮件已发送，请查收", new LinkedHashMap<>());
    }

    @PostMapping("/reset")
    public ApiResponse<Map<String, Object>> reset(@Valid @RequestBody PasswordResetRequest req) {
        passwordRecoveryService.reset(req);
        return ApiResponse.ok("密码重置成功", new LinkedHashMap<>());
    }
}
