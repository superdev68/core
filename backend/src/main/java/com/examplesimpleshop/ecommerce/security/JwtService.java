package com.examplesimpleshop.ecommerce.security;

import com.examplesimpleshop.ecommerce.entity.Role;
import com.examplesimpleshop.ecommerce.entity.User;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class JwtService {

    private static final String HMAC_ALG = "HmacSHA256";
    private static final Base64.Encoder URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder URL_DECODER = Base64.getUrlDecoder();
    private static final String HEADER_B64 = URL_ENCODER.encodeToString(
            "{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8)
    );

    private final ObjectMapper objectMapper;
    private final byte[] secretBytes;
    private final long expirationSeconds;

    public JwtService(
            ObjectMapper objectMapper,
            @Value("${app.auth.jwt-secret:banmacbook-dev-jwt-secret-change-in-production-2026-x9k2m7}") String secret,
            @Value("${app.auth.jwt-expiration-seconds:604800}") long expirationSeconds
    ) {
        this.objectMapper = objectMapper;
        if (secret == null || secret.trim().length() < 32) {
            throw new IllegalStateException("app.auth.jwt-secret phải có độ dài tối thiểu 32 ký tự.");
        }
        this.secretBytes = secret.trim().getBytes(StandardCharsets.UTF_8);
        this.expirationSeconds = expirationSeconds > 0 ? expirationSeconds : 604800L;
    }

    public String generateToken(User user) {
        if (user == null || user.getId() == null) {
            throw new IllegalArgumentException("Không thể tạo token cho user không hợp lệ.");
        }
        long now = Instant.now().getEpochSecond();
        long exp = now + expirationSeconds;

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("sub", user.getId());
        payload.put("email", user.getEmail());
        payload.put("name", user.getName());
        payload.put("role", user.getRole() != null ? user.getRole().name() : Role.USER.name());
        payload.put("iat", now);
        payload.put("exp", exp);

        try {
            String payloadB64 = URL_ENCODER.encodeToString(objectMapper.writeValueAsBytes(payload));
            String signingInput = HEADER_B64 + "." + payloadB64;
            String signatureB64 = URL_ENCODER.encodeToString(hmacSha256(signingInput));
            return signingInput + "." + signatureB64;
        } catch (Exception e) {
            throw new IllegalStateException("Không thể khởi tạo JWT token.", e);
        }
    }

    public AuthenticatedUser parseAndVerify(String token) {
        if (token == null || token.isBlank()) {
            throw new UnauthorizedException("Thiếu token xác thực. Vui lòng đăng nhập lại.");
        }
        String[] parts = token.trim().split("\\.");
        if (parts.length != 3) {
            throw new UnauthorizedException("Token xác thực không hợp lệ.");
        }

        String signingInput = parts[0] + "." + parts[1];
        byte[] expectedSig = hmacSha256(signingInput);
        byte[] providedSig;
        try {
            providedSig = URL_DECODER.decode(parts[2]);
        } catch (IllegalArgumentException e) {
            throw new UnauthorizedException("Token xác thực không hợp lệ.");
        }

        if (!MessageDigest.isEqual(expectedSig, providedSig)) {
            throw new UnauthorizedException("Chữ ký token không hợp lệ.");
        }

        Map<String, Object> claims;
        try {
            byte[] payloadBytes = URL_DECODER.decode(parts[1]);
            claims = objectMapper.readValue(payloadBytes, new TypeReference<>() {});
        } catch (Exception e) {
            throw new UnauthorizedException("Không thể đọc nội dung token xác thực.");
        }

        long now = Instant.now().getEpochSecond();
        Long exp = toLong(claims.get("exp"));
        if (exp == null || exp <= now) {
            throw new UnauthorizedException("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
        }

        Long userId = toLong(claims.get("sub"));
        if (userId == null) {
            throw new UnauthorizedException("Token thiếu thông tin người dùng.");
        }

        String email = claims.get("email") != null ? String.valueOf(claims.get("email")) : null;
        String name = claims.get("name") != null ? String.valueOf(claims.get("name")) : null;
        Role role = Role.USER;
        if (claims.get("role") != null) {
            try {
                role = Role.valueOf(String.valueOf(claims.get("role")));
            } catch (IllegalArgumentException ignored) {
                role = Role.USER;
            }
        }

        return new AuthenticatedUser(userId, email, name, role);
    }

    private byte[] hmacSha256(String data) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALG);
            mac.init(new SecretKeySpec(secretBytes, HMAC_ALG));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new IllegalStateException("Lỗi khi ký HMAC-SHA256.", e);
        }
    }

    private Long toLong(Object val) {
        if (val instanceof Number number) {
            return number.longValue();
        }
        if (val instanceof String str) {
            try {
                return Long.parseLong(str);
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }
}
