package com.examplesimpleshop.ecommerce.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class CorsConfig implements WebMvcConfigurer {

    @Value("${app.public.dir:public}")
    private String publicDir;

    @Value("${app.upload.dir:public/uploads}")
    private String uploadDir;

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/**")
                .allowedOriginPatterns("*")
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*");
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        Path publicPath = Paths.get(publicDir).toAbsolutePath().normalize();
        Path uploadPath = Paths.get(uploadDir).toAbsolutePath().normalize();

        // 1. Phục vụ các file trong backend/public/ (VD: /public/images/brand-logo-img/apple.webp)
        registry.addResourceHandler("/public/**")
                .addResourceLocations("file:" + publicPath.toString() + "/");

        // 2. Phục vụ trực tiếp /images/** (VD: /images/brand-logo-img/apple.webp)
        registry.addResourceHandler("/images/**")
                .addResourceLocations("file:" + publicPath.resolve("images").toString() + "/");

        // 3. Phục vụ thư mục uploads/** (VD: /uploads/products/xyz.jpg)
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations("file:" + uploadPath.toString() + "/");
    }
}
