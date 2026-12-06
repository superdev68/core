package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.entity.Order;
import com.examplesimpleshop.ecommerce.entity.OrderStatus;
import com.examplesimpleshop.ecommerce.entity.PayosWebhookEventType;
import com.examplesimpleshop.ecommerce.entity.PayosWebhookLog;
import com.examplesimpleshop.ecommerce.event.OrderCreatedEvent;
import com.examplesimpleshop.ecommerce.event.OrderPaidEvent;
import com.examplesimpleshop.ecommerce.repository.OrderRepository;
import com.examplesimpleshop.ecommerce.repository.PayosWebhookLogRepository;
import com.examplesimpleshop.ecommerce.service.WalletService;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.payos.PayOS;
import vn.payos.model.webhooks.WebhookData;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/payments")
@Slf4j
public class PaymentController {

    private final PayOS payOS;
    private final OrderRepository orderRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final WalletService walletService;
    private final PayosWebhookLogRepository webhookLogRepository;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate transactionTemplate;

    public PaymentController(PayOS payOS,
                             OrderRepository orderRepository,
                             ApplicationEventPublisher eventPublisher,
                             WalletService walletService,
                             PayosWebhookLogRepository webhookLogRepository,
                             ObjectMapper objectMapper,
                             TransactionTemplate transactionTemplate) {
        this.payOS = payOS;
        this.orderRepository = orderRepository;
        this.eventPublisher = eventPublisher;
        this.walletService = walletService;
        this.webhookLogRepository = webhookLogRepository;
        this.objectMapper = objectMapper;
        this.transactionTemplate = transactionTemplate;
    }

    @PostMapping(path = "/payos_transfer_handler")
    public ResponseEntity<Map<String, Object>> payosTransferHandler(@RequestBody String rawBody) {
        PayosWebhookLog webhookLog = new PayosWebhookLog();
        webhookLog.setEventType(PayosWebhookEventType.payment);
        webhookLog.setSignatureValid(false);
        webhookLog.setProcessed(false);
        webhookLog.setRawBody(rawBody != null ? rawBody : "");
        webhookLog = webhookLogRepository.save(webhookLog);

        WebhookData data;
        try {
            Object parsedBody = objectMapper.readValue(rawBody, Object.class);
            data = payOS.webhooks().verify(parsedBody);
        } catch (Exception e) {
            log.error("PayOS webhook signature verification failed", e);
            webhookLog.setErrorMessage(truncateError(e.getMessage()));
            webhookLogRepository.save(webhookLog);
            throw new IllegalArgumentException(e.getMessage());
        }

        webhookLog.setSignatureValid(true);
        webhookLog.setOrderCode(data.getOrderCode());
        webhookLogRepository.save(webhookLog);

        log.info("PayOS webhook verified: orderCode={}, amount={}, ref={}",
                data.getOrderCode(), data.getAmount(), data.getReference());

        try {
            boolean handledAsTopup = walletService.processTopupWebhook(data);
            if (!handledAsTopup) {
                processOrderWebhook(data);
            }
            webhookLog.setProcessed(true);
            webhookLogRepository.save(webhookLog);
            return ResponseEntity.ok(Map.of("success", true));
        } catch (Exception e) {
            log.error("Failed to process PayOS webhook for orderCode={}", data.getOrderCode(), e);
            webhookLog.setErrorMessage(truncateError(e.getMessage()));
            webhookLogRepository.save(webhookLog);
            throw new IllegalStateException(e.getMessage(), e);
        }
    }

    private void processOrderWebhook(WebhookData data) {
        transactionTemplate.executeWithoutResult(status -> {
            List<Order> orders = orderRepository.findByOrderCodeAndPaymentLinkIdAndStatusAndDeletedDateIsNull(
                    data.getOrderCode(), data.getPaymentLinkId(), OrderStatus.PENDING
            );
            if (!orders.isEmpty()) {
                Order order = orders.get(0);
                if (order != null) {
                    order.setStatus(OrderStatus.CONFIRMED);
                    Order saved = orderRepository.save(order);
                    eventPublisher.publishEvent(new OrderPaidEvent(
                            saved.getOrderCode(),
                            saved.getCustomerName(),
                            saved.getPhone(),
                            String.join(", ", saved.getAddress(), saved.getCity(), saved.getState()),
                            saved.getTotalAmount(),
                            saved.getItems().stream()
                                    .map(i -> new OrderCreatedEvent.Line(
                                            i.getProduct().getName(), i.getQuantity(), i.getPrice()))
                                    .toList()));
                }
            }
        });
    }

    private String truncateError(String message) {
        if (message == null) {
            return null;
        }
        return message.length() > 500 ? message.substring(0, 500) : message;
    }
}
