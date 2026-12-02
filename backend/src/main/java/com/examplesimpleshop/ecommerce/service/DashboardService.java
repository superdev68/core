package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.repository.BannerRepository;
import com.examplesimpleshop.ecommerce.repository.BrandRepository;
import com.examplesimpleshop.ecommerce.repository.CategoryRepository;
import com.examplesimpleshop.ecommerce.repository.ContactRepository;
import com.examplesimpleshop.ecommerce.repository.OrderRepository;
import com.examplesimpleshop.ecommerce.repository.PostRepository;
import com.examplesimpleshop.ecommerce.repository.ProductRepository;
import com.examplesimpleshop.ecommerce.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class DashboardService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final BrandRepository brandRepository;
    private final BannerRepository bannerRepository;
    private final ContactRepository contactRepository;
    private final PostRepository postRepository;

    public DashboardService(ProductRepository productRepository, CategoryRepository categoryRepository,
                            UserRepository userRepository, OrderRepository orderRepository,
                            BrandRepository brandRepository, BannerRepository bannerRepository,
                            ContactRepository contactRepository, PostRepository postRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
        this.brandRepository = brandRepository;
        this.bannerRepository = bannerRepository;
        this.contactRepository = contactRepository;
        this.postRepository = postRepository;
    }

    public Map<String, Long> getCounts() {
        return Map.of(
                "products", productRepository.countByDeletedDateIsNull(),
                "categories", categoryRepository.countByDeletedDateIsNull(),
                "users", userRepository.countByDeletedDateIsNull(),
                "orders", orderRepository.countByDeletedDateIsNull(),
                "brands", brandRepository.countByDeletedDateIsNull(),
                "banners", bannerRepository.countByDeletedDateIsNull(),
                "contacts", contactRepository.countByDeletedDateIsNull(),
                "blogPosts", postRepository.countByDeletedDateIsNull()
        );
    }
}
