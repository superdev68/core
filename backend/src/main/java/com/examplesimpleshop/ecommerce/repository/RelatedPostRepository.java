package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.RelatedPost;
import com.examplesimpleshop.ecommerce.entity.RelatedPostId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RelatedPostRepository extends JpaRepository<RelatedPost, RelatedPostId> {
    List<RelatedPost> findByPostIdAndDeletedDateIsNullOrderBySortOrderAsc(Long postId);
    List<RelatedPost> findByPostId(Long postId);
    List<RelatedPost> findByRelatedPostId(Long relatedPostId);
    void deleteByPostId(Long postId);
    void deleteByRelatedPostId(Long relatedPostId);
}

