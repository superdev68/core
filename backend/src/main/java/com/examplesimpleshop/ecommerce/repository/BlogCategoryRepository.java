package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.BlogCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BlogCategoryRepository extends JpaRepository<BlogCategory, Long> {
    Optional<BlogCategory> findByIdAndDeletedDateIsNull(Long id);
    Optional<BlogCategory> findBySlug(String slug);
    Optional<BlogCategory> findBySlugAndDeletedDateIsNull(String slug);
    long countByDeletedDateIsNull();
    boolean existsBySlug(String slug);
    boolean existsBySlugAndIdNot(String slug, Long id);
    List<BlogCategory> findByParentIsNullAndDeletedDateIsNullOrderBySortOrderAsc();
    List<BlogCategory> findAllByDeletedDateIsNullOrderBySortOrderAsc();
    List<BlogCategory> findByParent_IdAndDeletedDateIsNullOrderBySortOrderAsc(Long parentId);
}

