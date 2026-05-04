package com.ai.spec.login.model.entity;

import java.time.Instant;

public record PasswordResetTokenRow(
        long id,
        long userId,
        String tokenHash,
        Instant expiresAt,
        Instant usedAt,
        Instant createdAt
) {
    public boolean isConsumed() {
        return usedAt != null;
    }
}
