package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.response.BaseListResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.CreateWalletTopupRequest;
import com.examplesimpleshop.ecommerce.dto.wallet.CreateWalletTopupResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.WalletBalanceResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.WalletTopupInvoiceInfo;
import com.examplesimpleshop.ecommerce.dto.wallet.WalletTopupResponse;
import com.examplesimpleshop.ecommerce.dto.wallet.WalletTransactionResponse;
import com.examplesimpleshop.ecommerce.entity.User;
import com.examplesimpleshop.ecommerce.entity.WalletInvoiceStatus;
import com.examplesimpleshop.ecommerce.entity.WalletTopup;
import com.examplesimpleshop.ecommerce.entity.WalletTopupStatus;
import com.examplesimpleshop.ecommerce.entity.WalletTransaction;
import com.examplesimpleshop.ecommerce.entity.WalletTransactionType;
import com.examplesimpleshop.ecommerce.event.WalletTopupCancelledEvent;
import com.examplesimpleshop.ecommerce.event.WalletTopupCreatedEvent;
import com.examplesimpleshop.ecommerce.event.WalletTopupPaidEvent;
import com.examplesimpleshop.ecommerce.repository.UserRepository;
import com.examplesimpleshop.ecommerce.repository.WalletRepository;
import com.examplesimpleshop.ecommerce.repository.WalletTopupRepository;
import com.examplesimpleshop.ecommerce.repository.WalletTransactionRepository;
import com.examplesimpleshop.ecommerce.service.ext.PaymentService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import vn.payos.model.v2.paymentRequests.CreatePaymentLinkResponse;
import vn.payos.model.v2.paymentRequests.PaymentLink;
import vn.payos.model.v2.paymentRequests.PaymentLinkStatus;
import vn.payos.model.webhooks.WebhookData;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Optional;

@Service
@Slf4j
public class WalletService {

    public static final long MIN_TOPUP_AMOUNT_VND = 2_000L;
    public static final long MAX_TOPUP_AMOUNT_VND = 100_000_000L;
    private static final String CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int CODE_RANDOM_LENGTH = 6;
    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final SecureRandom secureRandom = new SecureRandom();

    private final WalletRepository walletRepository;
    private final WalletTopupRepository walletTopupRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final UserRepository userRepository;
    private final PaymentService paymentService;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate transactionTemplate;
    private final ApplicationEventPublisher eventPublisher;

    @Value("${wallet.topup.expire-minutes:15}")
    private long topupExpireMinutes;

    public WalletService(WalletRepository walletRepository,
                         WalletTopupRepository walletTopupRepository,
                         WalletTransactionRepository walletTransactionRepository,
                         UserRepository userRepository,
                         PaymentService paymentService,
                         ObjectMapper objectMapper,
                         TransactionTemplate transactionTemplate,
                         ApplicationEventPublisher eventPublisher) {
        this.walletRepository = walletRepository;
        this.walletTopupRepository = walletTopupRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.userRepository = userRepository;
        this.paymentService = paymentService;
        this.objectMapper = objectMapper;
        this.transactionTemplate = transactionTemplate;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public void ensureWalletForUser(Long userId) {
        walletRepository.ensureWalletExists(userId);
    }

    @Transactional
    public WalletBalanceResponse getBalance(Long userId) {
        requireActiveUser(userId);
        walletRepository.ensureWalletExists(userId);
        Long balance = walletRepository.findBalanceByUserId(userId);
        return new WalletBalanceResponse(userId, balance != null ? balance : 0L);
    }

    public CreateWalletTopupResponse createTopup(Long userId, CreateWalletTopupRequest request) {
        requireActiveUser(userId);
        Long amount = request.getAmount();
        if (amount == null || amount < MIN_TOPUP_AMOUNT_VND) {
            throw new IllegalArgumentException("Số tiền nạp tối thiểu là 2.000đ.");
        }
        if (amount > MAX_TOPUP_AMOUNT_VND) {
            throw new IllegalArgumentException("Số tiền nạp tối đa mỗi lệnh là 100.000.000đ.");
        }

        // Đảm bảo user đã có ví trước khi tạo lệnh nạp (chạy trong transaction riêng để không giữ connection lúc gọi PayOS)
        transactionTemplate.executeWithoutResult(status -> walletRepository.ensureWalletExists(userId));

        String code = generateUniqueTopupCode();
        Long orderCode = generateUniqueOrderCode();
        LocalDateTime expiredDate = LocalDateTime.now(VIETNAM_ZONE).plusMinutes(topupExpireMinutes);
        long expiredAtEpochSeconds = expiredDate.atZone(VIETNAM_ZONE).toEpochSecond();

        WalletTopup topup = new WalletTopup();
        topup.setUserId(userId);
        topup.setCode(code);
        topup.setOrderCode(orderCode);
        topup.setAmountVnd(amount);
        topup.setStatus(WalletTopupStatus.pending);
        topup.setExpiredDate(expiredDate);

        String invoiceJson = serializeInvoiceInfoIfPresent(request.getInvoiceInfo());
        if (invoiceJson != null) {
            topup.setInvoiceInfo(invoiceJson);
            topup.setInvoiceStatus(WalletInvoiceStatus.pending);
        } else {
            topup.setInvoiceInfo(null);
            topup.setInvoiceStatus(WalletInvoiceStatus.none);
        }

        WalletTopup saved = walletTopupRepository.save(topup);

        // Gọi PayOS tạo payment link; nếu thất bại giữa chừng -> đánh dấu cancelled, không để pending treo
        String description = "Nap vi " + code;
        CreatePaymentLinkResponse paymentLink = paymentService.createTopupPaymentLink(
                orderCode, amount, description, expiredAtEpochSeconds
        );

        if (paymentLink == null || paymentLink.getCheckoutUrl() == null) {
            saved.setStatus(WalletTopupStatus.cancelled);
            walletTopupRepository.save(saved);
            throw new IllegalStateException("Không thể tạo link thanh toán PayOS. Vui lòng thử lại sau.");
        }

        saved.setPaymentLinkId(paymentLink.getPaymentLinkId());
        saved.setCheckoutUrl(paymentLink.getCheckoutUrl());
        if (paymentLink.getExpiredAt() != null && paymentLink.getExpiredAt() > 0) {
            saved.setExpiredDate(LocalDateTime.ofInstant(
                    Instant.ofEpochSecond(paymentLink.getExpiredAt()), VIETNAM_ZONE));
        }
        saved = walletTopupRepository.save(saved);

        User user = userRepository.findByIdAndDeletedDateIsNull(userId).orElse(null);
        eventPublisher.publishEvent(new WalletTopupCreatedEvent(
                saved.getCode(),
                saved.getOrderCode(),
                userId,
                user != null ? user.getName() : null,
                user != null ? user.getEmail() : null,
                saved.getAmountVnd(),
                saved.getExpiredDate(),
                LocalDateTime.now(VIETNAM_ZONE)
        ));

        return CreateWalletTopupResponse.of(saved, paymentLink);
    }

    @Transactional
    public WalletTopupResponse cancelTopup(Long userId, Long topupId) {
        requireActiveUser(userId);
        WalletTopup topup = walletTopupRepository.findByIdAndUserIdAndDeletedDateIsNull(topupId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy lệnh nạp tiền."));
        int updated = walletTopupRepository.markCancelledIfPending(topup.getId());
        if (updated == 0) {
            throw new IllegalStateException("Chỉ có thể hủy lệnh nạp đang ở trạng thái chờ thanh toán.");
        }
        topup.setStatus(WalletTopupStatus.cancelled);

        User user = userRepository.findByIdAndDeletedDateIsNull(userId).orElse(null);
        eventPublisher.publishEvent(new WalletTopupCancelledEvent(
                topup.getCode(),
                topup.getOrderCode(),
                userId,
                user != null ? user.getName() : null,
                user != null ? user.getEmail() : null,
                topup.getAmountVnd(),
                LocalDateTime.now(VIETNAM_ZONE)
        ));

        return WalletTopupResponse.from(topup);
    }

    /**
     * Chủ động đối soát trạng thái lệnh nạp trực tiếp với PayOS.
     * Hữu ích khi test trên localhost (PayOS webhook không gọi được về localhost)
     * và làm lớp dự phòng nếu webhook trên production bị chậm/rớt.
     */
    public WalletTopupResponse syncTopupStatus(Long userId, Long topupId) {
        requireActiveUser(userId);
        WalletTopup topup = walletTopupRepository.findByIdAndUserIdAndDeletedDateIsNull(topupId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy lệnh nạp tiền."));

        if (topup.getStatus() == WalletTopupStatus.paid) {
            return WalletTopupResponse.from(topup);
        }

        PaymentLink paymentLink = paymentService.getPaymentLinkInfo(topup.getOrderCode());
        if (paymentLink == null || paymentLink.getStatus() == null) {
            return WalletTopupResponse.from(topup);
        }

        if (paymentLink.getStatus() == PaymentLinkStatus.PAID) {
            long paidAmount = paymentLink.getAmountPaid() != null && paymentLink.getAmountPaid() > 0
                    ? paymentLink.getAmountPaid()
                    : topup.getAmountVnd();
            String reference = null;
            if (paymentLink.getTransactions() != null && !paymentLink.getTransactions().isEmpty()) {
                reference = paymentLink.getTransactions().get(0).getReference();
            }
            final String finalRef = reference;
            transactionTemplate.executeWithoutResult(status ->
                    creditTopupIdempotent(topup, paidAmount, finalRef));
        } else if (paymentLink.getStatus() == PaymentLinkStatus.CANCELLED
                && topup.getStatus() == WalletTopupStatus.pending) {
            transactionTemplate.executeWithoutResult(status ->
                    walletTopupRepository.markCancelledIfPending(topup.getId()));
        } else if (paymentLink.getStatus() == PaymentLinkStatus.EXPIRED
                && topup.getStatus() == WalletTopupStatus.pending) {
            transactionTemplate.executeWithoutResult(status -> {
                topup.setStatus(WalletTopupStatus.expired);
                walletTopupRepository.save(topup);
            });
        }

        WalletTopup refreshed = walletTopupRepository.findByIdAndUserIdAndDeletedDateIsNull(topupId, userId)
                .orElse(topup);
        return WalletTopupResponse.from(refreshed);
    }

    @Transactional(readOnly = true)
    public BaseListResponse<WalletTopupResponse> getTopups(Long userId, int page, int size, WalletTopupStatus status) {
        requireActiveUser(userId);
        Pageable pageable = PageRequest.of(Math.max(page, 0), clampPageSize(size));
        Page<WalletTopup> result = (status != null)
                ? walletTopupRepository.findByUserIdAndStatusAndDeletedDateIsNullOrderByCreatedDateDesc(userId, status, pageable)
                : walletTopupRepository.findByUserIdAndDeletedDateIsNullOrderByCreatedDateDesc(userId, pageable);
        return BaseListResponse.of(result.map(WalletTopupResponse::from));
    }

    @Transactional(readOnly = true)
    public BaseListResponse<WalletTransactionResponse> getTransactions(Long userId, int page, int size, WalletTransactionType type) {
        requireActiveUser(userId);
        Pageable pageable = PageRequest.of(Math.max(page, 0), clampPageSize(size));
        Page<WalletTransaction> result = (type != null)
                ? walletTransactionRepository.findByUserIdAndTypeOrderByIdDesc(userId, type, pageable)
                : walletTransactionRepository.findByUserIdOrderByIdDesc(userId, pageable);
        return BaseListResponse.of(result.map(WalletTransactionResponse::from));
    }

    /**
     * Xử lý webhook nạp tiền từ PayOS theo cơ chế idempotent ([B] trong thiết kế SQL).
     *
     * @return true nếu orderCode thuộc wallet_topups (đã xử lý mới hoặc đã xử lý trước đó);
     *         false nếu không phải lệnh nạp ví (để controller kiểm tra tiếp bảng orders).
     */
    @Transactional
    public boolean processTopupWebhook(WebhookData data) {
        if (data == null || data.getOrderCode() == null) {
            return false;
        }
        Optional<WalletTopup> topupOpt = walletTopupRepository.findByOrderCode(data.getOrderCode());
        if (topupOpt.isEmpty()) {
            return false;
        }

        WalletTopup topup = topupOpt.get();
        long receivedAmount = data.getAmount() != null ? data.getAmount() : 0L;
        if (receivedAmount <= 0) {
            throw new IllegalArgumentException("Webhook topup amount must be positive for orderCode=" + data.getOrderCode());
        }

        creditTopupIdempotent(topup, receivedAmount, data.getReference());
        return true;
    }

    private void creditTopupIdempotent(WalletTopup topup, long receivedAmount, String reference) {
        int updated = walletTopupRepository.markPaidByOrderCode(
                topup.getOrderCode(),
                receivedAmount,
                reference
        );
        if (updated == 0) {
            // Đã được xử lý trước đó -> idempotent, không cộng trùng
            log.info("Wallet topup orderCode={} (code={}) already processed, skipping duplicate credit.",
                    topup.getOrderCode(), topup.getCode());
            return;
        }

        walletRepository.ensureWalletExists(topup.getUserId());
        walletRepository.addBalance(topup.getUserId(), receivedAmount);
        Long balanceAfter = walletRepository.findBalanceByUserId(topup.getUserId());

        WalletTransaction tx = new WalletTransaction();
        tx.setUserId(topup.getUserId());
        tx.setType(WalletTransactionType.topup);
        tx.setAmount(receivedAmount);
        tx.setBalanceAfter(balanceAfter != null ? balanceAfter : receivedAmount);
        tx.setRefType("topup");
        tx.setRefId(topup.getId());
        tx.setRefCode(topup.getCode());
        tx.setDescription("Nạp tiền " + topup.getCode());
        walletTransactionRepository.save(tx);

        log.info("Credited {} VND to wallet of userId={} for topup code={} (orderCode={}, balanceAfter={})",
                receivedAmount, topup.getUserId(), topup.getCode(), topup.getOrderCode(), balanceAfter);

        User user = userRepository.findByIdAndDeletedDateIsNull(topup.getUserId()).orElse(null);
        eventPublisher.publishEvent(new WalletTopupPaidEvent(
                topup.getCode(),
                topup.getOrderCode(),
                topup.getUserId(),
                user != null ? user.getName() : null,
                user != null ? user.getEmail() : null,
                receivedAmount,
                balanceAfter != null ? balanceAfter : receivedAmount,
                reference,
                LocalDateTime.now(VIETNAM_ZONE)
        ));
    }

    @Scheduled(fixedDelayString = "${wallet.topup.expire-job-ms:300000}")
    @Transactional
    public void expirePendingTopups() {
        int expiredCount = walletTopupRepository.markExpiredPendingTopups();
        if (expiredCount > 0) {
            log.info("Marked {} expired pending wallet topups.", expiredCount);
        }
    }

    private void requireActiveUser(Long userId) {
        if (userId == null) {
            throw new IllegalArgumentException("Thiếu thông tin userId.");
        }
        if (userRepository.findByIdAndDeletedDateIsNull(userId).isEmpty()) {
            throw new IllegalArgumentException("Không tìm thấy người dùng với id: " + userId);
        }
    }

    private int clampPageSize(int size) {
        if (size <= 0) {
            return 10;
        }
        return Math.min(size, 100);
    }

    private String generateUniqueTopupCode() {
        for (int attempt = 0; attempt < 20; attempt++) {
            StringBuilder sb = new StringBuilder("NAP");
            for (int i = 0; i < CODE_RANDOM_LENGTH; i++) {
                sb.append(CODE_ALPHABET.charAt(secureRandom.nextInt(CODE_ALPHABET.length())));
            }
            String candidate = sb.toString();
            if (!walletTopupRepository.existsByCode(candidate)) {
                return candidate;
            }
        }
        throw new IllegalStateException("Không thể sinh mã lệnh nạp duy nhất.");
    }

    private Long generateUniqueOrderCode() {
        for (int attempt = 0; attempt < 20; attempt++) {
            long candidate = System.currentTimeMillis() * 100L + secureRandom.nextInt(100);
            if (!walletTopupRepository.existsByOrderCode(candidate)) {
                return candidate;
            }
        }
        throw new IllegalStateException("Không thể sinh orderCode duy nhất.");
    }

    private String serializeInvoiceInfoIfPresent(WalletTopupInvoiceInfo info) {
        if (info == null) {
            return null;
        }
        boolean hasAnyField = isNotBlank(info.getBuyerName())
                || isNotBlank(info.getTaxCode())
                || isNotBlank(info.getAddress())
                || isNotBlank(info.getEmail());
        if (!hasAnyField) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(info);
        } catch (JsonProcessingException e) {
            throw new IllegalArgumentException("Thông tin hóa đơn VAT không hợp lệ.");
        }
    }

    private boolean isNotBlank(String value) {
        return value != null && !value.trim().isEmpty();
    }
}
