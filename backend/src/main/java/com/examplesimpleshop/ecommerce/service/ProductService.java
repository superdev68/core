package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.ProductRequest;
import com.examplesimpleshop.ecommerce.dto.response.ProductListV2Response;
import com.examplesimpleshop.ecommerce.entity.Brand;
import com.examplesimpleshop.ecommerce.entity.Category;
import com.examplesimpleshop.ecommerce.entity.Product;
import com.examplesimpleshop.ecommerce.entity.ProductImage;
import com.examplesimpleshop.ecommerce.mapper.CategoryContext;
import com.examplesimpleshop.ecommerce.mapper.ProductV2Mapper;
import com.examplesimpleshop.ecommerce.repository.BrandRepository;
import com.examplesimpleshop.ecommerce.repository.CategoryAttributeRepository;
import com.examplesimpleshop.ecommerce.repository.CategoryRepository;
import com.examplesimpleshop.ecommerce.repository.ProductRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URL;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Pattern;

@Service
public class ProductService {
    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(ProductService.class);
    private static final List<String> ALLOWED_EXTENSIONS = Arrays.asList(".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg");

    @Value("${app.upload.dir:public/images}")
    private String uploadDir;

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;
    private final CategoryAttributeRepository categoryAttributeRepository;
    private final ProductV2Mapper productV2Mapper;
    private final ObjectMapper objectMapper;

    public ProductService(ProductRepository productRepository,
                          CategoryRepository categoryRepository,
                          BrandRepository brandRepository,
                          CategoryAttributeRepository categoryAttributeRepository,
                          ProductV2Mapper productV2Mapper,
                          ObjectMapper objectMapper) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.brandRepository = brandRepository;
        this.categoryAttributeRepository = categoryAttributeRepository;
        this.productV2Mapper = productV2Mapper;
        this.objectMapper = objectMapper;
    }

    public List<Product> getAll(String keyword, String categoryId, Long brandId, Boolean isOffer) {
        return productRepository.searchProducts(
                (keyword != null && !keyword.isBlank()) ? keyword.trim() : null,
                (categoryId != null && !categoryId.isBlank()) ? categoryId.trim() : null,
                brandId,
                isOffer);
    }

    public List<Product> getAll(String keyword, String categoryId) {
        return getAll(keyword, categoryId, null, null);
    }

    public Product getById(String id) {
        return productRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy sản phẩm với id: " + id));
    }

    public Product getBySlug(String slug) {
        return productRepository.findBySlugAndDeletedDateIsNull(slug)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy sản phẩm với slug: " + slug));
    }

    @Transactional
    public Product create(ProductRequest request) {
        Category category = categoryRepository.findByIdAndDeletedDateIsNull(request.getCategoryId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy danh mục với id: " + request.getCategoryId()));

        Brand brand = null;
        if (request.getBrandId() != null) {
            brand = brandRepository.findByIdAndDeletedDateIsNull(request.getBrandId())
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy thương hiệu với id: " + request.getBrandId()));
        }

        Product product = new Product();
        copyFields(product, request, category, brand, false);
        return productRepository.save(product);
    }

    @Transactional
    public Product update(String id, ProductRequest request) {
        Product product = getById(id);
        Category category = categoryRepository.findByIdAndDeletedDateIsNull(request.getCategoryId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy danh mục với id: " + request.getCategoryId()));

        Brand brand = null;
        if (request.getBrandId() != null) {
            brand = brandRepository.findByIdAndDeletedDateIsNull(request.getBrandId())
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy thương hiệu với id: " + request.getBrandId()));
        }

        copyFields(product, request, category, brand, true);
        return productRepository.save(product);
    }

    @Transactional
    public void delete(String id) {
        Product product = getById(id);
        LocalDateTime now = LocalDateTime.now();
        product.setDeletedDate(now);
        if (product.getImages() != null) {
            for (ProductImage img : product.getImages()) {
                img.setDeletedDate(now);
            }
        }
        productRepository.save(product);
    }

    public String saveUploadedFile(MultipartFile file, String folder) {
        if (file == null || file.isEmpty()) {
            return null;
        }

        String originalFilename = file.getOriginalFilename();
        String extension = "";
        if (originalFilename != null && originalFilename.contains(".")) {
            extension = originalFilename.substring(originalFilename.lastIndexOf(".")).toLowerCase();
        }

        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new IllegalArgumentException("Định dạng file không hợp lệ. Chỉ chấp nhận JPG, JPEG, PNG, GIF, WEBP, SVG.");
        }

        try {
            String safeFolder = (folder != null && !folder.isBlank()) ? folder.replaceAll("[^a-zA-Z0-9_-]", "") : "products";
            Path targetDir = Paths.get(uploadDir, safeFolder).toAbsolutePath().normalize();
            if (!Files.exists(targetDir)) {
                Files.createDirectories(targetDir);
            }

            String newFilename = UUID.randomUUID().toString() + extension;
            Path targetFile = targetDir.resolve(newFilename);
            Files.copy(file.getInputStream(), targetFile, StandardCopyOption.REPLACE_EXISTING);

            return "/images/" + safeFolder + "/" + newFilename;
        } catch (IOException e) {
            throw new IllegalArgumentException("Lỗi khi lưu file ảnh: " + e.getMessage());
        }
    }

    public String downloadAndSaveImageFromUrl(String imageUrl, String folder) {
        if (imageUrl == null || imageUrl.isBlank()) {
            return null;
        }

        String trimmed = imageUrl.trim();

        // Nếu là URL trỏ về máy chủ hiện tại hoặc đường dẫn tương đối thì không tải lại
        if (trimmed.startsWith("/images/") || trimmed.startsWith("/uploads/")) {
            return trimmed;
        }
        if (trimmed.contains("admin.banmacbook.com/images/") || trimmed.contains("banmacbook.com/images/")
                || trimmed.contains("localhost:8181/images/") || trimmed.contains("127.0.0.1:8181/images/")) {
            int idx = trimmed.indexOf("/images/");
            if (idx != -1) {
                return trimmed.substring(idx);
            }
        }

        if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
            return trimmed;
        }

        HttpURLConnection conn = null;
        try {
            URI uri = URI.create(trimmed);
            URL url = uri.toURL();
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(7000);
            conn.setReadTimeout(10000);
            conn.setInstanceFollowRedirects(true);
            conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");
            conn.setRequestProperty("Accept", "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8");

            int responseCode = conn.getResponseCode();
            if (responseCode >= 300 && responseCode < 400) {
                String redirectUrl = conn.getHeaderField("Location");
                if (redirectUrl != null && !redirectUrl.isBlank()) {
                    conn.disconnect();
                    uri = URI.create(redirectUrl);
                    url = uri.toURL();
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setConnectTimeout(7000);
                    conn.setReadTimeout(10000);
                    conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");
                    conn.setRequestProperty("Accept", "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8");
                    responseCode = conn.getResponseCode();
                }
            }

            if (responseCode < 200 || responseCode >= 300) {
                log.warn("Không thể tải ảnh từ URL: {}. HTTP code: {}", trimmed, responseCode);
                return trimmed;
            }

            String contentType = conn.getContentType();
            String extension = ".jpg";
            if (contentType != null) {
                contentType = contentType.toLowerCase();
                if (contentType.contains("image/png")) {
                    extension = ".png";
                } else if (contentType.contains("image/webp")) {
                    extension = ".webp";
                } else if (contentType.contains("image/gif")) {
                    extension = ".gif";
                } else if (contentType.contains("image/svg+xml")) {
                    extension = ".svg";
                } else if (contentType.contains("image/jpeg") || contentType.contains("image/jpg")) {
                    extension = ".jpg";
                }
            } else {
                String path = uri.getPath();
                if (path != null && path.contains(".")) {
                    String ext = path.substring(path.lastIndexOf(".")).toLowerCase();
                    if (ALLOWED_EXTENSIONS.contains(ext)) {
                        extension = ext;
                    }
                }
            }

            String safeFolder = (folder != null && !folder.isBlank()) ? folder.replaceAll("[^a-zA-Z0-9_-]", "") : "products";
            Path targetDir = Paths.get(uploadDir, safeFolder).toAbsolutePath().normalize();
            if (!Files.exists(targetDir)) {
                Files.createDirectories(targetDir);
            }

            String newFilename = UUID.randomUUID().toString() + extension;
            Path targetFile = targetDir.resolve(newFilename);

            try (InputStream in = conn.getInputStream()) {
                Files.copy(in, targetFile, StandardCopyOption.REPLACE_EXISTING);
            }

            log.info("Đã tải và lưu ảnh từ link {} thành công thành /images/{}/{}", trimmed, safeFolder, newFilename);
            return "/images/" + safeFolder + "/" + newFilename;
        } catch (Exception e) {
            log.warn("Lỗi khi tải ảnh từ URL {}: {}", trimmed, e.getMessage());
            return trimmed;
        } finally {
            if (conn != null) {
                conn.disconnect();
            }
        }
    }

    public String processImageUrl(String rawImageUrl, String folder) {
        if (rawImageUrl == null || rawImageUrl.isBlank()) {
            return null;
        }
        String trimmed = rawImageUrl.trim();
        if (trimmed.startsWith("data:image/")) {
            try {
                int commaIndex = trimmed.indexOf(",");
                if (commaIndex == -1) return trimmed;

                String metadata = trimmed.substring(0, commaIndex);
                String base64Data = trimmed.substring(commaIndex + 1);

                String extension = ".png";
                if (metadata.contains("image/jpeg") || metadata.contains("image/jpg")) {
                    extension = ".jpg";
                } else if (metadata.contains("image/webp")) {
                    extension = ".webp";
                } else if (metadata.contains("image/gif")) {
                    extension = ".gif";
                } else if (metadata.contains("image/svg+xml")) {
                    extension = ".svg";
                }

                byte[] imageBytes = Base64.getDecoder().decode(base64Data);

                String safeFolder = (folder != null && !folder.isBlank()) ? folder.replaceAll("[^a-zA-Z0-9_-]", "") : "products";
                Path targetDir = Paths.get(uploadDir, safeFolder).toAbsolutePath().normalize();
                if (!Files.exists(targetDir)) {
                    Files.createDirectories(targetDir);
                }

                String newFilename = UUID.randomUUID().toString() + extension;
                Path targetFile = targetDir.resolve(newFilename);
                Files.write(targetFile, imageBytes);

                return "/images/" + safeFolder + "/" + newFilename;
            } catch (Exception e) {
                return trimmed;
            }
        } else if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
            return downloadAndSaveImageFromUrl(trimmed, folder);
        }
        return trimmed;
    }

    private void copyFields(Product product, ProductRequest request, Category category, Brand brand, boolean isUpdate) {
        product.setName(request.getName());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice());
        product.setDiscount(request.getDiscount());
        product.setStock(request.getStock());
        product.setCategory(category);
        product.setBrand(brand);
        product.setStarRating(request.getStarRating());
        product.setIsOffer(request.getIsOffer());
        product.setIrrPrice(request.getIrrPrice());
        product.setIrrDiscount(request.getIrrDiscount());

        // Parse details nếu gửi JSON String qua form-data
        if (request.getDetails() != null) {
            product.setDetails(request.getDetails());
        } else if (request.getDetailsJson() != null && !request.getDetailsJson().isBlank()) {
            try {
                Map<String, Object> map = objectMapper.readValue(request.getDetailsJson(), new TypeReference<Map<String, Object>>() {});
                product.setDetails(map);
            } catch (Exception ignored) {
            }
        }

        if (request.getRegisterDate() != null) {
            product.setRegisterDate(request.getRegisterDate());
        } else if (product.getRegisterDate() == null) {
            product.setRegisterDate(LocalDateTime.now());
        }

        // Sinh hoặc chuẩn hóa slug duy nhất
        String slug = generateUniqueSlug(request.getName(), request.getSlug(), product.getId());
        product.setSlug(slug);

        // Xử lý ảnh đại diện chính (Primary Image)
        MultipartFile uploadFile = request.resolveUploadFile();
        if (uploadFile != null && !uploadFile.isEmpty()) {
            String savedUrl = saveUploadedFile(uploadFile, "products");
            product.setImageUrl(savedUrl);
        } else if (request.getImageUrl() != null && !request.getImageUrl().isBlank()) {
            product.setImageUrl(processImageUrl(request.getImageUrl(), "products"));
        } else {
            product.setImageUrl(null);
        }

        // Xử lý danh sách ảnh phụ / gallery (Gallery Images)
        updateProductImages(product, request);
    }

    private void updateProductImages(Product product, ProductRequest request) {
        List<MultipartFile> uploadedGalleryFiles = request.resolveGalleryFiles();
        boolean hasNewFiles = !uploadedGalleryFiles.isEmpty();
        boolean hasImagesList = request.getImages() != null;
        boolean hasImageUrls = request.getImageUrls() != null;

        if (hasNewFiles || hasImagesList || hasImageUrls) {
            List<ProductRequest.ProductImageDto> finalImageDtos = new ArrayList<>();

            // 1. Thêm ảnh từ mảng images (DTO) nếu có
            if (request.getImages() != null) {
                for (ProductRequest.ProductImageDto dto : request.getImages()) {
                    if (dto != null && dto.getUrl() != null && !dto.getUrl().isBlank()) {
                        String processed = processImageUrl(dto.getUrl(), "products");
                        finalImageDtos.add(new ProductRequest.ProductImageDto(processed, dto.getSortOrder()));
                    }
                }
            }

            // 2. Thêm ảnh từ mảng imageUrls nếu có
            if (request.getImageUrls() != null) {
                for (int i = 0; i < request.getImageUrls().size(); i++) {
                    String url = request.getImageUrls().get(i);
                    if (url != null && !url.isBlank()) {
                        String processed = processImageUrl(url, "products");
                        finalImageDtos.add(new ProductRequest.ProductImageDto(processed, i));
                    }
                }
            }

            // 3. Thêm các file upload mới qua form-data
            for (MultipartFile file : uploadedGalleryFiles) {
                String savedUrl = saveUploadedFile(file, "products");
                if (savedUrl != null) {
                    finalImageDtos.add(new ProductRequest.ProductImageDto(savedUrl, finalImageDtos.size()));
                }
            }

            // Đồng bộ vào Product
            product.getImages().clear();
            int order = 0;
            for (ProductRequest.ProductImageDto dto : finalImageDtos) {
                ProductImage img = new ProductImage();
                img.setUrl(dto.getUrl());
                img.setSortOrder(dto.getSortOrder() != null ? dto.getSortOrder() : order);
                img.setProduct(product);
                product.getImages().add(img);
                order++;
            }
        }

        // Nếu imageUrl chính rỗng mà gallery có ảnh -> tự lấy ảnh đầu tiên làm ảnh đại diện
        if ((product.getImageUrl() == null || product.getImageUrl().isBlank()) && !product.getImages().isEmpty()) {
            product.setImageUrl(product.getImages().get(0).getUrl());
        }
    }

    private String generateUniqueSlug(String name, String customSlug, String currentId) {
        String base = (customSlug != null && !customSlug.isBlank()) ? customSlug : name;
        String slug = toSlug(base);
        if (slug.isBlank()) {
            slug = "product";
        }

        String candidate = slug;
        int count = 1;
        while (currentId == null
                ? productRepository.existsBySlug(candidate)
                : productRepository.existsBySlugAndIdNot(candidate, currentId)) {
            candidate = slug + "-" + count;
            count++;
        }
        return candidate;
    }

    private String toSlug(String input) {
        if (input == null) return "";
        String normalized = Normalizer.normalize(input, Normalizer.Form.NFD);
        Pattern pattern = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
        String noAccent = pattern.matcher(normalized).replaceAll("")
                .replace("đ", "d").replace("Đ", "D");
        return noAccent.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
    }

    public ProductListV2Response getAllV2(String keyword, String categoryId) {
        long start = System.currentTimeMillis();

        CategoryContext ctx = new CategoryContext(
                categoryRepository.findAllByDeletedDateIsNull(),
                categoryAttributeRepository.findAllByDeletedDateIsNullOrderBySortOrderAsc());

        List<ProductListV2Response.ProductV2Response> result = getAll(keyword, categoryId, null, null).stream()
                .map(p -> productV2Mapper.toResponse(p, ctx))
                .toList();

        return new ProductListV2Response(result, System.currentTimeMillis() - start);
    }
}
