package com.ai.spec.login.repository;

import com.ai.spec.login.model.entity.ActivationTokenRow;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public class ActivationTokenRepository {

    private static final RowMapper<ActivationTokenRow> M = (rs, i) -> new ActivationTokenRow(
            rs.getLong("id"),
            rs.getLong("user_id"),
            rs.getString("token_hash"),
            rs.getTimestamp("expires_at").toInstant(),
            rs.getTimestamp("used_at") != null ? rs.getTimestamp("used_at").toInstant() : null,
            rs.getTimestamp("created_at").toInstant()
    );

    private final JdbcTemplate jdbc;

    public ActivationTokenRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void insert(long userId, String tokenHash, Instant expiresAt, Instant createdAt) {
        jdbc.update(
                "INSERT INTO activation_tokens (user_id, token_hash, expires_at, used_at, created_at) VALUES (?, ?, ?, NULL, ?)",
                userId,
                tokenHash,
                Timestamp.from(expiresAt),
                Timestamp.from(createdAt)
        );
    }

    /**
     * 未使用且未过期。
     */
    public Optional<ActivationTokenRow> findValidByHash(String tokenHash, Instant now) {
        List<ActivationTokenRow> list = jdbc.query(
                "SELECT id, user_id, token_hash, expires_at, used_at, created_at FROM activation_tokens "
                        + "WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?",
                M,
                tokenHash,
                Timestamp.from(now)
        );
        return list.isEmpty() ? Optional.empty() : Optional.of(list.get(0));
    }

    public void markUsed(long id, Instant usedAt) {
        jdbc.update("UPDATE activation_tokens SET used_at = ? WHERE id = ?", Timestamp.from(usedAt), id);
    }
}
