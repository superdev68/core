import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { Link } from '../../lib/router';
import { OrderStatusStat } from '../../types';

interface OrderStatusCardProps {
  stats: OrderStatusStat[];
  secondaryStats: { label: string; count: number; to: string }[];
}

const STATUS_META: Record<string, { label: string; color: string; badgeClass: string }> = {
  PENDING: {
    label: 'Chờ xác nhận',
    color: '#F59E0B',
    badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
  },
  CONFIRMED: {
    label: 'Đã xác nhận',
    color: '#0EA5E9',
    badgeClass: 'bg-sky-500/10 text-sky-600 dark:text-sky-400'
  },
  SHIPPED: {
    label: 'Đang giao',
    color: '#5750F1',
    badgeClass: 'bg-[#5750F1]/10 text-[#5750F1]'
  },
  DELIVERED: {
    label: 'Đã giao',
    color: '#22AD5C',
    badgeClass: 'bg-[#22AD5C]/10 text-[#22AD5C]'
  },
  CANCELLED: {
    label: 'Đã hủy',
    color: '#F23030',
    badgeClass: 'bg-[#F23030]/10 text-[#F23030]'
  }
};

export default function OrderStatusCard({ stats, secondaryStats }: OrderStatusCardProps) {
  const totalOrders = stats.reduce((acc, s) => acc + (s.count || 0), 0);
  const chartData = stats
    .filter((s) => s.count > 0)
    .map((s) => ({
      ...s,
      displayName: STATUS_META[s.status]?.label || s.status,
      color: STATUS_META[s.status]?.color || '#9CA3AF'
    }));

  return (
    <div className="col-span-12 xl:col-span-4 na-card p-6 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-lg font-bold text-[#111928] dark:text-white mb-0.5">
              Đơn hàng theo trạng thái
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-0">
              Tổng cộng {totalOrders.toLocaleString('vi-VN')} đơn hàng
            </p>
          </div>
          <Link to="/admin/orders" className="text-xs font-semibold text-primary hover:underline">
            Chi tiết →
          </Link>
        </div>

        {/* Donut Chart */}
        <div className="h-[180px] w-full relative">
          {totalOrders === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-gray-400">
              Chưa có đơn hàng nào.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="count"
                  nameKey="displayName"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={2}
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: any, name: any) => [`${value} đơn`, name]}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E6EBF1',
                    fontSize: '12px'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Status Breakdown List */}
        <div className="mt-3 space-y-2">
          {stats.map((item) => {
            const meta = STATUS_META[item.status] || {
              label: item.status,
              color: '#9CA3AF',
              badgeClass: 'bg-gray-100 text-gray-600'
            };
            return (
              <div
                key={item.status}
                className="flex items-center justify-between text-xs py-1 border-b border-[#E6EBF1]/60 dark:border-[#27303E]/60 last:border-b-0"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: meta.color }}
                  />
                  <span className="font-medium text-[#111928] dark:text-gray-200 truncate">
                    {meta.label}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-gray-400 dark:text-gray-500">
                    ₫{Math.round(Number(item.totalAmount) || 0).toLocaleString('vi-VN')}
                  </span>
                  <span className={`inline-flex rounded-full px-2 py-0.5 font-semibold ${meta.badgeClass}`}>
                    {item.count} ({item.percentage}%)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Module Links */}
      <div className="mt-5 pt-4 border-t border-[#E6EBF1] dark:border-[#27303E] grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-2">
        {secondaryStats.map((st) => (
          <Link
            key={st.label}
            to={st.to}
            className="rounded-[8px] border border-[#E6EBF1] dark:border-[#27303E] p-2 text-center hover:border-primary/40 transition-colors no-underline"
          >
            <div className="text-sm font-bold text-[#111928] dark:text-white">{st.count}</div>
            <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400 truncate">
              {st.label}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
