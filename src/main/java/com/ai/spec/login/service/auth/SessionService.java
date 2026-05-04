package com.ai.spec.login.service.auth;

import com.ai.spec.login.config.AuthProperties;
import com.ai.spec.login.enums.ErrorCode;
import com.ai.spec.login.enums.UserStatus;
import com.ai.spec.login.exception.BizException;
import com.ai.spec.login.model.dto.auth.LoginRequest;
import com.ai.spec.login.model.dto.auth.TokenPairResponse;
import com.ai.spec.login.model.entity.UserRow;
import com.ai.spec.login.repository.UserRepository;
import com.ai.spec.login.redis.CaptchaStore;
import com.ai.spec.login.redis.LoginAttemptStore;
import com.ai.spec.login.redis.RefreshTokenStore;
import com.ai.spec.login.redis.RefreshTokenStore.Meta;
import com.ai.spec.login.security.JwtService;
import com.ai.spec.login.security.PasswordHasher;
import com.ai.spec.login.util.Emails;
import com.fasterxml.jackson.core.JsonProcessingException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Service
public class SessionService {

    private static final int CAPTCHA_AFTER_FAILURES = 3;

    private final UserRepository userRepository;
    private final PasswordHasher passwordHasher;
    private final JwtService jwtService;
    private final RefreshTokenStore refreshTokenStore;
    private final LoginAttemptStore loginAttemptStore;
    private final CaptchaStore captchaStore;
    private final AuthProperties authProperties;

    public SessionService(
            UserRepository userRepository,
            PasswordHasher passwordHasher,
            JwtService jwtService,
            RefreshTokenStore refreshTokenStore,
            LoginAttemptStore loginAttemptStore,
            CaptchaStore captchaStore,
            AuthProperties authProperties) {
        this.userRepository = userRepository;
        this.passwordHasher = passwordHasher;
        this.jwtService = jwtService;
        this.refreshTokenStore = refreshTokenStore;
        this.loginAttemptStore = loginAttemptStore;
        this.captchaStore = captchaStore;
        this.authProperties = authProperties;
    }

    public TokenPairResponse login(LoginRequest req) throws Exception {
        String email = Emails.normalize(req.email());
        if (loginAttemptStore.isLocked(email)) {
            throw new BizException(ErrorCode.LOGIN_LOCKED);
        }
        boolean remember = Boolean.TRUE.equals(req.rememberMe());
        int fails = loginAttemptStore.getFailureCount(email);
        if (fails >= CAPTCHA_AFTER_FAILURES) {
            if (req.captchaTicket() == null || req.captchaAnswer() == null
                    || !captchaStore.verifyAndConsumeLogin(req.captchaTicket(), req.captchaAnswer())) {
                throw new BizException(ErrorCode.CAPTCHA_INVALID);
            }
        }
        UserRow user = userRepository.findByEmail(email).orElse(null);
        if (user == null) {
            loginAttemptStore.incrementFailures(email);
            throw new BizException(ErrorCode.INVALID_EMAIL_OR_PASSWORD);
        }
        if (user.status() == UserStatus.PENDING_ACTIVATION) {
            throw new BizException(ErrorCode.ACCOUNT_NOT_ACTIVATED);
        }
        if (user.status() == UserStatus.DISABLED) {
            throw new BizException(ErrorCode.ACCOUNT_DISABLED);
        }
        if (!passwordHasher.verify(req.password(), user.passwordHash())) {
            loginAttemptStore.incrementFailures(email);
            throw new BizException(ErrorCode.INVALID_EMAIL_OR_PASSWORD);
        }
        loginAttemptStore.clearFailures(email);
        return issueTokens(user, remember);
    }

    private TokenPairResponse issueTokens(UserRow user, boolean rememberMe) throws Exception {
        String familyId = UUID.randomUUID().toString();
        String refreshPlain = refreshTokenStore.issueRefreshPlain();
        long ttlSec = rememberMe
                ? TimeUnit.HOURS.toSeconds(authProperties.refreshTtlRememberHours())
                : TimeUnit.HOURS.toSeconds(authProperties.refreshTtlSessionHours());
        long refreshExp = Instant.now().getEpochSecond() + ttlSec;
        String rotationId = UUID.randomUUID().toString();
        Meta meta = new Meta(user.id(), familyId, refreshExp, user.credentialVersion(), rotationId, rememberMe);
        try {
            refreshTokenStore.put(refreshPlain, meta, ttlSec);
        } catch (JsonProcessingException e) {
            throw new BizException(ErrorCode.INTERNAL_ERROR, "刷新令牌写入失败", null, e);
        }
        String access = jwtService.issueAccess(user.id(), user.credentialVersion());
        long accessExp = Instant.now().plus(authProperties.jwt().accessTtlMinutes(), ChronoUnit.MINUTES).getEpochSecond();
        return new TokenPairResponse(access, refreshPlain, accessExp, refreshExp);
    }

    public TokenPairResponse refresh(String refreshPlain) throws Exception {
        Meta old;
        try {
            old = refreshTokenStore.getAndRemove(refreshPlain);
        } catch (JsonProcessingException e) {
            throw new BizException(ErrorCode.INTERNAL_ERROR, "刷新令牌读取失败", null, e);
        }
        if (old == null) {
            throw new BizException(ErrorCode.UNAUTHORIZED);
        }
        if (Instant.now().getEpochSecond() > old.expEpochSeconds()) {
            throw new BizException(ErrorCode.UNAUTHORIZED);
        }
        UserRow user = userRepository.findById(old.userId())
                .orElseThrow(() -> new BizException(ErrorCode.UNAUTHORIZED));
        if (user.credentialVersion() != old.cv()) {
            throw new BizException(ErrorCode.UNAUTHORIZED);
        }
        String newPlain = refreshTokenStore.issueRefreshPlain();
        long ttlSec = old.rememberMe()
                ? TimeUnit.HOURS.toSeconds(authProperties.refreshTtlRememberHours())
                : TimeUnit.HOURS.toSeconds(authProperties.refreshTtlSessionHours());
        long refreshExp = Instant.now().getEpochSecond() + ttlSec;
        String rotationId = UUID.randomUUID().toString();
        Meta meta = new Meta(user.id(), old.familyId(), refreshExp, user.credentialVersion(), rotationId, old.rememberMe());
        try {
            refreshTokenStore.put(newPlain, meta, ttlSec);
        } catch (JsonProcessingException e) {
            throw new BizException(ErrorCode.INTERNAL_ERROR, "刷新令牌写入失败", null, e);
        }
        String access = jwtService.issueAccess(user.id(), user.credentialVersion());
        long accessExp = Instant.now().plus(authProperties.jwt().accessTtlMinutes(), ChronoUnit.MINUTES).getEpochSecond();
        return new TokenPairResponse(access, newPlain, accessExp, refreshExp);
    }

    public void logout(String refreshPlain) {
        try {
            refreshTokenStore.remove(refreshPlain);
        } catch (JsonProcessingException e) {
            throw new BizException(ErrorCode.INTERNAL_ERROR, "登出失败", null, e);
        }
    }
}
