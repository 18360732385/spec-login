package com.ai.spec.login.controller;

import com.ai.spec.login.model.dto.ApiResponse;
import com.ai.spec.login.security.BearerJwtAuthenticationFilter;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletRequest;
import java.util.LinkedHashMap;
import java.util.Map;

@Profile("test")
@RestController
public class TestAuthProtectedController {

    @GetMapping("/api/v1/_test/protected")
    public ApiResponse<Map<String, Object>> protectedPing(HttpServletRequest request) {
        Object uid = request.getAttribute(BearerJwtAuthenticationFilter.ATTR_USER_ID);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("userId", uid);
        return ApiResponse.ok("ok", data);
    }
}
