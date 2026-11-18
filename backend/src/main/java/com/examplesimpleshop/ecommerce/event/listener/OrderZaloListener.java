package com.examplesimpleshop.ecommerce.event.listener;

import com.examplesimpleshop.ecommerce.event.OrderCreatedEvent;
import com.examplesimpleshop.ecommerce.ext.ZaloBotClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.text.NumberFormat;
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
                .map(i -> "• %s x%d - %sđ".formatted(i.productName(), i.quantity(), VND.format(i.price())))
                .collect(Collectors.joining("\n"));

        String text = """
                🛒 ĐƠN HÀNG MỚI
                Mã đơn: %d
                Khách: %s - %s
                Địa chỉ: %s
                %s
                Tổng: %sđ
                Trạng thái: Chờ thanh toán
                """.formatted(e.orderCode(), e.customerName(), e.phone(),
                e.address(), items, VND.format(e.totalAmount()));
        try {
            zaloBotClient.sendToGroup(text);
        } catch (Exception ex) {
            log.error("Gửi Zalo thất bại cho đơn {}", e.orderCode(), ex);
        }
    }
}