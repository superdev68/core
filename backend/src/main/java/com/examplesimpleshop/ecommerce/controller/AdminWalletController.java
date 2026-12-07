package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.response.BaseListResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.AdminAdjustWalletRequest;
import com.examplesimpleshop.ecommerce.dto.wallet.AdminWalletItemResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.AdminWalletSummaryResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.AdminWalletTopupResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.AdminWalletTransactionResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.WalletBalanceResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.WalletTopupResponse;
import com.examplesimpleshop.ecommerce.entity.WalletTopupStatus;
import com.examplesimpleshop.ecommerce.entity.WalletTransactionType;
import com.examplesimpleshop.ecommerce.security.AuthInterceptor;
import com.examplesimpleshop.ecommerce.security.AuthenticatedUser;
import com.examplesimpleshop.ecommerce.service.AdminWalletService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/wallets")
public class AdminWalletController {

    private final AdminWalletService adminWalletService;

    public AdminWalletController(AdminWalletService adminWalletService) {
        this.adminWalletService = adminWalletService;
    }

    @GetMapping("/summary")
    public AdminWalletSummaryResponse getSummary() {
        return adminWalletService.getSummary();
    }

    @GetMapping
    public BaseListResponse<AdminWalletItemResponse> listWallets(
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return adminWalletService.listWallets(keyword, page, size);
    }

    @PostMapping("/{userId}/adjust")
    public WalletBalanceResponse adjustBalance(
            @PathVariable Long userId,
            @RequestAttribute(value = AuthInterceptor.REQUEST_ATTR_AUTH_USER, required = false) AuthenticatedUser adminUser,
            @Valid @RequestBody AdminAdjustWalletRequest request) {
        String actor = adminUser != null ? adminUser.email() : null;
        return adminWalletService.adjustBalance(userId, request, actor);
    }

    @GetMapping("/topups")
    public BaseListResponse<AdminWalletTopupResponse> listTopups(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) WalletTopupStatus status,
            @RequestParam(required = false) Long userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return adminWalletService.listTopups(keyword, status, userId, page, size);
    }

    @PostMapping("/topups/{id}/sync")
    public WalletTopupResponse syncTopup(@PathVariable Long id) {
        return adminWalletService.syncTopup(id);
    }

    @GetMapping("/transactions")
    public BaseListResponse<AdminWalletTransactionResponse> listTransactions(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) WalletTransactionType type,
            @RequestParam(required = false) Long userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        return adminWalletService.listTransactions(keyword, type, userId, page, size);
    }
}
