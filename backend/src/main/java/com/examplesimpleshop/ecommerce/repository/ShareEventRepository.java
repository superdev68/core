package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.ShareEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ShareEventRepository extends JpaRepository<ShareEvent, Long> {
    long countByPostIdAndDeletedDateIsNull(Long postId);
}

