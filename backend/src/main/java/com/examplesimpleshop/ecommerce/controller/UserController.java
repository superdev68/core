package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.AuthUserResponse;
import com.examplesimpleshop.ecommerce.dto.LoginRequest;
import com.examplesimpleshop.ecommerce.dto.RegisterRequest;
import com.examplesimpleshop.ecommerce.entity.User;
import com.examplesimpleshop.ecommerce.security.JwtService;
import com.examplesimpleshop.ecommerce.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final JwtService jwtService;

    public UserController(UserService userService, JwtService jwtService) {
        this.userService = userService;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthUserResponse register(@Valid @RequestBody RegisterRequest request) {
        User user = userService.register(request);
        return AuthUserResponse.of(user, jwtService.generateToken(user));
    }

    @PostMapping("/login")
    public AuthUserResponse login(@Valid @RequestBody LoginRequest request) {
        User user = userService.login(request);
        return AuthUserResponse.of(user, jwtService.generateToken(user));
    }

    @GetMapping
    public List<User> getAll() {
        return userService.getAll();
    }
}
