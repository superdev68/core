package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.TemplateTag;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TemplateTagRepository extends JpaRepository<TemplateTag, Long> {
    List<TemplateTag> findByDeletedDateIsNullOrderByNameAsc();
    Optional<TemplateTag> findByIdAndDeletedDateIsNull(Long id);
    Optional<TemplateTag> findBySlugAndDeletedDateIsNull(String slug);
    boolean existsBySlugAndDeletedDateIsNull(String slug);
    boolean existsBySlugAndIdNotAndDeletedDateIsNull(String slug, Long id);
}
