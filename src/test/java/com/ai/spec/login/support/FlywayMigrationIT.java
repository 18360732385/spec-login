package com.ai.spec.login.support;

import com.ai.spec.login.LoginServiceApplication;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * 验证 Testcontainers + Flyway 可拉起 schema（默认 Surefire 排除 {@code docker} 组；有 Docker 时：{@code mvn test -Dgroups=docker -Dtest=FlywayMigrationIT}）。
 */
@Tag("docker")
@Testcontainers
@SpringBootTest(classes = LoginServiceApplication.class)
@ActiveProfiles("test")
class FlywayMigrationIT extends AbstractContainerIT {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void flywayCreatedUsersTable() {
        Integer n = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'users'",
                Integer.class);
        assertEquals(1, n);
    }
}
