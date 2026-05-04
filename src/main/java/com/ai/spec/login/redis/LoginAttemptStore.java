package com.ai.spec.login.redis;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.concurrent.TimeUnit;

@Component
public class LoginAttemptStore {

    private static final int LOCK_SECONDS = 15 * 60;
    private static final int FAIL_COUNT_TTL_SECONDS = 30 * 60;

    private final StringRedisTemplate redis;

    public LoginAttemptStore(StringRedisTemplate redis) {
        this.redis = redis;
    }

    public boolean isLocked(String emailNormalized) {
        Boolean b = redis.hasKey(RedisKeys.lock(emailNormalized));
        return Boolean.TRUE.equals(b);
    }

    public int getFailureCount(String emailNormalized) {
        String v = redis.opsForValue().get(RedisKeys.failCount(emailNormalized));
        if (v == null) {
            return 0;
        }
        try {
            return Integer.parseInt(v);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    /**
     * 登录密码错误后调用：返回新的累计失败次数。
     */
    public int incrementFailures(String emailNormalized) {
        String k = RedisKeys.failCount(emailNormalized);
        Long n = redis.opsForValue().increment(k);
        if (n != null && n == 1L) {
            redis.expire(k, FAIL_COUNT_TTL_SECONDS, TimeUnit.SECONDS);
        }
        int count = n != null ? n.intValue() : 1;
        if (count >= 5) {
            redis.opsForValue().set(RedisKeys.lock(emailNormalized), "1", Duration.ofSeconds(LOCK_SECONDS));
        }
        return count;
    }

    public void clearFailures(String emailNormalized) {
        redis.delete(RedisKeys.failCount(emailNormalized));
        redis.delete(RedisKeys.lock(emailNormalized));
    }
}
