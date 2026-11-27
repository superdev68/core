import { useEffect, useState } from 'react';
import { Link, useParams } from '../lib/router';
import { getOrder, updateOrderStatus } from '../services/api';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';

const statuses = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

function AdminOrderDetails() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getOrder(id)
      .then((response) => setOrder(response.data))
      .catch(() => setError('Order could not be found.'))
      .finally(() => setLoading(false));
  }, [id]);

  const changeStatus = async (status) => {
    try {
      const response = await updateOrderStatus(id, status);
      setOrder(response.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update order status.');
    }
  };

  if (loading) return <main className="container py-10"><Loading /></main>;
  if (error && !order) return <main className="container py-10"><ErrorMessage message={error} /></main>;

  return (
    <main className="container py-10">
      <Link to="/admin/orders" className="text-primary hover:underline inline-block">
        ← Back to orders
      </Link>
      <div className="bg-white rounded-2xl border-0 shadow-sm mt-3">
        <div className="p-6">
          <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
            <div>
              <h1 className="text-2xl font-bold mb-1">Order #{order.id}</h1>
              <p className="text-gray-500">{new Date(order.orderDate).toLocaleString()}</p>
            </div>
            <div style={{ minWidth: '220px' }}>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Order Status</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary disabled:bg-gray-100 disabled:text-gray-400"
                value={order.status}
                onChange={(e) => changeStatus(e.target.value)}
                disabled={order.status === 'CANCELLED'}
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <ErrorMessage message={error} />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-4">
            <div className="lg:col-span-7">
              <h5 className="text-lg font-semibold mb-3">Items</h5>
              <div className="overflow-x-auto custom-brand-scrollbar">
                <table className="w-full min-w-[480px] text-sm text-left">
                  <thead className="border-b border-gray-200 text-gray-700">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Product</th>
                      <th className="py-2.5 px-3 font-semibold">Qty</th>
                      <th className="py-2.5 px-3 font-semibold">Price</th>
                      <th className="py-2.5 px-3 font-semibold">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {order.items.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2.5 px-3">{item.product.name}</td>
                        <td className="py-2.5 px-3">{item.quantity}</td>
                        <td className="py-2.5 px-3">₫{Number(item.price).toLocaleString('vi-VN')}</td>
                        <td className="py-2.5 px-3">
                          ₫{(Number(item.price) * item.quantity).toLocaleString('vi-VN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="text-right font-bold text-xl mt-4">
                Total: ₫{Number(order.totalAmount).toLocaleString('vi-VN')}
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="bg-gray-50 rounded-2xl p-6">
                <h5 className="text-lg font-semibold mb-3">Customer</h5>
                <p className="mb-1">
                  <strong>{order.customerName}</strong>
                </p>
                <p className="text-sm text-gray-600 mb-1">{order.email}</p>
                <p className="text-sm text-gray-600 mb-1">{order.phone}</p>
                <p className="text-sm text-gray-600 mb-0">
                  {order.address}, {order.city}, {order.state} - {order.pincode}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default AdminOrderDetails;
