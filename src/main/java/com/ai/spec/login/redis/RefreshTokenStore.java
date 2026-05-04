package com.ai.spec.login.redis;

import com.ai.spec.login.util.SecureTokens;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.Set;

@Component
public class RefreshTokenStore {

    public record Meta(long userId, String familyId, long expEpochSeconds, int cv, String rotationId, boolean rememberMe) {}

    private final StringRedisTemplate redis;
    private final ObjectMapper objectMapper;

    public RefreshTokenStore(StringRedisTemplate redis, ObjectMapper objectMapper) {
        this.redis = redis;
        this.objectMapper = objectMapper;
    }

    public String issueRefreshPlain() {
        return SecureTokens.randomUrlToken(32);
    }

    public void put(String refreshPlain, Meta meta, long ttlSeconds) throws JsonProcessingException {
        String digest = SecureTokens.sha256Hex(refreshPlain);
        String key = RedisKeys.refresh(digest);
        String json = objectMapper.writeValueAsString(meta);
        redis.opsForValue().set(key, json, Duration.ofSeconds(ttlSeconds));
        redis.opsForSet().add(RedisKeys.family(meta.familyId()), digest);
    }

    public Meta getAndRemove(String refreshPlain) throws JsonProcessingException {
        String digest = SecureTokens.sha256Hex(refreshPlain);
        String key = RedisKeys.refresh(digest);
        String json = redis.opsForValue().getAndDelete(key);
        if (json == null) {
            return null;
        }
        Meta meta = objectMapper.readValue(json, Meta.class);
        redis.opsForSet().remove(RedisKeys.family(meta.familyId()), digest);
        return meta;
    }

    public Meta peek(String refreshPlain) throws JsonProcessingException {
        String digest = SecureTokens.sha256Hex(refreshPlain);
        String json = redis.opsForValue().get(RedisKeys.refresh(digest));
        if (json == null) {
            return null;
        }
        return objectMapper.readValue(json, Meta.class);
    }

    public void remove(String refreshPlain) throws JsonProcessingException {
        getAndRemove(refreshPlain);
    }

    public void revokeFamily(String familyId) {
        String fk = RedisKeys.family(familyId);
        Set<String> digests = redis.opsForSet().members(fk);
        if (digests != null) {
            for (String digest : digests) {
                redis.delete(RedisKeys.refresh(digest));
            }
        }
        redis.delete(fk);
    }
}
