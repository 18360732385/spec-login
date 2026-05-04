package com.ai.spec.login.service.mail;

import com.ai.spec.login.config.AuthProperties;
import com.ai.spec.login.enums.ErrorCode;
import com.ai.spec.login.exception.BizException;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.thymeleaf.context.Context;
import org.thymeleaf.spring6.SpringTemplateEngine;

import java.nio.charset.StandardCharsets;

@Service
public class MailService {

    private final JavaMailSender mailSender;
    private final SpringTemplateEngine thymeleaf;
    private final AuthProperties props;

    public MailService(JavaMailSender mailSender, SpringTemplateEngine thymeleaf, AuthProperties props) {
        this.mailSender = mailSender;
        this.thymeleaf = thymeleaf;
        this.props = props;
    }

    public void sendActivation(String toEmail, String tokenPlain) {
        String link = props.frontendBaseUrl() + "/activate?token=" + tokenPlain;
        Context ctx = new Context();
        ctx.setVariable("activationLink", link);
        String html = thymeleaf.process("mail/activation", ctx);
        sendHtml(toEmail, "请激活您的账户", html);
    }

    public void sendPasswordReset(String toEmail, String tokenPlain) {
        String link = props.frontendBaseUrl() + "/reset-password?token=" + tokenPlain;
        Context ctx = new Context();
        ctx.setVariable("resetLink", link);
        String html = thymeleaf.process("mail/reset-password", ctx);
        sendHtml(toEmail, "重置您的密码", html);
    }

    private void sendHtml(String to, String subject, String html) {
        try {
            MimeMessage msg = mailSender.createMimeMessage();
            MimeMessageHelper h = new MimeMessageHelper(msg, true, StandardCharsets.UTF_8.name());
            h.setTo(to);
            h.setSubject(subject);
            h.setText(html, true);
            mailSender.send(msg);
        } catch (MessagingException e) {
            throw new BizException(ErrorCode.MAIL_SEND_FAILED, null, null, e);
        }
    }
}
