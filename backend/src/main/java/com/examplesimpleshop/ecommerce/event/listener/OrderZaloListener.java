package com.examplesimpleshop.ecommerce.event.listener;

import com.examplesimpleshop.ecommerce.event.ContactCreatedEvent;
import com.examplesimpleshop.ecommerce.event.OrderCreatedEvent;
import com.examplesimpleshop.ecommerce.event.OrderPaidEvent;
import com.examplesimpleshop.ecommerce.event.TemplateOrderCreatedEvent;
import com.examplesimpleshop.ecommerce.ext.ZaloBotClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
@Slf4j
public class OrderZaloListener {

    private final ZaloBotClient zaloBotClient;
    private static final NumberFormat VND = NumberFormat.getInstance(new Locale("vi", "VN"));
    private static final DateTimeFormatter TIME_FMT =
            DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy");
    private static final int MAX_MESSAGE_LEN = 500;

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

    @Async("zaloExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onOrderPaid(OrderPaidEvent e) {
        String text = """
            ✅ ĐÃ THANH TOÁN
            Mã đơn: %d
            Khách: %s - %s
            Địa chỉ: %s
            %s
            Tổng: %sđ
            Trạng thái: Đã thanh toán
            """.formatted(
                e.orderCode(),
                orDash(e.customerName()),
                orDash(e.phone()),
                cleanAddress(e.address()),
                formatItems(e.items()),
                VND.format(e.totalAmount().setScale(0, RoundingMode.HALF_UP)));
        try {
            zaloBotClient.sendToGroup(text);
        } catch (Exception ex) {
            log.error("Gửi Zalo thất bại cho đơn đã thanh toán {}", e.orderCode(), ex);
        }
    }

    private String formatItems(List<OrderCreatedEvent.Line> items) {
        return items.stream()
                .map(i -> "• %s x%d - %sđ".formatted(
                        i.productName(), i.quantity(),
                        VND.format(i.price().setScale(0, RoundingMode.HALF_UP))))
                .collect(Collectors.joining("\n"));
    }

    private String cleanAddress(String raw) {
        if (raw == null) return "-";
        String a = Arrays.stream(raw.split(","))
                .map(String::trim)
                .filter(p -> !p.isEmpty() && !p.equalsIgnoreCase("null"))
                .collect(Collectors.joining(", "));
        return a.isEmpty() ? "-" : a;
    }

    @Async("zaloExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onContactCreated(ContactCreatedEvent e) {
        String services = (e.services() == null || e.services().isEmpty())
                ? "-"
                : String.join(", ", e.services());
        String text = """
            📩 LIÊN HỆ MỚI
            Họ tên: %s
            Doanh nghiệp/brand: %s
            SĐT: %s
            Email: %s
            Dịch vụ cần tư vấn: %s
            Nội dung: %s
            Thời gian: %s
            """.formatted(
                orDash(e.name()),
                orDash(e.companyName()),
                orDash(e.phone()),
                orDash(e.email()),
                services,
                truncate(orDash(e.message())),
                e.createdAt() == null ? "-" : e.createdAt().format(TIME_FMT));
        try {
            zaloBotClient.sendToGroup(text);
        } catch (Exception ex) {
            log.error("Gửi Zalo thất bại cho contact {}", e.contactId(), ex);
        }
    }

    @Async("zaloExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onTemplateOrderCreated(TemplateOrderCreatedEvent e) {
        String priceText = formatTemplatePrice(e.price(), e.currency());
        String text = """
            🎨 ĐẶT HÀNG TEMPLATE MỚI
            Mã yêu cầu: #%d
            Template: %s
            Giá: %s
            Khách hàng: %s
            SĐT: %s
            Email: %s
            Ghi chú: %s
            Thời gian: %s
            """.formatted(
                e.orderId(),
                orDash(e.templateTitle()),
                priceText,
                orDash(e.customerName()),
                orDash(e.phone()),
                orDash(e.email()),
                truncate(orDash(e.note())),
                e.createdAt() == null ? "-" : e.createdAt().format(TIME_FMT));
        try {
            zaloBotClient.sendToGroup(text);
        } catch (Exception ex) {
            log.error("Gửi Zalo thất bại cho đơn template {}", e.orderId(), ex);
        }
    }

    private String formatTemplatePrice(BigDecimal price, String currency) {
        if (price == null || price.compareTo(BigDecimal.ZERO) <= 0) {
            return "Miễn phí";
        }
        String cur = currency == null ? "USD" : currency.trim().toUpperCase(Locale.ROOT);
        if ("VND".equals(cur)) {
            return VND.format(price.setScale(0, RoundingMode.HALF_UP)) + "đ";
        }
        NumberFormat usFmt = NumberFormat.getInstance(Locale.US);
        String formatted = price.stripTrailingZeros().scale() <= 0
                ? usFmt.format(price.setScale(0, RoundingMode.HALF_UP))
                : usFmt.format(price);
        if ("EUR".equals(cur)) {
            return "€" + formatted;
        }
        return "$" + formatted;
    }

    private String orDash(String s) {
        return s == null || s.isBlank() ? "-" : s.trim();
    }

    private String truncate(String s) {
        return s.length() <= OrderZaloListener.MAX_MESSAGE_LEN ? s : s.substring(0, OrderZaloListener.MAX_MESSAGE_LEN) + "…";
    }
}