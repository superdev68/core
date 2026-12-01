package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.Role;
import com.examplesimpleshop.ecommerce.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    List<User> findAllByDeletedDateIsNull();
    Optional<User> findByIdAndDeletedDateIsNull(Long id);
    long countByDeletedDateIsNull();
    long countByRoleAndDeletedDateIsNull(Role role);
    Optional<User> findByEmailIgnoreCaseAndDeletedDateIsNull(String email);
    boolean existsByEmailIgnoreCaseAndDeletedDateIsNull(String email);
}
