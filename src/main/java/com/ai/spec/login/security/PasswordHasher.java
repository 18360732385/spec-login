package com.ai.spec.login.security;

import at.favre.lib.crypto.bcrypt.BCrypt;
import com.ai.spec.login.config.AuthProperties;
import org.springframework.stereotype.Component;

@Component
public class PasswordHasher {
    private final int cost;

    public PasswordHasher(AuthProperties props) {
        this.cost = props.bcryptCost();
    }

    public String hash(String rawPassword) {
        return BCrypt.withDefaults().hashToString(cost, rawPassword.toCharArray());
    }

    public boolean verify(String rawPassword, String bcryptHash) {
        BCrypt.Result r = BCrypt.verifyer().verify(rawPassword.toCharArray(), bcryptHash);
        return r.verified;
    }
}
