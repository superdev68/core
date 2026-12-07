package com.examplesimpleshop.ecommerce.config;

import com.examplesimpleshop.ecommerce.security.AuthInterceptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class CorsConfig implements WebMvcConfigurer {

    private final AuthInterceptor authInterceptor;

    @Value("${app.public.dir:public}")
    private String publicDir;

    @Value("${app.upload.dir:public/uploads}")
    private String uploadDir;

    public CorsConfig(AuthInterceptor authInterceptor) {
        this.authInterceptor = authInterceptor;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(authInterceptor)
                .addPathPatterns(
                        "/api/wallet",
                        "/api/wallet/**",
                        "/api/admin/**",
                        "/api/templates/*/order"
                );
    }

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

        // 1. Phục vụ các file trong classpath tĩnh hoặc ngoài ổ cứng (VD: /public/images/brand-logo-img/apple.webp)
        registry.addResourceHandler("/public/**", "/api/public/**")
                .addResourceLocations(
                        "classpath:/static/",
                        "file:" + publicPath.toString() + "/"
                );

        // 2. Phục vụ trực tiếp /images/** từ JAR (classpath:/static/images/) và ổ cứng ngoài
        registry.addResourceHandler("/images/**", "/api/images/**")
                .addResourceLocations(
                        "classpath:/static/images/",
                        "file:" + publicPath.resolve("images").toString() + "/"
                );

        // 3. Phục vụ thư mục uploads/** (VD: /uploads/products/xyz.jpg)
        registry.addResourceHandler("/uploads/**", "/api/uploads/**")
                .addResourceLocations("file:" + uploadPath.toString() + "/");
    }
}
