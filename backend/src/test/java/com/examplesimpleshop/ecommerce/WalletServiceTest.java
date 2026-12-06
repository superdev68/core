package com.examplesimpleshop.ecommerce;

import com.examplesimpleshop.ecommerce.dto.wallet.CreateWalletTopupRequest;
import com.examplesimpleshop.ecommerce.dto.wallet.CreateWalletTopupResponse;
import com.examplesimpleshop.ecommerce.entity.User;
import com.examplesimpleshop.ecommerce.entity.WalletTopup;
import com.examplesimpleshop.ecommerce.entity.WalletTopupStatus;
import com.examplesimpleshop.ecommerce.entity.WalletTransaction;
import com.examplesimpleshop.ecommerce.entity.WalletTransactionType;
import com.examplesimpleshop.ecommerce.repository.UserRepository;
import com.examplesimpleshop.ecommerce.repository.WalletRepository;
import com.examplesimpleshop.ecommerce.repository.WalletTopupRepository;
import com.examplesimpleshop.ecommerce.repository.WalletTransactionRepository;
import com.examplesimpleshop.ecommerce.service.WalletService;
import com.examplesimpleshop.ecommerce.service.ext.PaymentService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.TransactionTemplate;
import vn.payos.model.v2.paymentRequests.CreatePaymentLinkResponse;
import vn.payos.model.webhooks.WebhookData;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WalletServiceTest {

    @Mock
    private WalletRepository walletRepository;
    @Mock
    private WalletTopupRepository walletTopupRepository;
    @Mock
    private WalletTransactionRepository walletTransactionRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private PaymentService paymentService;
    @Mock
    private TransactionTemplate transactionTemplate;
    @Mock
    private ApplicationEventPublisher eventPublisher;

    private WalletService walletService;

    @BeforeEach
    void setUp() {
        lenient().doAnswer(inv -> {
            java.util.function.Consumer<TransactionStatus> action = inv.getArgument(0);
            action.accept(null);
            return null;
        }).when(transactionTemplate).executeWithoutResult(any());

        walletService = new WalletService(
                walletRepository,
                walletTopupRepository,
                walletTransactionRepository,
                userRepository,
                paymentService,
                new ObjectMapper(),
                transactionTemplate,
                eventPublisher
        );
        ReflectionTestUtils.setField(walletService, "topupExpireMinutes", 15L);
    }

    @Test
    void createTopup_rejectsAmountBelowMinimum() {
        User user = new User();
        user.setId(1L);
        when(userRepository.findByIdAndDeletedDateIsNull(1L)).thenReturn(Optional.of(user));

        CreateWalletTopupRequest req = new CreateWalletTopupRequest();
        req.setAmount(1_000L);

        assertThatThrownBy(() -> walletService.createTopup(1L, req))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("2.000");

        verifyNoInteractions(paymentService);
    }

    @Test
    void createTopup_marksCancelledWhenPayosFails() {
        User user = new User();
        user.setId(1L);
        when(userRepository.findByIdAndDeletedDateIsNull(1L)).thenReturn(Optional.of(user));
        when(walletTopupRepository.save(any(WalletTopup.class))).thenAnswer(inv -> {
            WalletTopup t = inv.getArgument(0);
            if (t.getId() == null) t.setId(10L);
            return t;
        });
        when(paymentService.createTopupPaymentLink(anyLong(), eq(100_000L), anyString(), anyLong()))
                .thenReturn(null);

        CreateWalletTopupRequest req = new CreateWalletTopupRequest();
        req.setAmount(100_000L);

        assertThatThrownBy(() -> walletService.createTopup(1L, req))
                .isInstanceOf(IllegalStateException.class);

        ArgumentCaptor<WalletTopup> captor = ArgumentCaptor.forClass(WalletTopup.class);
        verify(walletTopupRepository, times(2)).save(captor.capture());
        assertThat(captor.getValue().getStatus()).isEqualTo(WalletTopupStatus.cancelled);
    }

    @Test
    void createTopup_successReturnsCodeCheckoutUrlAndExpiredDate() {
        User user = new User();
        user.setId(1L);
        when(userRepository.findByIdAndDeletedDateIsNull(1L)).thenReturn(Optional.of(user));
        when(walletTopupRepository.save(any(WalletTopup.class))).thenAnswer(inv -> {
            WalletTopup t = inv.getArgument(0);
            if (t.getId() == null) t.setId(11L);
            return t;
        });

        CreatePaymentLinkResponse payosResp = new CreatePaymentLinkResponse();
        payosResp.setPaymentLinkId("plink_123");
        payosResp.setCheckoutUrl("https://pay.payos.vn/web/plink_123");
        payosResp.setQrCode("000201010212");
        when(paymentService.createTopupPaymentLink(anyLong(), eq(100_000L), anyString(), anyLong()))
                .thenReturn(payosResp);

        CreateWalletTopupRequest req = new CreateWalletTopupRequest();
        req.setAmount(100_000L);

        CreateWalletTopupResponse resp = walletService.createTopup(1L, req);

        assertThat(resp.code()).startsWith("NAP");
        assertThat(resp.checkoutUrl()).isEqualTo("https://pay.payos.vn/web/plink_123");
        assertThat(resp.expiredDate()).isNotNull();
        assertThat(resp.status()).isEqualTo(WalletTopupStatus.pending);
    }

    @Test
    void processTopupWebhook_creditsWalletOnceAndIsIdempotent() {
        WalletTopup topup = new WalletTopup();
        topup.setId(20L);
        topup.setUserId(1L);
        topup.setCode("NAPJK2F9S");
        topup.setOrderCode(1733456789001L);

        WebhookData webhookData = new WebhookData();
        webhookData.setOrderCode(1733456789001L);
        webhookData.setAmount(100_000L);
        webhookData.setReference("FT26340001");

        when(walletTopupRepository.findByOrderCode(1733456789001L)).thenReturn(Optional.of(topup));
        when(walletTopupRepository.markPaidByOrderCode(1733456789001L, 100_000L, "FT26340001"))
                .thenReturn(1)
                .thenReturn(0);
        when(walletRepository.findBalanceByUserId(1L)).thenReturn(150_000L);

        // Lần 1: cộng tiền và ghi sổ cái
        boolean firstHandled = walletService.processTopupWebhook(webhookData);
        assertThat(firstHandled).isTrue();
        verify(walletRepository, times(1)).addBalance(1L, 100_000L);

        ArgumentCaptor<WalletTransaction> txCaptor = ArgumentCaptor.forClass(WalletTransaction.class);
        verify(walletTransactionRepository, times(1)).save(txCaptor.capture());
        WalletTransaction savedTx = txCaptor.getValue();
        assertThat(savedTx.getType()).isEqualTo(WalletTransactionType.topup);
        assertThat(savedTx.getAmount()).isEqualTo(100_000L);
        assertThat(savedTx.getBalanceAfter()).isEqualTo(150_000L);
        assertThat(savedTx.getRefType()).isEqualTo("topup");
        assertThat(savedTx.getRefId()).isEqualTo(20L);
        assertThat(savedTx.getRefCode()).isEqualTo("NAPJK2F9S");

        // Lần 2 (trùng webhook): không cộng thêm tiền, không ghi thêm giao dịch
        boolean secondHandled = walletService.processTopupWebhook(webhookData);
        assertThat(secondHandled).isTrue();
        verify(walletRepository, times(1)).addBalance(1L, 100_000L);
        verify(walletTransactionRepository, times(1)).save(any());
    }
}
