import { useEffect, useState, useMemo } from 'react';
import { Link } from '../lib/router';
import {
  getDashboardSummary,
  getDashboardOrdersByStatus,
  getDashboardBestSellingProducts,
  getDashboardSlowMovingProducts,
  getDashboardInventory,
  getDashboardRevenue,
  getOrders,
  getContacts
} from '../services/api';
import {
  DashboardSummary,
  OrderStatusStat,
  ProductSalesStat,
  InventoryStats,
  RevenueChartData,
  RevenueGranularity
} from '../types';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';
import RevenueChartCard from '../components/dashboard/RevenueChartCard';
import OrderStatusCard from '../components/dashboard/OrderStatusCard';
import ProductStatsCard from '../components/dashboard/ProductStatsCard';

const formatShortVnd = (value: number) => {
  const num = Number(value) || 0;
  if (num >= 1_000_000_000) return `₫${(num / 1_000_000_000).toFixed(2)}B`;
  if (num >= 1_000_000) return `₫${(num / 1_000_000).toFixed(1)}M`;
  return `₫${Math.round(num).toLocaleString('vi-VN')}`;
};

function AdminDashboard() {
  const now = new Date();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [orderStatusStats, setOrderStatusStats] = useState<OrderStatusStat[]>([]);
  const [bestSelling, setBestSelling] = useState<ProductSalesStat[]>([]);
  const [slowMoving, setSlowMoving] = useState<ProductSalesStat[]>([]);
  const [inventory, setInventory] = useState<InventoryStats | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);

  const [granularity, setGranularity] = useState<RevenueGranularity>('month');
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1);
  const [revenueData, setRevenueData] = useState<RevenueChartData | null>(null);
  const [revenueLoading, setRevenueLoading] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  // Load main dashboard datasets on mount
  useEffect(() => {
    setLoading(true);
    setError('');
    Promise.allSettled([
      getDashboardSummary({ lowStockThreshold: 5 }),
      getDashboardOrdersByStatus(),
      getDashboardBestSellingProducts({ limit: 10 }),
      getDashboardSlowMovingProducts({ limit: 10 }),
      getDashboardInventory({ lowStockThreshold: 5, status: 'all' }),
      getOrders(),
      getContacts()
    ])
      .then(
        ([
          summaryRes,
          statusRes,
          bestRes,
          slowRes,
          invRes,
          ordersRes,
          contactsRes
        ]) => {
          if (summaryRes.status === 'fulfilled' && summaryRes.value?.data) {
            setSummary(summaryRes.value.data);
          } else {
            setError('Không thể tải dữ liệu thống kê tổng quan từ máy chủ.');
          }
          if (statusRes.status === 'fulfilled' && Array.isArray(statusRes.value?.data)) {
            setOrderStatusStats(statusRes.value.data);
          }
          if (bestRes.status === 'fulfilled' && Array.isArray(bestRes.value?.data)) {
            setBestSelling(bestRes.value.data);
          }
          if (slowRes.status === 'fulfilled' && Array.isArray(slowRes.value?.data)) {
            setSlowMoving(slowRes.value.data);
          }
          if (invRes.status === 'fulfilled' && invRes.value?.data) {
            setInventory(invRes.value.data);
          }
          if (ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value?.data)) {
            setOrders(ordersRes.value.data);
          }
          if (contactsRes.status === 'fulfilled' && Array.isArray(contactsRes.value?.data)) {
            setContacts(contactsRes.value.data);
          }
        }
      )
      .finally(() => setLoading(false));
  }, []);

  // Load revenue chart whenever filter changes
  useEffect(() => {
    let active = true;
    setRevenueLoading(true);
    getDashboardRevenue({
      granularity,
      year: selectedYear,
      month: granularity === 'day' ? selectedMonth : undefined,
      yearsCount: 5
    })
      .then((res) => {
        if (active && res?.data) {
          setRevenueData(res.data);
        }
      })
      .catch(() => {
        if (active) {
          setRevenueData(null);
        }
      })
      .finally(() => {
        if (active) {
          setRevenueLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [granularity, selectedYear, selectedMonth]);

  const recentContacts = useMemo(() => {
    const list = [...contacts];
    list.sort((a, b) => {
      const dA = new Date(a.createdAt || a.createdDate || 0).getTime();
      const dB = new Date(b.createdAt || b.createdDate || 0).getTime();
      return dB - dA;
    });
    return list.slice(0, 5);
  }, [contacts]);

  const recentOrders = useMemo(() => {
    const list = [...orders];
    list.sort((a, b) => {
      const dA = new Date(a.orderDate || a.createdDate || 0).getTime();
      const dB = new Date(b.orderDate || b.createdDate || 0).getTime();
      return dB - dA;
    });
    return list.slice(0, 4);
  }, [orders]);

  if (loading) {
    return <Loading message="Đang tải dữ liệu thống kê Dashboard..." />;
  }

  const deliveredRevenue = Number(summary?.deliveredRevenue) || 0;
  const grossRevenue = Number(summary?.grossRevenue) || 0;

  const kpiCards = [
    {
      label: 'Tổng doanh thu (Thực thu)',
      value: formatShortVnd(deliveredRevenue),
      subLabel: `GMV: ₫${Math.round(grossRevenue).toLocaleString('vi-VN')}`,
      badge: `${summary?.deliveredOrders || 0} đơn giao`,
      badgeClass: 'text-[#22AD5C] bg-[#22AD5C]/10',
      link: '/admin/orders',
      iconBg: 'bg-[#F59E0B]/10 text-[#F59E0B]',
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    },
    {
      label: 'Tổng đơn hàng',
      value: (summary?.totalOrders || 0).toLocaleString('vi-VN'),
      subLabel: `Chờ duyệt: ${summary?.pendingOrders || 0} • Hủy: ${summary?.cancelledOrders || 0}`,
      badge: `${summary?.deliveredOrders || 0} hoàn thành`,
      badgeClass: 'text-[#5750F1] bg-[#5750F1]/10',
      link: '/admin/orders',
      iconBg: 'bg-[#5750F1]/10 text-[#5750F1]',
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>
      )
    },
    {
      label: 'Tổng khách hàng',
      value: (summary?.totalCustomers || 0).toLocaleString('vi-VN'),
      subLabel: `Tổng tài khoản hệ thống: ${(summary?.totalUsers || 0).toLocaleString('vi-VN')}`,
      badge: 'Khách hàng',
      badgeClass: 'text-[#0EA5E9] bg-[#0EA5E9]/10',
      link: '/admin/users',
      iconBg: 'bg-[#0EA5E9]/10 text-[#0EA5E9]',
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      )
    },
    {
      label: 'Sản phẩm & Tồn kho',
      value: (summary?.totalProducts || 0).toLocaleString('vi-VN'),
      subLabel: `Tồn kho: ${(summary?.totalStock || 0).toLocaleString('vi-VN')} sp • Hết: ${summary?.outOfStockProducts || 0}`,
      badge:
        (summary?.lowStockProducts || 0) > 0
          ? `${summary?.lowStockProducts} sắp hết`
          : 'Ổn định',
      badgeClass:
        (summary?.lowStockProducts || 0) > 0
          ? 'text-amber-600 bg-amber-500/10'
          : 'text-[#22AD5C] bg-[#22AD5C]/10',
      link: '/admin/products',
      iconBg: 'bg-[#22AD5C]/10 text-[#22AD5C]',
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      )
    }
  ];

  const secondaryStats = [
    { label: 'Danh mục', count: summary?.categories || 0, to: '/admin/categories' },
    { label: 'Thương hiệu', count: summary?.brands || 0, to: '/admin/brands' },
    { label: 'Bài viết Blog', count: summary?.blogPosts || 0, to: '/admin/blog' },
    { label: 'Liên hệ KH', count: summary?.contacts || 0, to: '/admin/contacts' }
  ];

  return (
    <div className="space-y-6">
      <ErrorMessage message={error} />

      {/* ===================================================================
          ROW 1: 4 Overview KPI Cards
         =================================================================== */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 2xl:gap-6">
        {kpiCards.map((card) => (
          <Link key={card.label} to={card.link} className="no-underline group">
            <div className="na-card p-6 hover:border-primary/40 dark:hover:border-primary/40 transition-all h-full flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div className={`flex h-13 w-13 items-center justify-center rounded-full ${card.iconBg}`}>
                  {card.icon}
                </div>
                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${card.badgeClass}`}>
                  {card.badge}
                </span>
              </div>

              <div className="mt-4">
                <h4 className="text-2xl font-bold text-[#111928] dark:text-white tracking-tight">
                  {card.value}
                </h4>
                <div className="text-sm font-medium text-gray-500 dark:text-gray-400 mt-0.5">
                  {card.label}
                </div>
                <div className="text-xs text-gray-400 dark:text-gray-500 mt-1.5 truncate">
                  {card.subLabel}
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* ===================================================================
          ROW 2: Biểu đồ doanh thu (Ngày/Tháng/Quý/Năm) + Đơn hàng theo trạng thái
         =================================================================== */}
      <div className="grid grid-cols-12 gap-4 md:gap-6">
        <RevenueChartCard
          data={revenueData}
          loading={revenueLoading}
          granularity={granularity}
          year={selectedYear}
          month={selectedMonth}
          onGranularityChange={setGranularity}
          onYearChange={setSelectedYear}
          onMonthChange={setSelectedMonth}
        />

        <OrderStatusCard
          stats={orderStatusStats}
          secondaryStats={secondaryStats}
        />
      </div>

      {/* ===================================================================
          ROW 3: Thống kê sản phẩm (Bán chạy / Không bán chạy / Tồn kho) + Liên hệ & Đơn mới
         =================================================================== */}
      <div className="grid grid-cols-12 gap-4 md:gap-6">
        <ProductStatsCard
          bestSelling={bestSelling}
          slowMoving={slowMoving}
          inventory={inventory}
        />

        {/* Right 4 Cols: Recent Contacts & Latest Orders */}
        <div className="col-span-12 xl:col-span-4 na-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-[#111928] dark:text-white mb-0">
                Liên hệ khách hàng
              </h3>
              <Link
                to="/admin/contacts"
                className="text-xs font-semibold text-primary hover:underline"
              >
                Tất cả →
              </Link>
            </div>

            <div className="space-y-4">
              {recentContacts.map((c) => {
                const isNew = c.status === 'NEW';
                return (
                  <Link
                    key={c.id}
                    to="/admin/contacts"
                    className="flex items-center gap-3.5 rounded-[8px] p-2 -mx-2 hover:bg-[#F7F9FC] dark:hover:bg-[#1F2A37] transition-colors no-underline"
                  >
                    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-sm">
                      {c.name ? c.name.charAt(0).toUpperCase() : 'C'}
                      <span
                        className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white dark:border-[#122031] ${
                          isNew ? 'bg-[#F23030]' : 'bg-[#22AD5C]'
                        }`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h5 className="text-sm font-semibold text-[#111928] dark:text-white truncate mb-0">
                          {c.name}
                        </h5>
                        {isNew && (
                          <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">
                            Mới
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate mb-0 mt-0.5">
                        {c.message || c.email}
                      </p>
                    </div>
                  </Link>
                );
              })}

              {recentContacts.length === 0 && (
                <div className="py-8 text-center text-xs text-gray-400">
                  Chưa có liên hệ nào từ khách hàng.
                </div>
              )}
            </div>
          </div>

          {recentOrders.length > 0 && (
            <div className="mt-6 pt-5 border-t border-[#E6EBF1] dark:border-[#27303E]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Đơn hàng mới nhất
                </span>
                <Link to="/admin/orders" className="text-xs font-semibold text-primary hover:underline">
                  Quản lý →
                </Link>
              </div>
              <div className="space-y-2.5">
                {recentOrders.map((ord) => (
                  <Link
                    key={ord.id}
                    to={`/admin/orders/${ord.id}`}
                    className="flex items-center justify-between text-xs hover:bg-[#F7F9FC] dark:hover:bg-[#1F2A37] p-2 -mx-2 rounded-[7px] no-underline"
                  >
                    <div className="truncate pr-2">
                      <span className="font-bold text-[#111928] dark:text-white">#{ord.id}</span>
                      <span className="mx-1.5 text-gray-300">•</span>
                      <span className="text-gray-600 dark:text-gray-300 font-medium">{ord.customerName}</span>
                    </div>
                    <span className="font-semibold text-primary shrink-0">
                      ₫{Number(ord.totalAmount || 0).toLocaleString('vi-VN')}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
