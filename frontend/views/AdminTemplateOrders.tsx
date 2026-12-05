import { useEffect, useMemo, useState } from 'react';
import { Link } from '../lib/router';
import {
  deleteTemplateOrder,
  getAdminTemplateOrders,
  updateTemplateOrderStatus,
} from '../services/api';
import Loading from '../components/Loading';
import ToastNotify, { useToast } from '../components/ToastNotify';
import Pagination from '../components/Pagination';
import ConfirmModal from '../components/ConfirmModal';

const STATUS_CONFIG: Record<string, { label: string; pillClass: string; dotClass: string }> = {
  NEW: {
    label: 'Mới nhận',
    pillClass: 'status-select-pill status-TEMPLATE_NEW',
    dotClass: 'bg-sky-500',
  },
  CONTACTED: {
    label: 'Đã liên hệ',
    pillClass: 'status-select-pill status-CONTACTED',
    dotClass: 'bg-amber-500',
  },
  COMPLETED: {
    label: 'Hoàn tất',
    pillClass: 'status-select-pill status-COMPLETED',
    dotClass: 'bg-[#22AD5C]',
  },
  CANCELLED: {
    label: 'Đã hủy',
    pillClass: 'status-select-pill status-CANCELLED',
    dotClass: 'bg-[#F23030]',
  },
};

const STATUS_KEYS = ['NEW', 'CONTACTED', 'COMPLETED', 'CANCELLED'];

const normalizeStatus = (status?: string) => {
  if (!status) return 'NEW';
  const s = String(status).toUpperCase().trim();
  if (s === 'CANCELED') return 'CANCELLED';
  if (STATUS_CONFIG[s]) return s;
  return 'NEW';
};

const formatTemplatePrice = (price?: number, currency = 'USD') => {
  const num = Number(price || 0);
  if (num <= 0) return 'Miễn phí';
  const cur = (currency || 'USD').toUpperCase();
  if (cur === 'VND') {
    return `${num.toLocaleString('vi-VN')} ₫`;
  }
  if (cur === 'EUR') {
    return `€${num.toLocaleString('en-US')}`;
  }
  return `$${num.toLocaleString('en-US')}`;
};

const formatDate = (dateStr?: string) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())} - ${pad(d.getDate())}/${pad(
      d.getMonth() + 1
    )}/${d.getFullYear()}`;
  } catch {
    return dateStr;
  }
};

interface AdminTemplateOrdersProps {
  embedded?: boolean;
  onCountChange?: (total: number, newCount: number) => void;
}

function AdminTemplateOrders({ embedded = false, onCountChange }: AdminTemplateOrdersProps) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [orderToDelete, setOrderToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { notify, showNotify, closeNotify } = useToast();

  const loadOrders = (silent = false) => {
    if (!silent) setLoading(true);
    getAdminTemplateOrders()
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        setOrders(list);
        if (onCountChange) {
          const newCount = list.filter((o) => normalizeStatus(o.status) === 'NEW').length;
          onCountChange(list.length, newCount);
        }
      })
      .catch(() => showNotify('Không thể tải danh sách đơn đặt template.', 'error'))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const counts = useMemo(() => {
    const res: Record<string, number> = {
      ALL: orders.length,
      NEW: 0,
      CONTACTED: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };
    orders.forEach((o) => {
      const st = normalizeStatus(o.status);
      if (res[st] !== undefined) res[st]++;
    });
    return res;
  }, [orders]);

  const filtered = useMemo(() => {
    const kw = keyword.toLowerCase().trim();
    return orders.filter((order) => {
      const matchKeyword =
        !kw ||
        String(order.id).includes(kw) ||
        (order.templateTitle && order.templateTitle.toLowerCase().includes(kw)) ||
        (order.customerName && order.customerName.toLowerCase().includes(kw)) ||
        (order.phone && order.phone.toLowerCase().includes(kw)) ||
        (order.email && order.email.toLowerCase().includes(kw)) ||
        (order.note && order.note.toLowerCase().includes(kw));
      const matchStatus =
        statusFilter === 'ALL' || normalizeStatus(order.status) === statusFilter;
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

  const handleStatusChange = async (id: number, nextStatus: string) => {
    setUpdatingId(id);
    try {
      await updateTemplateOrderStatus(id, nextStatus);
      setOrders((prev) => {
        const updated = prev.map((o) => (o.id === id ? { ...o, status: nextStatus } : o));
        if (onCountChange) {
          const newCount = updated.filter((o) => normalizeStatus(o.status) === 'NEW').length;
          onCountChange(updated.length, newCount);
        }
        return updated;
      });
      if (selectedOrder && selectedOrder.id === id) {
        setSelectedOrder((prev: any) => (prev ? { ...prev, status: nextStatus } : prev));
      }
      showNotify(
        `Đã chuyển đơn #${id} sang "${STATUS_CONFIG[nextStatus]?.label || nextStatus}".`,
        'success'
      );
    } catch (err: any) {
      showNotify(
        err?.response?.data?.message || 'Không thể cập nhật trạng thái đơn đặt template.',
        'error'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!orderToDelete) return;
    setIsDeleting(true);
    try {
      await deleteTemplateOrder(orderToDelete.id);
      showNotify(`Đã xóa đơn đặt template #${orderToDelete.id}.`, 'success');
      if (selectedOrder && selectedOrder.id === orderToDelete.id) {
        setSelectedOrder(null);
      }
      setOrderToDelete(null);
      loadOrders(true);
    } catch (err: any) {
      showNotify(
        err?.response?.data?.message || 'Không thể xóa đơn đặt template.',
        'error'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {!embedded && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <nav className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
              <Link to="/admin" className="hover:text-primary">
                Tổng quan
              </Link>
              <span>/</span>
              <Link to="/admin/templates" className="hover:text-primary">
                Templates
              </Link>
              <span>/</span>
              <span className="text-primary font-semibold">Đơn đặt Template</span>
            </nav>
            <h2 className="text-2xl font-bold text-[#111928] dark:text-white">
              Quản lý đơn đặt Template
            </h2>
          </div>
          <button
            type="button"
            onClick={() => loadOrders()}
            className="px-4 py-2 text-sm font-semibold rounded-xl border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-[#1F2A37] transition-colors self-start sm:self-auto"
          >
            Làm mới
          </button>
        </div>
      )}

      <ToastNotify notify={notify} onClose={closeNotify} />

      {/* KPI / Quick Filter Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div
          onClick={() => {
            setStatusFilter('ALL');
            setCurrentPage(1);
          }}
          className={`rounded-xl shadow-sm p-4 cursor-pointer transition-all border ${
            statusFilter === 'ALL'
              ? 'border-primary bg-blue-50 dark:bg-primary/15'
              : 'border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-500 dark:text-gray-400 font-semibold">
              Tất cả đơn
            </span>
            <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-gray-600 dark:bg-gray-500 text-white">
              {counts.ALL}
            </span>
          </div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">{counts.ALL}</div>
        </div>

        <div
          onClick={() => {
            setStatusFilter('NEW');
            setCurrentPage(1);
          }}
          className={`rounded-xl shadow-sm p-4 cursor-pointer transition-all border ${
            statusFilter === 'NEW'
              ? 'border-sky-500 bg-sky-50 dark:bg-sky-500/15'
              : 'border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-sky-700 dark:text-sky-400 font-semibold">
              Mới nhận
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
          </div>
          <div className="text-2xl font-bold text-sky-700 dark:text-sky-400">{counts.NEW}</div>
        </div>

        <div
          onClick={() => {
            setStatusFilter('CONTACTED');
            setCurrentPage(1);
          }}
          className={`rounded-xl shadow-sm p-4 cursor-pointer transition-all border ${
            statusFilter === 'CONTACTED'
              ? 'border-amber-500 bg-amber-50 dark:bg-amber-500/15'
              : 'border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-amber-700 dark:text-amber-400 font-semibold">
              Đã liên hệ
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-700 dark:text-amber-400">
            {counts.CONTACTED}
          </div>
        </div>

        <div
          onClick={() => {
            setStatusFilter('COMPLETED');
            setCurrentPage(1);
          }}
          className={`rounded-xl shadow-sm p-4 cursor-pointer transition-all border ${
            statusFilter === 'COMPLETED'
              ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15'
              : 'border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
              Hoàn tất
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {counts.COMPLETED}
          </div>
        </div>

        <div
          onClick={() => {
            setStatusFilter('CANCELLED');
            setCurrentPage(1);
          }}
          className={`rounded-xl shadow-sm p-4 cursor-pointer transition-all border ${
            statusFilter === 'CANCELLED'
              ? 'border-red-500 bg-red-50 dark:bg-red-500/15'
              : 'border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-red-600 dark:text-red-400 font-semibold">Đã hủy</span>
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
          </div>
          <div className="text-2xl font-bold text-red-600 dark:text-red-400">
            {counts.CANCELLED}
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="na-card overflow-hidden">
        <div className="p-5 md:px-6 border-b border-[#E6EBF1] dark:border-[#27303E]">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8">
              <label className="na-label text-xs text-gray-500 dark:text-gray-400">
                Tìm kiếm đơn đặt template
              </label>
              <input
                className="na-input py-2"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tìm theo mã đơn (#ID), tên template, SĐT, họ tên, email hoặc ghi chú..."
              />
            </div>
            <div className="md:col-span-4">
              <label className="na-label text-xs text-gray-500 dark:text-gray-400">
                Lọc theo trạng thái
              </label>
              <select
                className="na-select py-2"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Tất cả trạng thái ({counts.ALL})</option>
                {STATUS_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {STATUS_CONFIG[key].label} ({counts[key]})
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
              <table className="w-full min-w-[1060px] text-sm text-left align-middle border-collapse">
                <thead>
                  <tr>
                    <th className="na-table-th pl-6 whitespace-nowrap w-[85px]">
                      Mã đơn
                    </th>
                    <th className="na-table-th min-w-[210px] whitespace-nowrap">Template</th>
                    <th className="na-table-th whitespace-nowrap">Giá</th>
                    <th className="na-table-th min-w-[180px] whitespace-nowrap">Khách hàng</th>
                    <th className="na-table-th min-w-[160px] whitespace-nowrap">Ghi chú</th>
                    <th className="na-table-th whitespace-nowrap">Thời gian</th>
                    <th className="na-table-th min-w-[155px] whitespace-nowrap">
                      Trạng thái
                    </th>
                    <th
                      className="na-table-th text-right pr-6 whitespace-nowrap w-[140px] sticky right-0 z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.04)]"
                    >
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E]">
                  {paginatedOrders.map((order) => {
                    const st = normalizeStatus(order.status);
                    const cfg = STATUS_CONFIG[st] || STATUS_CONFIG.NEW;
                    return (
                      <tr
                        key={order.id}
                        className="hover:bg-[#F7F9FC] dark:hover:bg-[#182534] transition-colors group"
                      >
                        <td className="py-3.5 pl-6 pr-4 whitespace-nowrap">
                          <span className="font-bold text-[#111928] dark:text-white">
                            #{order.id}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 max-w-[240px]">
                          <div
                            className="font-semibold text-[#111928] dark:text-white truncate"
                            title={order.templateTitle}
                          >
                            {order.templateTitle}
                          </div>
                          {order.templateId && (
                            <Link
                              to={`/admin/templates/edit/${order.templateId}`}
                              className="text-xs text-primary hover:underline"
                            >
                              Template #{order.templateId}
                            </Link>
                          )}
                        </td>
                        <td className="px-4 py-3.5 font-bold text-[#22AD5C] whitespace-nowrap">
                          {formatTemplatePrice(order.price, order.currency)}
                        </td>
                        <td className="px-4 py-3.5 max-w-[220px]">
                          <div className="font-semibold text-[#111928] dark:text-white truncate">
                            {order.customerName || 'Khách vãng lai'}
                          </div>
                          <div className="text-xs text-primary font-medium">
                            <a href={`tel:${order.phone}`} className="hover:underline">
                              {order.phone}
                            </a>
                          </div>
                          {order.email && (
                            <div
                              className="text-xs text-gray-500 dark:text-gray-400 truncate"
                              title={order.email}
                            >
                              <a href={`mailto:${order.email}`} className="hover:underline">
                                {order.email}
                              </a>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 max-w-[200px]">
                          {order.note ? (
                            <div
                              onClick={() => setSelectedOrder(order)}
                              className="text-xs text-gray-600 dark:text-gray-300 truncate cursor-pointer hover:text-primary"
                              title={order.note}
                            >
                              {order.note}
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-gray-600 dark:text-gray-300 whitespace-nowrap">
                          {formatDate(order.createdAt)}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap min-w-[155px]">
                          <div className="inline-flex items-center">
                            <select
                              className={`${cfg.pillClass} !min-w-[132px]`}
                              value={st}
                              disabled={updatingId === order.id}
                              onChange={(e) => handleStatusChange(order.id, e.target.value)}
                              title="Chọn để đổi trạng thái"
                            >
                              {STATUS_KEYS.map((key) => (
                                <option key={key} value={key}>
                                  {STATUS_CONFIG[key].label}
                                </option>
                              ))}
                            </select>
                            {updatingId === order.id && (
                              <span
                                className="inline-block w-3.5 h-3.5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin ml-2"
                                title="Đang cập nhật..."
                              />
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap sticky right-0 bg-white dark:bg-[#122031] group-hover:bg-[#F7F9FC] dark:group-hover:bg-[#182534] transition-colors z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.04)]">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(order)}
                              className="px-2.5 py-1.5 text-xs font-semibold rounded-[7px] bg-primary/10 text-primary hover:bg-primary hover:text-white transition-colors"
                            >
                              Chi tiết
                            </button>
                            <button
                              type="button"
                              onClick={() => setOrderToDelete(order)}
                              className="px-2.5 py-1.5 text-xs font-semibold rounded-[7px] bg-[#F23030]/10 text-[#F23030] hover:bg-[#F23030] hover:text-white transition-colors"
                            >
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr>
                      <td
                        colSpan={8}
                        className="text-center py-12 text-gray-500 dark:text-gray-400"
                      >
                        Chưa có đơn đặt template nào phù hợp.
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
                  itemLabel="đơn đặt template"
                />
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal chi tiết đơn đặt template */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedOrder(null);
          }}
        >
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#122031] border border-[#E6EBF1] dark:border-[#27303E] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6EBF1] dark:border-[#27303E]">
              <div>
                <h3 className="text-lg font-bold text-[#111928] dark:text-white">
                  Chi tiết đơn đặt Template #{selectedOrder.id}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Đặt lúc: {formatDate(selectedOrder.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-8 h-8 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-[#1F2A37] flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div className="rounded-xl bg-[#F7F9FC] dark:bg-[#182534] border border-[#E6EBF1] dark:border-[#27303E] p-4 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-gray-500 dark:text-gray-400">Template</span>
                  <span className="font-semibold text-[#111928] dark:text-white text-right">
                    {selectedOrder.templateTitle}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-gray-500 dark:text-gray-400">Giá</span>
                  <span className="font-bold text-[#22AD5C]">
                    {formatTemplatePrice(selectedOrder.price, selectedOrder.currency)}
                  </span>
                </div>
                {selectedOrder.templateId && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-gray-500 dark:text-gray-400">Mã Template</span>
                    <Link
                      to={`/admin/templates/edit/${selectedOrder.templateId}`}
                      className="text-primary hover:underline font-medium"
                      onClick={() => setSelectedOrder(null)}
                    >
                      #{selectedOrder.templateId} (Mở chỉnh sửa)
                    </Link>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#E6EBF1] dark:border-[#27303E] p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Khách hàng</div>
                  <div className="font-semibold text-[#111928] dark:text-white">
                    {selectedOrder.customerName || 'Khách vãng lai'}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E6EBF1] dark:border-[#27303E] p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Số điện thoại</div>
                  <a
                    href={`tel:${selectedOrder.phone}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {selectedOrder.phone}
                  </a>
                </div>
                <div className="rounded-xl border border-[#E6EBF1] dark:border-[#27303E] p-3 sm:col-span-2">
                  <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Email</div>
                  {selectedOrder.email ? (
                    <a
                      href={`mailto:${selectedOrder.email}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {selectedOrder.email}
                    </a>
                  ) : (
                    <span className="text-gray-400">—</span>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-[#E6EBF1] dark:border-[#27303E] p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Ghi chú</div>
                <div className="text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                  {selectedOrder.note || 'Không có ghi chú.'}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  Trạng thái xử lý
                </span>
                <select
                  className={`${
                    (STATUS_CONFIG[normalizeStatus(selectedOrder.status)] || STATUS_CONFIG.NEW)
                      .pillClass
                  } !min-w-[136px]`}
                  value={normalizeStatus(selectedOrder.status)}
                  disabled={updatingId === selectedOrder.id}
                  onChange={(e) => handleStatusChange(selectedOrder.id, e.target.value)}
                >
                  {STATUS_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {STATUS_CONFIG[key].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#182534]">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-2 text-sm font-semibold rounded-xl border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-[#1F2A37]"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!orderToDelete}
        title="Xác nhận xóa đơn đặt template"
        message={
          orderToDelete
            ? `Bạn có chắc muốn xóa đơn đặt template #${orderToDelete.id} (${orderToDelete.templateTitle} - ${orderToDelete.phone})?`
            : ''
        }
        confirmText="Xóa đơn"
        cancelText="Hủy"
        loading={isDeleting}
        onConfirm={confirmDelete}
        onClose={() => !isDeleting && setOrderToDelete(null)}
      />
    </div>
  );
}

export default AdminTemplateOrders;
