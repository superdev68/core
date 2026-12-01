package com.examplesimpleshop.ecommerce;

import com.examplesimpleshop.ecommerce.dto.dashboard.DashboardSummaryResponse;
import com.examplesimpleshop.ecommerce.dto.dashboard.InventoryStatsResponse;
import com.examplesimpleshop.ecommerce.dto.dashboard.OrderStatusStatResponse;
import com.examplesimpleshop.ecommerce.dto.dashboard.ProductSalesStatResponse;
import com.examplesimpleshop.ecommerce.dto.dashboard.RevenueChartResponse;
import com.examplesimpleshop.ecommerce.entity.Category;
import com.examplesimpleshop.ecommerce.entity.Order;
import com.examplesimpleshop.ecommerce.entity.OrderItem;
import com.examplesimpleshop.ecommerce.entity.OrderStatus;
import com.examplesimpleshop.ecommerce.entity.Product;
import com.examplesimpleshop.ecommerce.entity.Role;
import com.examplesimpleshop.ecommerce.entity.User;
import com.examplesimpleshop.ecommerce.repository.CategoryRepository;
import com.examplesimpleshop.ecommerce.repository.OrderRepository;
import com.examplesimpleshop.ecommerce.repository.ProductRepository;
import com.examplesimpleshop.ecommerce.repository.UserRepository;
import com.examplesimpleshop.ecommerce.service.DashboardService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class DashboardServiceTest {

    @Autowired
    private DashboardService dashboardService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Test
    void dashboardAnalyticsEndpointsWorkEndToEnd() {
        User customer = userRepository.save(new User("Khach Test", "khach.dashboard@test.com", "secret", Role.USER));
        userRepository.save(new User("Admin Test", "admin.dashboard@test.com", "secret", Role.ADMIN));

        Category category = new Category();
        category.setName("MacBook Test");
        category = categoryRepository.save(category);

        Product hotProduct = new Product("MacBook Pro M4", "Desc", new BigDecimal("20000000"), 10, null, category);
        hotProduct.setSlug("macbook-pro-m4-dash");
        hotProduct = productRepository.save(hotProduct);

        Product lowStockProduct = new Product("MacBook Air M3", "Desc", new BigDecimal("15000000"), 3, null, category);
        lowStockProduct.setSlug("macbook-air-m3-dash");
        lowStockProduct = productRepository.save(lowStockProduct);

        Product outOfStockProduct = new Product("Mac Mini M4", "Desc", new BigDecimal("10000000"), 0, null, category);
        outOfStockProduct.setSlug("mac-mini-m4-dash");
        outOfStockProduct = productRepository.save(outOfStockProduct);

        // Order 1: DELIVERED in 2026-03-10
        Order deliveredOrder = createOrder(customer, LocalDateTime.of(2026, 3, 10, 10, 0),
                new BigDecimal("40000000"), OrderStatus.DELIVERED, hotProduct, 2, new BigDecimal("20000000"));
        orderRepository.save(deliveredOrder);

        // Order 2: PENDING in 2026-03-15
        Order pendingOrder = createOrder(customer, LocalDateTime.of(2026, 3, 15, 14, 0),
                new BigDecimal("15000000"), OrderStatus.PENDING, lowStockProduct, 1, new BigDecimal("15000000"));
        orderRepository.save(pendingOrder);

        // Order 3: CANCELLED in 2026-03-20 (should not count in revenue or sales)
        Order cancelledOrder = createOrder(customer, LocalDateTime.of(2026, 3, 20, 9, 0),
                new BigDecimal("20000000"), OrderStatus.CANCELLED, hotProduct, 1, new BigDecimal("20000000"));
        orderRepository.save(cancelledOrder);

        // 1. Summary
        DashboardSummaryResponse summary = dashboardService.getSummary(5);
        assertThat(summary.getDeliveredRevenue()).isEqualByComparingTo("40000000");
        assertThat(summary.getGrossRevenue()).isEqualByComparingTo("55000000");
        assertThat(summary.getTotalCustomers()).isGreaterThanOrEqualTo(1);

        // 2. Orders by status
        List<OrderStatusStatResponse> statusStats = dashboardService.getOrdersByStatus();
        assertThat(statusStats).hasSize(OrderStatus.values().length);
        assertThat(statusStats).anySatisfy(s -> {
            assertThat(s.getStatus()).isEqualTo("DELIVERED");
            assertThat(s.getCount()).isGreaterThanOrEqualTo(1);
        });

        // 3. Best-selling & slow-moving products
        List<ProductSalesStatResponse> bestSelling = dashboardService.getBestSellingProducts(5, null, null);
        assertThat(bestSelling).isNotEmpty();
        assertThat(bestSelling.get(0).getProductId()).isEqualTo(hotProduct.getId());
        assertThat(bestSelling.get(0).getSoldQuantity()).isEqualTo(2);

        String outOfStockId = outOfStockProduct.getId();
        List<ProductSalesStatResponse> slowMoving = dashboardService.getSlowMovingProducts(100, null, null);
        assertThat(slowMoving).anyMatch(p -> p.getProductId().equals(outOfStockId) && p.getSoldQuantity() == 0);

        // 4. Inventory
        InventoryStatsResponse inventory = dashboardService.getInventoryStats(5, "all", null);
        assertThat(inventory.getOutOfStockCount()).isGreaterThanOrEqualTo(1);
        assertThat(inventory.getLowStockCount()).isGreaterThanOrEqualTo(1);

        // 5. Revenue chart (day / month / quarter / year)
        RevenueChartResponse daily = dashboardService.getRevenueChart("day", 2026, 3, 5);
        assertThat(daily.getPoints()).hasSize(31);
        assertThat(daily.getTotalDeliveredRevenue()).isEqualByComparingTo("40000000");
        assertThat(daily.getTotalGrossRevenue()).isEqualByComparingTo("55000000");

        RevenueChartResponse monthly = dashboardService.getRevenueChart("month", 2026, null, 5);
        assertThat(monthly.getPoints()).hasSize(12);
        assertThat(monthly.getPoints().get(2).getDeliveredRevenue()).isEqualByComparingTo("40000000");

        RevenueChartResponse quarterly = dashboardService.getRevenueChart("quarter", 2026, null, 5);
        assertThat(quarterly.getPoints()).hasSize(4);
        assertThat(quarterly.getPoints().get(0).getGrossRevenue()).isEqualByComparingTo("55000000");

        RevenueChartResponse yearly = dashboardService.getRevenueChart("year", 2026, null, 5);
        assertThat(yearly.getPoints()).hasSize(5);
        assertThat(yearly.getPoints().get(4).getDeliveredRevenue()).isEqualByComparingTo("40000000");
    }

    private Order createOrder(User user, LocalDateTime date, BigDecimal total, OrderStatus status,
                              Product product, int qty, BigDecimal price) {
        Order order = new Order();
        order.setUser(user);
        order.setOrderDate(date);
        order.setTotalAmount(total);
        order.setStatus(status);
        order.setCustomerName(user.getName());
        order.setEmail(user.getEmail());
        order.setPhone("0900000000");
        order.setAddress("123 Test St");

        OrderItem item = new OrderItem();
        item.setProduct(product);
        item.setQuantity(qty);
        item.setPrice(price);
        order.addItem(item);
        return order;
    }
}
