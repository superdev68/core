package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.pricing.PricingTableResponse;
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

    @GetMapping
    public List<PricingTableResponse> getActiveTables() {
        return pricingService.getActiveTables();
    }

    @GetMapping("/{code}")
    public PricingTableResponse getActiveTableByCode(@PathVariable String code) {
        return pricingService.getActiveTableByCode(code);
    }
}
