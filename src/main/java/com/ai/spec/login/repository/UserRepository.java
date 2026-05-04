package com.ai.spec.login.repository;

import com.ai.spec.login.enums.UserStatus;
import com.ai.spec.login.model.entity.UserRow;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Objects;
import java.util.Optional;

@Repository
public class UserRepository {

    private static final RowMapper<UserRow> ROW_MAPPER = (rs, i) -> new UserRow(
            rs.getLong("id"),
            rs.getString("email"),
            rs.getString("password_hash"),
            UserStatus.fromCode(rs.getByte("status")),
            rs.getInt("credential_version"),
            rs.getTimestamp("created_at").toInstant(),
            rs.getTimestamp("updated_at").toInstant()
    );

    private final JdbcTemplate jdbc;

    public UserRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<UserRow> findByEmail(String emailNormalized) {
        var list = jdbc.query(
                "SELECT id, email, password_hash, status, credential_version, created_at, updated_at FROM users WHERE email = ?",
                ROW_MAPPER,
                emailNormalized
        );
        return list.isEmpty() ? Optional.empty() : Optional.of(list.get(0));
    }

    public Optional<UserRow> findById(long id) {
        var list = jdbc.query(
                "SELECT id, email, password_hash, status, credential_version, created_at, updated_at FROM users WHERE id = ?",
                ROW_MAPPER,
                id
        );
        return list.isEmpty() ? Optional.empty() : Optional.of(list.get(0));
    }

    public long insertPendingUser(String email, String passwordHash, Instant now) {
        KeyHolder kh = new GeneratedKeyHolder();
        Timestamp ts = Timestamp.from(now);
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO users (email, password_hash, status, credential_version, created_at, updated_at) VALUES (?, ?, ?, 0, ?, ?)",
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setString(1, email);
            ps.setString(2, passwordHash);
            ps.setByte(3, UserStatus.PENDING_ACTIVATION.code());
            ps.setTimestamp(4, ts);
            ps.setTimestamp(5, ts);
            return ps;
        }, kh);
        return Objects.requireNonNull(kh.getKey()).longValue();
    }

    public void updateStatus(long userId, UserStatus newStatus, Instant now) {
        jdbc.update(
                "UPDATE users SET status = ?, updated_at = ? WHERE id = ?",
                newStatus.code(),
                Timestamp.from(now),
                userId
        );
    }

    public int bumpCredentialVersion(long userId, Instant now) {
        return jdbc.update(
                "UPDATE users SET credential_version = credential_version + 1, updated_at = ? WHERE id = ?",
                Timestamp.from(now),
                userId
        );
    }

    public void updatePasswordHash(long userId, String passwordHash, Instant now) {
        jdbc.update(
                "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?",
                passwordHash,
                Timestamp.from(now),
                userId
        );
    }
}
