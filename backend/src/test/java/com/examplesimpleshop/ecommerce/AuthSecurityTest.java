package com.examplesimpleshop.ecommerce;

import com.examplesimpleshop.ecommerce.entity.Role;
import com.examplesimpleshop.ecommerce.entity.User;
import com.examplesimpleshop.ecommerce.repository.UserRepository;
import com.examplesimpleshop.ecommerce.security.AuthInterceptor;
import com.examplesimpleshop.ecommerce.security.AuthenticatedUser;
import com.examplesimpleshop.ecommerce.security.ForbiddenException;
import com.examplesimpleshop.ecommerce.security.JwtService;
import com.examplesimpleshop.ecommerce.security.UnauthorizedException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthSecurityTest {

    private static final String TEST_SECRET = "test-secret-key-for-jwt-unit-testing-1234567890";

    @Mock
    private UserRepository userRepository;

    private JwtService jwtService;
    private AuthInterceptor authInterceptor;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService(new ObjectMapper(), TEST_SECRET, 3600);
        authInterceptor = new AuthInterceptor(jwtService, userRepository);
    }

    @Test
    void jwtService_generatesAndVerifiesValidToken() {
        User user = createUser(5L, "khach@example.com", "Khách Hàng", Role.USER);
        String token = jwtService.generateToken(user);

        AuthenticatedUser parsed = jwtService.parseAndVerify(token);
        assertThat(parsed.userId()).isEqualTo(5L);
        assertThat(parsed.email()).isEqualTo("khach@example.com");
        assertThat(parsed.role()).isEqualTo(Role.USER);
    }

    @Test
    void jwtService_rejectsTamperedToken() {
        User user = createUser(5L, "khach@example.com", "Khách Hàng", Role.USER);
        String token = jwtService.generateToken(user);
        String tampered = token.substring(0, token.length() - 3) + "xxx";

        assertThatThrownBy(() -> jwtService.parseAndVerify(tampered))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void authInterceptor_blocksWalletWithoutToken() {
        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/wallet");
        MockHttpServletResponse res = new MockHttpServletResponse();

        assertThatThrownBy(() -> authInterceptor.preHandle(req, res, new Object()))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void authInterceptor_allowsWalletWithValidUserToken() {
        User user = createUser(12L, "user@example.com", "User A", Role.USER);
        when(userRepository.findByIdAndDeletedDateIsNull(12L)).thenReturn(Optional.of(user));

        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/wallet");
        req.addHeader("Authorization", "Bearer " + jwtService.generateToken(user));
        MockHttpServletResponse res = new MockHttpServletResponse();

        boolean allowed = authInterceptor.preHandle(req, res, new Object());
        assertThat(allowed).isTrue();
        AuthenticatedUser attr = (AuthenticatedUser) req.getAttribute(AuthInterceptor.REQUEST_ATTR_AUTH_USER);
        assertThat(attr).isNotNull();
        assertThat(attr.userId()).isEqualTo(12L);
    }

    @Test
    void authInterceptor_forbidsNonAdminOnAdminWalletEndpoint() {
        User normalUser = createUser(12L, "user@example.com", "User A", Role.USER);
        when(userRepository.findByIdAndDeletedDateIsNull(12L)).thenReturn(Optional.of(normalUser));

        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/admin/wallets/12/adjust");
        req.addHeader("Authorization", "Bearer " + jwtService.generateToken(normalUser));
        MockHttpServletResponse res = new MockHttpServletResponse();

        assertThatThrownBy(() -> authInterceptor.preHandle(req, res, new Object()))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void authInterceptor_allowsAdminOnAdminWalletEndpoint() {
        User admin = createUser(1L, "admin@banmacbook.com", "Admin", Role.ADMIN);
        when(userRepository.findByIdAndDeletedDateIsNull(1L)).thenReturn(Optional.of(admin));

        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/admin/wallets/12/adjust");
        req.addHeader("Authorization", "Bearer " + jwtService.generateToken(admin));
        MockHttpServletResponse res = new MockHttpServletResponse();

        boolean allowed = authInterceptor.preHandle(req, res, new Object());
        assertThat(allowed).isTrue();
        AuthenticatedUser attr = (AuthenticatedUser) req.getAttribute(AuthInterceptor.REQUEST_ATTR_AUTH_USER);
        assertThat(attr).isNotNull();
        assertThat(attr.isAdmin()).isTrue();
    }

    @Test
    void authInterceptor_rejectsDeletedUserEvenWithValidToken() {
        User user = createUser(99L, "deleted@example.com", "Deleted", Role.USER);
        when(userRepository.findByIdAndDeletedDateIsNull(99L)).thenReturn(Optional.empty());

        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/wallet/topups");
        req.addHeader("Authorization", "Bearer " + jwtService.generateToken(user));
        MockHttpServletResponse res = new MockHttpServletResponse();

        assertThatThrownBy(() -> authInterceptor.preHandle(req, res, new Object()))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void authInterceptor_allowsCorsOptionsPreflight() {
        MockHttpServletRequest req = new MockHttpServletRequest("OPTIONS", "/api/admin/wallets");
        MockHttpServletResponse res = new MockHttpServletResponse();

        assertThat(authInterceptor.preHandle(req, res, new Object())).isTrue();
    }

    private User createUser(Long id, String email, String name, Role role) {
        User u = new User();
        u.setId(id);
        u.setEmail(email);
        u.setName(name);
        u.setRole(role);
        return u;
    }
}
