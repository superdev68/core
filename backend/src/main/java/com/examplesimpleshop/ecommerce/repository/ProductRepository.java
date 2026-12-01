package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, String>, JpaSpecificationExecutor<Product> {
    List<Product> findByNameContainingIgnoreCase(String name);
    List<Product> findByCategoryId(String categoryId);
    List<Product> findByBrandId(Long brandId);
    boolean existsByCategoryIdAndDeletedDateIsNull(String categoryId);
    long countByCategoryIdAndDeletedDateIsNull(String categoryId);
    long countByDeletedDateIsNull();
    List<Product> findAllByDeletedDateIsNull();

    Optional<Product> findByIdAndDeletedDateIsNull(String id);
    Optional<Product> findBySlug(String slug);
    Optional<Product> findBySlugAndDeletedDateIsNull(String slug);
    boolean existsBySlug(String slug);
    boolean existsBySlugAndIdNot(String slug, String id);

    @Query("SELECT p FROM Product p WHERE p.deletedDate IS NULL AND " +
           "(:keyword IS NULL OR :keyword = '' OR LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%')) OR LOWER(COALESCE(p.description, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))) AND " +
           "(:categoryId IS NULL OR :categoryId = '' OR p.category.id = :categoryId) AND " +
           "(:brandId IS NULL OR p.brand.id = :brandId) AND " +
           "(:isOffer IS NULL OR p.isOffer = :isOffer) " +
           "ORDER BY p.createdDate DESC, p.registerDate DESC")
    List<Product> searchProducts(
            @Param("keyword") String keyword,
            @Param("categoryId") String categoryId,
            @Param("brandId") Long brandId,
            @Param("isOffer") Boolean isOffer);
}
