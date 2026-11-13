package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.entity.Order;
import com.examplesimpleshop.ecommerce.entity.OrderStatus;
import com.examplesimpleshop.ecommerce.repository.OrderRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.payos.PayOS;
import vn.payos.model.webhooks.*;

import java.util.List;

@RestController
@RequestMapping("/api/payments")
@Slf4j
public class PaymentController {
    private final PayOS payOS;
    private final OrderRepository orderRepository;

    public PaymentController(PayOS payOS, OrderRepository orderRepository) {
        super();
        this.payOS = payOS;
        this.orderRepository = orderRepository;
    }

    @PostMapping(path = "/payos_transfer_handler")
    public void payosTransferHandler(@RequestBody Object body)
            throws IllegalArgumentException {
        try {
            WebhookData data = payOS.webhooks().verify(body);
            log.info("Payos webhook data: {}", data);
            List<Order> orders = orderRepository.findByOrderCodeAndPaymentLinkIdAndStatus(
                    data.getOrderCode(), data.getPaymentLinkId(), OrderStatus.PENDING
            );
            if (!orders.isEmpty()) {
                Order order = orders.get(0);
                if (order != null) {
                    order.setStatus(OrderStatus.CONFIRMED);
                    orderRepository.save(order);
                }
            }
        } catch (Exception e) {
            log.error("Failed to payos transfer handler", e);
            throw new IllegalArgumentException(e.getMessage());
        }
    }
}
