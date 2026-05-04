package com.ai.spec.login.security;

import com.ai.spec.login.config.AuthProperties;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class JwtServiceTest {

    @Test
    void issueAndParse() throws Exception {
        AuthProperties props = new AuthProperties(
                "http://localhost",
                new AuthProperties.Jwt("login-service", 15, "a".repeat(32)),
                180,
                24,
                1,
                12,
                168,
                8,
                List.of("http://localhost:5173")
        );
        JwtService jwt = new JwtService(props);
        String token = jwt.issueAccess(9L, 2);
        JwtService.ParsedAccess p = jwt.parseAndVerify(token);
        assertEquals(9L, p.userId());
        assertEquals(2, p.credentialVersion());
    }
}
