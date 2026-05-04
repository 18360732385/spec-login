package com.ai.spec.login.enums;

/**
 * 与表 users.status TINYINT 一致：1 待激活，2 正常，3 禁用。
 */
public enum UserStatus {
    PENDING_ACTIVATION((byte) 1),
    ACTIVE((byte) 2),
    DISABLED((byte) 3);

    private final byte code;

    UserStatus(byte code) {
        this.code = code;
    }

    public byte code() {
        return code;
    }

    public static UserStatus fromCode(byte b) {
        for (UserStatus s : values()) {
            if (s.code == b) {
                return s;
            }
        }
        throw new IllegalArgumentException("unknown status: " + b);
    }
}
