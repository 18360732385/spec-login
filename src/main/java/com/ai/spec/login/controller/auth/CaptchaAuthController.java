package com.ai.spec.login.controller.auth;

import com.ai.spec.login.model.dto.ApiResponse;
import com.ai.spec.login.model.dto.auth.CaptchaResponse;
import com.ai.spec.login.service.auth.CaptchaService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;

@RestController
@RequestMapping("/api/v1/auth/captcha")
public class CaptchaAuthController {

    private final CaptchaService captchaService;

    public CaptchaAuthController(CaptchaService captchaService) {
        this.captchaService = captchaService;
    }

    @GetMapping("/register")
    public ApiResponse<CaptchaResponse> registerCaptcha() throws IOException {
        return ApiResponse.ok("ok", captchaService.createRegisterCaptcha());
    }

    @GetMapping("/login")
    public ApiResponse<CaptchaResponse> loginCaptcha() throws IOException {
        return ApiResponse.ok("ok", captchaService.createLoginCaptcha());
    }

    @GetMapping("/forgot-password")
    public ApiResponse<CaptchaResponse> forgotCaptcha() throws IOException {
        return ApiResponse.ok("ok", captchaService.createForgotCaptcha());
    }
}
