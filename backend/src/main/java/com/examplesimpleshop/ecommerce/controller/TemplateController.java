package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.template.TemplateOrderRequest;
import com.examplesimpleshop.ecommerce.entity.Creator;
import com.examplesimpleshop.ecommerce.entity.Template;
import com.examplesimpleshop.ecommerce.entity.TemplateTag;
import com.examplesimpleshop.ecommerce.security.AuthInterceptor;
import com.examplesimpleshop.ecommerce.security.AuthenticatedUser;
import com.examplesimpleshop.ecommerce.security.UnauthorizedException;
import com.examplesimpleshop.ecommerce.service.TemplateService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/templates")
@CrossOrigin(origins = "*")
public class TemplateController {

    private final TemplateService templateService;

    public TemplateController(TemplateService templateService) {
        this.templateService = templateService;
    }

    @GetMapping
    public List<Template> getPublicTemplates(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) Long creatorId,
            @RequestParam(required = false) String tag,
            @RequestParam(required = false) String priceType,
            @RequestParam(required = false, defaultValue = "featured") String sort,
            @RequestParam(required = false) Boolean featured) {
        return templateService.getPublicTemplates(keyword, categoryId, creatorId, tag, priceType, sort, featured);
    }

    @GetMapping("/slug/{slug}")
    public Template getBySlug(@PathVariable String slug) {
        return templateService.getPublicBySlugAndIncrementView(slug);
    }

    @GetMapping("/{id}/related")
    public List<Template> getRelated(
            @PathVariable Long id,
            @RequestParam(defaultValue = "4") int limit) {
        return templateService.getRelatedTemplates(id, limit);
    }

    @PostMapping("/{id}/like")
    public Map<String, Object> likeTemplate(@PathVariable Long id) {
        return templateService.incrementLike(id);
    }

    @PostMapping("/{id}/use")
    public Map<String, Object> useTemplate(@PathVariable Long id) {
        return templateService.incrementUse(id);
    }

    @PostMapping("/{id}/order")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> orderTemplate(
            @PathVariable Long id,
            @RequestAttribute(value = AuthInterceptor.REQUEST_ATTR_AUTH_USER, required = false) AuthenticatedUser authUser,
            @Valid @RequestBody TemplateOrderRequest request) {
        String method = request.getPaymentMethod() != null ? request.getPaymentMethod().trim().toUpperCase() : "CONTACT";
        if ("WALLET".equals(method)) {
            if (authUser == null || authUser.userId() == null) {
                throw new UnauthorizedException("Vui lòng đăng nhập để thanh toán template bằng ví.");
            }
            request.setUserId(authUser.userId());
        } else if (authUser != null && authUser.userId() != null) {
            request.setUserId(authUser.userId());
        }
        return templateService.orderTemplate(id, request);
    }

    @GetMapping("/creators")
    public List<Creator> getCreators() {
        return templateService.getAllCreators();
    }

    @GetMapping("/tags")
    public List<TemplateTag> getTags() {
        return templateService.getAllTags();
    }
}
