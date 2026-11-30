package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.Brand;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BrandRepository extends JpaRepository<Brand, Long> {
    List<Brand> findAllByDeletedDateIsNullOrderByDisplayOrderAscIdAsc();
    List<Brand> findByActiveTrueAndDeletedDateIsNullOrderByDisplayOrderAscIdAsc();
    Optional<Brand> findByIdAndDeletedDateIsNull(Long id);
    long countByDeletedDateIsNull();
    boolean existsByNameIgnoreCaseAndDeletedDateIsNull(String name);
    boolean existsByNameIgnoreCaseAndIdNotAndDeletedDateIsNull(String name, Long id);
}
