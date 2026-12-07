package com.examplesimpleshop.ecommerce;

import com.examplesimpleshop.ecommerce.dto.LoginRequest;
import com.examplesimpleshop.ecommerce.dto.RegisterRequest;
import com.examplesimpleshop.ecommerce.entity.Role;
import com.examplesimpleshop.ecommerce.entity.User;
import com.examplesimpleshop.ecommerce.repository.UserRepository;
import com.examplesimpleshop.ecommerce.repository.WalletRepository;
import com.examplesimpleshop.ecommerce.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServicePasswordTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private WalletRepository walletRepository;

    private PasswordEncoder passwordEncoder;
    private UserService userService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        userService = new UserService(userRepository, walletRepository, passwordEncoder);
    }

    @Test
    void register_hashesPasswordWithBcrypt() {
        RegisterRequest req = new RegisterRequest();
        req.setName("Nguyen Van A");
        req.setEmail("a@example.com");
        req.setPassword("secret123");

        when(userRepository.existsByEmailIgnoreCaseAndDeletedDateIsNull("a@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(10L);
            return u;
        });

        User saved = userService.register(req);

        assertThat(saved.getPassword()).isNotEqualTo("secret123");
        assertThat(saved.getPassword()).startsWith("$2");
        assertThat(passwordEncoder.matches("secret123", saved.getPassword())).isTrue();
        verify(walletRepository).ensureWalletExists(10L);
    }

    @Test
    void login_verifiesBcryptPassword() {
        User user = new User("Nguyen Van A", "a@example.com", passwordEncoder.encode("secret123"), Role.USER);
        user.setId(10L);
        when(userRepository.findByEmailIgnoreCaseAndDeletedDateIsNull("a@example.com"))
                .thenReturn(Optional.of(user));

        LoginRequest ok = new LoginRequest();
        ok.setEmail("a@example.com");
        ok.setPassword("secret123");
        assertThat(userService.login(ok).getId()).isEqualTo(10L);
        verify(userRepository, never()).save(any());

        LoginRequest wrong = new LoginRequest();
        wrong.setEmail("a@example.com");
        wrong.setPassword("wrong-pass");
        assertThatThrownBy(() -> userService.login(wrong))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void login_migratesLegacyPlainTextPasswordToBcryptOnSuccess() {
        User legacyUser = new User("Old User", "old@example.com", "oldpass123", Role.USER);
        legacyUser.setId(20L);
        when(userRepository.findByEmailIgnoreCaseAndDeletedDateIsNull("old@example.com"))
                .thenReturn(Optional.of(legacyUser));

        LoginRequest req = new LoginRequest();
        req.setEmail("old@example.com");
        req.setPassword("oldpass123");

        User loggedIn = userService.login(req);
        assertThat(loggedIn.getId()).isEqualTo(20L);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        String upgradedHash = captor.getValue().getPassword();
        assertThat(upgradedHash).isNotEqualTo("oldpass123");
        assertThat(upgradedHash).startsWith("$2");
        assertThat(passwordEncoder.matches("oldpass123", upgradedHash)).isTrue();
    }
}
