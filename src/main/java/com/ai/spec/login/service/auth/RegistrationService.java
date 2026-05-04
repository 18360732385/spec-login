package com.ai.spec.login.service.auth;

import com.ai.spec.login.config.AuthProperties;
import com.ai.spec.login.enums.ErrorCode;
import com.ai.spec.login.exception.BizException;
import com.ai.spec.login.model.dto.auth.RegisterRequest;
import com.ai.spec.login.repository.ActivationTokenRepository;
import com.ai.spec.login.repository.UserRepository;
import com.ai.spec.login.redis.CaptchaStore;
import com.ai.spec.login.security.PasswordHasher;
import com.ai.spec.login.service.mail.MailService;
import com.ai.spec.login.support.TestActivationTokenHolder;
import com.ai.spec.login.util.Emails;
import com.ai.spec.login.util.PasswordRules;
import com.ai.spec.login.util.SecureTokens;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
public class RegistrationService {

    private final UserRepository userRepository;
    private final ActivationTokenRepository activationTokenRepository;
    private final CaptchaStore captchaStore;
    private final PasswordHasher passwordHasher;
    private final MailService mailService;
    private final AuthProperties authProperties;
    private final ObjectProvider<TestActivationTokenHolder> testActivationTokenHolder;

    public RegistrationService(
            UserRepository userRepository,
            ActivationTokenRepository activationTokenRepository,
            CaptchaStore captchaStore,
            PasswordHasher passwordHasher,
            MailService mailService,
            AuthProperties authProperties,
            ObjectProvider<TestActivationTokenHolder> testActivationTokenHolder) {
        this.userRepository = userRepository;
        this.activationTokenRepository = activationTokenRepository;
        this.captchaStore = captchaStore;
        this.passwordHasher = passwordHasher;
        this.mailService = mailService;
        this.authProperties = authProperties;
        this.testActivationTokenHolder = testActivationTokenHolder;
    }

    @Transactional
    public void register(RegisterRequest req) {
        PasswordRules.validate(req.password());
        if (!req.password().equals(req.confirmPassword())) {
            throw new BizException(ErrorCode.PASSWORD_MISMATCH);
        }
        if (!captchaStore.verifyAndConsumeRegister(req.captchaTicket(), req.captchaAnswer())) {
            throw new BizException(ErrorCode.CAPTCHA_INVALID);
        }
        String email = Emails.normalize(req.email());
        if (userRepository.findByEmail(email).isPresent()) {
            throw new BizException(ErrorCode.EMAIL_ALREADY_REGISTERED);
        }
        String hash = passwordHasher.hash(req.password());
        Instant now = Instant.now();
        long userId = userRepository.insertPendingUser(email, hash, now);
        String plain = SecureTokens.randomUrlToken(32);
        String tokenHash = SecureTokens.sha256Hex(plain);
        Instant expires = now.plus(authProperties.activationTokenTtlHours(), ChronoUnit.HOURS);
        activationTokenRepository.insert(userId, tokenHash, expires, now);
        testActivationTokenHolder.ifAvailable(h -> h.capture(plain));
        mailService.sendActivation(email, plain);
    }
}
