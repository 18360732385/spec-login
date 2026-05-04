package com.ai.spec.login.controller;

import com.ai.spec.login.enums.UserStatus;
import com.ai.spec.login.model.entity.UserRow;
import com.ai.spec.login.redis.CaptchaStore;
import com.ai.spec.login.repository.ActivationTokenRepository;
import com.ai.spec.login.repository.PasswordResetTokenRepository;
import com.ai.spec.login.repository.UserRepository;
import com.ai.spec.login.service.mail.MailService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Task 11.4：注册接口 MockMvc — 验证码错误、重复邮箱。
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
class RegistrationAuthMvcTest {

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

    @MockBean
    private CaptchaStore captchaStore;

    @MockBean
    private MailService mailService;

    @Autowired
    private MockMvc mockMvc;

    @Test
    void register_captchaInvalid_returns31001() throws Exception {
        when(captchaStore.verifyAndConsumeRegister(anyString(), anyString())).thenReturn(false);
        String body = """
                {"email":"new@example.com","password":"abcd1234","confirmPassword":"abcd1234",\
                "captchaTicket":"t1","captchaAnswer":"AB12"}""";
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(31001));
        verify(userRepository, never()).insertPendingUser(anyString(), anyString(), any(Instant.class));
        verify(mailService, never()).sendActivation(anyString(), anyString());
    }

    @Test
    void register_emailAlreadyRegistered_returns31002() throws Exception {
        when(captchaStore.verifyAndConsumeRegister(anyString(), anyString())).thenReturn(true);
        Instant now = Instant.now();
        when(userRepository.findByEmail(anyString())).thenReturn(Optional.of(
                new UserRow(1L, "dup@example.com", "hash", UserStatus.PENDING_ACTIVATION, 0, now, now)));
        String body = """
                {"email":"dup@example.com","password":"abcd1234","confirmPassword":"abcd1234",\
                "captchaTicket":"t1","captchaAnswer":"AB12"}""";
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(31002));
        verify(userRepository, never()).insertPendingUser(anyString(), anyString(), any(Instant.class));
        verify(mailService, never()).sendActivation(anyString(), anyString());
    }
}
