package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.response.BaseListResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.CreateWalletTopupRequest;
import com.examplesimpleshop.ecommerce.dto.wallet.CreateWalletTopupResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.WalletBalanceResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.WalletTopupResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.WalletTransactionResponse;
import com.examplesimpleshop.ecommerce.entity.WalletTopupStatus;
import com.examplesimpleshop.ecommerce.entity.WalletTransactionType;
import com.examplesimpleshop.ecommerce.security.AuthInterceptor;
import com.examplesimpleshop.ecommerce.security.AuthenticatedUser;
import com.examplesimpleshop.ecommerce.security.UnauthorizedException;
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
            @RequestAttribute(value = AuthInterceptor.REQUEST_ATTR_AUTH_USER, required = false) AuthenticatedUser authUser) {
        return walletService.getBalance(requireAuthenticatedUserId(authUser));
    }

    @PostMapping("/topups")
    @ResponseStatus(HttpStatus.CREATED)
    public CreateWalletTopupResponse createTopup(
            @RequestAttribute(value = AuthInterceptor.REQUEST_ATTR_AUTH_USER, required = false) AuthenticatedUser authUser,
            @Valid @RequestBody CreateWalletTopupRequest request) {
        return walletService.createTopup(requireAuthenticatedUserId(authUser), request);
    }

    @GetMapping("/topups")
    public BaseListResponse<WalletTopupResponse> getTopups(
            @RequestAttribute(value = AuthInterceptor.REQUEST_ATTR_AUTH_USER, required = false) AuthenticatedUser authUser,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) WalletTopupStatus status) {
        return walletService.getTopups(requireAuthenticatedUserId(authUser), page, size, status);
    }

    @PostMapping("/topups/{id}/cancel")
    public WalletTopupResponse cancelTopup(
            @PathVariable Long id,
            @RequestAttribute(value = AuthInterceptor.REQUEST_ATTR_AUTH_USER, required = false) AuthenticatedUser authUser) {
        return walletService.cancelTopup(requireAuthenticatedUserId(authUser), id);
    }

    @PostMapping("/topups/{id}/sync")
    public WalletTopupResponse syncTopup(
            @PathVariable Long id,
            @RequestAttribute(value = AuthInterceptor.REQUEST_ATTR_AUTH_USER, required = false) AuthenticatedUser authUser) {
        return walletService.syncTopupStatus(requireAuthenticatedUserId(authUser), id);
    }

    @GetMapping("/transactions")
    public BaseListResponse<WalletTransactionResponse> getTransactions(
            @RequestAttribute(value = AuthInterceptor.REQUEST_ATTR_AUTH_USER, required = false) AuthenticatedUser authUser,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) WalletTransactionType type) {
        return walletService.getTransactions(requireAuthenticatedUserId(authUser), page, size, type);
    }

    private Long requireAuthenticatedUserId(AuthenticatedUser authUser) {
        if (authUser == null || authUser.userId() == null) {
            throw new UnauthorizedException("Vui lòng đăng nhập để sử dụng chức năng ví.");
        }
        return authUser.userId();
    }
}
