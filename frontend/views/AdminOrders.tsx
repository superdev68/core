import { useEffect, useState, useMemo } from 'react';
import { Link } from '../lib/router';
import { getOrders, updateOrderStatus } from '../services/api';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';
import Pagination from '../components/Pagination';

const statuses = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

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
      .catch(() => setError('Could not load orders.'))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleStatusChange = async (order, status) => {
    try {
      await updateOrderStatus(order.id, status);
      loadOrders(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update order status.');
    }
  };

  const filtered = useMemo(() => {
    const kw = keyword.toLowerCase().trim();
    return orders.filter((order) => {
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

  return (
    <main className="container py-10">
      <div className="mb-6">
        <h1 className="section-title text-3xl mb-1">Order Management</h1>
        <p className="text-gray-500 mb-0">Xem và quản lý trạng thái các đơn hàng.</p>
      </div>

      <ErrorMessage message={error} />

      {/* Bộ lọc tìm kiếm & Trạng thái */}
      <div className="bg-white rounded-2xl border-0 shadow-sm mb-6">
        <div className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8">
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Tìm kiếm đơn hàng</label>
              <input
                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tìm theo mã đơn (#ID), tên khách hàng hoặc email..."
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Lọc theo trạng thái</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Tất cả trạng thái</option>
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : (
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto custom-brand-scrollbar">
            <table className="w-full min-w-[760px] text-sm text-left align-middle">
              <thead className="bg-gray-50 text-gray-700 border-b border-gray-200 whitespace-nowrap">
                <tr>
                  <th style={{ width: '80px' }} className="px-4 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold min-w-[150px] max-w-[220px]">Customer</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th style={{ width: '170px' }} className="px-4 py-3 font-semibold">Status</th>
                  <th
                    style={{ width: '90px' }}
                    className="px-4 py-3 font-semibold text-center whitespace-nowrap sticky right-0 bg-gray-50 z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.06)]"
                  >
                    Details
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paginatedOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50/80 transition-colors group">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-bold text-gray-900">#{order.id}</span>
                    </td>
                    <td className="px-4 py-3 min-w-[150px] max-w-[220px]">
                      <div className="font-semibold text-gray-900 truncate" title={order.customerName}>
                        {order.customerName}
                      </div>
                      <div className="text-xs text-gray-500 truncate" title={order.email}>
                        {order.email}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap">
                      {new Date(order.orderDate).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-semibold text-primary whitespace-nowrap">
                      ₫{Number(order.totalAmount).toLocaleString('vi-VN')}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <select
                        className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary disabled:bg-gray-100 disabled:text-gray-400"
                        value={order.status}
                        onChange={(e) => handleStatusChange(order, e.target.value)}
                        disabled={order.status === 'CANCELLED'}
                      >
                        {statuses.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap sticky right-0 bg-white group-hover:bg-[#f9fafb] z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.06)]">
                      <Link
                        className="inline-block px-3 py-1.5 text-xs font-medium rounded-xl border border-primary text-primary hover:bg-primary hover:text-white transition-colors"
                        to={`/admin/orders/${order.id}`}
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-gray-500">
                      Không tìm thấy đơn hàng nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {filtered.length > 0 && (
            <div className="border-t border-gray-100 p-4 bg-white">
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
        </div>
      )}
    </main>
  );
}

export default AdminOrders;
