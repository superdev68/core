package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.OrderItemRequest;
import com.examplesimpleshop.ecommerce.dto.order.ListOrdersRequest;
import com.examplesimpleshop.ecommerce.dto.order.OrderRequest;
import com.examplesimpleshop.ecommerce.entity.Order;
import com.examplesimpleshop.ecommerce.entity.OrderItem;
import com.examplesimpleshop.ecommerce.entity.OrderStatus;
import com.examplesimpleshop.ecommerce.entity.Product;
import com.examplesimpleshop.ecommerce.entity.User;
import com.examplesimpleshop.ecommerce.event.OrderCreatedEvent;
import com.examplesimpleshop.ecommerce.repository.OrderRepository;
import com.examplesimpleshop.ecommerce.repository.ProductRepository;
import com.examplesimpleshop.ecommerce.repository.UserRepository;
import com.examplesimpleshop.ecommerce.service.base.BaseListService;
import com.examplesimpleshop.ecommerce.service.ext.PaymentService;
import com.examplesimpleshop.ecommerce.util.FilterUtils;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.payos.model.v2.paymentRequests.CreatePaymentLinkResponse;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
@Slf4j
public class OrderService extends BaseListService<Order, ListOrdersRequest> {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final PaymentService paymentService;
    private final ApplicationEventPublisher eventPublisher;

    public OrderService(OrderRepository orderRepository, ProductRepository productRepository,
                        UserRepository userRepository, PaymentService paymentService, ApplicationEventPublisher eventPublisher
    ) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.paymentService = paymentService;
        this.eventPublisher = eventPublisher;
    }

    public List<Order> getAll() {
        return orderRepository.findAllByDeletedDateIsNullOrderByOrderDateDesc();
    }

    public Order getById(Long id) {
        return orderRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Order not found with id: " + id));
    }

    public List<Order> getByUser(Long userId) {
        return orderRepository.findByUserIdAndDeletedDateIsNullOrderByOrderDateDesc(userId);
    }

    @Transactional
    public Order create(OrderRequest request) {
        User user = userRepository.findByIdAndDeletedDateIsNull(request.getUserId())
                .orElseThrow(() -> new IllegalArgumentException("User not found."));

        Order order = new Order();
        order.setUser(user);
        order.setOrderDate(LocalDateTime.now());
        order.setStatus(OrderStatus.PENDING);
        order.setCustomerName(request.getCustomerName());
        order.setEmail(request.getEmail());
        order.setPhone(request.getPhone());
        order.setAddress(request.getAddress());
        order.setCity(request.getCity());
        order.setState(request.getState());
        order.setPincode(request.getPincode());

        BigDecimal total = BigDecimal.ZERO;

        for (OrderItemRequest itemRequest : request.getItems()) {
            Product product = productRepository.findByIdAndDeletedDateIsNull(itemRequest.getProductId())
                    .orElseThrow(() -> new IllegalArgumentException("Product not found with id: " + itemRequest.getProductId()));

            if (product.getStock() < itemRequest.getQuantity()) {
                throw new IllegalArgumentException("Not enough stock for product: " + product.getName());
            }
            BigDecimal discount = product.getDiscount() == null ? BigDecimal.ZERO : product.getDiscount();
            BigDecimal discountedPrice;
            if (discount.compareTo(BigDecimal.ZERO) <= 0) {
                discountedPrice = product.getPrice();
            } else if (discount.compareTo(BigDecimal.valueOf(100)) <= 0) {
                discountedPrice = product.getPrice()
                        .multiply(BigDecimal.valueOf(100).subtract(discount))
                        .movePointLeft(2);
            } else {
                // Nếu discount > 100: được nhập theo số tiền giảm trực tiếp (₫)
                discountedPrice = product.getPrice().subtract(discount).max(BigDecimal.ZERO);
            }

            OrderItem item = new OrderItem();
            item.setProduct(product);
            item.setQuantity(itemRequest.getQuantity());
            item.setPrice(discountedPrice);
            order.addItem(item);

            total = total.add(discountedPrice.multiply(BigDecimal.valueOf(itemRequest.getQuantity())));
            product.setStock(product.getStock() - itemRequest.getQuantity());
            productRepository.save(product);
        }

        order.setTotalAmount(total);
        Long orderCode = System.currentTimeMillis() / 1000;
        order.setOrderCode(orderCode);
        // Create payment link.
        CreatePaymentLinkResponse paymentLink = paymentService.createPaymentLink(orderCode, total);
        if (paymentLink != null) {
            log.info("Create payment link successfully: {}", paymentLink);
            order.setPaymentLinkId(paymentLink.getPaymentLinkId());
            order.setCheckoutUrl(paymentLink.getCheckoutUrl());
        }
        Order saved = orderRepository.save(order);
        // publish order created event.
        eventPublisher.publishEvent(new OrderCreatedEvent(
                saved.getOrderCode(),
                saved.getCustomerName(),
                saved.getPhone(),
                String.join(", ", saved.getAddress(), saved.getCity(), saved.getState()),
                saved.getTotalAmount(),
                saved.getCheckoutUrl(),
                saved.getItems().stream()
                        .map(i -> new OrderCreatedEvent.Line(
                                i.getProduct().getName(), i.getQuantity(), i.getPrice()))
                        .toList()));
        return saved;
    }

    @Transactional
    public Order updateStatus(Long id, OrderStatus newStatus) {
        Order order = getById(id);
        OrderStatus oldStatus = order.getStatus();

        if (oldStatus == OrderStatus.CANCELLED && newStatus != OrderStatus.CANCELLED) {
            throw new IllegalArgumentException("A cancelled order cannot be reopened in this simple demo.");
        }

        if (newStatus == OrderStatus.CANCELLED && oldStatus != OrderStatus.CANCELLED) {
            for (OrderItem item : order.getItems()) {
                Product product = item.getProduct();
                product.setStock(product.getStock() + item.getQuantity());
                productRepository.save(product);
            }
        }

        order.setStatus(newStatus);
        return orderRepository.save(order);
    }

    @Override
    protected JpaSpecificationExecutor<Order> executor() {
        return orderRepository;
    }

    @Override
    protected Specification<Order> buildSpecification(ListOrdersRequest r) {
        return FilterUtils.allOf(
                FilterUtils.notDeleted(),
                FilterUtils.in("email", r.getEmails()),
                FilterUtils.in("status", r.getStatuses()),
                FilterUtils.anyLike(r.getSearch(), "orderCode")
        );
    }
}
