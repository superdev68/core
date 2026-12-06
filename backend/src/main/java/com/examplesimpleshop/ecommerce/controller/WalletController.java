package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.response.BaseListResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.CreateWalletTopupRequest;
import com.examplesimpleshop.ecommerce.dto.wallet.CreateWalletTopupResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.WalletBalanceResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.WalletTopupResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.WalletTransactionResponse;
import com.examplesimpleshop.ecommerce.entity.WalletTopupStatus;
import com.examplesimpleshop.ecommerce.entity.WalletTransactionType;
import com.examplesimpleshop.ecommerce.service.WalletService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/wallet")
public class WalletController {

    private final WalletService walletService;

    public WalletController(WalletService walletService) {
        this.walletService = walletService;
    }

    @GetMapping
    public WalletBalanceResponse getBalance(
            @RequestParam(required = false) Long userId,
            @RequestHeader(value = "X-User-Id", required = false) Long headerUserId) {
        return walletService.getBalance(resolveUserId(null, userId, headerUserId));
    }

    @PostMapping("/topups")
    @ResponseStatus(HttpStatus.CREATED)
    public CreateWalletTopupResponse createTopup(
            @RequestParam(required = false) Long userId,
            @RequestHeader(value = "X-User-Id", required = false) Long headerUserId,
            @Valid @RequestBody CreateWalletTopupRequest request) {
        Long resolvedUserId = resolveUserId(request.getUserId(), userId, headerUserId);
        return walletService.createTopup(resolvedUserId, request);
    }

    @GetMapping("/topups")
    public BaseListResponse<WalletTopupResponse> getTopups(
            @RequestParam(required = false) Long userId,
            @RequestHeader(value = "X-User-Id", required = false) Long headerUserId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) WalletTopupStatus status) {
        return walletService.getTopups(resolveUserId(null, userId, headerUserId), page, size, status);
    }

    @PostMapping("/topups/{id}/cancel")
    public WalletTopupResponse cancelTopup(
            @PathVariable Long id,
            @RequestParam(required = false) Long userId,
            @RequestHeader(value = "X-User-Id", required = false) Long headerUserId) {
        return walletService.cancelTopup(resolveUserId(null, userId, headerUserId), id);
    }

    @PostMapping("/topups/{id}/sync")
    public WalletTopupResponse syncTopup(
            @PathVariable Long id,
            @RequestParam(required = false) Long userId,
            @RequestHeader(value = "X-User-Id", required = false) Long headerUserId) {
        return walletService.syncTopupStatus(resolveUserId(null, userId, headerUserId), id);
    }

    @GetMapping("/transactions")
    public BaseListResponse<WalletTransactionResponse> getTransactions(
            @RequestParam(required = false) Long userId,
            @RequestHeader(value = "X-User-Id", required = false) Long headerUserId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) WalletTransactionType type) {
        return walletService.getTransactions(resolveUserId(null, userId, headerUserId), page, size, type);
    }

    private Long resolveUserId(Long bodyUserId, Long paramUserId, Long headerUserId) {
        if (bodyUserId != null) {
            return bodyUserId;
        }
        if (paramUserId != null) {
            return paramUserId;
        }
        if (headerUserId != null) {
            return headerUserId;
        }
        throw new IllegalArgumentException("Thiếu thông tin userId (truyền qua query param userId, body userId hoặc header X-User-Id).");
    }
}
