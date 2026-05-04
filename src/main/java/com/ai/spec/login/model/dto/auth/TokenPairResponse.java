package com.ai.spec.login.model.dto.auth;

public record TokenPairResponse(
        String accessToken,
        String refreshToken,
        long accessExpiresAtEpochSeconds,
        long refreshExpiresAtEpochSeconds
) {}
