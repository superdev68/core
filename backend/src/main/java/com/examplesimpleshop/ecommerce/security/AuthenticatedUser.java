package com.examplesimpleshop.ecommerce.security;

import com.examplesimpleshop.ecommerce.entity.Role;

public record AuthenticatedUser(
        Long userId,
        String email,
        String name,
        Role role
) {
    public boolean isAdmin() {
        return role == Role.ADMIN;
    }
}
