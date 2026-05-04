package com.ai.spec.login.redis;

import com.ai.spec.login.util.SecureTokens;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.Locale;
import java.util.function.Function;

@Component
public class CaptchaStore {

    private final StringRedisTemplate redis;

    public CaptchaStore(StringRedisTemplate redis) {
        this.redis = redis;
    }

    public void saveRegister(String ticket, String answerPlain, int ttlSeconds) {
        save(RedisKeys::captchaRegister, ticket, answerPlain, ttlSeconds);
    }

    public void saveLogin(String ticket, String answerPlain, int ttlSeconds) {
        save(RedisKeys::captchaLogin, ticket, answerPlain, ttlSeconds);
    }

    public void saveForgot(String ticket, String answerPlain, int ttlSeconds) {
        save(RedisKeys::captchaForgot, ticket, answerPlain, ttlSeconds);
    }

    private void save(Function<String, String> keyFn, String ticket, String answerPlain, int ttlSeconds) {
        String hash = SecureTokens.sha256Hex(answerPlain.toUpperCase(Locale.ROOT));
        redis.opsForValue().set(keyFn.apply(ticket), hash, Duration.ofSeconds(ttlSeconds));
    }

    public boolean verifyAndConsumeRegister(String ticket, String answerPlain) {
        return verifyAndConsume(RedisKeys::captchaRegister, ticket, answerPlain);
    }

    public boolean verifyAndConsumeLogin(String ticket, String answerPlain) {
        return verifyAndConsume(RedisKeys::captchaLogin, ticket, answerPlain);
    }

    public boolean verifyAndConsumeForgot(String ticket, String answerPlain) {
        return verifyAndConsume(RedisKeys::captchaForgot, ticket, answerPlain);
    }

    private boolean verifyAndConsume(Function<String, String> keyFn, String ticket, String answerPlain) {
        String key = keyFn.apply(ticket);
        String expected = redis.opsForValue().get(key);
        if (expected == null) {
            return false;
        }
        redis.delete(key);
        String actual = SecureTokens.sha256Hex(answerPlain.toUpperCase(Locale.ROOT));
        return SecureTokens.constantTimeEquals(expected, actual);
    }
}
