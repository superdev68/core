package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.LoginRequest;
import com.examplesimpleshop.ecommerce.dto.RegisterRequest;
import com.examplesimpleshop.ecommerce.entity.Role;
import com.examplesimpleshop.ecommerce.entity.User;
import com.examplesimpleshop.ecommerce.repository.UserRepository;
import com.examplesimpleshop.ecommerce.repository.WalletRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final WalletRepository walletRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository,
                       WalletRepository walletRepository,
                       PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.walletRepository = walletRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<User> getAll() {
        return userRepository.findAllByDeletedDateIsNull();
    }

    @Transactional
    public User register(RegisterRequest request) {
        if (userRepository.existsByEmailIgnoreCaseAndDeletedDateIsNull(request.getEmail())) {
            throw new IllegalArgumentException("Email is already registered.");
        }

        User user = new User();
        user.setName(request.getName());
        user.setEmail(request.getEmail().toLowerCase());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(Role.USER);
        User saved = userRepository.save(user);
        walletRepository.ensureWalletExists(saved.getId());
        return saved;
    }

    @Transactional
    public User login(LoginRequest request) {
        User user = userRepository.findByEmailIgnoreCaseAndDeletedDateIsNull(request.getEmail())
                .orElseThrow(() -> new IllegalArgumentException("Invalid email or password."));

        String rawPassword = request.getPassword();
        String storedPassword = user.getPassword();
        if (rawPassword == null || storedPassword == null) {
            throw new IllegalArgumentException("Invalid email or password.");
        }

        if (isBcryptHash(storedPassword)) {
            if (!passwordEncoder.matches(rawPassword, storedPassword)) {
                throw new IllegalArgumentException("Invalid email or password.");
            }
        } else {
            // Tương thích ngược cho tài khoản cũ đang lưu plain text: kiểm tra khớp rồi tự động nâng cấp lên BCrypt
            boolean matched = MessageDigest.isEqual(
                    storedPassword.getBytes(StandardCharsets.UTF_8),
                    rawPassword.getBytes(StandardCharsets.UTF_8)
            );
            if (!matched) {
                throw new IllegalArgumentException("Invalid email or password.");
            }
            user.setPassword(passwordEncoder.encode(rawPassword));
            userRepository.save(user);
        }

        return user;
    }

    private boolean isBcryptHash(String value) {
        return value.startsWith("$2a$") || value.startsWith("$2b$") || value.startsWith("$2y$");
    }
}
