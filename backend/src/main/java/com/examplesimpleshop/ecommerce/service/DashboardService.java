package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.dashboard.DashboardSummaryResponse;
import com.examplesimpleshop.ecommerce.dto.dashboard.InventoryProductItemResponse;
import com.examplesimpleshop.ecommerce.dto.dashboard.InventoryStatsResponse;
import com.examplesimpleshop.ecommerce.dto.dashboard.OrderStatusStatResponse;
import com.examplesimpleshop.ecommerce.dto.dashboard.ProductSalesStatResponse;
import com.examplesimpleshop.ecommerce.dto.dashboard.RevenueChartResponse;
import com.examplesimpleshop.ecommerce.dto.dashboard.RevenuePointResponse;
import com.examplesimpleshop.ecommerce.entity.OrderStatus;
import com.examplesimpleshop.ecommerce.entity.Product;
import com.examplesimpleshop.ecommerce.entity.Role;
import com.examplesimpleshop.ecommerce.repository.BrandRepository;
import com.examplesimpleshop.ecommerce.repository.CategoryRepository;
import com.examplesimpleshop.ecommerce.repository.ContactRepository;
import com.examplesimpleshop.ecommerce.repository.OrderItemRepository;
import com.examplesimpleshop.ecommerce.repository.OrderRepository;
import com.examplesimpleshop.ecommerce.repository.PostRepository;
import com.examplesimpleshop.ecommerce.repository.ProductRepository;
import com.examplesimpleshop.ecommerce.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class DashboardService {

    private static final int DEFAULT_LOW_STOCK_THRESHOLD = 5;
    private static final int DEFAULT_PRODUCT_LIMIT = 10;
    private static final int DEFAULT_YEARS_COUNT = 5;

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final BrandRepository brandRepository;
    private final ContactRepository contactRepository;
    private final PostRepository postRepository;

    public DashboardService(ProductRepository productRepository, CategoryRepository categoryRepository,
                            UserRepository userRepository, OrderRepository orderRepository,
                            OrderItemRepository orderItemRepository,
                            BrandRepository brandRepository, ContactRepository contactRepository,
                            PostRepository postRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.brandRepository = brandRepository;
        this.contactRepository = contactRepository;
        this.postRepository = postRepository;
    }

    public Map<String, Long> getCounts() {
        return Map.of(
                "products", productRepository.countByDeletedDateIsNull(),
                "categories", categoryRepository.countByDeletedDateIsNull(),
                "users", userRepository.countByDeletedDateIsNull(),
                "orders", orderRepository.countByDeletedDateIsNull(),
                "brands", brandRepository.countByDeletedDateIsNull(),
                "contacts", contactRepository.countByDeletedDateIsNull(),
                "blogPosts", postRepository.countByDeletedDateIsNull()
        );
    }

    public DashboardSummaryResponse getSummary(Integer lowStockThreshold) {
        int threshold = normalizeThreshold(lowStockThreshold);

        BigDecimal deliveredRevenue = defaultZero(orderRepository.sumTotalAmountByStatus(OrderStatus.DELIVERED));
        BigDecimal grossRevenue = defaultZero(orderRepository.sumTotalAmountExcludingStatus(OrderStatus.CANCELLED));

        long totalOrders = orderRepository.countByDeletedDateIsNull();
        long deliveredOrders = orderRepository.countByStatusAndDeletedDateIsNull(OrderStatus.DELIVERED);
        long pendingOrders = orderRepository.countByStatusAndDeletedDateIsNull(OrderStatus.PENDING);
        long cancelledOrders = orderRepository.countByStatusAndDeletedDateIsNull(OrderStatus.CANCELLED);

        long totalCustomers = userRepository.countByRoleAndDeletedDateIsNull(Role.USER);
        long totalUsers = userRepository.countByDeletedDateIsNull();

        List<Product> products = productRepository.findAllByDeletedDateIsNull();
        long totalProducts = products.size();
        long totalStock = 0;
        long outOfStockProducts = 0;
        long lowStockProducts = 0;
        BigDecimal totalInventoryValue = BigDecimal.ZERO;

        for (Product product : products) {
            int stock = product.getStock() != null ? product.getStock() : 0;
            BigDecimal price = defaultZero(product.getPrice());
            totalStock += Math.max(stock, 0);
            if (stock <= 0) {
                outOfStockProducts++;
            } else if (stock <= threshold) {
                lowStockProducts++;
            }
            if (stock > 0) {
                totalInventoryValue = totalInventoryValue.add(price.multiply(BigDecimal.valueOf(stock)));
            }
        }

        return new DashboardSummaryResponse(
                deliveredRevenue,
                grossRevenue,
                totalOrders,
                deliveredOrders,
                pendingOrders,
                cancelledOrders,
                totalCustomers,
                totalUsers,
                totalProducts,
                totalStock,
                outOfStockProducts,
                lowStockProducts,
                totalInventoryValue,
                categoryRepository.countByDeletedDateIsNull(),
                brandRepository.countByDeletedDateIsNull(),
                contactRepository.countByDeletedDateIsNull(),
                postRepository.countByDeletedDateIsNull()
        );
    }

    public List<OrderStatusStatResponse> getOrdersByStatus() {
        List<Object[]> rows = orderRepository.countAndSumByStatus();
        Map<OrderStatus, long[]> countMap = new EnumMap<>(OrderStatus.class);
        Map<OrderStatus, BigDecimal> amountMap = new EnumMap<>(OrderStatus.class);

        long totalOrders = 0;
        for (Object[] row : rows) {
            OrderStatus status = (OrderStatus) row[0];
            long count = ((Number) row[1]).longValue();
            BigDecimal amount = toBigDecimal(row[2]);
            countMap.put(status, new long[]{count});
            amountMap.put(status, amount);
            totalOrders += count;
        }

        List<OrderStatusStatResponse> result = new ArrayList<>();
        for (OrderStatus status : OrderStatus.values()) {
            long count = countMap.containsKey(status) ? countMap.get(status)[0] : 0L;
            BigDecimal amount = amountMap.getOrDefault(status, BigDecimal.ZERO);
            double percentage = totalOrders > 0
                    ? BigDecimal.valueOf(count * 100.0 / totalOrders)
                    .setScale(1, RoundingMode.HALF_UP)
                    .doubleValue()
                    : 0.0;
            result.add(new OrderStatusStatResponse(status.name(), count, amount, percentage));
        }
        return result;
    }

    public List<ProductSalesStatResponse> getBestSellingProducts(Integer limit, LocalDate from, LocalDate to) {
        int maxItems = normalizeLimit(limit);
        List<ProductSalesStatResponse> allStats = buildProductSalesStats(from, to);

        return allStats.stream()
                .filter(item -> item.getSoldQuantity() > 0)
                .sorted(Comparator
                        .comparingLong(ProductSalesStatResponse::getSoldQuantity).reversed()
                        .thenComparing(ProductSalesStatResponse::getRevenue, Comparator.reverseOrder())
                        .thenComparing(ProductSalesStatResponse::getName, String.CASE_INSENSITIVE_ORDER))
                .limit(maxItems)
                .toList();
    }

    public List<ProductSalesStatResponse> getSlowMovingProducts(Integer limit, LocalDate from, LocalDate to) {
        int maxItems = normalizeLimit(limit);
        List<ProductSalesStatResponse> allStats = buildProductSalesStats(from, to);

        return allStats.stream()
                .sorted(Comparator
                        .comparingLong(ProductSalesStatResponse::getSoldQuantity)
                        .thenComparing(Comparator.comparingInt(ProductSalesStatResponse::getStock).reversed())
                        .thenComparing(ProductSalesStatResponse::getName, String.CASE_INSENSITIVE_ORDER))
                .limit(maxItems)
                .toList();
    }

    public InventoryStatsResponse getInventoryStats(Integer lowStockThreshold, String statusFilter, Integer limit) {
        int threshold = normalizeThreshold(lowStockThreshold);
        String normalizedFilter = statusFilter == null ? "all" : statusFilter.trim().toLowerCase(Locale.ROOT);

        List<Product> products = productRepository.findAllByDeletedDateIsNull();
        long totalStockQuantity = 0;
        long outOfStockCount = 0;
        long lowStockCount = 0;
        long inStockCount = 0;
        BigDecimal totalInventoryValue = BigDecimal.ZERO;

        List<InventoryProductItemResponse> items = new ArrayList<>();
        for (Product product : products) {
            int stock = product.getStock() != null ? product.getStock() : 0;
            BigDecimal price = defaultZero(product.getPrice());
            BigDecimal stockValue = stock > 0 ? price.multiply(BigDecimal.valueOf(stock)) : BigDecimal.ZERO;

            String stockStatus;
            if (stock <= 0) {
                stockStatus = "OUT_OF_STOCK";
                outOfStockCount++;
            } else if (stock <= threshold) {
                stockStatus = "LOW_STOCK";
                lowStockCount++;
            } else {
                stockStatus = "IN_STOCK";
                inStockCount++;
            }

            if (stock > 0) {
                totalStockQuantity += stock;
                totalInventoryValue = totalInventoryValue.add(stockValue);
            }

            if (matchesInventoryFilter(normalizedFilter, stockStatus)) {
                items.add(new InventoryProductItemResponse(
                        product.getId(),
                        product.getName(),
                        product.getImageUrl(),
                        product.getCategory() != null ? product.getCategory().getName() : null,
                        product.getBrand() != null ? product.getBrand().getName() : null,
                        price,
                        stock,
                        stockValue,
                        stockStatus
                ));
            }
        }

        items.sort(Comparator
                .comparingInt(InventoryProductItemResponse::getStock)
                .thenComparing(InventoryProductItemResponse::getName, String.CASE_INSENSITIVE_ORDER));

        if (limit != null && limit > 0 && items.size() > limit) {
            items = new ArrayList<>(items.subList(0, limit));
        }

        return new InventoryStatsResponse(
                products.size(),
                totalStockQuantity,
                totalInventoryValue,
                outOfStockCount,
                lowStockCount,
                inStockCount,
                threshold,
                items
        );
    }

    public RevenueChartResponse getRevenueChart(String granularity, Integer year, Integer month, Integer yearsCount) {
        String mode = granularity == null ? "month" : granularity.trim().toLowerCase(Locale.ROOT);
        LocalDate today = LocalDate.now();
        int targetYear = (year != null && year >= 2000 && year <= 2100) ? year : today.getYear();
        int targetMonth = (month != null && month >= 1 && month <= 12) ? month : today.getMonthValue();

        return switch (mode) {
            case "day" -> buildDailyRevenue(targetYear, targetMonth);
            case "quarter" -> buildQuarterlyRevenue(targetYear);
            case "year" -> buildYearlyRevenue(targetYear, yearsCount);
            default -> buildMonthlyRevenue(targetYear);
        };
    }

    private RevenueChartResponse buildDailyRevenue(int year, int month) {
        YearMonth ym = YearMonth.of(year, month);
        LocalDateTime start = ym.atDay(1).atStartOfDay();
        LocalDateTime end = ym.plusMonths(1).atDay(1).atStartOfDay();

        Map<String, MutableRevenueBucket> buckets = new LinkedHashMap<>();
        for (int day = 1; day <= ym.lengthOfMonth(); day++) {
            String key = String.format("%04d-%02d-%02d", year, month, day);
            String label = String.format("%02d/%02d", day, month);
            buckets.put(key, new MutableRevenueBucket(key, label));
        }

        List<Object[]> rows = orderRepository.findOrderRevenueRowsInRange(OrderStatus.CANCELLED, start, end);
        for (Object[] row : rows) {
            LocalDateTime orderDate = (LocalDateTime) row[0];
            BigDecimal amount = toBigDecimal(row[1]);
            OrderStatus status = (OrderStatus) row[2];
            String key = String.format("%04d-%02d-%02d", orderDate.getYear(), orderDate.getMonthValue(), orderDate.getDayOfMonth());
            accumulate(buckets.get(key), amount, status);
        }

        return toRevenueChartResponse("day", year, month, buckets);
    }

    private RevenueChartResponse buildMonthlyRevenue(int year) {
        LocalDateTime start = LocalDate.of(year, 1, 1).atStartOfDay();
        LocalDateTime end = LocalDate.of(year + 1, 1, 1).atStartOfDay();

        Map<String, MutableRevenueBucket> buckets = new LinkedHashMap<>();
        for (int m = 1; m <= 12; m++) {
            String key = String.format("%04d-%02d", year, m);
            String label = "T" + m;
            buckets.put(key, new MutableRevenueBucket(key, label));
        }

        List<Object[]> rows = orderRepository.findOrderRevenueRowsInRange(OrderStatus.CANCELLED, start, end);
        for (Object[] row : rows) {
            LocalDateTime orderDate = (LocalDateTime) row[0];
            BigDecimal amount = toBigDecimal(row[1]);
            OrderStatus status = (OrderStatus) row[2];
            String key = String.format("%04d-%02d", orderDate.getYear(), orderDate.getMonthValue());
            accumulate(buckets.get(key), amount, status);
        }

        return toRevenueChartResponse("month", year, null, buckets);
    }

    private RevenueChartResponse buildQuarterlyRevenue(int year) {
        LocalDateTime start = LocalDate.of(year, 1, 1).atStartOfDay();
        LocalDateTime end = LocalDate.of(year + 1, 1, 1).atStartOfDay();

        Map<String, MutableRevenueBucket> buckets = new LinkedHashMap<>();
        for (int q = 1; q <= 4; q++) {
            String key = year + "-Q" + q;
            String label = "Quý " + q;
            buckets.put(key, new MutableRevenueBucket(key, label));
        }

        List<Object[]> rows = orderRepository.findOrderRevenueRowsInRange(OrderStatus.CANCELLED, start, end);
        for (Object[] row : rows) {
            LocalDateTime orderDate = (LocalDateTime) row[0];
            BigDecimal amount = toBigDecimal(row[1]);
            OrderStatus status = (OrderStatus) row[2];
            int quarter = ((orderDate.getMonthValue() - 1) / 3) + 1;
            String key = orderDate.getYear() + "-Q" + quarter;
            accumulate(buckets.get(key), amount, status);
        }

        return toRevenueChartResponse("quarter", year, null, buckets);
    }

    private RevenueChartResponse buildYearlyRevenue(int endYear, Integer yearsCount) {
        int span = (yearsCount != null && yearsCount >= 1 && yearsCount <= 15) ? yearsCount : DEFAULT_YEARS_COUNT;
        int startYear = endYear - span + 1;

        LocalDateTime start = LocalDate.of(startYear, 1, 1).atStartOfDay();
        LocalDateTime end = LocalDate.of(endYear + 1, 1, 1).atStartOfDay();

        Map<String, MutableRevenueBucket> buckets = new LinkedHashMap<>();
        for (int y = startYear; y <= endYear; y++) {
            String key = String.valueOf(y);
            buckets.put(key, new MutableRevenueBucket(key, key));
        }

        List<Object[]> rows = orderRepository.findOrderRevenueRowsInRange(OrderStatus.CANCELLED, start, end);
        for (Object[] row : rows) {
            LocalDateTime orderDate = (LocalDateTime) row[0];
            BigDecimal amount = toBigDecimal(row[1]);
            OrderStatus status = (OrderStatus) row[2];
            String key = String.valueOf(orderDate.getYear());
            accumulate(buckets.get(key), amount, status);
        }

        return toRevenueChartResponse("year", endYear, null, buckets);
    }

    private void accumulate(MutableRevenueBucket bucket, BigDecimal amount, OrderStatus status) {
        if (bucket == null) {
            return;
        }
        bucket.grossRevenue = bucket.grossRevenue.add(amount);
        if (status == OrderStatus.DELIVERED) {
            bucket.deliveredRevenue = bucket.deliveredRevenue.add(amount);
        }
        bucket.orderCount++;
    }

    private RevenueChartResponse toRevenueChartResponse(
            String granularity,
            int year,
            Integer month,
            Map<String, MutableRevenueBucket> buckets) {
        BigDecimal totalDelivered = BigDecimal.ZERO;
        BigDecimal totalGross = BigDecimal.ZERO;
        long totalOrders = 0;

        List<RevenuePointResponse> points = new ArrayList<>(buckets.size());
        for (MutableRevenueBucket b : buckets.values()) {
            totalDelivered = totalDelivered.add(b.deliveredRevenue);
            totalGross = totalGross.add(b.grossRevenue);
            totalOrders += b.orderCount;
            points.add(new RevenuePointResponse(
                    b.key,
                    b.label,
                    b.deliveredRevenue,
                    b.grossRevenue,
                    b.orderCount
            ));
        }

        return new RevenueChartResponse(
                granularity,
                year,
                month,
                totalDelivered,
                totalGross,
                totalOrders,
                points
        );
    }

    private List<ProductSalesStatResponse> buildProductSalesStats(LocalDate from, LocalDate to) {
        LocalDateTime startDate = from != null ? from.atStartOfDay() : null;
        LocalDateTime endDate = to != null ? to.plusDays(1).atStartOfDay() : null;

        List<Object[]> aggregatedRows = orderItemRepository.aggregateProductSales(
                OrderStatus.CANCELLED,
                startDate,
                endDate
        );

        Map<String, long[]> quantityMap = new HashMap<>();
        Map<String, BigDecimal> revenueMap = new HashMap<>();
        for (Object[] row : aggregatedRows) {
            String productId = (String) row[0];
            long qty = ((Number) row[1]).longValue();
            BigDecimal rev = toBigDecimal(row[2]);
            quantityMap.put(productId, new long[]{qty});
            revenueMap.put(productId, rev);
        }

        List<Product> products = productRepository.findAllByDeletedDateIsNull();
        List<ProductSalesStatResponse> stats = new ArrayList<>(products.size());
        for (Product product : products) {
            long soldQuantity = quantityMap.containsKey(product.getId()) ? quantityMap.get(product.getId())[0] : 0L;
            BigDecimal revenue = revenueMap.getOrDefault(product.getId(), BigDecimal.ZERO);
            int stock = product.getStock() != null ? product.getStock() : 0;

            stats.add(new ProductSalesStatResponse(
                    product.getId(),
                    product.getName(),
                    product.getImageUrl(),
                    product.getCategory() != null ? product.getCategory().getName() : null,
                    product.getBrand() != null ? product.getBrand().getName() : null,
                    defaultZero(product.getPrice()),
                    stock,
                    soldQuantity,
                    revenue
            ));
        }
        return stats;
    }

    private boolean matchesInventoryFilter(String filter, String stockStatus) {
        return switch (filter) {
            case "out", "out_of_stock" -> "OUT_OF_STOCK".equals(stockStatus);
            case "low", "low_stock" -> "LOW_STOCK".equals(stockStatus);
            case "in", "in_stock" -> "IN_STOCK".equals(stockStatus);
            default -> true;
        };
    }

    private int normalizeThreshold(Integer lowStockThreshold) {
        return (lowStockThreshold != null && lowStockThreshold >= 1 && lowStockThreshold <= 1000)
                ? lowStockThreshold
                : DEFAULT_LOW_STOCK_THRESHOLD;
    }

    private int normalizeLimit(Integer limit) {
        return (limit != null && limit >= 1 && limit <= 100) ? limit : DEFAULT_PRODUCT_LIMIT;
    }

    private BigDecimal defaultZero(BigDecimal value) {
        return value != null ? value : BigDecimal.ZERO;
    }

    private BigDecimal toBigDecimal(Object value) {
        if (value == null) {
            return BigDecimal.ZERO;
        }
        if (value instanceof BigDecimal bd) {
            return bd;
        }
        if (value instanceof Number n) {
            return BigDecimal.valueOf(n.doubleValue());
        }
        return new BigDecimal(value.toString());
    }

    private static class MutableRevenueBucket {
        final String key;
        final String label;
        BigDecimal deliveredRevenue = BigDecimal.ZERO;
        BigDecimal grossRevenue = BigDecimal.ZERO;
        long orderCount = 0;

        MutableRevenueBucket(String key, String label) {
            this.key = key;
            this.label = label;
        }
    }
}
