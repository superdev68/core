package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.template.CreatorRequest;
import com.examplesimpleshop.ecommerce.dto.template.TemplateRequest;
import com.examplesimpleshop.ecommerce.dto.template.TemplateTagRequest;
import com.examplesimpleshop.ecommerce.entity.Creator;
import com.examplesimpleshop.ecommerce.entity.Template;
import com.examplesimpleshop.ecommerce.entity.TemplateOrder;
import com.examplesimpleshop.ecommerce.entity.TemplateStatus;
import com.examplesimpleshop.ecommerce.entity.TemplateTag;
import com.examplesimpleshop.ecommerce.service.TemplateService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/templates")
@CrossOrigin(origins = "*")
public class AdminTemplateController {

    private final TemplateService templateService;

    public AdminTemplateController(TemplateService templateService) {
        this.templateService = templateService;
    }

    // ================= TEMPLATES =================

    @GetMapping
    public List<Template> getAll(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) Long creatorId,
            @RequestParam(required = false) TemplateStatus status) {
        return templateService.getAllAdmin(keyword, categoryId, creatorId, status);
    }

    @GetMapping("/{id}")
    public Template getById(@PathVariable Long id) {
        return templateService.getById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Template create(@Valid @RequestBody TemplateRequest request) {
        return templateService.create(request);
    }

    @PutMapping("/{id}")
    public Template update(@PathVariable Long id, @Valid @RequestBody TemplateRequest request) {
        return templateService.update(id, request);
    }

    @PatchMapping("/{id}/status")
    public Template updateStatus(@PathVariable Long id, @RequestParam TemplateStatus status) {
        return templateService.updateStatus(id, status);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        templateService.delete(id);
    }

    // ================= CREATORS =================

    @GetMapping("/creators")
    public List<Creator> getAllCreators() {
        return templateService.getAllCreators();
    }

    @PostMapping("/creators")
    @ResponseStatus(HttpStatus.CREATED)
    public Creator createCreator(@Valid @RequestBody CreatorRequest request) {
        return templateService.createCreator(request);
    }

    @PutMapping("/creators/{id}")
    public Creator updateCreator(@PathVariable Long id, @Valid @RequestBody CreatorRequest request) {
        return templateService.updateCreator(id, request);
    }

    @DeleteMapping("/creators/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCreator(@PathVariable Long id) {
        templateService.deleteCreator(id);
    }

    // ================= TAGS =================

    @GetMapping("/tags")
    public List<TemplateTag> getAllTags() {
        return templateService.getAllTags();
    }

    @PostMapping("/tags")
    @ResponseStatus(HttpStatus.CREATED)
    public TemplateTag createTag(@Valid @RequestBody TemplateTagRequest request) {
        return templateService.createTag(request);
    }

    @PutMapping("/tags/{id}")
    public TemplateTag updateTag(@PathVariable Long id, @Valid @RequestBody TemplateTagRequest request) {
        return templateService.updateTag(id, request);
    }

    @DeleteMapping("/tags/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTag(@PathVariable Long id) {
        templateService.deleteTag(id);
    }

    // ================= TEMPLATE ORDERS =================

    @GetMapping("/orders")
    public List<TemplateOrder> getAllOrders(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status) {
        return templateService.getAllTemplateOrders(keyword, status);
    }

    @GetMapping("/orders/{id}")
    public TemplateOrder getOrderById(@PathVariable Long id) {
        return templateService.getTemplateOrderById(id);
    }

    @PatchMapping("/orders/{id}/status")
    public TemplateOrder updateOrderStatus(
            @PathVariable Long id,
            @RequestParam String status) {
        return templateService.updateTemplateOrderStatus(id, status);
    }

    @DeleteMapping("/orders/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteOrder(@PathVariable Long id) {
        templateService.deleteTemplateOrder(id);
    }
}
