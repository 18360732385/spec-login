package com.ai.spec.login.util;

import com.ai.spec.login.enums.ErrorCode;
import com.ai.spec.login.exception.BizException;

import java.util.regex.Pattern;

public final class PasswordRules {
    private static final Pattern PATTERN = Pattern.compile("^(?=.*[A-Za-z])(?=.*\\d).{8,20}$");

    private PasswordRules() {}

    public static void validate(String password) {
        if (password == null || !PATTERN.matcher(password).matches()) {
            throw new BizException(ErrorCode.PASSWORD_POLICY);
        }
    }
}
