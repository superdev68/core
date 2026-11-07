package com.examplesimpleshop.ecommerce.config;

import com.examplesimpleshop.ecommerce.service.FileStorageService;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Public thư mục public/images ra URL /images/** để client xem được ảnh.
 * Ví dụ: http://localhost:8181/images/abc.jpg
 */
@Configuration
public class StaticResourceConfig implements WebMvcConfigurer {

    private final FileStorageService fileStorageService;

    public StaticResourceConfig(FileStorageService fileStorageService) {
        this.fileStorageService = fileStorageService;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String location = fileStorageService.getImageDir().toUri().toString(); // file:/.../public/images/
        if (!location.endsWith("/")) {
            location += "/";
        }
        registry.addResourceHandler("/images/**")
                .addResourceLocations(location);
    }
}

