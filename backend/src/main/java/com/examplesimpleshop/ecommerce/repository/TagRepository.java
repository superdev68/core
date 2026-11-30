package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.Tag;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface TagRepository extends JpaRepository<Tag, Long> {
    List<Tag> findAllByDeletedDateIsNull();
    Optional<Tag> findByIdAndDeletedDateIsNull(Long id);
    Optional<Tag> findBySlug(String slug);
    Optional<Tag> findBySlugAndDeletedDateIsNull(String slug);
    Optional<Tag> findByNameIgnoreCase(String name);
    List<Tag> findByNameIn(Collection<String> names);
    boolean existsBySlug(String slug);
    boolean existsByNameIgnoreCase(String name);
}

