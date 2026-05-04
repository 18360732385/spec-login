package com.ai.spec.login.controller.auth;

import com.ai.spec.login.model.dto.ApiResponse;
import com.ai.spec.login.model.dto.auth.LoginRequest;
import com.ai.spec.login.model.dto.auth.LogoutRequest;
import com.ai.spec.login.model.dto.auth.RefreshRequest;
import com.ai.spec.login.model.dto.auth.TokenPairResponse;
import com.ai.spec.login.service.auth.SessionService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class SessionController {

    private final SessionService sessionService;

    public SessionController(SessionService sessionService) {
        this.sessionService = sessionService;
    }

    @PostMapping("/login")
    public ApiResponse<TokenPairResponse> login(@Valid @RequestBody LoginRequest req) throws Exception {
        return ApiResponse.ok("登录成功", sessionService.login(req));
    }

    @PostMapping("/refresh")
    public ApiResponse<TokenPairResponse> refresh(@Valid @RequestBody RefreshRequest req) throws Exception {
        return ApiResponse.ok("ok", sessionService.refresh(req.refreshToken()));
    }

    @PostMapping("/logout")
    public ApiResponse<Map<String, Object>> logout(@Valid @RequestBody LogoutRequest req) {
        sessionService.logout(req.refreshToken());
        return ApiResponse.ok("已登出", new LinkedHashMap<>());
    }
}
