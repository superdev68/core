package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.Post;
import com.examplesimpleshop.ecommerce.entity.PostStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface PostRepository extends JpaRepository<Post, Long>, JpaSpecificationExecutor<Post> {

    Optional<Post> findBySlug(String slug);

    Optional<Post> findBySlugAndStatus(String slug, PostStatus status);

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, Long id);

    long countByStatus(PostStatus status);

    @Query("SELECT COALESCE(SUM(p.viewCount), 0) FROM Post p")
    long sumTotalViews();

    @Query("SELECT COALESCE(SUM(p.shareCount), 0) FROM Post p")
    long sumTotalShares();

    @Modifying
    @Query("UPDATE Post p SET p.viewCount = p.viewCount + 1 WHERE p.id = :id")
    void incrementViewCount(@Param("id") Long id);

    @Modifying
    @Query("UPDATE Post p SET p.shareCount = p.shareCount + 1 WHERE p.id = :id")
    void incrementShareCount(@Param("id") Long id);

    @Modifying
    @Query("UPDATE Post p SET p.author = null WHERE p.author.id = :authorId")
    void clearAuthorFromPosts(@Param("authorId") Long authorId);

    // Customer query: Lấy bài viết đã xuất bản có lọc theo keyword, category, tag
    @Query("SELECT DISTINCT p FROM Post p " +
            "LEFT JOIN p.category c " +
            "LEFT JOIN p.tags t " +
            "WHERE p.status = 'published' " +
            "AND (p.publishedAt IS NULL OR p.publishedAt <= :now) " +
            "AND (:categorySlug IS NULL OR c.slug = :categorySlug) " +
            "AND (:tagSlug IS NULL OR t.slug = :tagSlug) " +
            "AND (:keyword IS NULL OR LOWER(p.title) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
            "     OR LOWER(p.excerpt) LIKE LOWER(CONCAT('%', :keyword, '%'))) " +
            "ORDER BY p.publishedAt DESC, p.id DESC")
    Page<Post> findPublishedPosts(
            @Param("categorySlug") String categorySlug,
            @Param("tagSlug") String tagSlug,
            @Param("keyword") String keyword,
            @Param("now") LocalDateTime now,
            Pageable pageable
    );

    // Bài mới nhất
    @Query("SELECT p FROM Post p " +
            "WHERE p.status = 'published' " +
            "AND (p.publishedAt IS NULL OR p.publishedAt <= :now) " +
            "ORDER BY p.publishedAt DESC, p.id DESC")
    List<Post> findLatestPosts(@Param("now") LocalDateTime now, Pageable pageable);

    // Bài nhiều lượt xem nhất (nổi bật)
    @Query("SELECT p FROM Post p " +
            "WHERE p.status = 'published' " +
            "AND (p.publishedAt IS NULL OR p.publishedAt <= :now) " +
            "ORDER BY p.viewCount DESC, p.publishedAt DESC")
    List<Post> findPopularPosts(@Param("now") LocalDateTime now, Pageable pageable);

    // Admin query: Lấy danh sách bài viết kèm tìm kiếm & lọc
    @Query("SELECT DISTINCT p FROM Post p " +
            "LEFT JOIN p.category c " +
            "WHERE (:status IS NULL OR p.status = :status) " +
            "AND (:categoryId IS NULL OR c.id = :categoryId) " +
            "AND (:keyword IS NULL OR LOWER(p.title) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
            "     OR LOWER(p.slug) LIKE LOWER(CONCAT('%', :keyword, '%'))) " +
            "ORDER BY p.createdAt DESC")
    Page<Post> findAdminPosts(
            @Param("status") PostStatus status,
            @Param("categoryId") Long categoryId,
            @Param("keyword") String keyword,
            Pageable pageable
    );

    // Gợi ý bài viết cùng danh mục (loại trừ bài hiện tại)
    @Query("SELECT p FROM Post p " +
            "WHERE p.category.id = :categoryId " +
            "AND p.id <> :postId " +
            "AND p.status = 'published' " +
            "ORDER BY p.publishedAt DESC")
    List<Post> findFallbackRelatedPosts(
            @Param("categoryId") Long categoryId,
            @Param("postId") Long postId,
            Pageable pageable
    );
}

