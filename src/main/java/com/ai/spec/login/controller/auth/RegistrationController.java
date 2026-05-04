package com.ai.spec.login.controller.auth;

import com.ai.spec.login.model.dto.ApiResponse;
import com.ai.spec.login.model.dto.auth.RegisterRequest;
import com.ai.spec.login.service.auth.RegistrationService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class RegistrationController {

    private final RegistrationService registrationService;

    public RegistrationController(RegistrationService registrationService) {
        this.registrationService = registrationService;
    }

    @PostMapping("/register")
    public ApiResponse<Map<String, Object>> register(@Valid @RequestBody RegisterRequest req) {
        registrationService.register(req);
        return ApiResponse.ok("注册成功，请查收激活邮件完成账户激活", new LinkedHashMap<>());
    }
}
