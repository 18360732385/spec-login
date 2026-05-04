package com.ai.spec.login.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebAuthConfig implements WebMvcConfigurer {

    private final AuthProperties authProperties;

    public WebAuthConfig(AuthProperties authProperties) {
        this.authProperties = authProperties;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        var reg = registry.addMapping("/api/**")
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH")
                .allowedHeaders("*")
                .exposedHeaders("Authorization")
                .allowCredentials(false);
        if (authProperties.corsAllowedOrigins() == null || authProperties.corsAllowedOrigins().isEmpty()) {
            reg.allowedOriginPatterns("*");
        } else {
            reg.allowedOrigins(authProperties.corsAllowedOrigins().toArray(new String[0]));
        }
    }
}
