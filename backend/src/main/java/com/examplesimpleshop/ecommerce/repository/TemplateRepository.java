package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.Template;
import com.examplesimpleshop.ecommerce.entity.TemplateStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface TemplateRepository extends JpaRepository<Template, Long> {

    List<Template> findByDeletedDateIsNullOrderByCreatedDateDesc();

    List<Template> findByStatusAndDeletedDateIsNullOrderByIsFeaturedDescPublishedDateDescCreatedDateDesc(TemplateStatus status);

    Optional<Template> findByIdAndDeletedDateIsNull(Long id);

    Optional<Template> findBySlugAndDeletedDateIsNull(String slug);

    Optional<Template> findBySlugAndStatusAndDeletedDateIsNull(String slug, TemplateStatus status);

    boolean existsBySlugAndDeletedDateIsNull(String slug);

    boolean existsBySlugAndIdNotAndDeletedDateIsNull(String slug, Long id);

    long countByCreatorIdAndDeletedDateIsNull(Long creatorId);

    @Modifying
    @Query("UPDATE Template t SET t.viewCount = t.viewCount + 1 WHERE t.id = :id")
    void incrementViewCount(@Param("id") Long id);

    @Modifying
    @Query("UPDATE Template t SET t.likeCount = t.likeCount + 1 WHERE t.id = :id")
    void incrementLikeCount(@Param("id") Long id);

    @Modifying
    @Query("UPDATE Template t SET t.useCount = t.useCount + 1 WHERE t.id = :id")
    void incrementUseCount(@Param("id") Long id);
}
