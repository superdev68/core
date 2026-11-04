package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.LoginRequest;
import com.examplesimpleshop.ecommerce.dto.RegisterRequest;
import com.examplesimpleshop.ecommerce.entity.Role;
import com.examplesimpleshop.ecommerce.entity.User;
import com.examplesimpleshop.ecommerce.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<User> getAll() {
        return userRepository.findAll();
    }

    public User register(RegisterRequest request) {
        if (userRepository.existsByNameIgnoreCase(request.getName().trim())) {
            throw new IllegalArgumentException("Name is already taken.");
        }

        if (userRepository.existsByEmailIgnoreCase(request.getEmail().trim())) {
            throw new IllegalArgumentException("Email is already registered.");
        }

        if (userRepository.existsByPhoneIgnoreCase(request.getPhone().trim())) {
            throw new IllegalArgumentException("Phone number is already registered.");
        }

        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(request.getEmail().trim().toLowerCase());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setPhone(request.getPhone().trim());
        user.setRole(Role.USER);
        return userRepository.save(user);
    }

    public User login(LoginRequest request) {
        User user = userRepository.findByPhone(request.getPhone().trim())
                .orElseThrow(() -> new IllegalArgumentException("Invalid phone number or password."));

        boolean matches;
        String currentPassword = user.getPassword();
        if (currentPassword != null && (currentPassword.startsWith("$2a$") || currentPassword.startsWith("$2b$") || currentPassword.startsWith("$2y$"))) {
            matches = passwordEncoder.matches(request.getPassword(), currentPassword);
        } else {
            matches = request.getPassword().equals(currentPassword);
            if (matches) {
                user.setPassword(passwordEncoder.encode(request.getPassword()));
                userRepository.save(user);
            }
        }

        if (!matches) {
            throw new IllegalArgumentException("Invalid phone number or password.");
        }

        return user;
    }
}
