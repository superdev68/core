package com.examplesimpleshop.ecommerce.security;

import com.examplesimpleshop.ecommerce.entity.Role;
import com.examplesimpleshop.ecommerce.entity.User;
import com.examplesimpleshop.ecommerce.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
public class AuthInterceptor implements HandlerInterceptor {

    public static final String REQUEST_ATTR_AUTH_USER = "AUTH_USER";
    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public AuthInterceptor(JwtService jwtService, UserRepository userRepository) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }

        String path = request.getRequestURI();
        boolean isAdminPath = path.startsWith("/api/admin/");
        boolean isWalletPath = path.equals("/api/wallet") || path.startsWith("/api/wallet/");

        String token = extractBearerToken(request);

        if (isAdminPath || isWalletPath) {
            AuthenticatedUser authUser = authenticateAndLoadUser(token);
            if (isAdminPath && !authUser.isAdmin()) {
                throw new ForbiddenException("Bạn không có quyền truy cập khu vực quản trị.");
            }
            request.setAttribute(REQUEST_ATTR_AUTH_USER, authUser);
            return true;
        }

        // Các endpoint tùy chọn auth (VD: /api/templates/{id}/order): nếu client có gửi Bearer token thì verify & gắn vào request
        if (token != null && !token.isBlank()) {
            AuthenticatedUser authUser = authenticateAndLoadUser(token);
            request.setAttribute(REQUEST_ATTR_AUTH_USER, authUser);
        }
        return true;
    }

    private AuthenticatedUser authenticateAndLoadUser(String token) {
        AuthenticatedUser tokenUser = jwtService.parseAndVerify(token);
        User dbUser = userRepository.findByIdAndDeletedDateIsNull(tokenUser.userId())
                .orElseThrow(() -> new UnauthorizedException("Tài khoản không tồn tại hoặc đã bị vô hiệu hóa."));
        Role currentRole = dbUser.getRole() != null ? dbUser.getRole() : Role.USER;
        return new AuthenticatedUser(dbUser.getId(), dbUser.getEmail(), dbUser.getName(), currentRole);
    }

    private String extractBearerToken(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (header == null || header.isBlank()) {
            return null;
        }
        if (header.regionMatches(true, 0, BEARER_PREFIX, 0, BEARER_PREFIX.length())) {
            return header.substring(BEARER_PREFIX.length()).trim();
        }
        return null;
    }
}
