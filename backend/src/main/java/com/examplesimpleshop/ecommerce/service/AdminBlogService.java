package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.*;
import com.examplesimpleshop.ecommerce.entity.*;
import com.examplesimpleshop.ecommerce.repository.*;
import com.examplesimpleshop.ecommerce.util.SlugUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class AdminBlogService {

    private final PostRepository postRepository;
    private final BlogCategoryRepository categoryRepository;
    private final AuthorRepository authorRepository;
    private final TagRepository tagRepository;
    private final RelatedPostRepository relatedPostRepository;
    private final BlogService blogService;

    public AdminBlogService(PostRepository postRepository,
                            BlogCategoryRepository categoryRepository,
                            AuthorRepository authorRepository,
                            TagRepository tagRepository,
                            RelatedPostRepository relatedPostRepository,
                            BlogService blogService) {
        this.postRepository = postRepository;
        this.categoryRepository = categoryRepository;
        this.authorRepository = authorRepository;
        this.tagRepository = tagRepository;
        this.relatedPostRepository = relatedPostRepository;
        this.blogService = blogService;
    }

    // ================= POST MANAGEMENT =================

    @Transactional(readOnly = true)
    public Page<BlogPostSummaryResponse> getAdminPosts(PostStatus status, Long categoryId, String keyword, int page, int size) {
        int pageNumber = Math.max(0, page);
        int pageSize = (size <= 0 || size > 100) ? 10 : size;
        Pageable pageable = PageRequest.of(pageNumber, pageSize);

        String trimmedKeyword = (keyword != null && !keyword.isBlank()) ? keyword.trim() : null;

        Page<Post> posts = postRepository.findAdminPosts(status, categoryId, trimmedKeyword, pageable);
        return posts.map(blogService::mapToSummary);
    }

    @Transactional(readOnly = true)
    public BlogPostDetailResponse getPostById(Long id) {
        Post post = postRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bài viết ID: " + id));

        BlogPostDetailResponse response = blogService.mapToDetail(post);

        // Lấy danh sách related post ids và summary
        List<RelatedPost> relations = relatedPostRepository.findByPostIdAndDeletedDateIsNullOrderBySortOrderAsc(id);
        List<BlogPostSummaryResponse> relatedList = relations.stream()
                .map(RelatedPost::getRelatedPost)
                .filter(rp -> rp != null && rp.getDeletedDate() == null)
                .map(blogService::mapToSummary)
                .collect(Collectors.toList());
        response.setRelatedPosts(relatedList);

        return response;
    }

    public BlogPostDetailResponse createPost(BlogPostRequest request) {
        BlogCategory category = categoryRepository.findByIdAndDeletedDateIsNull(request.getCategoryId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy danh mục ID: " + request.getCategoryId()));

        Author author = null;
        if (request.getAuthorId() != null) {
            author = authorRepository.findByIdAndDeletedDateIsNull(request.getAuthorId())
                    .orElse(null);
        }

        Post post = new Post();
        post.setTitle(request.getTitle());
        post.setSlug(generateUniquePostSlug(request.getTitle(), request.getSlug(), null));
        post.setCategory(category);
        post.setAuthor(author);
        post.setExcerpt(request.getExcerpt());
        post.setContent(request.getContent());
        post.setThumbnailUrl(request.getThumbnailUrl());
        post.setReadMinutes(request.getReadMinutes() != null && request.getReadMinutes() > 0
                ? request.getReadMinutes()
                : estimateReadMinutes(request.getContent()));
        post.setStatus(request.getStatus() != null ? request.getStatus() : PostStatus.draft);

        if (post.getStatus() == PostStatus.published) {
            post.setPublishedAt(request.getPublishedAt() != null ? request.getPublishedAt() : LocalDateTime.now());
        } else {
            post.setPublishedAt(request.getPublishedAt());
        }

        // Xử lý tags
        Set<Tag> tags = resolveTags(request.getTagNames());
        post.setTags(tags);

        Post saved = postRepository.save(post);

        // Xử lý bài viết liên quan
        saveRelatedPosts(saved, request.getRelatedPostIds());

        return getPostById(saved.getId());
    }

    public BlogPostDetailResponse updatePost(Long id, BlogPostRequest request) {
        Post post = postRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bài viết ID: " + id));

        BlogCategory category = categoryRepository.findByIdAndDeletedDateIsNull(request.getCategoryId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy danh mục ID: " + request.getCategoryId()));

        Author author = null;
        if (request.getAuthorId() != null) {
            author = authorRepository.findByIdAndDeletedDateIsNull(request.getAuthorId()).orElse(null);
        }

        post.setTitle(request.getTitle());
        post.setSlug(generateUniquePostSlug(request.getTitle(), request.getSlug(), id));
        post.setCategory(category);
        post.setAuthor(author);
        post.setExcerpt(request.getExcerpt());
        post.setContent(request.getContent());
        post.setThumbnailUrl(request.getThumbnailUrl());
        post.setReadMinutes(request.getReadMinutes() != null && request.getReadMinutes() > 0
                ? request.getReadMinutes()
                : estimateReadMinutes(request.getContent()));

        // Trạng thái xuất bản
        if (request.getStatus() == PostStatus.published && post.getStatus() != PostStatus.published) {
            post.setPublishedAt(request.getPublishedAt() != null ? request.getPublishedAt() : LocalDateTime.now());
        } else {
            post.setPublishedAt(request.getPublishedAt());
        }
        post.setStatus(request.getStatus() != null ? request.getStatus() : post.getStatus());

        // Cập nhật tags
        Set<Tag> tags = resolveTags(request.getTagNames());
        post.setTags(tags);

        Post saved = postRepository.save(post);

        // Cập nhật related posts
        relatedPostRepository.deleteByPostId(id);
        saveRelatedPosts(saved, request.getRelatedPostIds());

        return getPostById(saved.getId());
    }

    public void deletePost(Long id) {
        Post post = postRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Bài viết không tồn tại với ID: " + id));
        LocalDateTime now = LocalDateTime.now();
        post.setDeletedDate(now);
        postRepository.save(post);

        for (RelatedPost rp : relatedPostRepository.findByPostId(id)) {
            rp.setDeletedDate(now);
            relatedPostRepository.save(rp);
        }
        for (RelatedPost rp : relatedPostRepository.findByRelatedPostId(id)) {
            rp.setDeletedDate(now);
            relatedPostRepository.save(rp);
        }
    }

    public BlogPostSummaryResponse updatePostStatus(Long id, PostStatus status) {
        Post post = postRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bài viết ID: " + id));

        post.setStatus(status);
        if (status == PostStatus.published && post.getPublishedAt() == null) {
            post.setPublishedAt(LocalDateTime.now());
        }
        Post saved = postRepository.save(post);
        return blogService.mapToSummary(saved);
    }

    // ================= CATEGORY MANAGEMENT =================

    @Transactional(readOnly = true)
    public List<BlogCategory> getAllCategories() {
        return categoryRepository.findAllByDeletedDateIsNullOrderBySortOrderAsc();
    }

    @Transactional(readOnly = true)
    public List<BlogCategoryTreeResponse> getCategoryTree() {
        return blogService.getCategoryTree();
    }

    public BlogCategory createCategory(BlogCategoryRequest request) {
        String slug = generateUniqueCategorySlug(request.getName(), request.getSlug(), null);

        BlogCategory parent = null;
        if (request.getParentId() != null) {
            parent = categoryRepository.findByIdAndDeletedDateIsNull(request.getParentId())
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy danh mục cha ID: " + request.getParentId()));
        }

        BlogCategory category = new BlogCategory(
                request.getName(),
                slug,
                request.getDescription(),
                request.getSortOrder()
        );
        category.setParent(parent);

        return categoryRepository.save(category);
    }

    public BlogCategory updateCategory(Long id, BlogCategoryRequest request) {
        BlogCategory category = categoryRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy danh mục ID: " + id));

        String slug = generateUniqueCategorySlug(request.getName(), request.getSlug(), id);

        BlogCategory parent = null;
        if (request.getParentId() != null) {
            if (request.getParentId().equals(id)) {
                throw new IllegalArgumentException("Danh mục cha không thể là chính nó.");
            }
            if (isDescendantCategory(request.getParentId(), id)) {
                throw new IllegalArgumentException("Không thể chọn danh mục con làm danh mục cha.");
            }
            parent = categoryRepository.findByIdAndDeletedDateIsNull(request.getParentId())
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy danh mục cha ID: " + request.getParentId()));
        }

        category.setName(request.getName());
        category.setSlug(slug);
        category.setDescription(request.getDescription());
        category.setSortOrder(request.getSortOrder() != null ? request.getSortOrder() : 0);
        category.setParent(parent);

        return categoryRepository.save(category);
    }

    public void deleteCategory(Long id) {
        BlogCategory category = categoryRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy danh mục ID: " + id));

        // Kiểm tra xem có bài viết nào không
        Page<Post> posts = postRepository.findAdminPosts(null, id, null, PageRequest.of(0, 1));
        if (posts.getTotalElements() > 0) {
            throw new IllegalStateException("Không thể xóa danh mục đang chứa bài viết. Vui lòng chuyển bài viết sang danh mục khác trước.");
        }

        // Chuyển các con của danh mục này lên cha của nó
        List<BlogCategory> children = categoryRepository.findByParent_IdAndDeletedDateIsNullOrderBySortOrderAsc(id);
        for (BlogCategory child : children) {
            child.setParent(category.getParent());
            categoryRepository.save(child);
        }

        category.setDeletedDate(LocalDateTime.now());
        categoryRepository.save(category);
    }

    // ================= AUTHOR MANAGEMENT =================

    @Transactional(readOnly = true)
    public List<Author> getAllAuthors() {
        return authorRepository.findAllByDeletedDateIsNull();
    }

    public Author createAuthor(AuthorRequest request) {
        if (authorRepository.existsByNameAndDeletedDateIsNull(request.getName().trim())) {
            throw new IllegalArgumentException("Tác giả với tên này đã tồn tại.");
        }
        Author author = new Author(request.getName().trim(), request.getAvatarUrl());
        return authorRepository.save(author);
    }

    public Author updateAuthor(Long id, AuthorRequest request) {
        Author author = authorRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tác giả ID: " + id));

        if (authorRepository.existsByNameAndIdNotAndDeletedDateIsNull(request.getName().trim(), id)) {
            throw new IllegalArgumentException("Tên tác giả đã được sử dụng.");
        }

        author.setName(request.getName().trim());
        author.setAvatarUrl(request.getAvatarUrl());
        return authorRepository.save(author);
    }

    public void deleteAuthor(Long id) {
        Author author = authorRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tác giả ID: " + id));
        postRepository.clearAuthorFromPosts(id);
        author.setDeletedDate(LocalDateTime.now());
        authorRepository.save(author);
    }

    // ================= TAG MANAGEMENT =================

    @Transactional(readOnly = true)
    public List<Tag> getAllTags() {
        return tagRepository.findAllByDeletedDateIsNull();
    }

    public Tag createTag(String name, String customSlug) {
        String cleanName = name.trim();
        String slug = (customSlug != null && !customSlug.isBlank())
                ? SlugUtils.toSlug(customSlug)
                : SlugUtils.toSlug(cleanName);

        Optional<Tag> existing = tagRepository.findBySlug(slug);
        if (existing.isPresent()) {
            Tag tag = existing.get();
            if (tag.getDeletedDate() != null) {
                tag.setDeletedDate(null);
                tag.setName(cleanName);
                return tagRepository.save(tag);
            }
            return tag;
        }

        Tag tag = new Tag(cleanName, slug);
        return tagRepository.save(tag);
    }

    public void deleteTag(Long id) {
        Tag tag = tagRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tag ID: " + id));
        tag.setDeletedDate(LocalDateTime.now());
        tagRepository.save(tag);
    }

    // ================= DASHBOARD STATS =================

    @Transactional(readOnly = true)
    public BlogDashboardStatsResponse getDashboardStats() {
        long total = postRepository.countByDeletedDateIsNull();
        long published = postRepository.countByStatusAndDeletedDateIsNull(PostStatus.published);
        long draft = postRepository.countByStatusAndDeletedDateIsNull(PostStatus.draft);
        long archived = postRepository.countByStatusAndDeletedDateIsNull(PostStatus.archived);
        long views = postRepository.sumTotalViews();
        long shares = postRepository.sumTotalShares();
        long totalCategories = categoryRepository.countByDeletedDateIsNull();
        long totalAuthors = authorRepository.countByDeletedDateIsNull();

        return new BlogDashboardStatsResponse(
                total,
                published,
                draft,
                archived,
                views,
                shares,
                totalCategories,
                totalAuthors
        );
    }

    // ================= HELPER METHODS =================

    private String generateUniquePostSlug(String title, String customSlug, Long currentId) {
        String base = (customSlug != null && !customSlug.isBlank()) ? customSlug : title;
        String slug = SlugUtils.toSlug(base);
        if (slug.isBlank()) {
            slug = "bai-viet";
        }

        String candidate = slug;
        int count = 1;
        while (currentId == null
                ? postRepository.existsBySlug(candidate)
                : postRepository.existsBySlugAndIdNot(candidate, currentId)) {
            candidate = slug + "-" + count;
            count++;
        }
        return candidate;
    }

    private String generateUniqueCategorySlug(String name, String customSlug, Long currentId) {
        String base = (customSlug != null && !customSlug.isBlank()) ? customSlug : name;
        String slug = SlugUtils.toSlug(base);
        if (slug.isBlank()) {
            slug = "danh-muc";
        }

        String candidate = slug;
        int count = 1;
        while (currentId == null
                ? categoryRepository.existsBySlug(candidate)
                : categoryRepository.existsBySlugAndIdNot(candidate, currentId)) {
            candidate = slug + "-" + count;
            count++;
        }
        return candidate;
    }

    private Set<Tag> resolveTags(List<String> tagNames) {
        if (tagNames == null || tagNames.isEmpty()) {
            return new HashSet<>();
        }
        Set<Tag> tags = new HashSet<>();
        for (String rawName : tagNames) {
            if (rawName == null || rawName.isBlank()) continue;
            String name = rawName.trim();
            String slug = SlugUtils.toSlug(name);
            Tag tag = tagRepository.findBySlug(slug)
                    .map(t -> {
                        if (t.getDeletedDate() != null) {
                            t.setDeletedDate(null);
                            return tagRepository.save(t);
                        }
                        return t;
                    })
                    .orElseGet(() -> tagRepository.save(new Tag(name, slug)));
            tags.add(tag);
        }
        return tags;
    }

    private void saveRelatedPosts(Post post, List<Long> relatedIds) {
        if (relatedIds == null || relatedIds.isEmpty()) return;

        int order = 1;
        for (Long relatedId : relatedIds) {
            if (relatedId == null || relatedId.equals(post.getId())) continue;
            Post related = postRepository.findByIdAndDeletedDateIsNull(relatedId).orElse(null);
            if (related != null) {
                RelatedPost rp = new RelatedPost(post, related, order++);
                relatedPostRepository.save(rp);
            }
        }
    }

    private int estimateReadMinutes(String htmlContent) {
        if (htmlContent == null || htmlContent.isBlank()) return 1;
        String text = htmlContent.replaceAll("<[^>]*>", " ").trim();
        String[] words = text.split("\\s+");
        int count = words.length;
        int minutes = (int) Math.ceil((double) count / 200);
        return Math.max(1, minutes);
    }

    private boolean isDescendantCategory(Long candidateParentId, Long currentCategoryId) {
        if (candidateParentId == null || currentCategoryId == null) return false;
        Set<Long> visited = new HashSet<>();
        Long cursorId = candidateParentId;
        while (cursorId != null && visited.add(cursorId)) {
            if (cursorId.equals(currentCategoryId)) {
                return true;
            }
            BlogCategory cat = categoryRepository.findByIdAndDeletedDateIsNull(cursorId).orElse(null);
            cursorId = (cat != null && cat.getParent() != null) ? cat.getParent().getId() : null;
        }
        return false;
    }
}

