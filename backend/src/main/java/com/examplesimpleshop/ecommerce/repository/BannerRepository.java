package com.examplesimpleshop.ecommerce.repository;


import com.examplesimpleshop.ecommerce.entity.Banner;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BannerRepository extends JpaRepository<Banner, Long> {
    boolean existsByTitleIgnoreCase(String title);

    // Dùng khi update: kiểm tra trùng title với banner KHÁC (bỏ qua chính nó)
    boolean existsByTitleIgnoreCaseAndIdNot(String title, Long id);
}
