package com.examplesimpleshop.ecommerce.dto;

import com.examplesimpleshop.ecommerce.entity.Role;
import com.examplesimpleshop.ecommerce.entity.User;

public record AuthUserResponse(
        Long id,
        String name,
        String email,
        Role role,
        String token
) {
    public static AuthUserResponse of(User user, String token) {
        return new AuthUserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                token
        );
    }
}
