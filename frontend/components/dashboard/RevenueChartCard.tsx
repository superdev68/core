import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { RevenueChartData, RevenueGranularity } from '../../types';

interface RevenueChartCardProps {
  data: RevenueChartData | null;
  loading: boolean;
  granularity: RevenueGranularity;
  year: number;
  month: number;
  onGranularityChange: (g: RevenueGranularity) => void;
  onYearChange: (y: number) => void;
  onMonthChange: (m: number) => void;
}

const GRANULARITY_TABS: { value: RevenueGranularity; label: string }[] = [
  { value: 'day', label: 'Theo ngày' },
  { value: 'month', label: 'Theo tháng' },
  { value: 'quarter', label: 'Theo quý' },
  { value: 'year', label: 'Theo năm' }
];

const formatVnd = (value: number) => `₫${Math.round(Number(value) || 0).toLocaleString('vi-VN')}`;

const formatAxisShort = (value: number) => {
  const num = Number(value) || 0;
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)}B`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(0)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(0)}K`;
  return String(num);
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  return (
    <div className="rounded-[10px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] px-3.5 py-2.5 shadow-lg text-xs">
      <div className="font-bold text-[#111928] dark:text-white mb-1.5">{label}</div>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-gray-500 dark:text-gray-300">
            <span className="h-2 w-2 rounded-full bg-[#5750F1]" />
            Thực thu (Đã giao):
          </span>
          <span className="font-semibold text-[#111928] dark:text-white">
            {formatVnd(row?.deliveredRevenue || 0)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-gray-500 dark:text-gray-300">
            <span className="h-2 w-2 rounded-full bg-[#0ABEF9]" />
            Tổng đơn hợp lệ:
          </span>
          <span className="font-semibold text-[#111928] dark:text-white">
            {formatVnd(row?.grossRevenue || 0)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 pt-1 border-t border-[#E6EBF1] dark:border-[#27303E]">
          <span className="text-gray-500 dark:text-gray-400">Số đơn hàng:</span>
          <span className="font-semibold text-[#22AD5C]">{row?.orderCount || 0} đơn</span>
        </div>
      </div>
    </div>
  );
};

export default function RevenueChartCard({
  data,
  loading,
  granularity,
  year,
  month,
  onGranularityChange,
  onYearChange,
  onMonthChange
}: RevenueChartCardProps) {
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 6 }, (_, i) => currentYear - i);
  const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1);
  const points = data?.points || [];
  const useBarChart = granularity === 'quarter' || granularity === 'year';

  return (
    <div className="col-span-12 xl:col-span-8 na-card p-6 flex flex-col justify-between">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h3 className="text-lg font-bold text-[#111928] dark:text-white mb-0.5">
            Biểu đồ doanh thu
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-0">
            So sánh doanh thu thực thu (đã giao) và tổng giá trị đơn hợp lệ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Granularity Switcher */}
          <div className="inline-flex items-center rounded-[7px] bg-[#F7F9FC] dark:bg-[#1F2A37] p-1 border border-[#E6EBF1] dark:border-[#27303E]">
            {GRANULARITY_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => onGranularityChange(tab.value)}
                className={`rounded-[5px] px-2.5 py-1 text-xs font-semibold transition-colors ${
                  granularity === tab.value
                    ? 'bg-white dark:bg-[#122031] text-[#111928] dark:text-white shadow-xs'
                    : 'text-gray-500 dark:text-gray-400 hover:text-[#111928] dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Month selector (only for day mode) */}
          {granularity === 'day' && (
            <select
              value={month}
              onChange={(e) => onMonthChange(Number(e.target.value))}
              aria-label="Chọn tháng"
              className="rounded-[7px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-2.5 py-1.5 text-xs font-semibold text-[#111928] dark:text-white outline-none focus:border-primary"
            >
              {monthOptions.map((m) => (
                <option key={m} value={m}>
                  Tháng {m}
                </option>
              ))}
            </select>
          )}

          {/* Year selector */}
          <select
            value={year}
            onChange={(e) => onYearChange(Number(e.target.value))}
            aria-label="Chọn năm"
            className="rounded-[7px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-2.5 py-1.5 text-xs font-semibold text-[#111928] dark:text-white outline-none focus:border-primary"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                Năm {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Chart Area */}
      <div className="relative h-[280px] w-full">
        {loading ? (
          <div className="flex h-full items-center justify-center text-xs text-gray-400">
            Đang tải dữ liệu biểu đồ...
          </div>
        ) : points.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-gray-400">
            Chưa có dữ liệu doanh thu trong giai đoạn này.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {useBarChart ? (
              <BarChart data={points} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#E6EBF1" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#9CA3AF', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatAxisShort}
                  tick={{ fill: '#9CA3AF', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                  formatter={(value) =>
                    value === 'deliveredRevenue' ? 'Thực thu (Đã giao)' : 'Tổng đơn hợp lệ'
                  }
                />
                <Bar
                  dataKey="grossRevenue"
                  name="grossRevenue"
                  fill="#0ABEF9"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                />
                <Bar
                  dataKey="deliveredRevenue"
                  name="deliveredRevenue"
                  fill="#5750F1"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            ) : (
              <AreaChart data={points} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revDeliveredGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#5750F1" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#5750F1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="revGrossGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ABEF9" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#0ABEF9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#E6EBF1" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#9CA3AF', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  interval={granularity === 'day' ? 2 : 0}
                />
                <YAxis
                  tickFormatter={formatAxisShort}
                  tick={{ fill: '#9CA3AF', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                  formatter={(value) =>
                    value === 'deliveredRevenue' ? 'Thực thu (Đã giao)' : 'Tổng đơn hợp lệ'
                  }
                />
                <Area
                  type="monotone"
                  dataKey="grossRevenue"
                  name="grossRevenue"
                  stroke="#0ABEF9"
                  strokeWidth={2.4}
                  fill="url(#revGrossGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="deliveredRevenue"
                  name="deliveredRevenue"
                  stroke="#5750F1"
                  strokeWidth={2.8}
                  fill="url(#revDeliveredGrad)"
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        )}
      </div>

      {/* Period Summary Footer */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E6EBF1] dark:divide-[#27303E] rounded-[10px] border border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#1F2A37]/60 py-3 text-center">
        <div className="px-3 py-1">
          <span className="block text-xs font-medium text-gray-500 dark:text-gray-400">
            Thực thu trong kỳ
          </span>
          <span className="mt-1 block text-base font-bold text-[#5750F1]">
            {formatVnd(data?.totalDeliveredRevenue || 0)}
          </span>
        </div>
        <div className="px-3 py-1">
          <span className="block text-xs font-medium text-gray-500 dark:text-gray-400">
            Tổng đơn hợp lệ (GMV)
          </span>
          <span className="mt-1 block text-base font-bold text-[#111928] dark:text-white">
            {formatVnd(data?.totalGrossRevenue || 0)}
          </span>
        </div>
        <div className="px-3 py-1">
          <span className="block text-xs font-medium text-gray-500 dark:text-gray-400">
            Đơn hàng hợp lệ
          </span>
          <span className="mt-1 block text-base font-bold text-[#22AD5C]">
            {(data?.totalOrders || 0).toLocaleString('vi-VN')} đơn
          </span>
        </div>
      </div>
    </div>
  );
}
