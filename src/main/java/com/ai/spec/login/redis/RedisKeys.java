package com.ai.spec.login.redis;

public final class RedisKeys {
    public static final String PREFIX = "login:";

    private RedisKeys() {}

    public static String captchaRegister(String ticket) {
        return PREFIX + "captcha:register:" + ticket;
    }

    public static String captchaLogin(String ticket) {
        return PREFIX + "captcha:login:" + ticket;
    }

    public static String captchaForgot(String ticket) {
        return PREFIX + "captcha:forgot:" + ticket;
    }

    public static String failCount(String emailNormalized) {
        return PREFIX + "fail_count:" + emailNormalized;
    }

    public static String lock(String emailNormalized) {
        return PREFIX + "lock:" + emailNormalized;
    }

    public static String activationResend(String emailNormalized) {
        return PREFIX + "rl:activation_resend:" + emailNormalized;
    }

    public static String refresh(String tokenSha256Hex) {
        return PREFIX + "refresh:" + tokenSha256Hex;
    }

    public static String family(String familyId) {
        return PREFIX + "family:" + familyId;
    }
}
