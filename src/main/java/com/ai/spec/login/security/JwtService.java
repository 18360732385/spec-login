package com.ai.spec.login.security;

import com.ai.spec.login.config.AuthProperties;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.crypto.MACVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

@Service
public class JwtService {
    private final AuthProperties props;

    public JwtService(AuthProperties props) {
        if (props.jwt().secret().getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("app.jwt.secret must be at least 32 bytes");
        }
        this.props = props;
    }

    public String issueAccess(long userId, int credentialVersion) throws Exception {
        Instant now = Instant.now();
        Instant exp = now.plusSeconds(props.jwt().accessTtlMinutes() * 60L);
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .issuer(props.jwt().issuer())
                .subject(String.valueOf(userId))
                .jwtID(UUID.randomUUID().toString())
                .issueTime(Date.from(now))
                .expirationTime(Date.from(exp))
                .claim("cv", credentialVersion)
                .build();
        SignedJWT jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.HS256), claims);
        jwt.sign(new MACSigner(props.jwt().secret().getBytes(StandardCharsets.UTF_8)));
        return jwt.serialize();
    }

    public ParsedAccess parseAndVerify(String token) throws Exception {
        SignedJWT jwt = SignedJWT.parse(token);
        if (!jwt.verify(new MACVerifier(props.jwt().secret().getBytes(StandardCharsets.UTF_8)))) {
            throw new IllegalArgumentException("bad signature");
        }
        JWTClaimsSet c = jwt.getJWTClaimsSet();
        if (c.getExpirationTime() == null || !c.getExpirationTime().toInstant().isAfter(Instant.now())) {
            throw new IllegalArgumentException("expired");
        }
        long userId = Long.parseLong(c.getSubject());
        int cv = ((Number) c.getClaim("cv")).intValue();
        return new ParsedAccess(userId, cv, c.getJWTID());
    }

    public record ParsedAccess(long userId, int credentialVersion, String jti) {}
}
