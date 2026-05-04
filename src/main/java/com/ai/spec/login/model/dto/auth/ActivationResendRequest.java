package com.ai.spec.login.model.dto.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record ActivationResendRequest(
        @NotBlank @Email String email,
        @NotBlank String captchaTicket,
        @NotBlank String captchaAnswer
) {}
