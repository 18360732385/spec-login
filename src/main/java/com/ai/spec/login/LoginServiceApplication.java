package com.ai.spec.login;

import com.ai.spec.login.config.AuthProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

/**
 * 描述：login-service 应用入口，负责启动 Spring Boot 容器。
 * 作者：spec-login
 * 创建时间：2026-04-22
 */
@SpringBootApplication
@EnableConfigurationProperties(AuthProperties.class)
public class LoginServiceApplication {

    public static void main(String[] args) {
        // 启动 Spring 应用上下文
        SpringApplication.run(LoginServiceApplication.class, args);
    }
}
