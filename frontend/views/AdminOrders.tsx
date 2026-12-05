import { useEffect, useState, useMemo } from 'react';
import { Link } from '../lib/router';
import { getAdminTemplateOrders, getOrders, updateOrderStatus } from '../services/api';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';
import Pagination from '../components/Pagination';
import AdminTemplateOrders from './AdminTemplateOrders';

const statuses = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  SHIPPED: 'Đang giao hàng',
  DELIVERED: 'Đã giao hàng',
  CANCELLED: 'Đã hủy',
};

function AdminOrders() {
  const [activeTab, setActiveTab] = useState<'products' | 'templates'>('products');
  const [templateOrderStats, setTemplateOrderStats] = useState({ total: 0, newCount: 0 });
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const loadTemplateOrderCount = () => {
    getAdminTemplateOrders()
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        const newCount = list.filter(
          (o: any) => String(o.status || 'NEW').toUpperCase().trim() === 'NEW'
        ).length;
        setTemplateOrderStats({ total: list.length, newCount });
      })
      .catch(() => {});
  };

  const loadOrders = (silent = false) => {
    if (!silent) setLoading(true);
    getOrders()
      .then((response) => {
        const list = Array.isArray(response.data) ? response.data : [];
        list.sort((a, b) => {
          const dateA = new Date(a.orderDate || 0).getTime();
          const dateB = new Date(b.orderDate || 0).getTime();
          if (dateB !== dateA) return dateB - dateA;
          return (b.id || 0) - (a.id || 0);
        });
        setOrders(list);
      })
      .catch(() => setError('Không thể tải danh sách đơn hàng.'))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    loadOrders();
    loadTemplateOrderCount();
  }, []);

  const handleStatusChange = async (order, status) => {
    try {
      await updateOrderStatus(order.id, status);
      loadOrders(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể cập nhật trạng thái đơn hàng.');
    }
  };

  const filtered = useMemo(() => {
    const kw = keyword.toLowerCase().trim();
    return orders.filter((order: any) => {
      const matchKeyword =
        !kw ||
        String(order.id).includes(kw) ||
        (order.customerName && order.customerName.toLowerCase().includes(kw)) ||
        (order.email && order.email.toLowerCase().includes(kw));
      const matchStatus = statusFilter === 'ALL' || order.status === statusFilter;
      return matchKeyword && matchStatus;
    });
  }, [orders, keyword, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const validCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (validCurrentPage - 1) * pageSize;
  const paginatedOrders = useMemo(() => {
    return filtered.slice(startIndex, startIndex + pageSize);
  }, [filtered, startIndex, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const getOrderBadgeColor = (status: string) => {
    switch (status) {
      case 'DELIVERED':
        return 'bg-[#22AD5C]/10 text-[#22AD5C] border-[#22AD5C]/25';
      case 'CONFIRMED':
      case 'SHIPPED':
        return 'bg-primary/10 text-primary border-primary/25';
      case 'PENDING':
        return 'bg-amber-500/10 text-amber-600 border-amber-500/25';
      case 'CANCELLED':
      default:
        return 'bg-[#F23030]/10 text-[#F23030] border-[#F23030]/25';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <nav className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
            <Link to="/admin" className="hover:text-primary">Tổng quan</Link>
            <span>/</span>
            <span className="text-primary font-semibold">Đơn hàng</span>
          </nav>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white">Quản lý đơn hàng</h2>
        </div>

        {/* Tabs chuyển đổi giữa Đơn hàng sản phẩm & Đơn đặt Template */}
        <div className="inline-flex items-center rounded-xl border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === 'products'
                ? 'bg-primary text-white shadow-xs'
                : 'text-gray-600 dark:text-gray-300 hover:text-[#111928] dark:hover:text-white'
            }`}
          >
            <span>Đơn hàng sản phẩm</span>
            <span
              className={`px-2 py-0.5 text-xs rounded-full ${
                activeTab === 'products'
                  ? 'bg-white/20 text-white'
                  : 'bg-gray-100 dark:bg-[#1F2A37] text-gray-600 dark:text-gray-300'
              }`}
            >
              {orders.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('templates')}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === 'templates'
                ? 'bg-primary text-white shadow-xs'
                : 'text-gray-600 dark:text-gray-300 hover:text-[#111928] dark:hover:text-white'
            }`}
          >
            <span>Đơn đặt Template</span>
            <span
              className={`px-2 py-0.5 text-xs rounded-full ${
                activeTab === 'templates'
                  ? 'bg-white/20 text-white'
                  : templateOrderStats.newCount > 0
                  ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                  : 'bg-gray-100 dark:bg-[#1F2A37] text-gray-600 dark:text-gray-300'
              }`}
            >
              {templateOrderStats.total}
            </span>
          </button>
        </div>
      </div>

      {activeTab === 'templates' ? (
        <AdminTemplateOrders
          embedded
          onCountChange={(total, newCount) =>
            setTemplateOrderStats({ total, newCount })
          }
        />
      ) : (
        <>
          <ErrorMessage message={error} />

          <div className="na-card overflow-hidden">
        {/* Filter Header */}
        <div className="p-5 md:px-6 border-b border-[#E6EBF1] dark:border-[#27303E]">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8">
              <label className="na-label text-xs text-gray-500 dark:text-gray-400">Tìm kiếm đơn hàng</label>
              <input
                className="na-input py-2"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tìm theo mã đơn (#ID), tên khách hàng hoặc email..."
              />
            </div>
            <div className="md:col-span-4">
              <label className="na-label text-xs text-gray-500 dark:text-gray-400">Lọc theo trạng thái</label>
              <select
                className="na-select py-2"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Tất cả trạng thái ({orders.length})</option>
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {ORDER_STATUS_LABELS[status] || status}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <Loading />
        ) : (
          <>
            <div className="overflow-x-auto custom-brand-scrollbar">
              <table className="w-full min-w-[760px] text-sm text-left align-middle border-collapse">
                <thead>
                  <tr>
                    <th style={{ width: '90px' }} className="na-table-th pl-6">Mã đơn</th>
                    <th className="na-table-th min-w-[170px]">Khách hàng</th>
                    <th className="na-table-th">Ngày đặt</th>
                    <th className="na-table-th">Tổng tiền</th>
                    <th style={{ width: '175px' }} className="na-table-th">Trạng thái</th>
                    <th
                      style={{ width: '100px' }}
                      className="na-table-th text-right pr-6 sticky right-0 z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.04)]"
                    >
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E]">
                  {paginatedOrders.map((order: any) => (
                    <tr
                      key={order.id}
                      className="hover:bg-[#F7F9FC] dark:hover:bg-[#182534] transition-colors group"
                    >
                      <td className="py-3.5 pl-6 pr-4 whitespace-nowrap">
                        <span className="font-bold text-[#111928] dark:text-white">#{order.id}</span>
                      </td>
                      <td className="px-4 py-3.5 min-w-[170px] max-w-[240px]">
                        <div
                          className="font-semibold text-[#111928] dark:text-white truncate"
                          title={order.customerName}
                        >
                          {order.customerName}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 truncate" title={order.email}>
                          {order.email}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                        {new Date(order.orderDate).toLocaleString('vi-VN')}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[#22AD5C] whitespace-nowrap">
                        ₫{Number(order.totalAmount).toLocaleString('vi-VN')}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <select
                          className={`w-full px-3 py-1.5 text-xs font-semibold border rounded-full focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60 cursor-pointer ${getOrderBadgeColor(
                            order.status
                          )}`}
                          value={order.status}
                          onChange={(e) => handleStatusChange(order, e.target.value)}
                          disabled={order.status === 'CANCELLED'}
                        >
                          {statuses.map((status) => (
                            <option
                              key={status}
                              value={status}
                              className="bg-white dark:bg-[#122031] text-[#111928] dark:text-white"
                            >
                              {ORDER_STATUS_LABELS[status] || status}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap sticky right-0 bg-white dark:bg-[#122031] group-hover:bg-[#F7F9FC] dark:group-hover:bg-[#182534] transition-colors z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.04)]">
                        <Link
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-[7px] bg-primary/10 text-primary hover:bg-primary hover:text-white transition-colors"
                          to={`/admin/orders/${order.id}`}
                        >
                          Chi tiết
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-gray-500 dark:text-gray-400">
                        Không tìm thấy đơn hàng nào.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {filtered.length > 0 && (
              <div className="border-t border-[#E6EBF1] dark:border-[#27303E] p-4 md:px-6 bg-white dark:bg-[#122031]">
                <Pagination
                  currentPage={validCurrentPage}
                  totalItems={filtered.length}
                  pageSize={pageSize}
                  onPageChange={(p) => setCurrentPage(p)}
                  onPageSizeChange={(newSize) => {
                    setPageSize(newSize);
                    setCurrentPage(1);
                  }}
                  pageSizeOptions={[5, 10, 20, 50, 100]}
                  itemLabel="đơn hàng"
                />
              </div>
            )}
          </>
        )}
      </div>
        </>
      )}
    </div>
  );
}

export default AdminOrders;
