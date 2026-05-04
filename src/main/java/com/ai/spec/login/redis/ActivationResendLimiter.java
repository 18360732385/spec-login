package com.ai.spec.login.redis;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Component
public class ActivationResendLimiter {

    private static final int WINDOW_SECONDS = 60;

    private final StringRedisTemplate redis;

    public ActivationResendLimiter(StringRedisTemplate redis) {
        this.redis = redis;
    }

    /**
     * @return true 表示允许发送；false 表示过于频繁
     */
    public boolean tryAcquire(String emailNormalized) {
        String key = RedisKeys.activationResend(emailNormalized);
        Boolean ok = redis.opsForValue().setIfAbsent(key, "1", Duration.ofSeconds(WINDOW_SECONDS));
        return Boolean.TRUE.equals(ok);
    }
}
