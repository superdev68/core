package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.pricing.PricingTableResponse;
import com.examplesimpleshop.ecommerce.entity.PricingTable;
import com.examplesimpleshop.ecommerce.repository.PricingTableRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class PricingService {

    private final PricingTableRepository tableRepository;
    private final AdminPricingService adminPricingService;

    public PricingService(
            PricingTableRepository tableRepository,
            AdminPricingService adminPricingService) {
        this.tableRepository = tableRepository;
        this.adminPricingService = adminPricingService;
    }

    public List<PricingTableResponse> getActiveTables() {
        return tableRepository.findByIsActiveTrueOrderByIdAsc().stream()
                .map(adminPricingService::toPublicTableResponse)
                .collect(Collectors.toList());
    }

    public PricingTableResponse getActiveTableByCode(String code) {
        PricingTable table = tableRepository.findByCodeAndIsActiveTrue(code.trim().toUpperCase())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bảng giá: " + code));
        return adminPricingService.toPublicTableResponse(table);
    }
}
