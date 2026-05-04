package com.ai.spec.login.model.dto.auth;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank @Email String email,
        @NotBlank String password,
        @JsonProperty("rememberMe") Boolean rememberMe,
        String captchaTicket,
        String captchaAnswer
) {}
