package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.response.BaseListResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.AdminAdjustWalletRequest;
import com.examplesimpleshop.ecommerce.dto.wallet.AdminWalletItemResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.AdminWalletSummaryResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.AdminWalletTopupResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.AdminWalletTransactionResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.WalletBalanceResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.WalletTopupResponse;
import com.examplesimpleshop.ecommerce.entity.User;
import com.examplesimpleshop.ecommerce.entity.Wallet;
import com.examplesimpleshop.ecommerce.entity.WalletTopup;
import com.examplesimpleshop.ecommerce.entity.WalletTopupStatus;
import com.examplesimpleshop.ecommerce.entity.WalletTransaction;
import com.examplesimpleshop.ecommerce.entity.WalletTransactionType;
import com.examplesimpleshop.ecommerce.event.WalletAdjustedEvent;
import com.examplesimpleshop.ecommerce.repository.UserRepository;
import com.examplesimpleshop.ecommerce.repository.WalletRepository;
import com.examplesimpleshop.ecommerce.repository.WalletTopupRepository;
import com.examplesimpleshop.ecommerce.repository.WalletTransactionRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class AdminWalletService {

    private final WalletRepository walletRepository;
    private final WalletTopupRepository walletTopupRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final UserRepository userRepository;
    private final WalletService walletService;
    private final ApplicationEventPublisher eventPublisher;

    public AdminWalletService(WalletRepository walletRepository,
                              WalletTopupRepository walletTopupRepository,
                              WalletTransactionRepository walletTransactionRepository,
                              UserRepository userRepository,
                              WalletService walletService,
                              ApplicationEventPublisher eventPublisher) {
        this.walletRepository = walletRepository;
        this.walletTopupRepository = walletTopupRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.userRepository = userRepository;
        this.walletService = walletService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public AdminWalletSummaryResponse getSummary() {
        long totalWallets = userRepository.findAllByDeletedDateIsNull().size();
        Long totalBalance = walletRepository.sumAllBalances();
        long paidCount = walletTopupRepository.countByStatusAndDeletedDateIsNull(WalletTopupStatus.paid);
        Long totalPaidVnd = walletTopupRepository.sumPaidTopupAmount();
        long pendingCount = walletTopupRepository.countByStatusAndDeletedDateIsNull(WalletTopupStatus.pending);
        return new AdminWalletSummaryResponse(
                totalWallets,
                totalBalance != null ? totalBalance : 0L,
                paidCount,
                totalPaidVnd != null ? totalPaidVnd : 0L,
                pendingCount
        );
    }

    @Transactional(readOnly = true)
    public BaseListResponse<AdminWalletItemResponse> listWallets(String keyword, int page, int size) {
        List<User> users = userRepository.findAllByDeletedDateIsNull();
        Map<Long, Wallet> walletByUserId = walletRepository.findAll().stream()
                .filter(w -> w.getDeletedDate() == null)
                .collect(Collectors.toMap(Wallet::getUserId, Function.identity(), (a, b) -> a));

        String kw = normalizeKeyword(keyword);
        List<AdminWalletItemResponse> items = users.stream()
                .map(u -> {
                    Wallet w = walletByUserId.get(u.getId());
                    return new AdminWalletItemResponse(
                            w != null ? w.getId() : null,
                            u.getId(),
                            u.getName(),
                            u.getEmail(),
                            w != null && w.getBalance() != null ? w.getBalance() : 0L,
                            w != null ? w.getModifiedDate() : null
                    );
                })
                .filter(item -> kw.isEmpty()
                        || String.valueOf(item.userId()).contains(kw)
                        || containsIgnoreCase(item.userName(), kw)
                        || containsIgnoreCase(item.userEmail(), kw))
                .sorted(Comparator.comparing(AdminWalletItemResponse::balance).reversed()
                        .thenComparing(AdminWalletItemResponse::userId))
                .toList();

        return paginate(items, page, size);
    }

    @Transactional
    public WalletBalanceResponse adjustBalance(Long userId, AdminAdjustWalletRequest request) {
        return adjustBalance(userId, request, null);
    }

    @Transactional
    public WalletBalanceResponse adjustBalance(Long userId, AdminAdjustWalletRequest request, String adminEmail) {
        User user = userRepository.findByIdAndDeletedDateIsNull(userId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy người dùng với id: " + userId));

        long delta = request.getAmount() != null ? request.getAmount() : 0L;
        if (delta == 0L) {
            throw new IllegalArgumentException("Số tiền điều chỉnh phải khác 0.");
        }

        walletRepository.ensureWalletExists(userId);
        int updated = walletRepository.adjustBalance(userId, delta);
        if (updated == 0) {
            throw new IllegalArgumentException("Số dư ví hiện tại không đủ để trừ số tiền này.");
        }

        Long balanceAfter = walletRepository.findBalanceByUserId(userId);
        long safeBalance = balanceAfter != null ? balanceAfter : 0L;

        String rawDesc = request.getDescription().trim();
        String auditDesc = (adminEmail != null && !adminEmail.isBlank())
                ? rawDesc + " [Admin: " + adminEmail + "]"
                : rawDesc;
        if (auditDesc.length() > 255) {
            auditDesc = auditDesc.substring(0, 255);
        }

        WalletTransaction tx = new WalletTransaction();
        tx.setUserId(userId);
        tx.setType(WalletTransactionType.adjust);
        tx.setAmount(delta);
        tx.setBalanceAfter(safeBalance);
        tx.setRefType("admin_adjust");
        tx.setRefId(null);
        tx.setRefCode("ADJ");
        tx.setDescription(auditDesc);
        walletTransactionRepository.save(tx);

        eventPublisher.publishEvent(new WalletAdjustedEvent(
                userId,
                user.getName(),
                user.getEmail(),
                delta,
                safeBalance,
                auditDesc,
                LocalDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh"))
        ));

        return new WalletBalanceResponse(userId, safeBalance);
    }

    @Transactional(readOnly = true)
    public BaseListResponse<AdminWalletTopupResponse> listTopups(
            String keyword, WalletTopupStatus status, Long userId, int page, int size) {
        Map<Long, User> userById = userRepository.findAll().stream()
                .collect(Collectors.toMap(User::getId, Function.identity(), (a, b) -> a));

        String kw = normalizeKeyword(keyword);
        List<WalletTopup> allTopups = walletTopupRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));

        List<AdminWalletTopupResponse> filtered = allTopups.stream()
                .filter(t -> t.getDeletedDate() == null)
                .filter(t -> status == null || t.getStatus() == status)
                .filter(t -> userId == null || userId.equals(t.getUserId()))
                .map(t -> {
                    User u = userById.get(t.getUserId());
                    return AdminWalletTopupResponse.of(
                            t,
                            u != null ? u.getName() : ("User #" + t.getUserId()),
                            u != null ? u.getEmail() : ""
                    );
                })
                .filter(item -> kw.isEmpty()
                        || containsIgnoreCase(item.code(), kw)
                        || String.valueOf(item.orderCode()).contains(kw)
                        || containsIgnoreCase(item.payosReference(), kw)
                        || containsIgnoreCase(item.userName(), kw)
                        || containsIgnoreCase(item.userEmail(), kw))
                .toList();

        return paginate(filtered, page, size);
    }

    public WalletTopupResponse syncTopup(Long topupId) {
        WalletTopup topup = walletTopupRepository.findById(topupId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy lệnh nạp với id: " + topupId));
        return walletService.syncTopupStatus(topup.getUserId(), topupId);
    }

    @Transactional(readOnly = true)
    public BaseListResponse<AdminWalletTransactionResponse> listTransactions(
            String keyword, WalletTransactionType type, Long userId, int page, int size) {
        Map<Long, User> userById = userRepository.findAll().stream()
                .collect(Collectors.toMap(User::getId, Function.identity(), (a, b) -> a));

        String kw = normalizeKeyword(keyword);
        List<WalletTransaction> allTx = walletTransactionRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));

        List<AdminWalletTransactionResponse> filtered = allTx.stream()
                .filter(tx -> type == null || tx.getType() == type)
                .filter(tx -> userId == null || userId.equals(tx.getUserId()))
                .map(tx -> {
                    User u = userById.get(tx.getUserId());
                    return AdminWalletTransactionResponse.of(
                            tx,
                            u != null ? u.getName() : ("User #" + tx.getUserId()),
                            u != null ? u.getEmail() : ""
                    );
                })
                .filter(item -> kw.isEmpty()
                        || containsIgnoreCase(item.refCode(), kw)
                        || containsIgnoreCase(item.description(), kw)
                        || containsIgnoreCase(item.userName(), kw)
                        || containsIgnoreCase(item.userEmail(), kw)
                        || String.valueOf(item.userId()).contains(kw))
                .toList();

        return paginate(filtered, page, size);
    }

    private <T> BaseListResponse<T> paginate(List<T> items, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        int totalElements = items.size();
        int totalPages = (int) Math.ceil((double) totalElements / safeSize);
        int fromIndex = Math.min(safePage * safeSize, totalElements);
        int toIndex = Math.min(fromIndex + safeSize, totalElements);
        return new BaseListResponse<>(items.subList(fromIndex, toIndex), safePage, safeSize, totalElements, totalPages);
    }

    private String normalizeKeyword(String keyword) {
        return keyword == null ? "" : keyword.trim().toLowerCase(Locale.ROOT);
    }

    private boolean containsIgnoreCase(String value, String kw) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(kw);
    }
}
