package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.LoginRequest;
import com.examplesimpleshop.ecommerce.dto.LoginResponse;
import com.examplesimpleshop.ecommerce.dto.RegisterRequest;
import com.examplesimpleshop.ecommerce.dto.UserResponse;
import com.examplesimpleshop.ecommerce.entity.Role;
import com.examplesimpleshop.ecommerce.entity.User;
import com.examplesimpleshop.ecommerce.exception.InvalidCredentialsException;
import com.examplesimpleshop.ecommerce.repository.UserRepository;
import com.examplesimpleshop.ecommerce.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

@Service
public class UserService {

    /**
     * Số điện thoại: có thể bắt đầu bằng '+', gồm 9-15 chữ số.
     */
    private static final Pattern PHONE_PATTERN = Pattern.compile("^\\+?\\d{9,15}$");

    private static final String INVALID_CREDENTIALS_MESSAGE =
            "Username/số điện thoại hoặc mật khẩu không chính xác.";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public UserService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public List<User> getAll() {
        return userRepository.findAll();
    }

    private boolean isPhone(String value) {
        return value != null && PHONE_PATTERN.matcher(value).matches();
    }

    @Transactional
    public User register(RegisterRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Dữ liệu đăng ký không hợp lệ.");
        }

        String identifier = request.getUsername() != null ? request.getUsername().trim() : "";
        String password = request.getPassword() != null ? request.getPassword() : "";

        if (identifier.isEmpty()) {
            throw new IllegalArgumentException("Username hoặc số điện thoại không được để trống.");
        }

        if (password.isEmpty()) {
            throw new IllegalArgumentException("Mật khẩu không được để trống.");
        }

        // Kiểm tra trùng ở cả 2 cột để tránh xung đột khi đăng nhập
        if (userRepository.existsByPhone(identifier) || userRepository.existsByNameIgnoreCase(identifier)) {
            throw new IllegalArgumentException(isPhone(identifier)
                    ? "Số điện thoại đã được đăng ký tài khoản khác."
                    : "Username đã được sử dụng.");
        }

        User user = new User();
        user.setName(identifier);
        // Nếu người dùng nhập số điện thoại thì lưu luôn vào cột phone
        user.setPhone(isPhone(identifier) ? identifier : null);
        user.setPassword(passwordEncoder.encode(password));
        user.setRole(Role.USER);

        return userRepository.save(user);
    }

    public LoginResponse login(LoginRequest request) {
        String identifier = request.getUsername() != null ? request.getUsername().trim() : "";
        String rawPassword = request.getPassword() != null ? request.getPassword() : "";

        if (identifier.isEmpty()) {
            throw new IllegalArgumentException("Username hoặc số điện thoại không được để trống.");
        }

        // Đăng nhập bằng số điện thoại HOẶC username
        Optional<User> found = userRepository.findByPhone(identifier);
        if (found.isEmpty()) {
            found = userRepository.findByNameIgnoreCase(identifier);
        }
        User user = found.orElseThrow(() -> new InvalidCredentialsException(INVALID_CREDENTIALS_MESSAGE));

        boolean matches;
        String currentPassword = user.getPassword();
        if (currentPassword != null && (currentPassword.startsWith("$2a$") || currentPassword.startsWith("$2b$") || currentPassword.startsWith("$2y$"))) {
            matches = passwordEncoder.matches(rawPassword, currentPassword);
        } else {
            // Tự động nâng cấp mật khẩu cũ dạng plain text lên BCrypt
            matches = rawPassword.equals(currentPassword);
            if (matches) {
                user.setPassword(passwordEncoder.encode(rawPassword));
                userRepository.save(user);
            }
        }

        if (!matches) {
            throw new InvalidCredentialsException(INVALID_CREDENTIALS_MESSAGE);
        }

        // Tạo JWT Token
        String accessToken = jwtService.generateToken(user);
        long expiresIn = jwtService.getExpirationInSeconds();

        return new LoginResponse(
                accessToken,
                "Bearer",
                expiresIn,
                UserResponse.fromEntity(user)
        );
    }
}
