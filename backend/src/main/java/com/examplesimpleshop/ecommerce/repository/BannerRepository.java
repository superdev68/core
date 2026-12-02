package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.Banner;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BannerRepository extends JpaRepository<Banner, Long> {
    List<Banner> findAllByDeletedDateIsNullOrderByDisplayOrderAscIdAsc();
    List<Banner> findByActiveTrueAndDeletedDateIsNullOrderByDisplayOrderAscIdAsc();
    Optional<Banner> findByIdAndDeletedDateIsNull(Long id);
    long countByDeletedDateIsNull();
}
