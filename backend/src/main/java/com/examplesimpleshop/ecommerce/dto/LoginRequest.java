package com.examplesimpleshop.ecommerce.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Đăng nhập chỉ cần 2 trường:
 * - username: có thể là username hoặc số điện thoại
 * - password
 */
public class LoginRequest {

    @NotBlank(message = "Username hoặc số điện thoại không được để trống")
    private String username;

    @NotBlank(message = "Mật khẩu không được để trống")
    private String password;

    public LoginRequest() {
    }

    public LoginRequest(String username, String password) {
        this.username = username;
        this.password = password;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    // Alias để tương thích nếu client cũ gửi 'phone' thay vì 'username'
    public void setPhone(String phone) {
        if (this.username == null || this.username.isBlank()) {
            this.username = phone;
        }
    }

    // Alias để tương thích nếu client gửi 'name' thay vì 'username'
    public void setName(String name) {
        if (this.username == null || this.username.isBlank()) {
            this.username = name;
        }
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }
}
