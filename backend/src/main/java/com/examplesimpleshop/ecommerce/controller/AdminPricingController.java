package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.pricing.*;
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

    // ================= TABLES =================

    @GetMapping("/tables")
    public List<PricingTableResponse> getTables(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Boolean isActive) {
        return adminPricingService.getAllTables(keyword, isActive);
    }

    @GetMapping("/tables/{id}")
    public PricingTableResponse getTableDetail(@PathVariable Long id) {
        return adminPricingService.getTableDetail(id);
    }

    @PostMapping("/tables")
    @ResponseStatus(HttpStatus.CREATED)
    public PricingTableResponse createTable(@Valid @RequestBody PricingTableRequest request) {
        return adminPricingService.createTable(request);
    }

    @PutMapping("/tables/{id}")
    public PricingTableResponse updateTable(
            @PathVariable Long id,
            @Valid @RequestBody PricingTableRequest request) {
        return adminPricingService.updateTable(id, request);
    }

    @DeleteMapping("/tables/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTable(@PathVariable Long id) {
        adminPricingService.deleteTable(id);
    }

    // ================= PLANS =================

    @GetMapping("/tables/{tableId}/plans")
    public List<PricingPlanResponse> getPlansByTable(@PathVariable Long tableId) {
        return adminPricingService.getPlansByTable(tableId);
    }

    @PostMapping("/plans")
    @ResponseStatus(HttpStatus.CREATED)
    public PricingPlanResponse createPlan(@Valid @RequestBody PricingPlanRequest request) {
        return adminPricingService.createPlan(request);
    }

    @PutMapping("/plans/{id}")
    public PricingPlanResponse updatePlan(
            @PathVariable Long id,
            @Valid @RequestBody PricingPlanRequest request) {
        return adminPricingService.updatePlan(id, request);
    }

    @DeleteMapping("/plans/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePlan(@PathVariable Long id) {
        adminPricingService.deletePlan(id);
    }
}
