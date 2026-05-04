package com.ai.spec.login.model.dto;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;

import java.util.Collections;
import java.util.Map;

/**
 * 描述：校验 ApiResponse 的 JSON 形状。
 * 作者：spec-login
 * 创建时间：2026-04-22
 */
class ApiResponseJsonTests {

    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void failUsesEmptyObjectData() throws Exception {
        ApiResponse<Map<String, Object>> body = ApiResponse.fail(1, "x", Collections.emptyMap());
        String json = mapper.writeValueAsString(body);
        Assertions.assertTrue(json.contains("\"data\":{}"));
    }

    @Test
    void okUsesNonNullData() throws Exception {
        ApiResponse<HealthData> body = ApiResponse.ok("ok",
                new HealthData("UP", "login-service", "2026-04-22T00:00:00Z"));
        String json = mapper.writeValueAsString(body);
        Assertions.assertTrue(json.contains("\"code\":0"));
        Assertions.assertFalse(json.contains("\"data\":null"));
    }
}
