package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.RelatedPost;
import com.examplesimpleshop.ecommerce.entity.RelatedPostId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RelatedPostRepository extends JpaRepository<RelatedPost, RelatedPostId> {
    List<RelatedPost> findByPostIdOrderBySortOrderAsc(Long postId);
    void deleteByPostId(Long postId);
    void deleteByRelatedPostId(Long relatedPostId);
}

