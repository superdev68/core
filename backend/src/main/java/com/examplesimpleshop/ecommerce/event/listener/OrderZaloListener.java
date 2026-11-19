package com.examplesimpleshop.ecommerce.event.listener;

import com.examplesimpleshop.ecommerce.event.OrderCreatedEvent;
import com.examplesimpleshop.ecommerce.ext.ZaloBotClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.math.RoundingMode;
import java.text.NumberFormat;
import java.util.Arrays;
import java.util.Locale;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
@Slf4j
public class OrderZaloListener {

    private final ZaloBotClient zaloBotClient;
    private static final NumberFormat VND = NumberFormat.getInstance(new Locale("vi", "VN"));

    @Async("zaloExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onOrderCreated(OrderCreatedEvent e) {
        String items = e.items().stream()
                .map(i -> "• %s x%d - %sđ".formatted(
                        i.productName(), i.quantity(),
                        VND.format(i.price().setScale(0, RoundingMode.HALF_UP))))
                .collect(Collectors.joining("\n"));

        String address = e.address() == null ? "" : Arrays.stream(e.address().split(","))
                .map(String::trim)
                .filter(p -> !p.isEmpty() && !p.equalsIgnoreCase("null"))
                .collect(Collectors.joining(", "));

        String customerName = e.customerName() == null || e.customerName().isBlank() ? "-" : e.customerName();
        String phone = e.phone() == null || e.phone().isBlank() ? "-" : e.phone();
        if (address.isEmpty()) address = "-";

        String text = """
                🛒 ĐƠN HÀNG MỚI
                Mã đơn: %d
                Khách: %s - %s
                Địa chỉ: %s
                %s
                Tổng: %sđ
                Trạng thái: Chờ thanh toán
                """.formatted(e.orderCode(), customerName, phone,
                address, items,
                VND.format(e.totalAmount().setScale(0, RoundingMode.HALF_UP)));
        try {
            zaloBotClient.sendToGroup(text);
        } catch (Exception ex) {
            log.error("Gửi Zalo thất bại cho đơn {}", e.orderCode(), ex);
        }
    }
}