package com.ai.spec.login.support;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.concurrent.atomic.AtomicReference;

/**
 * 仅 test profile：保存最近一次注册发出的激活明文 token，供集成测试消费。
 */
@Component
@Profile("test")
public class TestActivationTokenHolder {

    private final AtomicReference<String> lastActivationPlain = new AtomicReference<>();

    public void capture(String plainToken) {
        lastActivationPlain.set(plainToken);
    }

    public String getLastActivationPlain() {
        return lastActivationPlain.get();
    }

    public void clear() {
        lastActivationPlain.set(null);
    }
}
