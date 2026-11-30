package com.examplesimpleshop.ecommerce.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "related_posts")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RelatedPost {

    @EmbeddedId
    private RelatedPostId id = new RelatedPostId();

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("postId")
    @JoinColumn(name = "post_id")
    @JsonIgnore
    private Post post;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("relatedPostId")
    @JoinColumn(name = "related_post_id")
    private Post relatedPost;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder = 0;

    @Column(name = "deleted_date")
    private LocalDateTime deletedDate;

    public RelatedPost(Post post, Post relatedPost, Integer sortOrder) {
        this.post = post;
        this.relatedPost = relatedPost;
        this.id = new RelatedPostId(post.getId(), relatedPost.getId());
        this.sortOrder = sortOrder != null ? sortOrder : 0;
    }
}

