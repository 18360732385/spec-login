package com.ai.spec.login;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import com.ai.spec.login.repository.ActivationTokenRepository;
import com.ai.spec.login.repository.PasswordResetTokenRepository;
import com.ai.spec.login.repository.UserRepository;
import com.ai.spec.login.security.JwtService;

import static org.hamcrest.Matchers.aMapWithSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * 描述：应用级 MockMvc 集成测试，覆盖 health/ping/404/业务异常/校验失败。
 * 作者：spec-login
 * 创建时间：2026-04-22
 */
@SpringBootTest(properties = {
        "spring.autoconfigure.exclude="
                + "org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration,"
                + "org.springframework.boot.autoconfigure.flyway.FlywayAutoConfiguration,"
                + "org.springframework.boot.autoconfigure.data.redis.RedisAutoConfiguration,"
                + "org.springframework.boot.autoconfigure.mail.MailSenderAutoConfiguration"
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
@SuppressWarnings("unused")
class LoginServiceApplicationTests {

    @MockBean
    private StringRedisTemplate stringRedisTemplate;

    @MockBean
    private JavaMailSender javaMailSender;

    @MockBean
    private UserRepository userRepository;

    @MockBean
    private ActivationTokenRepository activationTokenRepository;

    @MockBean
    private PasswordResetTokenRepository passwordResetTokenRepository;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @Test
    void healthOk() throws Exception {
        mockMvc.perform(get("/api/v1/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0))
                .andExpect(jsonPath("$.data.status").value("UP"))
                .andExpect(jsonPath("$.data.service").value("login-service"))
                .andExpect(jsonPath("$.data.timestamp").exists());
    }

    @Test
    void pingOk() throws Exception {
        mockMvc.perform(get("/api/v1/ping"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0))
                .andExpect(jsonPath("$.data.pong").value("pong"))
                .andExpect(jsonPath("$.data.timestamp").exists());
    }

    @Test
    void notFoundUsesUnifiedBody() throws Exception {
        String token = jwtService.issueAccess(1L, 0);
        mockMvc.perform(get("/api/v1/not-found-route")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value(40001))
                .andExpect(jsonPath("$.data.path").exists());
    }

    @Test
    void bizExceptionUsesUnifiedBody() throws Exception {
        mockMvc.perform(get("/api/v1/_probe/biz"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(30001))
                .andExpect(jsonPath("$.data", aMapWithSize(0)));
    }

    @Test
    void validationFailed() throws Exception {
        String body = "{}";
        mockMvc.perform(post("/api/v1/_probe/validate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(20001))
                .andExpect(jsonPath("$.data.fieldErrors[0].field").exists());
    }
}
