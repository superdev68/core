package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.dashboard.DashboardSummaryResponse;
import com.examplesimpleshop.ecommerce.dto.dashboard.InventoryStatsResponse;
import com.examplesimpleshop.ecommerce.dto.dashboard.OrderStatusStatResponse;
import com.examplesimpleshop.ecommerce.dto.dashboard.ProductSalesStatResponse;
import com.examplesimpleshop.ecommerce.dto.dashboard.RevenueChartResponse;
import com.examplesimpleshop.ecommerce.service.DashboardService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/counts")
    public Map<String, Long> getCounts() {
        return dashboardService.getCounts();
    }

    @GetMapping("/summary")
    public DashboardSummaryResponse getSummary(
            @RequestParam(required = false) Integer lowStockThreshold) {
        return dashboardService.getSummary(lowStockThreshold);
    }

    @GetMapping("/orders-by-status")
    public List<OrderStatusStatResponse> getOrdersByStatus() {
        return dashboardService.getOrdersByStatus();
    }

    @GetMapping("/products/best-selling")
    public List<ProductSalesStatResponse> getBestSellingProducts(
            @RequestParam(required = false, defaultValue = "10") Integer limit,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return dashboardService.getBestSellingProducts(limit, from, to);
    }

    @GetMapping("/products/slow-moving")
    public List<ProductSalesStatResponse> getSlowMovingProducts(
            @RequestParam(required = false, defaultValue = "10") Integer limit,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return dashboardService.getSlowMovingProducts(limit, from, to);
    }

    @GetMapping("/products/inventory")
    public InventoryStatsResponse getInventoryStats(
            @RequestParam(required = false, defaultValue = "5") Integer lowStockThreshold,
            @RequestParam(required = false, defaultValue = "all") String status,
            @RequestParam(required = false) Integer limit) {
        return dashboardService.getInventoryStats(lowStockThreshold, status, limit);
    }

    @GetMapping("/revenue")
    public RevenueChartResponse getRevenueChart(
            @RequestParam(required = false, defaultValue = "month") String granularity,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false, defaultValue = "5") Integer yearsCount) {
        return dashboardService.getRevenueChart(granularity, year, month, yearsCount);
    }
}
