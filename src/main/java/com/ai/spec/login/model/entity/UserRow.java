package com.ai.spec.login.model.entity;

import com.ai.spec.login.enums.UserStatus;

import java.time.Instant;

public record UserRow(
        Long id,
        String email,
        String passwordHash,
        UserStatus status,
        int credentialVersion,
        Instant createdAt,
        Instant updatedAt
) {}
