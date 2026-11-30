package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.*;
import com.examplesimpleshop.ecommerce.entity.*;
import com.examplesimpleshop.ecommerce.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class BlogService {

    private final PostRepository postRepository;
    private final BlogCategoryRepository categoryRepository;
    private final TagRepository tagRepository;
    private final RelatedPostRepository relatedPostRepository;
    private final ShareEventRepository shareEventRepository;

    public BlogService(PostRepository postRepository,
                       BlogCategoryRepository categoryRepository,
                       TagRepository tagRepository,
                       RelatedPostRepository relatedPostRepository,
                       ShareEventRepository shareEventRepository) {
        this.postRepository = postRepository;
        this.categoryRepository = categoryRepository;
        this.tagRepository = tagRepository;
        this.relatedPostRepository = relatedPostRepository;
        this.shareEventRepository = shareEventRepository;
    }

    public Page<BlogPostSummaryResponse> getPublishedPosts(String categorySlug, String tagSlug, String keyword, int page, int size) {
        int pageNumber = Math.max(0, page);
        int pageSize = (size <= 0 || size > 100) ? 9 : size;
        Pageable pageable = PageRequest.of(pageNumber, pageSize);

        String trimmedCategory = (categorySlug != null && !categorySlug.isBlank()) ? categorySlug.trim() : null;
        String trimmedTag = (tagSlug != null && !tagSlug.isBlank()) ? tagSlug.trim() : null;
        String trimmedKeyword = (keyword != null && !keyword.isBlank()) ? keyword.trim() : null;

        Page<Post> postPage = postRepository.findPublishedPosts(
                trimmedCategory, trimmedTag, trimmedKeyword, LocalDateTime.now(), pageable);

        return postPage.map(this::mapToSummary);
    }

    @Transactional
    public BlogPostDetailResponse getPostBySlug(String slug) {
        Post post = postRepository.findBySlugAndStatusAndDeletedDateIsNull(slug, PostStatus.published)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bài viết hoặc bài viết chưa được công bố."));

        // Tăng view count an toàn
        postRepository.incrementViewCount(post.getId());
        post.setViewCount(post.getViewCount() + 1);

        BlogPostDetailResponse response = mapToDetail(post);

        // Lấy bài liên quan
        List<BlogPostSummaryResponse> related = getRelatedPosts(post.getId(), 4);
        response.setRelatedPosts(related);

        return response;
    }

    public List<BlogPostSummaryResponse> getLatestPosts(int limit) {
        int max = (limit <= 0 || limit > 20) ? 5 : limit;
        List<Post> posts = postRepository.findLatestPosts(LocalDateTime.now(), PageRequest.of(0, max));
        return posts.stream().map(this::mapToSummary).collect(Collectors.toList());
    }

    public List<BlogPostSummaryResponse> getPopularPosts(int limit) {
        int max = (limit <= 0 || limit > 20) ? 5 : limit;
        List<Post> posts = postRepository.findPopularPosts(LocalDateTime.now(), PageRequest.of(0, max));
        return posts.stream().map(this::mapToSummary).collect(Collectors.toList());
    }

    public List<BlogPostSummaryResponse> getRelatedPosts(Long postId, int limit) {
        int max = (limit <= 0 || limit > 20) ? 4 : limit;
        Post post = postRepository.findByIdAndDeletedDateIsNull(postId).orElse(null);
        if (post == null) {
            return Collections.emptyList();
        }

        LinkedHashMap<Long, Post> resultMap = new LinkedHashMap<>();

        // 1. Ưu tiên bài viết được gán tay trong related_posts
        List<RelatedPost> manualRelations = relatedPostRepository.findByPostIdAndDeletedDateIsNullOrderBySortOrderAsc(postId);
        for (RelatedPost rp : manualRelations) {
            Post target = rp.getRelatedPost();
            if (target != null && target.getDeletedDate() == null && target.getStatus() == PostStatus.published && !target.getId().equals(postId)) {
                resultMap.put(target.getId(), target);
                if (resultMap.size() >= max) break;
            }
        }

        // 2. Nếu thiếu, bổ sung bài viết cùng danh mục
        if (resultMap.size() < max && post.getCategory() != null) {
            List<Post> sameCategoryPosts = postRepository.findFallbackRelatedPosts(
                    post.getCategory().getId(), postId, PageRequest.of(0, max * 2));
            for (Post p : sameCategoryPosts) {
                if (!resultMap.containsKey(p.getId())) {
                    resultMap.put(p.getId(), p);
                    if (resultMap.size() >= max) break;
                }
            }
        }

        return resultMap.values().stream()
                .limit(max)
                .map(this::mapToSummary)
                .collect(Collectors.toList());
    }

    public List<BlogCategoryTreeResponse> getCategoryTree() {
        List<BlogCategory> rootCategories = categoryRepository.findByParentIsNullAndDeletedDateIsNullOrderBySortOrderAsc();
        return rootCategories.stream().map(this::buildCategoryNode).collect(Collectors.toList());
    }

    public List<BlogCategory> getAllCategories() {
        return categoryRepository.findAllByDeletedDateIsNullOrderBySortOrderAsc();
    }

    public List<Tag> getAllTags() {
        return tagRepository.findAllByDeletedDateIsNull();
    }

    @Transactional
    public long recordShare(Long postId, ShareChannel channel) {
        Post post = postRepository.findByIdAndDeletedDateIsNull(postId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bài viết"));

        ShareEvent event = new ShareEvent(post, channel);
        shareEventRepository.save(event);

        postRepository.incrementShareCount(postId);
        return post.getShareCount() + 1;
    }

    public BlogPostSummaryResponse mapToSummary(Post post) {
        BlogPostSummaryResponse dto = new BlogPostSummaryResponse();
        dto.setId(post.getId());
        dto.setTitle(post.getTitle());
        dto.setSlug(post.getSlug());
        dto.setExcerpt(post.getExcerpt());
        dto.setThumbnailUrl(post.getThumbnailUrl());
        dto.setReadMinutes(post.getReadMinutes());
        dto.setStatus(post.getStatus());
        dto.setViewCount(post.getViewCount() != null ? post.getViewCount() : 0L);
        dto.setShareCount(post.getShareCount() != null ? post.getShareCount() : 0L);
        dto.setPublishedAt(post.getPublishedAt());
        dto.setCreatedAt(post.getCreatedAt());
        dto.setUpdatedAt(post.getUpdatedAt());

        if (post.getCategory() != null && post.getCategory().getDeletedDate() == null) {
            dto.setCategory(new BlogPostSummaryResponse.CategorySummary(
                    post.getCategory().getId(),
                    post.getCategory().getName(),
                    post.getCategory().getSlug()
            ));
        }

        if (post.getAuthor() != null && post.getAuthor().getDeletedDate() == null) {
            dto.setAuthor(new BlogPostSummaryResponse.AuthorSummary(
                    post.getAuthor().getId(),
                    post.getAuthor().getName(),
                    post.getAuthor().getAvatarUrl()
            ));
        }

        if (post.getTags() != null) {
            dto.setTags(post.getTags().stream()
                    .filter(t -> t.getDeletedDate() == null)
                    .map(t -> new BlogPostSummaryResponse.TagSummary(t.getId(), t.getName(), t.getSlug()))
                    .collect(Collectors.toList()));
        } else {
            dto.setTags(Collections.emptyList());
        }

        return dto;
    }

    public BlogPostDetailResponse mapToDetail(Post post) {
        BlogPostSummaryResponse summary = mapToSummary(post);
        BlogPostDetailResponse detail = new BlogPostDetailResponse();
        detail.setId(summary.getId());
        detail.setTitle(summary.getTitle());
        detail.setSlug(summary.getSlug());
        detail.setExcerpt(summary.getExcerpt());
        detail.setThumbnailUrl(summary.getThumbnailUrl());
        detail.setReadMinutes(summary.getReadMinutes());
        detail.setStatus(summary.getStatus());
        detail.setViewCount(summary.getViewCount());
        detail.setShareCount(summary.getShareCount());
        detail.setPublishedAt(summary.getPublishedAt());
        detail.setCreatedAt(summary.getCreatedAt());
        detail.setUpdatedAt(summary.getUpdatedAt());
        detail.setCategory(summary.getCategory());
        detail.setAuthor(summary.getAuthor());
        detail.setTags(summary.getTags());
        detail.setContent(post.getContent());
        return detail;
    }

    private BlogCategoryTreeResponse buildCategoryNode(BlogCategory cat) {
        BlogCategoryTreeResponse res = new BlogCategoryTreeResponse();
        res.setId(cat.getId());
        res.setName(cat.getName());
        res.setSlug(cat.getSlug());
        res.setDescription(cat.getDescription());
        res.setSortOrder(cat.getSortOrder());
        res.setParentId(cat.getParent() != null ? cat.getParent().getId() : null);

        if (cat.getChildren() != null && !cat.getChildren().isEmpty()) {
            res.setChildren(cat.getChildren().stream()
                    .filter(child -> child.getDeletedDate() == null)
                    .sorted(Comparator.comparing(BlogCategory::getSortOrder, Comparator.nullsLast(Comparator.naturalOrder())))
                    .map(this::buildCategoryNode)
                    .collect(Collectors.toList()));
        }
        return res;
    }
}

