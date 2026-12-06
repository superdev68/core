package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.template.CreatorRequest;
import com.examplesimpleshop.ecommerce.dto.template.TemplateImageRequest;
import com.examplesimpleshop.ecommerce.dto.template.TemplateOrderRequest;
import com.examplesimpleshop.ecommerce.dto.template.TemplateRequest;
import com.examplesimpleshop.ecommerce.dto.template.TemplateTagRequest;
import com.examplesimpleshop.ecommerce.entity.*;
import com.examplesimpleshop.ecommerce.event.TemplateOrderCreatedEvent;
import com.examplesimpleshop.ecommerce.repository.*;
import com.examplesimpleshop.ecommerce.util.SlugUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class TemplateService {

    private final TemplateRepository templateRepository;
    private final CreatorRepository creatorRepository;
    private final TemplateTagRepository templateTagRepository;
    private final CategoryRepository categoryRepository;
    private final TemplateOrderRepository templateOrderRepository;
    private final UserRepository userRepository;
    private final WalletRepository walletRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final ApplicationEventPublisher eventPublisher;

    @Value("${wallet.usd-to-vnd-rate:25000}")
    private long usdToVndRate;

    @Value("${wallet.eur-to-vnd-rate:27000}")
    private long eurToVndRate;

    public TemplateService(TemplateRepository templateRepository,
                           CreatorRepository creatorRepository,
                           TemplateTagRepository templateTagRepository,
                           CategoryRepository categoryRepository,
                           TemplateOrderRepository templateOrderRepository,
                           UserRepository userRepository,
                           WalletRepository walletRepository,
                           WalletTransactionRepository walletTransactionRepository,
                           ApplicationEventPublisher eventPublisher) {
        this.templateRepository = templateRepository;
        this.creatorRepository = creatorRepository;
        this.templateTagRepository = templateTagRepository;
        this.categoryRepository = categoryRepository;
        this.templateOrderRepository = templateOrderRepository;
        this.userRepository = userRepository;
        this.walletRepository = walletRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.eventPublisher = eventPublisher;
    }

    // =========================================================================
    // TEMPLATES (ADMIN & PUBLIC)
    // =========================================================================

    public List<Template> getAllAdmin(String keyword, String categoryId, Long creatorId, TemplateStatus status) {
        List<Template> templates = templateRepository.findByDeletedDateIsNullOrderByCreatedDateDesc();
        return filterTemplates(templates, keyword, categoryId, creatorId, null, status, null, "newest");
    }

    public List<Template> getPublicTemplates(String keyword, String categoryId, Long creatorId,
                                             String tagSlug, String priceType, String sort, Boolean featured) {
        List<Template> templates = templateRepository
                .findByStatusAndDeletedDateIsNullOrderByIsFeaturedDescPublishedDateDescCreatedDateDesc(TemplateStatus.published);

        if (Boolean.TRUE.equals(featured)) {
            templates = templates.stream()
                    .filter(t -> Boolean.TRUE.equals(t.getIsFeatured()))
                    .collect(Collectors.toList());
        }

        return filterTemplates(templates, keyword, categoryId, creatorId, tagSlug, null, priceType, sort);
    }

    private List<Template> filterTemplates(List<Template> templates, String keyword, String categoryId,
                                           Long creatorId, String tagSlug, TemplateStatus status,
                                           String priceType, String sort) {
        String kw = keyword != null ? keyword.trim().toLowerCase(Locale.ROOT) : "";

        List<Template> filtered = templates.stream()
                .filter(t -> status == null || t.getStatus() == status)
                .filter(t -> categoryId == null || categoryId.isBlank()
                        || (t.getCategory() != null && categoryId.equals(t.getCategory().getId())))
                .filter(t -> creatorId == null
                        || (t.getCreator() != null && creatorId.equals(t.getCreator().getId())))
                .filter(t -> tagSlug == null || tagSlug.isBlank()
                        || (t.getTags() != null && t.getTags().stream()
                        .anyMatch(tag -> tagSlug.equalsIgnoreCase(tag.getSlug()))))
                .filter(t -> {
                    if (priceType == null || priceType.isBlank() || "all".equalsIgnoreCase(priceType)) {
                        return true;
                    }
                    BigDecimal p = t.getPrice() != null ? t.getPrice() : BigDecimal.ZERO;
                    if ("free".equalsIgnoreCase(priceType)) {
                        return p.compareTo(BigDecimal.ZERO) <= 0;
                    }
                    if ("paid".equalsIgnoreCase(priceType)) {
                        return p.compareTo(BigDecimal.ZERO) > 0;
                    }
                    return true;
                })
                .filter(t -> {
                    if (kw.isEmpty()) return true;
                    boolean matchTitle = t.getTitle() != null && t.getTitle().toLowerCase(Locale.ROOT).contains(kw);
                    boolean matchSummary = t.getSummary() != null && t.getSummary().toLowerCase(Locale.ROOT).contains(kw);
                    boolean matchCreator = t.getCreator() != null && t.getCreator().getName() != null
                            && t.getCreator().getName().toLowerCase(Locale.ROOT).contains(kw);
                    boolean matchCategory = t.getCategory() != null && t.getCategory().getName() != null
                            && t.getCategory().getName().toLowerCase(Locale.ROOT).contains(kw);
                    boolean matchTag = t.getTags() != null && t.getTags().stream()
                            .anyMatch(tag -> tag.getName() != null && tag.getName().toLowerCase(Locale.ROOT).contains(kw));
                    return matchTitle || matchSummary || matchCreator || matchCategory || matchTag;
                })
                .collect(Collectors.toList());

        if (sort != null && !sort.isBlank()) {
            switch (sort.trim().toLowerCase(Locale.ROOT)) {
                case "popular":
                case "likes":
                    filtered.sort(Comparator
                            .comparing((Template t) -> t.getLikeCount() != null ? t.getLikeCount() : 0, Comparator.reverseOrder())
                            .thenComparing(t -> t.getUseCount() != null ? t.getUseCount() : 0, Comparator.reverseOrder()));
                    break;
                case "most_used":
                case "uses":
                    filtered.sort(Comparator
                            .comparing((Template t) -> t.getUseCount() != null ? t.getUseCount() : 0, Comparator.reverseOrder())
                            .thenComparing(t -> t.getLikeCount() != null ? t.getLikeCount() : 0, Comparator.reverseOrder()));
                    break;
                case "newest":
                    filtered.sort(Comparator.comparing(
                            (Template t) -> t.getPublishedDate() != null ? t.getPublishedDate() : t.getCreatedDate(),
                            Comparator.nullsLast(Comparator.reverseOrder())));
                    break;
                case "featured":
                default:
                    filtered.sort(Comparator
                            .comparing((Template t) -> Boolean.TRUE.equals(t.getIsFeatured()), Comparator.reverseOrder())
                            .thenComparing(t -> t.getPublishedDate() != null ? t.getPublishedDate() : t.getCreatedDate(),
                                    Comparator.nullsLast(Comparator.reverseOrder())));
                    break;
            }
        }

        return filtered;
    }

    public Template getById(Long id) {
        return templateRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy template với ID: " + id));
    }

    @Transactional
    public Template getPublicBySlugAndIncrementView(String slug) {
        Template template = templateRepository.findBySlugAndStatusAndDeletedDateIsNull(slug, TemplateStatus.published)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy template với slug: " + slug));
        templateRepository.incrementViewCount(template.getId());
        template.setViewCount((template.getViewCount() != null ? template.getViewCount() : 0) + 1);
        return template;
    }

    public List<Template> getRelatedTemplates(Long templateId, int limit) {
        Template current = getById(templateId);
        String catId = current.getCategory() != null ? current.getCategory().getId() : null;

        List<Template> allPublished = templateRepository
                .findByStatusAndDeletedDateIsNullOrderByIsFeaturedDescPublishedDateDescCreatedDateDesc(TemplateStatus.published);

        return allPublished.stream()
                .filter(t -> !t.getId().equals(templateId))
                .sorted(Comparator
                        .comparing((Template t) -> catId != null && t.getCategory() != null && catId.equals(t.getCategory().getId()),
                                Comparator.reverseOrder())
                        .thenComparing(t -> t.getLikeCount() != null ? t.getLikeCount() : 0, Comparator.reverseOrder()))
                .limit(Math.max(1, limit))
                .collect(Collectors.toList());
    }

    @Transactional
    public Template create(TemplateRequest request) {
        Template template = new Template();
        applyTemplateRequest(template, request, null);
        return templateRepository.save(template);
    }

    @Transactional
    public Template update(Long id, TemplateRequest request) {
        Template template = getById(id);
        applyTemplateRequest(template, request, id);
        return templateRepository.save(template);
    }

    @Transactional
    public Template updateStatus(Long id, TemplateStatus status) {
        Template template = getById(id);
        template.setStatus(status);
        if (status == TemplateStatus.published && template.getPublishedDate() == null) {
            template.setPublishedDate(LocalDateTime.now());
        }
        return templateRepository.save(template);
    }

    @Transactional
    public void delete(Long id) {
        Template template = getById(id);
        template.setDeletedDate(LocalDateTime.now());
        templateRepository.save(template);
    }

    @Transactional
    public Map<String, Object> incrementLike(Long id) {
        Template template = getById(id);
        templateRepository.incrementLikeCount(id);
        int nextLikes = (template.getLikeCount() != null ? template.getLikeCount() : 0) + 1;
        return Map.of("id", id, "likeCount", nextLikes);
    }

    @Transactional
    public Map<String, Object> incrementUse(Long id) {
        Template template = getById(id);
        templateRepository.incrementUseCount(id);
        int nextUses = (template.getUseCount() != null ? template.getUseCount() : 0) + 1;
        return Map.of("id", id, "useCount", nextUses);
    }

    @Transactional
    public Map<String, Object> orderTemplate(Long templateId, TemplateOrderRequest request) {
        if (request.getUserId() == null) {
            throw new IllegalArgumentException("Vui lòng đăng nhập để đặt template.");
        }

        User user = userRepository.findByIdAndDeletedDateIsNull(request.getUserId())
                .orElseThrow(() -> new IllegalArgumentException("Tài khoản không hợp lệ. Vui lòng đăng nhập lại để đặt template."));

        Template template = getById(templateId);

        String paymentMethod = request.getPaymentMethod() != null && !request.getPaymentMethod().isBlank()
                ? request.getPaymentMethod().trim().toUpperCase(Locale.ROOT)
                : "CONTACT";
        if (!"CONTACT".equals(paymentMethod) && !"WALLET".equals(paymentMethod)) {
            throw new IllegalArgumentException("Phương thức thanh toán không hợp lệ (chỉ hỗ trợ WALLET hoặc CONTACT).");
        }
        boolean payByWallet = "WALLET".equals(paymentMethod);

        String rawPhone = request.getPhone() != null ? request.getPhone().trim() : "";
        if (!payByWallet) {
            if (rawPhone.isEmpty()) {
                throw new IllegalArgumentException("Số điện thoại không được để trống.");
            }
            String cleanPhone = rawPhone.replaceAll("[\\s.\\-()]+", "");
            if (!cleanPhone.matches("^\\+?\\d{9,12}$")) {
                throw new IllegalArgumentException("Số điện thoại không hợp lệ (cần từ 9 đến 12 chữ số).");
            }
        } else if (!rawPhone.isEmpty()) {
            String cleanPhone = rawPhone.replaceAll("[\\s.\\-()]+", "");
            if (!cleanPhone.matches("^\\+?\\d{9,12}$")) {
                throw new IllegalArgumentException("Số điện thoại không hợp lệ (cần từ 9 đến 12 chữ số).");
            }
        } else {
            rawPhone = "-";
        }

        BigDecimal templatePrice = template.getPrice() != null ? template.getPrice() : BigDecimal.ZERO;
        String templateCurrency = template.getCurrency() != null && !template.getCurrency().isBlank()
                ? template.getCurrency().trim().toUpperCase(Locale.ROOT)
                : "USD";

        long amountVnd = computeTemplatePriceVnd(templatePrice, templateCurrency);
        Long balanceAfter = null;

        if (payByWallet && amountVnd > 0) {
            walletRepository.ensureWalletExists(user.getId());
            int debited = walletRepository.adjustBalance(user.getId(), -amountVnd);
            if (debited == 0) {
                throw new IllegalArgumentException("Số dư ví không đủ để thanh toán template này. Vui lòng nạp thêm tiền vào ví.");
            }
            balanceAfter = walletRepository.findBalanceByUserId(user.getId());
        }

        TemplateOrder order = new TemplateOrder();
        order.setUserId(user.getId());
        order.setTemplateId(template.getId());
        order.setTemplateTitle(template.getTitle());
        order.setTemplateSlug(template.getSlug());
        order.setPrice(templatePrice);
        order.setCurrency(templateCurrency);
        order.setPhone(rawPhone);
        if (request.getCustomerName() != null && !request.getCustomerName().isBlank()) {
            order.setCustomerName(request.getCustomerName().trim());
        } else if (user.getName() != null && !user.getName().isBlank()) {
            order.setCustomerName(user.getName().trim());
        }
        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            order.setEmail(request.getEmail().trim());
        } else if (user.getEmail() != null && !user.getEmail().isBlank()) {
            order.setEmail(user.getEmail().trim());
        }
        String userNote = request.getNote() != null ? request.getNote().trim() : "";
        if (payByWallet) {
            String walletTag = amountVnd > 0
                    ? "[Thanh toán bằng Ví: " + String.format(new Locale("vi", "VN"), "%,d", amountVnd) + "đ]"
                    : "[Thanh toán bằng Ví: Miễn phí]";
            order.setNote(userNote.isEmpty() ? walletTag : walletTag + " " + userNote);
            order.setStatus("COMPLETED");
        } else {
            if (!userNote.isEmpty()) {
                order.setNote(userNote);
            }
            order.setStatus("NEW");
        }
        order.setPaymentMethod(paymentMethod);

        TemplateOrder saved = templateOrderRepository.save(order);

        if (payByWallet && amountVnd > 0) {
            WalletTransaction tx = new WalletTransaction();
            tx.setUserId(user.getId());
            tx.setType(WalletTransactionType.purchase);
            tx.setAmount(-amountVnd);
            tx.setBalanceAfter(balanceAfter != null ? balanceAfter : 0L);
            tx.setRefType("template_order");
            tx.setRefId(saved.getId());
            tx.setRefCode("TMP-" + saved.getId());
            String desc = "Mua template: " + template.getTitle();
            tx.setDescription(desc.length() > 255 ? desc.substring(0, 255) : desc);
            walletTransactionRepository.save(tx);
        }

        templateRepository.incrementUseCount(template.getId());
        int nextUses = (template.getUseCount() != null ? template.getUseCount() : 0) + 1;

        eventPublisher.publishEvent(new TemplateOrderCreatedEvent(
                saved.getId(),
                saved.getTemplateId(),
                saved.getTemplateTitle(),
                saved.getTemplateSlug(),
                saved.getPrice(),
                saved.getCurrency(),
                saved.getCustomerName(),
                saved.getPhone(),
                saved.getEmail(),
                saved.getNote(),
                saved.getCreatedAt()
        ));

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("id", saved.getId());
        res.put("templateId", saved.getTemplateId());
        res.put("templateTitle", saved.getTemplateTitle());
        res.put("phone", saved.getPhone());
        res.put("useCount", nextUses);
        res.put("status", saved.getStatus());
        res.put("paymentMethod", paymentMethod);
        if (payByWallet) {
            res.put("paidAmountVnd", amountVnd);
            res.put("balanceAfter", balanceAfter != null ? balanceAfter : 0L);
            res.put("sourceUrl", template.getSourceUrl());
            res.put("message", "Thanh toán bằng ví thành công! Bạn có thể truy cập template ngay.");
        } else {
            res.put("message", "Đặt hàng thành công! Bên ZiShop sẽ liên hệ bạn sau.");
        }
        return res;
    }

    private long computeTemplatePriceVnd(BigDecimal price, String currency) {
        if (price == null || price.compareTo(BigDecimal.ZERO) <= 0) {
            return 0L;
        }
        String cur = currency == null ? "USD" : currency.trim().toUpperCase(Locale.ROOT);
        if ("VND".equals(cur)) {
            return price.setScale(0, RoundingMode.HALF_UP).longValueExact();
        }
        long rate = "EUR".equals(cur) ? eurToVndRate : usdToVndRate;
        return price.multiply(BigDecimal.valueOf(rate)).setScale(0, RoundingMode.HALF_UP).longValueExact();
    }

    // =========================================================================
    // TEMPLATE ORDERS (ADMIN)
    // =========================================================================

    private static final Set<String> VALID_TEMPLATE_ORDER_STATUSES = Set.of(
            "NEW", "CONTACTED", "COMPLETED", "CANCELLED"
    );

    public List<TemplateOrder> getAllTemplateOrders(String keyword, String status) {
        List<TemplateOrder> orders = templateOrderRepository.findAllByOrderByCreatedAtDesc();
        String kw = keyword != null ? keyword.trim().toLowerCase(Locale.ROOT) : "";
        String normalizedStatus = status != null ? status.trim().toUpperCase(Locale.ROOT) : "";

        return orders.stream()
                .filter(o -> normalizedStatus.isEmpty() || "ALL".equals(normalizedStatus)
                        || normalizedStatus.equalsIgnoreCase(o.getStatus()))
                .filter(o -> {
                    if (kw.isEmpty()) return true;
                    boolean matchId = o.getId() != null && String.valueOf(o.getId()).contains(kw);
                    boolean matchTitle = o.getTemplateTitle() != null && o.getTemplateTitle().toLowerCase(Locale.ROOT).contains(kw);
                    boolean matchSlug = o.getTemplateSlug() != null && o.getTemplateSlug().toLowerCase(Locale.ROOT).contains(kw);
                    boolean matchName = o.getCustomerName() != null && o.getCustomerName().toLowerCase(Locale.ROOT).contains(kw);
                    boolean matchPhone = o.getPhone() != null && o.getPhone().toLowerCase(Locale.ROOT).contains(kw);
                    boolean matchEmail = o.getEmail() != null && o.getEmail().toLowerCase(Locale.ROOT).contains(kw);
                    boolean matchNote = o.getNote() != null && o.getNote().toLowerCase(Locale.ROOT).contains(kw);
                    return matchId || matchTitle || matchSlug || matchName || matchPhone || matchEmail || matchNote;
                })
                .collect(Collectors.toList());
    }

    public TemplateOrder getTemplateOrderById(Long id) {
        return templateOrderRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn đặt template với ID: " + id));
    }

    @Transactional
    public TemplateOrder updateTemplateOrderStatus(Long id, String status) {
        TemplateOrder order = getTemplateOrderById(id);
        String normalized = status != null ? status.trim().toUpperCase(Locale.ROOT) : "";
        if ("CANCELED".equals(normalized)) {
            normalized = "CANCELLED";
        }
        if (!VALID_TEMPLATE_ORDER_STATUSES.contains(normalized)) {
            throw new IllegalArgumentException("Trạng thái không hợp lệ: " + status
                    + ". Chỉ chấp nhận: NEW, CONTACTED, COMPLETED, CANCELLED.");
        }
        order.setStatus(normalized);
        return templateOrderRepository.save(order);
    }

    @Transactional
    public void deleteTemplateOrder(Long id) {
        TemplateOrder order = getTemplateOrderById(id);
        templateOrderRepository.delete(order);
    }

    private void applyTemplateRequest(Template template, TemplateRequest request, Long excludeId) {
        Creator creator = creatorRepository.findByIdAndDeletedDateIsNull(request.getCreatorId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tác giả (Creator) với ID: " + request.getCreatorId()));

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy danh mục với ID: " + request.getCategoryId()));

        template.setCreator(creator);
        template.setCategory(category);
        template.setTitle(request.getTitle().trim());

        String rawSlug = (request.getSlug() != null && !request.getSlug().isBlank())
                ? SlugUtils.toSlug(request.getSlug())
                : SlugUtils.toSlug(request.getTitle());
        if (rawSlug.isBlank()) {
            rawSlug = "template-" + System.currentTimeMillis();
        }
        template.setSlug(ensureUniqueTemplateSlug(rawSlug, excludeId));

        template.setSummary(request.getSummary() != null ? request.getSummary().trim() : null);
        template.setDescription(request.getDescription());
        template.setCoverUrl(request.getCoverUrl().trim());
        template.setPreviewUrl(request.getPreviewUrl() != null && !request.getPreviewUrl().isBlank()
                ? request.getPreviewUrl().trim() : null);
        template.setSourceUrl(request.getSourceUrl().trim());

        BigDecimal price = request.getPrice() != null ? request.getPrice() : BigDecimal.ZERO;
        template.setPrice(price.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : price);

        String currency = (request.getCurrency() != null && !request.getCurrency().isBlank())
                ? request.getCurrency().trim().toUpperCase(Locale.ROOT)
                : "USD";
        if (currency.length() > 3) {
            currency = currency.substring(0, 3);
        }
        template.setCurrency(currency);

        TemplateStatus nextStatus = request.getStatus() != null ? request.getStatus() : TemplateStatus.draft;
        template.setStatus(nextStatus);
        template.setIsFeatured(Boolean.TRUE.equals(request.getIsFeatured()));

        if (request.getPublishedDate() != null) {
            template.setPublishedDate(request.getPublishedDate());
        } else if (nextStatus == TemplateStatus.published && template.getPublishedDate() == null) {
            template.setPublishedDate(LocalDateTime.now());
        }

        // Gallery images
        template.getImages().clear();
        if (request.getImages() != null) {
            int order = 0;
            for (TemplateImageRequest imgReq : request.getImages()) {
                if (imgReq == null || imgReq.getUrl() == null || imgReq.getUrl().isBlank()) {
                    continue;
                }
                TemplateImage img = new TemplateImage();
                img.setTemplate(template);
                img.setUrl(imgReq.getUrl().trim());
                img.setAlt(imgReq.getAlt() != null ? imgReq.getAlt().trim() : null);
                img.setSortOrder(imgReq.getSortOrder() != null ? imgReq.getSortOrder() : order);
                template.getImages().add(img);
                order++;
            }
        }

        // Tags
        template.getTags().clear();
        if (request.getTagIds() != null && !request.getTagIds().isEmpty()) {
            List<TemplateTag> foundTags = templateTagRepository.findAllById(request.getTagIds());
            for (TemplateTag tag : foundTags) {
                if (tag.getDeletedDate() == null) {
                    template.getTags().add(tag);
                }
            }
        }
    }

    private String ensureUniqueTemplateSlug(String baseSlug, Long excludeId) {
        String candidate = baseSlug;
        int suffix = 1;
        while (excludeId == null
                ? templateRepository.existsBySlugAndDeletedDateIsNull(candidate)
                : templateRepository.existsBySlugAndIdNotAndDeletedDateIsNull(candidate, excludeId)) {
            candidate = baseSlug + "-" + suffix++;
        }
        return candidate;
    }

    // =========================================================================
    // CREATORS
    // =========================================================================

    public List<Creator> getAllCreators() {
        return creatorRepository.findByDeletedDateIsNullOrderByCreatedDateDesc();
    }

    public Creator getCreatorById(Long id) {
        return creatorRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tác giả (Creator) với ID: " + id));
    }

    @Transactional
    public Creator createCreator(CreatorRequest request) {
        Creator creator = new Creator();
        creator.setName(request.getName().trim());
        String rawSlug = (request.getSlug() != null && !request.getSlug().isBlank())
                ? SlugUtils.toSlug(request.getSlug())
                : SlugUtils.toSlug(request.getName());
        if (rawSlug.isBlank()) {
            rawSlug = "creator-" + System.currentTimeMillis();
        }
        creator.setSlug(ensureUniqueCreatorSlug(rawSlug, null));
        creator.setAvatarUrl(request.getAvatarUrl() != null && !request.getAvatarUrl().isBlank()
                ? request.getAvatarUrl().trim() : null);
        creator.setProfileUrl(request.getProfileUrl() != null && !request.getProfileUrl().isBlank()
                ? request.getProfileUrl().trim() : null);
        return creatorRepository.save(creator);
    }

    @Transactional
    public Creator updateCreator(Long id, CreatorRequest request) {
        Creator creator = getCreatorById(id);
        creator.setName(request.getName().trim());
        String rawSlug = (request.getSlug() != null && !request.getSlug().isBlank())
                ? SlugUtils.toSlug(request.getSlug())
                : SlugUtils.toSlug(request.getName());
        if (rawSlug.isBlank()) {
            rawSlug = "creator-" + id;
        }
        creator.setSlug(ensureUniqueCreatorSlug(rawSlug, id));
        creator.setAvatarUrl(request.getAvatarUrl() != null && !request.getAvatarUrl().isBlank()
                ? request.getAvatarUrl().trim() : null);
        creator.setProfileUrl(request.getProfileUrl() != null && !request.getProfileUrl().isBlank()
                ? request.getProfileUrl().trim() : null);
        return creatorRepository.save(creator);
    }

    @Transactional
    public void deleteCreator(Long id) {
        Creator creator = getCreatorById(id);
        long count = templateRepository.countByCreatorIdAndDeletedDateIsNull(id);
        if (count > 0) {
            throw new IllegalStateException("Tác giả này đang có " + count + " template, không thể xóa.");
        }
        creator.setDeletedDate(LocalDateTime.now());
        creatorRepository.save(creator);
    }

    private String ensureUniqueCreatorSlug(String baseSlug, Long excludeId) {
        String candidate = baseSlug;
        int suffix = 1;
        while (excludeId == null
                ? creatorRepository.existsBySlugAndDeletedDateIsNull(candidate)
                : creatorRepository.existsBySlugAndIdNotAndDeletedDateIsNull(candidate, excludeId)) {
            candidate = baseSlug + "-" + suffix++;
        }
        return candidate;
    }

    // =========================================================================
    // TEMPLATE TAGS
    // =========================================================================

    public List<TemplateTag> getAllTags() {
        return templateTagRepository.findByDeletedDateIsNullOrderByNameAsc();
    }

    public TemplateTag getTagById(Long id) {
        return templateTagRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy thẻ (Tag) với ID: " + id));
    }

    @Transactional
    public TemplateTag createTag(TemplateTagRequest request) {
        TemplateTag tag = new TemplateTag();
        tag.setName(request.getName().trim());
        String rawSlug = (request.getSlug() != null && !request.getSlug().isBlank())
                ? SlugUtils.toSlug(request.getSlug())
                : SlugUtils.toSlug(request.getName());
        if (rawSlug.isBlank()) {
            rawSlug = "tag-" + System.currentTimeMillis();
        }
        tag.setSlug(ensureUniqueTagSlug(rawSlug, null));
        return templateTagRepository.save(tag);
    }

    @Transactional
    public TemplateTag updateTag(Long id, TemplateTagRequest request) {
        TemplateTag tag = getTagById(id);
        tag.setName(request.getName().trim());
        String rawSlug = (request.getSlug() != null && !request.getSlug().isBlank())
                ? SlugUtils.toSlug(request.getSlug())
                : SlugUtils.toSlug(request.getName());
        if (rawSlug.isBlank()) {
            rawSlug = "tag-" + id;
        }
        tag.setSlug(ensureUniqueTagSlug(rawSlug, id));
        return templateTagRepository.save(tag);
    }

    @Transactional
    public void deleteTag(Long id) {
        TemplateTag tag = getTagById(id);
        tag.setDeletedDate(LocalDateTime.now());
        templateTagRepository.save(tag);
    }

    private String ensureUniqueTagSlug(String baseSlug, Long excludeId) {
        String candidate = baseSlug;
        int suffix = 1;
        while (excludeId == null
                ? templateTagRepository.existsBySlugAndDeletedDateIsNull(candidate)
                : templateTagRepository.existsBySlugAndIdNotAndDeletedDateIsNull(candidate, excludeId)) {
            candidate = baseSlug + "-" + suffix++;
        }
        return candidate;
    }
}
