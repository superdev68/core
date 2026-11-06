package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findByPhone(String phone);
    Optional<User> findByNameIgnoreCase(String name);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByNameIgnoreCase(String name);
    boolean existsByPhone(String phone);
    boolean existsByPhoneIgnoreCase(String phone);
}
