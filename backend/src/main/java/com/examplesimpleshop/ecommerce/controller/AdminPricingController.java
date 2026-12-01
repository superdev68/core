package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.pricing.*;
import com.examplesimpleshop.ecommerce.entity.PricingCategory;
import com.examplesimpleshop.ecommerce.entity.PricingFeature;
import com.examplesimpleshop.ecommerce.service.AdminPricingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/pricing")
@CrossOrigin(origins = "*")
public class AdminPricingController {

    private final AdminPricingService adminPricingService;

    public AdminPricingController(AdminPricingService adminPricingService) {
        this.adminPricingService = adminPricingService;
    }

    // ================= CATEGORIES =================

    @GetMapping("/categories")
    public List<PricingCategory> getCategories() {
        return adminPricingService.getAllCategories();
    }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public PricingCategory createCategory(@Valid @RequestBody PricingCategoryRequest request) {
        return adminPricingService.createCategory(request);
    }

    @PutMapping("/categories/{id}")
    public PricingCategory updateCategory(
            @PathVariable Long id,
            @Valid @RequestBody PricingCategoryRequest request) {
        return adminPricingService.updateCategory(id, request);
    }

    @DeleteMapping("/categories/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCategory(@PathVariable Long id) {
        adminPricingService.deleteCategory(id);
    }

    // ================= TABLES =================

    @GetMapping("/tables")
    public List<PricingTableSummaryResponse> getTables(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Integer status,
            @RequestParam(required = false) String keyword) {
        return adminPricingService.getAllTables(categoryId, status, keyword);
    }

    @GetMapping("/tables/{id}")
    public PricingTableDetailResponse getTableDetail(@PathVariable Long id) {
        return adminPricingService.getTableDetail(id);
    }

    @PostMapping("/tables")
    @ResponseStatus(HttpStatus.CREATED)
    public PricingTableSummaryResponse createTable(@Valid @RequestBody PricingTableRequest request) {
        return adminPricingService.createTable(request);
    }

    @PutMapping("/tables/{id}")
    public PricingTableSummaryResponse updateTable(
            @PathVariable Long id,
            @Valid @RequestBody PricingTableRequest request) {
        return adminPricingService.updateTable(id, request);
    }

    @DeleteMapping("/tables/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTable(@PathVariable Long id) {
        adminPricingService.deleteTable(id);
    }

    // ================= PACKAGES =================

    @GetMapping("/tables/{tableId}/packages")
    public List<PricingPackageResponse> getPackagesByTable(@PathVariable Long tableId) {
        return adminPricingService.getPackagesByTable(tableId);
    }

    @PostMapping("/packages")
    @ResponseStatus(HttpStatus.CREATED)
    public PricingPackageResponse createPackage(@Valid @RequestBody PricingPackageRequest request) {
        return adminPricingService.createPackage(request);
    }

    @PutMapping("/packages/{id}")
    public PricingPackageResponse updatePackage(
            @PathVariable Long id,
            @Valid @RequestBody PricingPackageRequest request) {
        return adminPricingService.updatePackage(id, request);
    }

    @DeleteMapping("/packages/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePackage(@PathVariable Long id) {
        adminPricingService.deletePackage(id);
    }

    // ================= FEATURES =================

    @GetMapping("/features")
    public List<PricingFeature> getFeatures(
            @RequestParam(required = false) String groupName,
            @RequestParam(required = false) String keyword) {
        return adminPricingService.getAllFeatures(groupName, keyword);
    }

    @PostMapping("/features")
    @ResponseStatus(HttpStatus.CREATED)
    public PricingFeature createFeature(@Valid @RequestBody PricingFeatureRequest request) {
        return adminPricingService.createFeature(request);
    }

    @PutMapping("/features/{id}")
    public PricingFeature updateFeature(
            @PathVariable Long id,
            @Valid @RequestBody PricingFeatureRequest request) {
        return adminPricingService.updateFeature(id, request);
    }

    @DeleteMapping("/features/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteFeature(@PathVariable Long id) {
        adminPricingService.deleteFeature(id);
    }

    // ================= MATRIX =================

    @PutMapping("/tables/{tableId}/matrix")
    public PricingTableDetailResponse saveTableMatrix(
            @PathVariable Long tableId,
            @Valid @RequestBody PricingMatrixSaveRequest request) {
        return adminPricingService.saveTableMatrix(tableId, request);
    }
}
