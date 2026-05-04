package com.ai.spec.login.controller;

import com.ai.spec.login.controller.auth.CaptchaAuthController;
import com.ai.spec.login.model.dto.auth.CaptchaResponse;
import com.ai.spec.login.security.JwtService;
import com.ai.spec.login.service.auth.CaptchaService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = CaptchaAuthController.class)
@SuppressWarnings("unused")
class CaptchaAuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private CaptchaService captchaService;

    @MockBean
    private JwtService jwtService;

    @Test
    void registerCaptcha_returnsTicket() throws Exception {
        when(captchaService.createRegisterCaptcha()).thenReturn(new CaptchaResponse("ticket-1", "aW1nZ0Jhc2U2NA=="));
        mockMvc.perform(get("/api/v1/auth/captcha/register"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0))
                .andExpect(jsonPath("$.data.ticket").value("ticket-1"))
                .andExpect(jsonPath("$.data.imageBase64").exists());
    }
}
