package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, String> {
    List<Category> findAllByDeletedDateIsNull();

    Optional<Category> findByIdAndDeletedDateIsNull(String id);

    boolean existsByIdAndDeletedDateIsNull(String id);

    long countByDeletedDateIsNull();

    boolean existsByNameIgnoreCaseAndDeletedDateIsNull(String name);

    boolean existsByNameIgnoreCaseAndIdNotAndDeletedDateIsNull(String name, String id);

    boolean existsByParentIdAndDeletedDateIsNull(String parentId);

    long countByParentIdAndDeletedDateIsNull(String parentId);

    List<Category> findByParentIdAndDeletedDateIsNull(String parentId);

    List<Category> findByParentIdIsNullAndDeletedDateIsNull();

    @Query("SELECT c FROM Category c WHERE c.deletedDate IS NULL AND " +
           "(:keyword IS NULL OR :keyword = '' OR LOWER(c.name) LIKE LOWER(CONCAT('%', :keyword, '%')) OR LOWER(COALESCE(c.description, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))) AND " +
           "(:parentId IS NULL OR :parentId = '' OR " +
           " (:parentId = 'root' AND (c.parentId IS NULL OR c.parentId = '')) OR " +
           " c.parentId = :parentId) " +
           "ORDER BY c.createdDate DESC")
    List<Category> searchCategories(
            @Param("keyword") String keyword,
            @Param("parentId") String parentId);
}
