import { useEffect, useState } from 'react';
import { Link, useParams } from '../lib/router';
import { getOrder, updateOrderStatus } from '../services/api';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';

const statuses = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  SHIPPED: 'Đang giao hàng',
  DELIVERED: 'Đã giao hàng',
  CANCELLED: 'Đã hủy',
};

function AdminOrderDetails() {
  const { id } = useParams();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getOrder(id)
      .then((response) => setOrder(response.data))
      .catch(() => setError('Không tìm thấy đơn hàng.'))
      .finally(() => setLoading(false));
  }, [id]);

  const changeStatus = async (status) => {
    try {
      const response = await updateOrderStatus(id, status);
      setOrder(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể cập nhật trạng thái đơn hàng.');
    }
  };

  if (loading) return <Loading />;
  if (error && !order) return <ErrorMessage message={error} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <nav className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
            <Link to="/admin" className="hover:text-primary">Tổng quan</Link>
            <span>/</span>
            <Link to="/admin/orders" className="hover:text-primary">Đơn hàng</Link>
            <span>/</span>
            <span className="text-primary font-semibold">Đơn hàng #{order.id}</span>
          </nav>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white">
            Chi tiết đơn hàng #{order.id}
          </h2>
        </div>

        <Link to="/admin/orders" className="na-btn-outline self-start sm:self-auto">
          ← Quay lại đơn hàng
        </Link>
      </div>

      <ErrorMessage message={error} />

      <div className="na-card overflow-hidden">
        <div className="flex flex-wrap justify-between items-center gap-4 p-6 border-b border-[#E6EBF1] dark:border-[#27303E]">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 block">
              Ngày đặt hàng
            </span>
            <span className="text-sm font-bold text-[#111928] dark:text-white">
              {new Date(order.orderDate).toLocaleString('vi-VN')}
            </span>
          </div>

          <div style={{ minWidth: '220px' }}>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
              Cập nhật trạng thái đơn hàng
            </label>
            <select
              className="na-select py-2"
              value={order.status}
              onChange={(e) => changeStatus(e.target.value)}
              disabled={order.status === 'CANCELLED'}
            >
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {ORDER_STATUS_LABELS[status] || status}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <h5 className="text-base font-bold text-[#111928] dark:text-white mb-3">Sản phẩm trong đơn</h5>
            <div className="overflow-x-auto custom-brand-scrollbar rounded-[8px] border border-[#E6EBF1] dark:border-[#27303E]">
              <table className="w-full min-w-[480px] text-sm text-left border-collapse">
                <thead>
                  <tr>
                    <th className="na-table-th">Sản phẩm</th>
                    <th className="na-table-th">Số lượng</th>
                    <th className="na-table-th">Đơn giá</th>
                    <th className="na-table-th text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E]">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 px-4 font-semibold text-[#111928] dark:text-white">
                        {item.product.name}
                      </td>
                      <td className="py-3 px-4">{item.quantity}</td>
                      <td className="py-3 px-4">₫{Number(item.price).toLocaleString('vi-VN')}</td>
                      <td className="py-3 px-4 text-right font-semibold text-[#111928] dark:text-white">
                        ₫{(Number(item.price) * item.quantity).toLocaleString('vi-VN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end items-center gap-3 mt-4 pt-3 border-t border-[#E6EBF1] dark:border-[#27303E]">
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Tổng cộng:</span>
              <span className="font-bold text-xl text-primary">
                ₫{Number(order.totalAmount).toLocaleString('vi-VN')}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-[#F7F9FC] dark:bg-[#1F2A37] border border-[#E6EBF1] dark:border-[#27303E] rounded-[10px] p-6">
              <h5 className="text-base font-bold text-[#111928] dark:text-white mb-4">
                Thông tin khách hàng
              </h5>
              <div className="space-y-2.5 text-sm">
                <div>
                  <span className="text-xs text-gray-400 block">Họ và tên</span>
                  <strong className="text-[#111928] dark:text-white">{order.customerName}</strong>
                </div>
                <div>
                  <span className="text-xs text-gray-400 block">Địa chỉ Email</span>
                  <span className="text-gray-700 dark:text-gray-200">{order.email}</span>
                </div>
                <div>
                  <span className="text-xs text-gray-400 block">Số điện thoại</span>
                  <span className="text-gray-700 dark:text-gray-200">{order.phone}</span>
                </div>
                <div>
                  <span className="text-xs text-gray-400 block">Địa chỉ giao hàng</span>
                  <span className="text-gray-700 dark:text-gray-200">
                    {order.address}, {order.city}, {order.state} - {order.pincode}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminOrderDetails;
