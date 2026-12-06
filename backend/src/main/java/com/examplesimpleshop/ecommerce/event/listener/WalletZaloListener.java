package com.examplesimpleshop.ecommerce.event.listener;

import com.examplesimpleshop.ecommerce.event.WalletAdjustedEvent;
import com.examplesimpleshop.ecommerce.event.WalletTopupCancelledEvent;
import com.examplesimpleshop.ecommerce.event.WalletTopupCreatedEvent;
import com.examplesimpleshop.ecommerce.event.WalletTopupPaidEvent;
import com.examplesimpleshop.ecommerce.ext.ZaloBotClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.text.NumberFormat;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

@Component
@RequiredArgsConstructor
@Slf4j
public class WalletZaloListener {

    private final ZaloBotClient zaloBotClient;
    private static final DateTimeFormatter TIME_FMT =
            DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy");

    @Async("zaloExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onTopupCreated(WalletTopupCreatedEvent e) {
        String text = """
                💳 TẠO LỆNH NẠP VÍ
                Mã lệnh: %s
                OrderCode: %d
                Khách: %s (%s)
                Số tiền: %sđ
                Hạn thanh toán: %s
                Trạng thái: Chờ thanh toán
                """.formatted(
                orDash(e.code()),
                e.orderCode(),
                orDash(e.userName()),
                orDash(e.userEmail()),
                formatVnd(e.amountVnd()),
                formatTime(e.expiredDate())
        );
        sendSafe(text, "tạo lệnh nạp " + e.code());
    }

    @Async("zaloExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onTopupPaid(WalletTopupPaidEvent e) {
        String text = """
                ✅ NẠP TIỀN VÍ THÀNH CÔNG
                Mã lệnh: %s
                OrderCode: %d
                Khách: %s (%s)
                Số tiền: +%sđ
                Số dư sau nạp: %sđ
                Mã tham chiếu: %s
                Thời gian: %s
                """.formatted(
                orDash(e.code()),
                e.orderCode(),
                orDash(e.userName()),
                orDash(e.userEmail()),
                formatVnd(e.receivedAmountVnd()),
                formatVnd(e.balanceAfter()),
                orDash(e.payosReference()),
                formatTime(e.paidAt())
        );
        sendSafe(text, "nạp tiền thành công " + e.code());
    }

    @Async("zaloExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onTopupCancelled(WalletTopupCancelledEvent e) {
        String text = """
                ❌ HỦY LỆNH NẠP VÍ
                Mã lệnh: %s
                OrderCode: %d
                Khách: %s (%s)
                Số tiền: %sđ
                Trạng thái: Đã hủy
                Thời gian: %s
                """.formatted(
                orDash(e.code()),
                e.orderCode(),
                orDash(e.userName()),
                orDash(e.userEmail()),
                formatVnd(e.amountVnd()),
                formatTime(e.cancelledAt())
        );
        sendSafe(text, "hủy lệnh nạp " + e.code());
    }

    @Async("zaloExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onWalletAdjusted(WalletAdjustedEvent e) {
        long delta = e.deltaAmount() != null ? e.deltaAmount() : 0L;
        String sign = delta >= 0 ? "+" : "-";
        String text = """
                🛠️ ĐIỀU CHỈNH SỐ DƯ VÍ (ADMIN)
                Khách: %s (%s)
                Biến động: %s%sđ
                Số dư sau điều chỉnh: %sđ
                Lý do: %s
                Thời gian: %s
                """.formatted(
                orDash(e.userName()),
                orDash(e.userEmail()),
                sign,
                formatVnd(Math.abs(delta)),
                formatVnd(e.balanceAfter()),
                orDash(e.description()),
                formatTime(e.adjustedAt())
        );
        sendSafe(text, "điều chỉnh ví userId=" + e.userId());
    }

    private void sendSafe(String text, String context) {
        try {
            zaloBotClient.sendToGroup(text);
        } catch (Exception ex) {
            log.error("Gửi Zalo thất bại cho {}", context, ex);
        }
    }

    private String formatVnd(Long amount) {
        NumberFormat fmt = NumberFormat.getInstance(new Locale("vi", "VN"));
        return fmt.format(amount != null ? amount : 0L);
    }

    private String formatTime(LocalDateTime time) {
        return time == null ? "-" : time.format(TIME_FMT);
    }

    private String orDash(String s) {
        return s == null || s.isBlank() ? "-" : s.trim();
    }
}
