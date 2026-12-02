package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.Creator;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CreatorRepository extends JpaRepository<Creator, Long> {
    List<Creator> findByDeletedDateIsNullOrderByCreatedDateDesc();
    Optional<Creator> findByIdAndDeletedDateIsNull(Long id);
    Optional<Creator> findBySlugAndDeletedDateIsNull(String slug);
    boolean existsBySlugAndDeletedDateIsNull(String slug);
    boolean existsBySlugAndIdNotAndDeletedDateIsNull(String slug, Long id);
}
