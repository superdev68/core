package com.examplesimpleshop.ecommerce.config;

import com.examplesimpleshop.ecommerce.entity.*;
import com.examplesimpleshop.ecommerce.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner loadSampleData(CategoryRepository categoryRepository,
                                     ProductRepository productRepository,
                                     UserRepository userRepository,
                                     BrandRepository brandRepository,
                                     BannerRepository bannerRepository,
                                     AuthorRepository authorRepository,
                                     BlogCategoryRepository blogCategoryRepository,
                                     TagRepository tagRepository,
                                     PostRepository postRepository,
                                     RelatedPostRepository relatedPostRepository,
                                     PasswordEncoder passwordEncoder) {
        return args -> {
            if (categoryRepository.count() == 0) {
                Category electronics = categoryRepository.save(new Category("Electronics", "Gadgets and electronic devices"));
                Category clothing = categoryRepository.save(new Category("Clothing", "Everyday clothes and footwear"));
                Category books = categoryRepository.save(new Category("Books", "Programming and learning books"));
                Category accessories = categoryRepository.save(new Category("Accessories", "Bags and useful everyday accessories"));

                if (productRepository.count() == 0) {
                    productRepository.save(new Product(
                            "Laptop",
                            "15.6-inch laptop suitable for study, coding and office work.",
                            new BigDecimal("59999.00"), 12,
                            "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80",
                            electronics));
                    productRepository.save(new Product(
                            "Smartphone",
                            "Modern smartphone with a bright display and reliable battery.",
                            new BigDecimal("24999.00"), 20,
                            "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80",
                            electronics));
                    productRepository.save(new Product(
                            "Wireless Headphones",
                            "Comfortable wireless headphones for music, classes and calls.",
                            new BigDecimal("2499.00"), 35,
                            "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
                            electronics));
                    productRepository.save(new Product(
                            "T-Shirt",
                            "Comfortable cotton T-shirt for everyday wear.",
                            new BigDecimal("799.00"), 50,
                            "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
                            clothing));
                    productRepository.save(new Product(
                            "Jeans",
                            "Classic blue denim jeans with a comfortable fit.",
                            new BigDecimal("1599.00"), 30,
                            "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=80",
                            clothing));
                    productRepository.save(new Product(
                            "Running Shoes",
                            "Lightweight sports shoes for walking and running.",
                            new BigDecimal("2299.00"), 22,
                            "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80",
                            clothing));
                    productRepository.save(new Product(
                            "Java Programming Book",
                            "Beginner-friendly Java book covering core programming concepts.",
                            new BigDecimal("899.00"), 25,
                            "https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=900&q=80",
                            books));
                    productRepository.save(new Product(
                            "Spring Boot Guide",
                            "A practical introduction to building REST APIs with Spring Boot.",
                            new BigDecimal("1099.00"), 18,
                            "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=900&q=80",
                            books));
                    productRepository.save(new Product(
                            "Laptop Backpack",
                            "Water-resistant backpack with a dedicated laptop compartment.",
                            new BigDecimal("1299.00"), 28,
                            "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80",
                            accessories));
                    productRepository.save(new Product(
                            "Travel Wallet",
                            "Compact wallet for cards, cash and travel documents.",
                            new BigDecimal("499.00"), 40,
                            "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80",
                            accessories));
                }
            }

            if (userRepository.count() == 0) {
                userRepository.save(new User("SimpleShop Admin", "admin@example.com", passwordEncoder.encode("admin123"), Role.ADMIN));
                userRepository.save(new User("Demo User", "user@example.com", passwordEncoder.encode("user123"), Role.USER));
            }

            if (brandRepository.count() == 0) {
                brandRepository.saveAll(List.of(
                        new Brand("Apple", "/images/brand-logo-img/apple.webp", "Apple MacBook, iMac, iPad & Accessories", true, 1),
                        new Brand("Dell", "/images/brand-logo-img/del.webp", "Dell XPS, Inspiron & Alienware Laptops", true, 2),
                        new Brand("HP", "/images/brand-logo-img/hp.webp", "HP Spectre, Envy & Pavilion Laptops", true, 3),
                        new Brand("Asus", "/images/brand-logo-img/asus.webp", "Asus ZenBook, ROG & VivoBook", true, 4),
                        new Brand("MSI", "/images/brand-logo-img/msi.webp", "MSI Gaming & Creator Laptops", true, 5),
                        new Brand("LG", "/images/brand-logo-img/lg.webp", "LG Gram Laptops & UltraFine Monitors", true, 6),
                        new Brand("Samsung", "/images/brand-logo-img/samsung.webp", "Samsung Galaxy Book, Monitors & SSD", true, 7),
                        new Brand("Sony", "/images/brand-logo-img/sony.webp", "Sony Audio, Cameras & Electronics", true, 8),
                        new Brand("BenQ", "/images/brand-logo-img/benq.webp", "BenQ Monitors & Projectors", true, 9),
                        new Brand("Toshiba", "/images/brand-logo-img/toshiba.webp", "Toshiba Storage & Electronics", true, 10),
                        new Brand("Xiaomi", "/images/brand-logo-img/xiaomi.webp", "Xiaomi Smart Devices & Accessories", true, 11),
                        new Brand("Adidas", "/images/brand-logo-img/adidas.webp", "Adidas Sportswear & Accessories", true, 12),
                        new Brand("Bvlgari", "/images/brand-logo-img/bvlgari.webp", "Bvlgari Luxury Brand", true, 13),
                        new Brand("Dior", "/images/brand-logo-img/dior.webp", "Christian Dior Fashion & Beauty", true, 14),
                        new Brand("Dolce & Gabbana", "/images/brand-logo-img/dolce-gabbana.webp", "D&G Luxury Fashion", true, 15),
                        new Brand("Gucci", "/images/brand-logo-img/gucci.webp", "Gucci Luxury Fashion", true, 16),
                        new Brand("L'Oréal", "/images/brand-logo-img/loreal.webp", "L'Oréal Active Cosmetics", true, 17),
                        new Brand("Louis Vuitton", "/images/brand-logo-img/louis-vuitton.webp", "Louis Vuitton Luxury Brand", true, 18),
                        new Brand("MAC", "/images/brand-logo-img/mac.webp", "MAC Cosmetics", true, 19),
                        new Brand("Maybelline", "/images/brand-logo-img/maybelline.webp", "Maybelline New York", true, 20),
                        new Brand("Patek Philippe", "/images/brand-logo-img/patek-philippe.webp", "Patek Philippe Geneve", true, 21),
                        new Brand("Puma", "/images/brand-logo-img/puma.webp", "Puma Sportswear", true, 22),
                        new Brand("Rolex", "/images/brand-logo-img/rolex.webp", "Rolex Luxury Watches", true, 23),
                        new Brand("Versace", "/images/brand-logo-img/versace.webp", "Versace Luxury Fashion", true, 24)
                ));
            }
            // Tự động chuẩn hóa các đường dẫn cũ /public/images/... trong DB thành /images/...
            brandRepository.findAll().forEach(brand -> {
                String img = brand.getImageUrl();
                if (img != null && img.contains("/public/images/")) {
                    brand.setImageUrl(img.replaceFirst(".*?/public/images/", "/images/"));
                    brandRepository.save(brand);
                }
            });

            if (bannerRepository.count() == 0) {
                bannerRepository.saveAll(List.of(
                        new Banner(
                                "Trải nghiệm tuyệt vời nhất",
                                "Chúng tôi mang đến trải nghiệm tốt nhất với những thương hiệu nổi tiếng. Với chế độ bảo hành 18 tháng, bạn có thể hoàn toàn yên tâm khi lựa chọn.",
                                "/images/slider-img/digital-banner.webp",
                                "/",
                                true,
                                1
                        ),
                        new Banner(
                                "Đa dạng sự lựa chọn",
                                "Khi vẻ đẹp kết hợp cùng tính tiện dụng, chúng tôi chuyên cung cấp các sản phẩm văn phòng phẩm và bộ dụng cụ văn phòng đẹp mắt, chất lượng cao.",
                                "/images/slider-img/stationery-banner.webp",
                                "/",
                                true,
                                2
                        ),
                        new Banner(
                                "Giải trí và phát triển khả năng sáng tạo",
                                "Các sản phẩm chất lượng cao, an toàn và chống dị ứng, mang đến những khoảnh khắc vui vẻ.",
                                "/images/slider-img/toy-banner.webp",
                                "/",
                                true,
                                3
                        ),
                        new Banner(
                                "Không gian sống hiện đại",
                                "Tận hưởng những khoảnh khắc hạnh phúc và bình yên bên những người thân yêu với các sản phẩm được thiết kế theo những xu hướng mới nhất và nổi bật nhất.",
                                "/images/slider-img/house-banner.webp",
                                "/",
                                true,
                                4
                        ),
                        new Banner(
                                "Vẻ đẹp và sự thoải mái",
                                "Bạn sẽ tìm thấy những chất liệu tốt nhất, thiết kế thời thượng nhất và các thương hiệu nổi tiếng với mức giá hợp lý. Hãy luôn tự tin và nổi bật giữa đám đông.",
                                "/images/slider-img/fashion-banner.webp",
                                "/",
                                true,
                                5
                        ),
                        new Banner(
                                "Tôn lên vẻ đẹp của bạn",
                                "Sản phẩm không gây dị ứng, phù hợp với mọi loại da. Các sản phẩm từ những thương hiệu nổi tiếng thế giới, được giới thiệu với tiêu chuẩn chất lượng cao.",
                                "/images/slider-img/beauty-banner.webp",
                                "/",
                                true,
                                6
                        )
                ));
            }

            // Khởi tạo dữ liệu mẫu cho Blog nếu chưa có
            if (postRepository.count() == 0) {
                Author author1 = authorRepository.findByNameAndDeletedDateIsNull("Admin BanMacbook")
                        .orElseGet(() -> authorRepository.save(new Author("Admin BanMacbook", "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150")));
                Author author2 = authorRepository.findByNameAndDeletedDateIsNull("Chuyên Gia Công Nghệ")
                        .orElseGet(() -> authorRepository.save(new Author("Chuyên Gia Công Nghệ", "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150")));

                BlogCategory catTech = blogCategoryRepository.findBySlug("tin-tuc-cong-nghe")
                        .orElseGet(() -> blogCategoryRepository.save(new BlogCategory("Tin tức công nghệ", "tin-tuc-cong-nghe", "Cập nhật tin tức công nghệ mới nhất về Apple và MacBook", 1)));
                BlogCategory catReview = blogCategoryRepository.findBySlug("danh-gia-review")
                        .orElseGet(() -> blogCategoryRepository.save(new BlogCategory("Đánh giá & Review", "danh-gia-review", "Đánh giá chi tiết các dòng MacBook, phụ kiện và phần mềm", 2)));
                BlogCategory catTips = blogCategoryRepository.findBySlug("thu-thuat-huong-dan")
                        .orElseGet(() -> blogCategoryRepository.save(new BlogCategory("Thủ thuật & Hướng dẫn", "thu-thuat-huong-dan", "Mẹo sử dụng macOS, tối ưu pin và hiệu năng", 3)));

                Tag tagMbPro = tagRepository.findBySlug("macbook-pro")
                        .orElseGet(() -> tagRepository.save(new Tag("MacBook Pro", "macbook-pro")));
                Tag tagMbAir = tagRepository.findBySlug("macbook-air")
                        .orElseGet(() -> tagRepository.save(new Tag("MacBook Air", "macbook-air")));
                Tag tagM3 = tagRepository.findBySlug("apple-m3")
                        .orElseGet(() -> tagRepository.save(new Tag("Apple M3", "apple-m3")));
                Tag tagTips = tagRepository.findBySlug("meo-macos")
                        .orElseGet(() -> tagRepository.save(new Tag("Mẹo macOS", "meo-macos")));
                Tag tagBattery = tagRepository.findBySlug("pin-macbook")
                        .orElseGet(() -> tagRepository.save(new Tag("Pin MacBook", "pin-macbook")));

                Post p1 = new Post();
                p1.setTitle("Đánh giá MacBook Pro M3: Đỉnh cao hiệu năng cho lập trình viên và sáng tạo nội dung");
                p1.setSlug("danh-gia-macbook-pro-m3-dinh-cao-hieu-nang");
                p1.setCategory(catTech);
                p1.setAuthor(author1);
                p1.setExcerpt("MacBook Pro thế hệ mới với chip Apple Silicon M3 mang lại bước nhảy vọt về hiệu suất đồ họa, thời lượng pin ấn tượng lên đến 22 tiếng và màn hình Liquid Retina XDR xuất sắc.");
                p1.setContent("<h2>1. Giới thiệu tổng quan về MacBook Pro M3</h2><p>MacBook Pro M3 là bước tiến lớn của Apple trong việc tối ưu hóa hiệu năng và điện năng tiêu thụ. Với tiến trình 3nm tiên tiến, vi xử lý M3 không chỉ mạnh mẽ hơn về CPU mà còn sở hữu kiến trúc GPU hoàn toàn mới với Dynamic Caching, Mesh Shading và Ray Tracing phần cứng.</p><img src=\"https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=1000\" alt=\"MacBook Pro M3\" style=\"width:100%; border-radius: 12px; margin: 20px 0;\" /><h2>2. Hiệu năng thực tế qua các bài test nặng</h2><p>Khi biên dịch các dự án lập trình lớn, chip M3 thể hiện tốc độ đáng kinh ngạc. Nhiệt độ máy luôn mát mẻ và quạt tản nhiệt gần như không bao giờ phải quay ở mức tối đa.</p><ul><li><strong>CPU:</strong> Xử lý đa luồng nhanh hơn 20% so với thế hệ M2 tiền nhiệm.</li><li><strong>GPU:</strong> Hỗ trợ Dynamic Caching giúp phân bổ bộ nhớ GPU tối ưu theo thời gian thực.</li><li><strong>Màn hình:</strong> Liquid Retina XDR độ sáng tối đa 1600 nits cho nội dung HDR, tần số quét ProMotion 120Hz mượt mà.</li></ul><h2>3. Thời lượng pin kỷ lục</h2><p>Bạn hoàn toàn có thể yên tâm làm việc trọn vẹn cả ngày dài mà không cần mang theo củ sạc. Trong bài thử nghiệm thực tế với công việc văn phòng, xem video và lướt web, máy đạt tới gần 18 tiếng liên tục.</p><h2>4. Kết luận</h2><p>MacBook Pro M3 là sự đầu tư xứng đáng cho bất kỳ ai tìm kiếm một cỗ máy làm việc bền bỉ, sang trọng và mạnh mẽ hàng đầu hiện nay.</p>");
                p1.setThumbnailUrl("https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800");
                p1.setReadMinutes(5);
                p1.setStatus(PostStatus.published);
                p1.setViewCount(152L);
                p1.setShareCount(12L);
                p1.setPublishedAt(LocalDateTime.now().minusDays(2));
                p1.setTags(Set.of(tagMbPro, tagM3));
                p1 = postRepository.save(p1);

                Post p2 = new Post();
                p2.setTitle("Top 10 mẹo tối ưu hóa pin MacBook giúp kéo dài tuổi thọ gấp đôi");
                p2.setSlug("top-10-meo-toi-uu-hoa-pin-macbook");
                p2.setCategory(catTips);
                p2.setAuthor(author2);
                p2.setExcerpt("Khám phá các thiết lập đơn giản trên macOS Sonoma giúp giảm chu kỳ sạc, kiểm soát ứng dụng ngốn pin ngầm và giữ cho pin MacBook luôn ở trạng thái tốt nhất.");
                p2.setContent("<h2>Cách bảo vệ và tối ưu hóa pin MacBook</h2><p>Pin là linh kiện quan trọng hàng đầu trên laptop. Dưới đây là những mẹo hữu ích đã được kiểm chứng:</p><ol><li><strong>Bật tính năng Optimized Battery Charging:</strong> Giúp macOS học thói quen sạc của bạn và tạm dừng sạc trên 80% khi cắm sạc liên tục.</li><li><strong>Kiểm soát ứng dụng chạy ngầm bằng Activity Monitor:</strong> Tắt các ứng dụng chạy tiêu hao CPU không cần thiết.</li><li><strong>Điều chỉnh độ sáng màn hình hợp lý:</strong> Màn hình là thành phần tiêu thụ điện năng nhiều nhất.</li><li><strong>Cập nhật phiên bản macOS mới nhất:</strong> Apple luôn tối ưu driver quản lý năng lượng qua các bản vá.</li></ol>");
                p2.setThumbnailUrl("https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=800");
                p2.setReadMinutes(4);
                p2.setStatus(PostStatus.published);
                p2.setViewCount(98L);
                p2.setShareCount(8L);
                p2.setPublishedAt(LocalDateTime.now().minusDays(1));
                p2.setTags(Set.of(tagTips, tagBattery));
                p2 = postRepository.save(p2);

                Post p3 = new Post();
                p3.setTitle("So sánh MacBook Air M2 và MacBook Pro M3: Nên chọn máy nào?");
                p3.setSlug("so-sanh-macbook-air-m2-va-macbook-pro-m3");
                p3.setCategory(catReview);
                p3.setAuthor(author1);
                p3.setExcerpt("Phân tích chi tiết sự khác biệt về thiết kế, hiệu năng, màn hình, cổng kết nối và giá bán để giúp bạn chọn chiếc máy tính xách tay phù hợp nhất với nhu cầu.");
                p3.setContent("<h2>1. Nhu cầu nào cho MacBook Air M2?</h2><p>Nếu bạn cần một chiếc máy cực kỳ mỏng nhẹ, tính di động cao cho các công việc văn phòng, học tập, đồ họa cơ bản thì MacBook Air M2 là lựa chọn kinh tế hàng đầu.</p><h2>2. Khi nào nên nâng cấp lên MacBook Pro M3?</h2><p>Nếu bạn là developer, designer, dựng video chuyên nghiệp cần quạt tản nhiệt chủ động, màn hình 120Hz ProMotion và nhiều cổng kết nối (HDMI, thẻ nhớ SD) thì MacBook Pro M3 là lựa chọn vượt trội.</p>");
                p3.setThumbnailUrl("https://images.unsplash.com/photo-1541807084-5c52b6b3adef?w=800");
                p3.setReadMinutes(6);
                p3.setStatus(PostStatus.published);
                p3.setViewCount(84L);
                p3.setShareCount(5L);
                p3.setPublishedAt(LocalDateTime.now());
                p3.setTags(Set.of(tagMbPro, tagMbAir));
                p3 = postRepository.save(p3);

                relatedPostRepository.save(new RelatedPost(p1, p3, 1));
                relatedPostRepository.save(new RelatedPost(p3, p1, 1));
            }
        };
    }
}
