package com.ai.spec.login.controller.auth;

import com.ai.spec.login.model.dto.ApiResponse;
import com.ai.spec.login.model.dto.auth.ActivationResendRequest;
import com.ai.spec.login.service.auth.ActivationService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class ActivationController {

    private final ActivationService activationService;

    public ActivationController(ActivationService activationService) {
        this.activationService = activationService;
    }

    @PostMapping("/activation/resend")
    public ApiResponse<Map<String, Object>> resend(@Valid @RequestBody ActivationResendRequest req) {
        activationService.resend(req);
        return ApiResponse.ok("激活邮件已发送，请查收", new LinkedHashMap<>());
    }

    @GetMapping("/activation/complete")
    public ApiResponse<Map<String, Object>> complete(@RequestParam("token") String token) {
        activationService.complete(token);
        return ApiResponse.ok("账户激活成功，请登录", new LinkedHashMap<>());
    }
}
