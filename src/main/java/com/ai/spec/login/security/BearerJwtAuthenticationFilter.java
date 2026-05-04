package com.ai.spec.login.security;

import com.ai.spec.login.enums.ErrorCode;
import com.ai.spec.login.model.dto.ApiResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.AntPathMatcher;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 100)
public class BearerJwtAuthenticationFilter extends OncePerRequestFilter {

    public static final String ATTR_USER_ID = "userId";

    private static final AntPathMatcher MATCHER = new AntPathMatcher();

    /**
     * (HTTP method, ant pattern)；method 为 {@code *} 表示任意方法。
     */
    private static final List<Map.Entry<String, String>> WHITELIST = List.of(
            Map.entry("GET", "/api/v1/health"),
            Map.entry("GET", "/api/v1/ping"),
            Map.entry("GET", "/api/v1/auth/captcha/register"),
            Map.entry("GET", "/api/v1/auth/captcha/login"),
            Map.entry("GET", "/api/v1/auth/captcha/forgot-password"),
            Map.entry("POST", "/api/v1/auth/register"),
            Map.entry("POST", "/api/v1/auth/activation/resend"),
            Map.entry("GET", "/api/v1/auth/activation/complete"),
            Map.entry("POST", "/api/v1/auth/login"),
            Map.entry("POST", "/api/v1/auth/refresh"),
            Map.entry("POST", "/api/v1/auth/logout"),
            Map.entry("POST", "/api/v1/auth/password/forgot"),
            Map.entry("POST", "/api/v1/auth/password/reset"),
            Map.entry("*", "/api/v1/_probe/**")
    );

    private final JwtService jwtService;
    private final ObjectMapper objectMapper;

    public BearerJwtAuthenticationFilter(JwtService jwtService, ObjectMapper objectMapper) {
        this.jwtService = jwtService;
        this.objectMapper = objectMapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) throws ServletException {
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        String path = request.getRequestURI();
        String method = request.getMethod();
        for (Map.Entry<String, String> e : WHITELIST) {
            String m = e.getKey();
            String p = e.getValue();
            if (!"*".equals(m) && !m.equalsIgnoreCase(method)) {
                continue;
            }
            if (MATCHER.match(p, path)) {
                return true;
            }
        }
        return false;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header == null || !header.regionMatches(true, 0, "Bearer ", 0, 7)) {
            writeUnauthorized(response);
            return;
        }
        String raw = header.substring(7).trim();
        try {
            JwtService.ParsedAccess parsed = jwtService.parseAndVerify(raw);
            request.setAttribute(ATTR_USER_ID, parsed.userId());
            filterChain.doFilter(request, response);
        } catch (Exception e) {
            writeUnauthorized(response);
        }
    }

    private void writeUnauthorized(HttpServletResponse response) throws IOException {
        response.setStatus(ErrorCode.UNAUTHORIZED.getHttpStatus().value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        ApiResponse<Map<String, Object>> body = ApiResponse.fail(
                ErrorCode.UNAUTHORIZED.getCode(),
                ErrorCode.UNAUTHORIZED.getDefaultMessage(),
                null
        );
        objectMapper.writeValue(response.getOutputStream(), body);
    }
}
