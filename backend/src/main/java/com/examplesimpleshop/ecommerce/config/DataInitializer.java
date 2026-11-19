package com.examplesimpleshop.ecommerce.config;

import com.examplesimpleshop.ecommerce.entity.Brand;
import com.examplesimpleshop.ecommerce.entity.Category;
import com.examplesimpleshop.ecommerce.entity.Product;
import com.examplesimpleshop.ecommerce.entity.Role;
import com.examplesimpleshop.ecommerce.entity.User;
import com.examplesimpleshop.ecommerce.repository.BrandRepository;
import com.examplesimpleshop.ecommerce.repository.CategoryRepository;
import com.examplesimpleshop.ecommerce.repository.ProductRepository;
import com.examplesimpleshop.ecommerce.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;
import java.util.List;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner loadSampleData(CategoryRepository categoryRepository,
                                     ProductRepository productRepository,
                                     UserRepository userRepository,
                                     BrandRepository brandRepository) {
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
                userRepository.save(new User("SimpleShop Admin", "admin@example.com", "admin123", Role.ADMIN));
                userRepository.save(new User("Demo User", "user@example.com", "user123", Role.USER));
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
        };
    }
}
