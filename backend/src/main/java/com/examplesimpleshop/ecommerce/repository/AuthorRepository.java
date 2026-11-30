package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.Author;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AuthorRepository extends JpaRepository<Author, Long> {
    List<Author> findAllByDeletedDateIsNull();
    Optional<Author> findByIdAndDeletedDateIsNull(Long id);
    long countByDeletedDateIsNull();
    Optional<Author> findByNameAndDeletedDateIsNull(String name);
    boolean existsByNameAndDeletedDateIsNull(String name);
    boolean existsByNameAndIdNotAndDeletedDateIsNull(String name, Long id);
}

