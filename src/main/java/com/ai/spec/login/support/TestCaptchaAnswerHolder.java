package com.ai.spec.login.support;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

/**
 * 仅 test：保存 ticket → 明文验证码，供集成测试无需 OCR。
 */
@Component
@Profile("test")
public class TestCaptchaAnswerHolder {

    private final ConcurrentMap<String, String> answers = new ConcurrentHashMap<>();

    public void put(String ticket, String answerPlain) {
        answers.put(ticket, answerPlain);
    }

    public String getAnswer(String ticket) {
        return answers.get(ticket);
    }
}
