import { useEffect, useState, useMemo } from 'react';
import { Link } from '../lib/router';
import {
  getDashboardCounts,
  getOrders,
  getProducts,
  getContacts,
  resolveImageUrl
} from '../services/api';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';

function AdminDashboard() {
  const [counts, setCounts] = useState({
    products: 0,
    categories: 0,
    users: 0,
    orders: 0,
    brands: 0,
    banners: 0,
    contacts: 0,
    blogPosts: 0
  });
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [timeframe, setTimeframe] = useState<'monthly' | 'yearly'>('monthly');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    Promise.allSettled([
      getDashboardCounts(),
      getOrders(),
      getProducts(),
      getContacts()
    ])
      .then(([countsRes, ordersRes, productsRes, contactsRes]) => {
        if (countsRes.status === 'fulfilled' && countsRes.value?.data) {
          setCounts(countsRes.value.data);
        } else {
          setError('Không thể tải dữ liệu thống kê tổng quan.');
        }
        if (ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value?.data)) {
          setOrders(ordersRes.value.data);
        }
        if (productsRes.status === 'fulfilled' && Array.isArray(productsRes.value?.data)) {
          setProducts(productsRes.value.data);
        }
        if (contactsRes.status === 'fulfilled' && Array.isArray(contactsRes.value?.data)) {
          setContacts(contactsRes.value.data);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const totalRevenue = useMemo(() => {
    return orders
      .filter((o) => o.status !== 'CANCELLED')
      .reduce((acc, o) => acc + (Number(o.totalAmount) || 0), 0);
  }, [orders]);

  const deliveredRevenue = useMemo(() => {
    return orders
      .filter((o) => o.status === 'DELIVERED' || o.status === 'CONFIRMED' || o.status === 'SHIPPED')
      .reduce((acc, o) => acc + (Number(o.totalAmount) || 0), 0);
  }, [orders]);

  const topProducts = useMemo(() => {
    const list = [...products];
    list.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    return list.slice(0, 5);
  }, [products]);

  const recentContacts = useMemo(() => {
    const list = [...contacts];
    list.sort((a, b) => {
      const dA = new Date(a.createdAt || 0).getTime();
      const dB = new Date(b.createdAt || 0).getTime();
      return dB - dA;
    });
    return list.slice(0, 5);
  }, [contacts]);

  const recentOrders = useMemo(() => {
    const list = [...orders];
    list.sort((a, b) => {
      const dA = new Date(a.orderDate || 0).getTime();
      const dB = new Date(b.orderDate || 0).getTime();
      return dB - dA;
    });
    return list.slice(0, 5);
  }, [orders]);

  if (loading) {
    return <Loading message="Đang tải bảng điều khiển..." />;
  }

  // NextAdmin 4 Primary Overview KPI Cards
  const kpiCards = [
    {
      label: 'Tổng sản phẩm',
      value: counts.products.toLocaleString('vi-VN'),
      growth: '+4.5%',
      isPositive: true,
      link: '/admin/products',
      iconBg: 'bg-[#22AD5C]/10 text-[#22AD5C]',
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      )
    },
    {
      label: 'Tổng doanh thu',
      value: totalRevenue > 0 ? `₫${(totalRevenue / 1000000).toFixed(1)}M` : `₫0`,
      subValue: `₫${totalRevenue.toLocaleString('vi-VN')}`,
      growth: '+12.4%',
      isPositive: true,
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
      value: counts.orders.toLocaleString('vi-VN'),
      growth: '+2.8%',
      isPositive: true,
      link: '/admin/orders',
      iconBg: 'bg-[#5750F1]/10 text-[#5750F1]',
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>
      )
    },
    {
      label: 'Tổng người dùng',
      value: counts.users.toLocaleString('vi-VN'),
      growth: '+3.2%',
      isPositive: true,
      link: '/admin/users',
      iconBg: 'bg-[#0EA5E9]/10 text-[#0EA5E9]',
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      )
    }
  ];

  // Secondary quick modules bar
  const secondaryStats = [
    { label: 'Danh mục', count: counts.categories, to: '/admin/categories', color: 'text-primary bg-primary/10' },
    { label: 'Thương hiệu', count: counts.brands ?? 0, to: '/admin/brands', color: 'text-emerald-600 bg-emerald-500/10' },
    { label: 'Banner', count: counts.banners ?? 0, to: '/admin/banners', color: 'text-sky-600 bg-sky-500/10' },
    { label: 'Bài viết', count: counts.blogPosts ?? 0, to: '/admin/blog', color: 'text-amber-600 bg-amber-500/10' },
    { label: 'Liên hệ', count: counts.contacts ?? 0, to: '/admin/contacts', color: 'text-rose-600 bg-rose-500/10' },
  ];

  const weeklyBars = [
    { day: 'T7', sales: 68, revenue: 85 },
    { day: 'CN', sales: 75, revenue: 90 },
    { day: 'T2', sales: 54, revenue: 72 },
    { day: 'T3', sales: 82, revenue: 95 },
    { day: 'T4', sales: 48, revenue: 65 },
    { day: 'T5', sales: 78, revenue: 88 },
    { day: 'T6', sales: 92, revenue: 100 },
  ];

  return (
    <div className="space-y-6">
      <ErrorMessage message={error} />

      {/* ===================================================================
          ROW 1: NextAdmin 4-Column Overview KPI Cards
         =================================================================== */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 2xl:gap-6">
        {kpiCards.map((card) => (
          <Link key={card.label} to={card.link} className="no-underline group">
            <div className="na-card p-6 hover:border-primary/40 dark:hover:border-primary/40 transition-all">
              <div className={`flex h-14 w-14 items-center justify-center rounded-full ${card.iconBg}`}>
                {card.icon}
              </div>

              <div className="mt-5 flex items-end justify-between">
                <div>
                  <h4 className="text-2xl font-bold text-[#111928] dark:text-white tracking-tight">
                    {card.value}
                  </h4>
                  <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    {card.label}
                  </span>
                </div>

                <span
                  className={`flex items-center gap-1 text-sm font-semibold ${
                    card.isPositive ? 'text-[#22AD5C]' : 'text-[#F23030]'
                  }`}
                >
                  {card.growth}
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
                  </svg>
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* ===================================================================
          ROW 2: Payments Overview (Area Chart) + Profit This Week (Bar Chart)
         =================================================================== */}
      <div className="grid grid-cols-12 gap-4 md:gap-6">
        {/* Left 7 Cols: Payments Overview Area Chart (Exact NextAdmin Demo Layout) */}
        <div className="col-span-12 xl:col-span-7 na-card p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-lg font-bold text-[#111928] dark:text-white mb-0.5">
                Tổng quan doanh thu
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-0">
                Hiệu suất doanh thu & đơn hàng theo thời gian
              </p>
            </div>

            <div className="inline-flex items-center rounded-[7px] bg-[#F7F9FC] dark:bg-[#1F2A37] p-1 border border-[#E6EBF1] dark:border-[#27303E]">
              <button
                type="button"
                onClick={() => setTimeframe('monthly')}
                className={`rounded-[5px] px-3 py-1 text-xs font-semibold transition-colors ${
                  timeframe === 'monthly'
                    ? 'bg-white dark:bg-[#122031] text-[#111928] dark:text-white shadow-xs'
                    : 'text-gray-500 dark:text-gray-400 hover:text-[#111928]'
                }`}
              >
                Theo tháng
              </button>
              <button
                type="button"
                onClick={() => setTimeframe('yearly')}
                className={`rounded-[5px] px-3 py-1 text-xs font-semibold transition-colors ${
                  timeframe === 'yearly'
                    ? 'bg-white dark:bg-[#122031] text-[#111928] dark:text-white shadow-xs'
                    : 'text-gray-500 dark:text-gray-400 hover:text-[#111928]'
                }`}
              >
                Theo năm
              </button>
            </div>
          </div>

          {/* Smooth SVG Area Spline Chart matching NextAdmin */}
          <div className="relative my-2 pt-2">
            <svg viewBox="0 0 700 240" className="w-full h-[220px] overflow-visible">
              <defs>
                <linearGradient id="nextAdminPrimaryGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5750F1" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#5750F1" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="nextAdminSecondaryGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0ABEF9" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#0ABEF9" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines */}
              {[30, 75, 120, 165, 210].map((y, idx) => (
                <g key={y}>
                  <line
                    x1="40"
                    y1={y}
                    x2="680"
                    y2={y}
                    stroke="currentColor"
                    className="text-[#E6EBF1] dark:text-[#27303E]"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y={y + 4}
                    className="fill-gray-400 dark:fill-gray-500 text-[11px]"
                  >
                    {100 - idx * 25}
                  </text>
                </g>
              ))}

              {/* Secondary Line (Due / Pending) */}
              <path
                d={
                  timeframe === 'monthly'
                    ? 'M40,180 C95,165 140,120 195,135 C250,150 300,85 355,95 C410,105 465,140 520,110 C575,80 625,55 680,75 L680,210 L40,210 Z'
                    : 'M40,165 C95,140 140,150 195,115 C250,90 300,110 355,80 C410,75 465,110 520,85 C575,65 625,50 680,45 L680,210 L40,210 Z'
                }
                fill="url(#nextAdminSecondaryGrad)"
              />
              <path
                d={
                  timeframe === 'monthly'
                    ? 'M40,180 C95,165 140,120 195,135 C250,150 300,85 355,95 C410,105 465,140 520,110 C575,80 625,55 680,75'
                    : 'M40,165 C95,140 140,150 195,115 C250,90 300,110 355,80 C410,75 465,110 520,85 C575,65 625,50 680,45'
                }
                fill="none"
                stroke="#0ABEF9"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Primary Line (Received Amount) */}
              <path
                d={
                  timeframe === 'monthly'
                    ? 'M40,155 C95,120 140,145 195,100 C250,55 300,115 355,75 C410,35 465,95 520,65 C575,35 625,70 680,40 L680,210 L40,210 Z'
                    : 'M40,140 C95,110 140,125 195,85 C250,60 300,90 355,55 C410,40 465,70 520,50 C575,30 625,45 680,28 L680,210 L40,210 Z'
                }
                fill="url(#nextAdminPrimaryGrad)"
              />
              <path
                d={
                  timeframe === 'monthly'
                    ? 'M40,155 C95,120 140,145 195,100 C250,55 300,115 355,75 C410,35 465,95 520,65 C575,35 625,70 680,40'
                    : 'M40,140 C95,110 140,125 195,85 C250,60 300,90 355,55 C410,40 465,70 520,50 C575,30 625,45 680,28'
                }
                fill="none"
                stroke="#5750F1"
                strokeWidth="3.2"
                strokeLinecap="round"
              />

              {/* Data Points */}
              {[
                { x: 40, y: 155, label: 'Th1' },
                { x: 98, y: 132, label: 'Th2' },
                { x: 156, y: 122, label: 'Th3' },
                { x: 214, y: 88, label: 'Th4' },
                { x: 272, y: 82, label: 'Th5' },
                { x: 330, y: 86, label: 'Th6' },
                { x: 388, y: 58, label: 'Th7' },
                { x: 446, y: 74, label: 'Th8' },
                { x: 504, y: 68, label: 'Th9' },
                { x: 562, y: 48, label: 'Th10' },
                { x: 620, y: 56, label: 'Th11' },
                { x: 680, y: 40, label: 'Th12' },
              ].map((pt) => (
                <g key={pt.label}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="4"
                    className="fill-white dark:fill-[#122031] stroke-[#5750F1]"
                    strokeWidth="2.5"
                  />
                  <text
                    x={pt.x}
                    y="232"
                    textAnchor="middle"
                    className="fill-gray-400 dark:fill-gray-500 text-[11px] font-medium"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          {/* Bottom Summary Bar (Received Amount vs Total Revenue) */}
          <div className="mt-4 grid grid-cols-2 divide-x divide-[#E6EBF1] dark:divide-[#27303E] rounded-[10px] border border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#1F2A37]/60 py-3.5 text-center">
            <div className="px-3">
              <span className="block text-xs font-medium text-gray-500 dark:text-gray-400">
                Doanh thu đã thu
              </span>
              <span className="mt-1 block text-lg font-bold text-[#111928] dark:text-white">
                ₫{deliveredRevenue.toLocaleString('vi-VN')}
              </span>
            </div>
            <div className="px-3">
              <span className="block text-xs font-medium text-gray-500 dark:text-gray-400">
                Tổng giá trị đơn hàng
              </span>
              <span className="mt-1 block text-lg font-bold text-primary">
                ₫{totalRevenue.toLocaleString('vi-VN')}
              </span>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Profit This Week Stacked Bar Chart */}
        <div className="col-span-12 xl:col-span-5 na-card p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-lg font-bold text-[#111928] dark:text-white mb-0.5">
                Hoạt động tuần này
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-0">
                Hoạt động cửa hàng & chuyển đổi trong tuần
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-[#111928] dark:text-gray-200">
                <span className="h-2.5 w-2.5 rounded-full bg-[#5750F1]" />
                Bán hàng
              </span>
              <span className="flex items-center gap-1.5 text-[#111928] dark:text-gray-200">
                <span className="h-2.5 w-2.5 rounded-full bg-[#0ABEF9]" />
                Doanh thu
              </span>
            </div>
          </div>

          <div className="flex items-end justify-between gap-3 h-[215px] pt-6 px-2 border-b border-[#E6EBF1] dark:border-[#27303E] pb-4">
            {weeklyBars.map((bar) => (
              <div key={bar.day} className="flex flex-col items-center flex-1 h-full justify-end group">
                <div className="w-full max-w-[26px] flex flex-col justify-end h-[160px] rounded-t-[6px] bg-[#F7F9FC] dark:bg-[#1F2A37] overflow-hidden p-0.5 gap-0.5">
                  <div
                    className="w-full rounded-t-[4px] bg-[#0ABEF9] transition-all duration-300 group-hover:opacity-90"
                    style={{ height: `${bar.revenue - bar.sales + 18}%` }}
                  />
                  <div
                    className="w-full rounded-b-[4px] bg-[#5750F1] transition-all duration-300 group-hover:bg-primary-hover"
                    style={{ height: `${bar.sales}%` }}
                  />
                </div>
                <span className="mt-2.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                  {bar.day}
                </span>
              </div>
            ))}
          </div>

          {/* Quick Module Links inside Profit Card Footer */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {secondaryStats.map((st) => (
              <Link
                key={st.label}
                to={st.to}
                className="rounded-[8px] border border-[#E6EBF1] dark:border-[#27303E] p-2.5 text-center hover:border-primary/40 transition-colors no-underline"
              >
                <div className="text-base font-bold text-[#111928] dark:text-white">{st.count}</div>
                <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400 truncate">
                  {st.label}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* ===================================================================
          ROW 3: Top Products Table (8 Cols) + Recent Contacts / Chats (4 Cols)
         =================================================================== */}
      <div className="grid grid-cols-12 gap-4 md:gap-6">
        {/* Top Products / Inventory Channel */}
        <div className="col-span-12 xl:col-span-8 na-card overflow-hidden">
          <div className="flex items-center justify-between px-6 py-5 border-b border-[#E6EBF1] dark:border-[#27303E]">
            <div>
              <h3 className="text-lg font-bold text-[#111928] dark:text-white mb-0.5">
                Sản phẩm nổi bật
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-0">
                Sản phẩm giá trị cao và tình trạng tồn kho
              </p>
            </div>
            <Link
              to="/admin/products"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Xem tất cả sản phẩm →
            </Link>
          </div>

          <div className="overflow-x-auto custom-brand-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="na-table-th pl-6">Tên sản phẩm</th>
                  <th className="na-table-th">Danh mục</th>
                  <th className="na-table-th">Giá bán</th>
                  <th className="na-table-th">Tồn kho</th>
                  <th className="na-table-th pr-6 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E]">
                {topProducts.map((product) => (
                  <tr
                    key={product.id}
                    className="hover:bg-[#F7F9FC] dark:hover:bg-[#182534] transition-colors"
                  >
                    <td className="py-3.5 pl-6 pr-4">
                      <div className="flex items-center gap-3.5">
                        <img
                          src={resolveImageUrl(product.imageUrl)}
                          alt={product.name}
                          className="h-11 w-11 rounded-[8px] object-cover border border-[#E6EBF1] dark:border-[#27303E] shrink-0"
                          onError={(e: any) => {
                            e.target.onerror = null;
                            e.target.src = 'https://placehold.co/60x60?text=Mac';
                          }}
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#111928] dark:text-white truncate max-w-[220px]">
                            {product.name}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {product.brand?.name || 'Chưa có thương hiệu'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-gray-600 dark:text-gray-300 whitespace-nowrap">
                      {product.category?.name || 'Chưa phân loại'}
                    </td>
                    <td className="px-4 py-3.5 text-sm font-semibold text-[#22AD5C] whitespace-nowrap">
                      ₫{Number(product.price || 0).toLocaleString('vi-VN')}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          product.stock > 5
                            ? 'bg-[#22AD5C]/10 text-[#22AD5C]'
                            : product.stock > 0
                            ? 'bg-amber-500/10 text-amber-600'
                            : 'bg-[#F23030]/10 text-[#F23030]'
                        }`}
                      >
                        Còn {product.stock}
                      </span>
                    </td>
                    <td className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">
                      <Link
                        to={`/admin/products/edit/${product.id}`}
                        className="inline-flex items-center rounded-[6px] border border-[#E6EBF1] dark:border-[#27303E] px-2.5 py-1 text-xs font-medium text-[#111928] dark:text-gray-200 hover:border-primary hover:text-primary transition-colors"
                      >
                        Sửa
                      </Link>
                    </td>
                  </tr>
                ))}
                {topProducts.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-sm text-gray-400">
                      Chưa có sản phẩm nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 4 Cols: Chats / Recent Customer Contacts (NextAdmin Chats Widget Style) */}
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
                Tất cả liên hệ →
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

          {/* Recent Orders Mini Feed */}
          {recentOrders.length > 0 && (
            <div className="mt-6 pt-5 border-t border-[#E6EBF1] dark:border-[#27303E]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Đơn hàng gần đây
                </span>
                <Link to="/admin/orders" className="text-xs font-semibold text-primary hover:underline">
                  Quản lý →
                </Link>
              </div>
              <div className="space-y-2.5">
                {recentOrders.slice(0, 3).map((ord) => (
                  <Link
                    key={ord.id}
                    to={`/admin/orders/${ord.id}`}
                    className="flex items-center justify-between text-xs hover:bg-[#F7F9FC] dark:hover:bg-[#1F2A37] p-2 -mx-2 rounded-[7px] no-underline"
                  >
                    <div>
                      <span className="font-bold text-[#111928] dark:text-white">#{ord.id}</span>
                      <span className="mx-1.5 text-gray-300">•</span>
                      <span className="text-gray-600 dark:text-gray-300 font-medium">{ord.customerName}</span>
                    </div>
                    <span className="font-semibold text-primary">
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
