package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.ApiResponse;
import com.examplesimpleshop.ecommerce.dto.LoginRequest;
import com.examplesimpleshop.ecommerce.dto.LoginResponse;
import com.examplesimpleshop.ecommerce.dto.RegisterRequest;
import com.examplesimpleshop.ecommerce.dto.UserResponse;
import com.examplesimpleshop.ecommerce.entity.User;
import com.examplesimpleshop.ecommerce.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<UserResponse> register(@Valid @RequestBody RegisterRequest request) {
        User user = userService.register(request);
        return ApiResponse.success("Đăng ký tài khoản thành công", UserResponse.fromEntity(user));
    }

    @PostMapping("/login")
    public ApiResponse<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        LoginResponse response = userService.login(request);
        return ApiResponse.success("Đăng nhập thành công", response);
    }

    @GetMapping
    public List<User> getAll() {
        return userService.getAll();
    }
}
