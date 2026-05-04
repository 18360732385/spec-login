package com.ai.spec.login.service.auth;

import com.ai.spec.login.config.AuthProperties;
import com.ai.spec.login.model.dto.auth.CaptchaResponse;
import com.ai.spec.login.redis.CaptchaStore;
import com.ai.spec.login.support.TestCaptchaAnswerHolder;
import com.ai.spec.login.util.SecureTokens;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Base64;

@Service
public class CaptchaService {

    static {
        System.setProperty("java.awt.headless", "true");
    }

    private final CaptchaStore captchaStore;
    private final AuthProperties authProperties;
    private final ObjectProvider<TestCaptchaAnswerHolder> testCaptchaAnswers;

    public CaptchaService(
            CaptchaStore captchaStore,
            AuthProperties authProperties,
            ObjectProvider<TestCaptchaAnswerHolder> testCaptchaAnswers) {
        this.captchaStore = captchaStore;
        this.authProperties = authProperties;
        this.testCaptchaAnswers = testCaptchaAnswers;
    }

    public CaptchaResponse createRegisterCaptcha() throws IOException {
        return create(kind -> captchaStore.saveRegister(kind.ticket(), kind.answer(), authProperties.captchaTtlSeconds()));
    }

    public CaptchaResponse createLoginCaptcha() throws IOException {
        return create(kind -> captchaStore.saveLogin(kind.ticket(), kind.answer(), authProperties.captchaTtlSeconds()));
    }

    public CaptchaResponse createForgotCaptcha() throws IOException {
        return create(kind -> captchaStore.saveForgot(kind.ticket(), kind.answer(), authProperties.captchaTtlSeconds()));
    }

    private CaptchaResponse create(CaptchaSaver saver) throws IOException {
        String ticket = SecureTokens.randomUrlToken(16);
        String answer = SecureTokens.randomCaptchaText(4);
        saver.save(new CaptchaKind(ticket, answer));
        testCaptchaAnswers.ifAvailable(h -> h.put(ticket, answer));
        String imageBase64 = renderPngBase64(answer);
        return new CaptchaResponse(ticket, imageBase64);
    }

    private String renderPngBase64(String text) throws IOException {
        int w = 120;
        int h = 40;
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, w, h);
        g.setColor(Color.BLACK);
        g.setFont(new Font("Arial", Font.BOLD, 28));
        g.drawString(text, 12, 30);
        g.dispose();
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        ImageIO.write(img, "png", bos);
        return Base64.getEncoder().encodeToString(bos.toByteArray());
    }

    @FunctionalInterface
    private interface CaptchaSaver {
        void save(CaptchaKind kind);
    }

    private record CaptchaKind(String ticket, String answer) {}
}
