package com.ai.spec.login.service.auth;

import com.ai.spec.login.config.AuthProperties;
import com.ai.spec.login.enums.ErrorCode;
import com.ai.spec.login.enums.UserStatus;
import com.ai.spec.login.exception.BizException;
import com.ai.spec.login.model.dto.auth.ActivationResendRequest;
import com.ai.spec.login.model.entity.ActivationTokenRow;
import com.ai.spec.login.model.entity.UserRow;
import com.ai.spec.login.repository.ActivationTokenRepository;
import com.ai.spec.login.repository.UserRepository;
import com.ai.spec.login.redis.ActivationResendLimiter;
import com.ai.spec.login.redis.CaptchaStore;
import com.ai.spec.login.service.mail.MailService;
import com.ai.spec.login.support.TestActivationTokenHolder;
import com.ai.spec.login.util.Emails;
import com.ai.spec.login.util.SecureTokens;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
public class ActivationService {

    private final UserRepository userRepository;
    private final ActivationTokenRepository activationTokenRepository;
    private final CaptchaStore captchaStore;
    private final ActivationResendLimiter activationResendLimiter;
    private final MailService mailService;
    private final AuthProperties authProperties;
    private final ObjectProvider<TestActivationTokenHolder> testActivationTokenHolder;

    public ActivationService(
            UserRepository userRepository,
            ActivationTokenRepository activationTokenRepository,
            CaptchaStore captchaStore,
            ActivationResendLimiter activationResendLimiter,
            MailService mailService,
            AuthProperties authProperties,
            ObjectProvider<TestActivationTokenHolder> testActivationTokenHolder) {
        this.userRepository = userRepository;
        this.activationTokenRepository = activationTokenRepository;
        this.captchaStore = captchaStore;
        this.activationResendLimiter = activationResendLimiter;
        this.mailService = mailService;
        this.authProperties = authProperties;
        this.testActivationTokenHolder = testActivationTokenHolder;
    }

    @Transactional
    public void resend(ActivationResendRequest req) {
        if (!captchaStore.verifyAndConsumeRegister(req.captchaTicket(), req.captchaAnswer())) {
            throw new BizException(ErrorCode.CAPTCHA_INVALID);
        }
        String email = Emails.normalize(req.email());
        if (!activationResendLimiter.tryAcquire(email)) {
            throw new BizException(ErrorCode.PASSWORD_RESET_THROTTLED, "每分钟最多发送一次激活邮件");
        }
        UserRow user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BizException(ErrorCode.INVALID_EMAIL_OR_PASSWORD, "邮箱或密码错误"));
        if (user.status() == UserStatus.DISABLED) {
            throw new BizException(ErrorCode.ACCOUNT_DISABLED);
        }
        if (user.status() != UserStatus.PENDING_ACTIVATION) {
            throw new BizException(ErrorCode.ACTIVATION_TOKEN_USED);
        }
        Instant now = Instant.now();
        String plain = SecureTokens.randomUrlToken(32);
        String tokenHash = SecureTokens.sha256Hex(plain);
        Instant expires = now.plus(authProperties.activationTokenTtlHours(), ChronoUnit.HOURS);
        activationTokenRepository.insert(user.id(), tokenHash, expires, now);
        testActivationTokenHolder.ifAvailable(h -> h.capture(plain));
        mailService.sendActivation(email, plain);
    }

    @Transactional
    public void complete(String tokenPlain) {
        if (tokenPlain == null || tokenPlain.isBlank()) {
            throw new BizException(ErrorCode.ACTIVATION_TOKEN_INVALID);
        }
        String hash = SecureTokens.sha256Hex(tokenPlain);
        Instant now = Instant.now();
        ActivationTokenRow row = activationTokenRepository.findValidByHash(hash, now)
                .orElseThrow(() -> new BizException(ErrorCode.ACTIVATION_TOKEN_INVALID));
        UserRow user = userRepository.findById(row.userId())
                .orElseThrow(() -> new BizException(ErrorCode.ACTIVATION_TOKEN_INVALID));
        if (user.status() == UserStatus.ACTIVE) {
            throw new BizException(ErrorCode.ACTIVATION_TOKEN_USED);
        }
        activationTokenRepository.markUsed(row.id(), now);
        userRepository.updateStatus(user.id(), UserStatus.ACTIVE, now);
    }
}
