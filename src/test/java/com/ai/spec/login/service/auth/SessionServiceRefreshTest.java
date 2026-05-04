package com.ai.spec.login.service.auth;

import com.ai.spec.login.config.AuthProperties;
import com.ai.spec.login.enums.ErrorCode;
import com.ai.spec.login.enums.UserStatus;
import com.ai.spec.login.exception.BizException;
import com.ai.spec.login.model.dto.auth.TokenPairResponse;
import com.ai.spec.login.model.entity.UserRow;
import com.ai.spec.login.redis.CaptchaStore;
import com.ai.spec.login.redis.LoginAttemptStore;
import com.ai.spec.login.redis.RefreshTokenStore;
import com.ai.spec.login.redis.RefreshTokenStore.Meta;
import com.ai.spec.login.repository.UserRepository;
import com.ai.spec.login.security.JwtService;
import com.ai.spec.login.security.PasswordHasher;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Task 12.4：refresh 旋转与 Redis 元数据；Task 13.3 语义：凭证版本提升后旧 refresh 元数据拒绝刷新。
 */
@ExtendWith(MockitoExtension.class)
class SessionServiceRefreshTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordHasher passwordHasher;
    @Mock
    private JwtService jwtService;
    @Mock
    private RefreshTokenStore refreshTokenStore;
    @Mock
    private LoginAttemptStore loginAttemptStore;
    @Mock
    private CaptchaStore captchaStore;
    @Mock
    private AuthProperties authProperties;

    @InjectMocks
    private SessionService sessionService;

    @Test
    void refresh_whenCredentialVersionMismatch_throwsUnauthorized() throws Exception {
        long exp = Instant.now().getEpochSecond() + 3600;
        Meta old = new Meta(1L, "fam-1", exp, 0, "rot-1", false);
        when(refreshTokenStore.getAndRemove("old-refresh")).thenReturn(old);
        Instant now = Instant.now();
        when(userRepository.findById(1L)).thenReturn(Optional.of(
                new UserRow(1L, "u@e.com", "h", UserStatus.ACTIVE, 1, now, now)));

        BizException ex = assertThrows(BizException.class, () -> sessionService.refresh("old-refresh"));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
        verify(refreshTokenStore, never()).put(anyString(), any(), anyLong());
    }

    @Test
    void refresh_whenCvMatches_rotatesAndReturnsNewPair() throws Exception {
        long exp = Instant.now().getEpochSecond() + 3600;
        Meta old = new Meta(1L, "fam-1", exp, 2, "rot-1", false);
        when(refreshTokenStore.getAndRemove("old-plain")).thenReturn(old);
        Instant now = Instant.now();
        when(userRepository.findById(1L)).thenReturn(Optional.of(
                new UserRow(1L, "u@e.com", "h", UserStatus.ACTIVE, 2, now, now)));
        when(refreshTokenStore.issueRefreshPlain()).thenReturn("new-plain");
        AuthProperties.Jwt jwt = new AuthProperties.Jwt("login-service", 15, "s".repeat(32));
        when(authProperties.jwt()).thenReturn(jwt);
        when(authProperties.refreshTtlSessionHours()).thenReturn(8);
        when(jwtService.issueAccess(1L, 2)).thenReturn("new-access");

        TokenPairResponse out = sessionService.refresh("old-plain");

        assertEquals("new-access", out.accessToken());
        assertEquals("new-plain", out.refreshToken());
        verify(refreshTokenStore).put(eq("new-plain"), any(Meta.class), anyLong());
    }
}
