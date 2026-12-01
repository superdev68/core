package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.pricing.PricingTableDetailResponse;
import com.examplesimpleshop.ecommerce.dto.pricing.PricingTableSummaryResponse;
import com.examplesimpleshop.ecommerce.entity.PricingCategory;
import com.examplesimpleshop.ecommerce.service.PricingService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/pricing")
@CrossOrigin(origins = "*")
public class PricingController {

    private final PricingService pricingService;

    public PricingController(PricingService pricingService) {
        this.pricingService = pricingService;
    }

    @GetMapping("/categories")
    public List<PricingCategory> getCategories() {
        return pricingService.getActiveCategories();
    }

    @GetMapping("/tables")
    public List<PricingTableSummaryResponse> getTables(
            @RequestParam(required = false) String category) {
        return pricingService.getActiveTables(category);
    }

    @GetMapping("/tables/{slug}")
    public PricingTableDetailResponse getTableBySlug(@PathVariable String slug) {
        return pricingService.getActiveTableBySlug(slug);
    }
}
