package com.ai.spec.login.repository;

import com.ai.spec.login.model.entity.PasswordResetTokenRow;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public class PasswordResetTokenRepository {

    private static final RowMapper<PasswordResetTokenRow> M = (rs, i) -> new PasswordResetTokenRow(
            rs.getLong("id"),
            rs.getLong("user_id"),
            rs.getString("token_hash"),
            rs.getTimestamp("expires_at").toInstant(),
            rs.getTimestamp("used_at") != null ? rs.getTimestamp("used_at").toInstant() : null,
            rs.getTimestamp("created_at").toInstant()
    );

    private final JdbcTemplate jdbc;

    public PasswordResetTokenRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void insert(long userId, String tokenHash, Instant expiresAt, Instant createdAt) {
        jdbc.update(
                "INSERT INTO password_reset_tokens (user_id, token_hash, expires_at, used_at, created_at) VALUES (?, ?, ?, NULL, ?)",
                userId,
                tokenHash,
                Timestamp.from(expiresAt),
                Timestamp.from(createdAt)
        );
    }

    public Optional<PasswordResetTokenRow> findValidByHash(String tokenHash, Instant now) {
        List<PasswordResetTokenRow> list = jdbc.query(
                "SELECT id, user_id, token_hash, expires_at, used_at, created_at FROM password_reset_tokens "
                        + "WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?",
                M,
                tokenHash,
                Timestamp.from(now)
        );
        return list.isEmpty() ? Optional.empty() : Optional.of(list.get(0));
    }

    public void markUsed(long id, Instant usedAt) {
        jdbc.update("UPDATE password_reset_tokens SET used_at = ? WHERE id = ?", Timestamp.from(usedAt), id);
    }
}
