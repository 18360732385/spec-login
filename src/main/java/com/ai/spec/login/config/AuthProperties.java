package com.ai.spec.login.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

import java.util.List;

@Validated
@ConfigurationProperties(prefix = "app")
public record AuthProperties(
        @NotBlank String frontendBaseUrl,
        Jwt jwt,
        @Min(60) @Max(900) int captchaTtlSeconds,
        @Min(1) @Max(72) int activationTokenTtlHours,
        @Min(1) @Max(24) int resetTokenTtlHours,
        @Min(4) @Max(15) int bcryptCost,
        @Min(1) @Max(24 * 14) int refreshTtlRememberHours,
        @Min(1) @Max(48) int refreshTtlSessionHours,
        /** 为空则 CORS 使用通配（仅开发便利，生产须配置）。 */
        List<String> corsAllowedOrigins
) {
    public record Jwt(
            @NotBlank String issuer,
            @Min(1) @Max(120) int accessTtlMinutes,
            @NotBlank String secret
    ) {}
}
