package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.order.ListOrdersRequest;
import com.examplesimpleshop.ecommerce.dto.order.OrderRequest;
import com.examplesimpleshop.ecommerce.entity.Order;
import com.examplesimpleshop.ecommerce.entity.OrderStatus;
import com.examplesimpleshop.ecommerce.service.OrderService;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/orders")
@Slf4j
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping
    public List<Order> getAll() {
        return orderService.getAll();
    }

    @GetMapping("/{id}")
    public Order getById(@PathVariable Long id) {
        return orderService.getById(id);
    }

    @GetMapping("/user/{userId}")
    public List<Order> getByUser(@PathVariable Long userId) {
        return orderService.getByUser(userId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Order create(@Valid @RequestBody OrderRequest request) {
        return orderService.create(request);
    }

    @PutMapping("/{id}/status")
    public Order updateStatus(@PathVariable Long id, @RequestBody Map<String, String> request) {
        String status = request.get("status");
        if (status == null) {
            throw new IllegalArgumentException("Status is required.");
        }
        return orderService.updateStatus(id, OrderStatus.valueOf(status.toUpperCase()));
    }

    @GetMapping("/v2")
    public Page<Order> getAllV2(ListOrdersRequest listOrdersRequest) throws Exception {
        try {
            return orderService.list(listOrdersRequest);
        } catch (Exception e){
            log.error("Failed to get all v2", e);
            throw new IllegalArgumentException("Failed to get all v2.");
        }
    }
}
