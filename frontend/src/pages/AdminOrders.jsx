import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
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
        // Sắp xếp đơn hàng mới nhất lên đầu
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
    <main className="container py-5">
      <div className="mb-4">
        <h1 className="section-title mb-1">Order Management</h1>
        <p className="text-secondary mb-0">Xem và quản lý trạng thái các đơn hàng.</p>
      </div>

      <ErrorMessage message={error} />

      {/* Bộ lọc tìm kiếm & Trạng thái */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-12 col-md-8">
              <label className="form-label small fw-medium text-secondary">Tìm kiếm đơn hàng</label>
              <input
                className="form-control"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tìm theo mã đơn (#ID), tên khách hàng hoặc email..."
              />
            </div>
            <div className="col-12 col-md-4">
              <label className="form-label small fw-medium text-secondary">Lọc theo trạng thái</label>
              <select
                className="form-select"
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
        <div className="bg-white rounded-4 shadow-sm overflow-hidden">
          <div className="table-responsive">
            <table className="table align-middle mb-0 table-hover">
              <thead className="table-light">
                <tr>
                  <th style={{ width: '80px' }}>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th style={{ width: '170px' }}>Status</th>
                  <th style={{ width: '90px' }} className="text-center">Details</th>
                </tr>
              </thead>
              <tbody>
                {paginatedOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <span className="fw-bold text-dark">#{order.id}</span>
                    </td>
                    <td>
                      <div className="fw-semibold">{order.customerName}</div>
                      <div className="small text-secondary">{order.email}</div>
                    </td>
                    <td>{new Date(order.orderDate).toLocaleString()}</td>
                    <td className="fw-semibold text-primary">
                      ₫{Number(order.totalAmount).toLocaleString('vi-VN')}
                    </td>
                    <td>
                      <select
                        className="form-select form-select-sm"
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
                    <td className="text-center">
                      <Link className="btn btn-sm btn-outline-primary" to={`/admin/orders/${order.id}`}>
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan="6" className="text-center py-4 text-secondary">
                      Không tìm thấy đơn hàng nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {filtered.length > 0 && (
            <div className="border-top p-3 bg-white">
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
