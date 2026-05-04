package com.ai.spec.login;

import com.ai.spec.login.support.AbstractContainerIT;
import com.ai.spec.login.support.TestActivationTokenHolder;
import com.ai.spec.login.support.TestCaptchaAnswerHolder;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

/**
 * 注册 → 激活 → 登录 → refresh（需 Docker：MySQL、Redis、MailHog）。默认 Surefire 排除 {@code docker} 组。
 */
@Tag("docker")
@Testcontainers
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class AuthEndToEndIT extends AbstractContainerIT {

    @Container
    @SuppressWarnings("resource")
    static final GenericContainer<?> MAILHOG = new GenericContainer<>(DockerImageName.parse("mailhog/mailhog:v1.0.1"))
            .withExposedPorts(1025);

    @DynamicPropertySource
    static void mailProps(DynamicPropertyRegistry r) {
        r.add("spring.mail.host", MAILHOG::getHost);
        r.add("spring.mail.port", () -> String.valueOf(MAILHOG.getMappedPort(1025)));
    }

    @Autowired
    private TestRestTemplate rest;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TestCaptchaAnswerHolder captchaAnswers;

    @Autowired
    private TestActivationTokenHolder activationHolder;

    @Test
    void registerActivateLoginAndRefresh() throws Exception {
        ResponseEntity<String> capReg = rest.getForEntity("/api/v1/auth/captcha/register", String.class);
        assertEquals(HttpStatus.OK, capReg.getStatusCode());
        JsonNode regCap = objectMapper.readTree(capReg.getBody());
        assertEquals(0, regCap.get("code").asInt());
        String ticket = regCap.get("data").get("ticket").asText();
        String answer = captchaAnswers.getAnswer(ticket);
        assertNotNull(answer);

        String email = "e2e-" + System.currentTimeMillis() + "@example.com";
        String password = "abcd1234";
        String registerJson = """
                {"email":"%s","password":"%s","confirmPassword":"%s","captchaTicket":"%s","captchaAnswer":"%s"}"""
                .formatted(email, password, password, ticket, answer);

        ResponseEntity<String> reg = rest.exchange(
                "/api/v1/auth/register",
                HttpMethod.POST,
                new HttpEntity<>(registerJson, jsonHeaders()),
                String.class);
        assertEquals(HttpStatus.OK, reg.getStatusCode());
        assertEquals(0, objectMapper.readTree(reg.getBody()).get("code").asInt());

        String actToken = activationHolder.getLastActivationPlain();
        assertNotNull(actToken);

        ResponseEntity<String> act = rest.getForEntity(
                "/api/v1/auth/activation/complete?token=" + actToken, String.class);
        assertEquals(HttpStatus.OK, act.getStatusCode());
        assertEquals(0, objectMapper.readTree(act.getBody()).get("code").asInt());

        String loginJson = """
                {"email":"%s","password":"%s","rememberMe":false}"""
                .formatted(email, password);
        ResponseEntity<String> login = rest.exchange(
                "/api/v1/auth/login",
                HttpMethod.POST,
                new HttpEntity<>(loginJson, jsonHeaders()),
                String.class);
        assertEquals(HttpStatus.OK, login.getStatusCode());
        JsonNode loginBody = objectMapper.readTree(login.getBody());
        assertEquals(0, loginBody.get("code").asInt());
        String refresh = loginBody.get("data").get("refreshToken").asText();

        String refreshJson = "{\"refresh_token\":\"" + refresh + "\"}";
        ResponseEntity<String> ref = rest.exchange(
                "/api/v1/auth/refresh",
                HttpMethod.POST,
                new HttpEntity<>(refreshJson, jsonHeaders()),
                String.class);
        assertEquals(HttpStatus.OK, ref.getStatusCode());
        JsonNode refBody = objectMapper.readTree(ref.getBody());
        assertEquals(0, refBody.get("code").asInt());
        String refresh2 = refBody.get("data").get("refreshToken").asText();
        assertNotEquals(refresh, refresh2);
    }

    private static HttpHeaders jsonHeaders() {
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.APPLICATION_JSON);
        return h;
    }
}
