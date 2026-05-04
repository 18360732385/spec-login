package com.ai.spec.login.service.auth;

import com.ai.spec.login.config.AuthProperties;
import com.ai.spec.login.enums.ErrorCode;
import com.ai.spec.login.enums.UserStatus;
import com.ai.spec.login.exception.BizException;
import com.ai.spec.login.model.dto.auth.PasswordForgotRequest;
import com.ai.spec.login.model.dto.auth.PasswordResetRequest;
import com.ai.spec.login.model.entity.PasswordResetTokenRow;
import com.ai.spec.login.model.entity.UserRow;
import com.ai.spec.login.repository.PasswordResetTokenRepository;
import com.ai.spec.login.repository.UserRepository;
import com.ai.spec.login.redis.CaptchaStore;
import com.ai.spec.login.security.PasswordHasher;
import com.ai.spec.login.service.mail.MailService;
import com.ai.spec.login.util.Emails;
import com.ai.spec.login.util.PasswordRules;
import com.ai.spec.login.util.SecureTokens;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
public class PasswordRecoveryService {

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final CaptchaStore captchaStore;
    private final PasswordHasher passwordHasher;
    private final MailService mailService;
    private final AuthProperties authProperties;

    public PasswordRecoveryService(
            UserRepository userRepository,
            PasswordResetTokenRepository passwordResetTokenRepository,
            CaptchaStore captchaStore,
            PasswordHasher passwordHasher,
            MailService mailService,
            AuthProperties authProperties) {
        this.userRepository = userRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.captchaStore = captchaStore;
        this.passwordHasher = passwordHasher;
        this.mailService = mailService;
        this.authProperties = authProperties;
    }

    /**
     * 邮箱不存在或未激活时不发信；不向调用方区分。
     */
    public void requestForgot(PasswordForgotRequest req) {
        if (!captchaStore.verifyAndConsumeForgot(req.captchaTicket(), req.captchaAnswer())) {
            throw new BizException(ErrorCode.CAPTCHA_INVALID);
        }
        String email = Emails.normalize(req.email());
        UserRow user = userRepository.findByEmail(email).orElse(null);
        if (user == null || user.status() != UserStatus.ACTIVE) {
            return;
        }
        Instant now = Instant.now();
        String plain = SecureTokens.randomUrlToken(32);
        String tokenHash = SecureTokens.sha256Hex(plain);
        Instant expires = now.plus(authProperties.resetTokenTtlHours(), ChronoUnit.HOURS);
        passwordResetTokenRepository.insert(user.id(), tokenHash, expires, now);
        mailService.sendPasswordReset(email, plain);
    }

    @Transactional
    public void reset(PasswordResetRequest req) {
        PasswordRules.validate(req.newPassword());
        if (!req.newPassword().equals(req.confirmPassword())) {
            throw new BizException(ErrorCode.PASSWORD_MISMATCH);
        }
        String hash = SecureTokens.sha256Hex(req.token());
        Instant now = Instant.now();
        PasswordResetTokenRow row = passwordResetTokenRepository.findValidByHash(hash, now)
                .orElseThrow(() -> new BizException(ErrorCode.PASSWORD_RESET_TOKEN_INVALID));
        UserRow user = userRepository.findById(row.userId())
                .orElseThrow(() -> new BizException(ErrorCode.PASSWORD_RESET_TOKEN_INVALID));
        String newHash = passwordHasher.hash(req.newPassword());
        userRepository.updatePasswordHash(user.id(), newHash, now);
        userRepository.bumpCredentialVersion(user.id(), now);
        passwordResetTokenRepository.markUsed(row.id(), now);
    }
}
