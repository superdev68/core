package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CategoryRepository extends JpaRepository<Category, String> {
    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, String id);

    boolean existsByParentId(String parentId);

    long countByParentId(String parentId);

    List<Category> findByParentId(String parentId);

    List<Category> findByParentIdIsNull();

    @Query("SELECT c FROM Category c WHERE " +
           "(:keyword IS NULL OR :keyword = '' OR LOWER(c.name) LIKE LOWER(CONCAT('%', :keyword, '%')) OR LOWER(COALESCE(c.description, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))) AND " +
           "(:parentId IS NULL OR :parentId = '' OR " +
           " (:parentId = 'root' AND (c.parentId IS NULL OR c.parentId = '')) OR " +
           " c.parentId = :parentId) " +
           "ORDER BY c.createdDate DESC")
    List<Category> searchCategories(
            @Param("keyword") String keyword,
            @Param("parentId") String parentId);
}
