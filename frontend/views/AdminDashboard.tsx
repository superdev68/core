import { useEffect, useState } from 'react';
import { Link } from '../lib/router';
import { getDashboardCounts } from '../services/api';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';

function AdminDashboard() {
  const [counts, setCounts] = useState({
    products: 0,
    categories: 0,
    users: 0,
    orders: 0,
    brands: 0,
    contacts: 0,
    blogPosts: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getDashboardCounts()
      .then((response) => setCounts(response.data))
      .catch(() => setError('Could not load dashboard counts.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <main className="container py-10">
        <Loading message="Loading admin dashboard..." />
      </main>
    );
  }

  const cards = [
    { label: 'Products', value: counts.products, icon: '📦', link: '/admin/products' },
    { label: 'Categories', value: counts.categories, icon: '🗂️', link: '/admin/categories' },
    { label: 'Brands', value: counts.brands ?? 0, icon: '🏷️', link: '/admin/brands' },
    { label: 'Users', value: counts.users, icon: '👥', link: '/admin/users' },
    { label: 'Orders', value: counts.orders, icon: '🧾', link: '/admin/orders' },
    { label: 'Contacts', value: counts.contacts ?? 0, icon: '📬', link: '/admin/contacts' },
    { label: 'Blog Posts', value: counts.blogPosts ?? 0, icon: '📰', link: '/admin/blog' }
  ];

  const managementCards = [
    {
      title: 'Product Management',
      desc: 'Add, edit, search and delete store products.',
      btn: 'Manage Products',
      to: '/admin/products'
    },
    {
      title: 'Category Management',
      desc: 'Keep product categories organized.',
      btn: 'Manage Categories',
      to: '/admin/categories'
    },
    {
      title: 'Brand Management',
      desc: 'Quản lý và dễ dàng thay đổi thương hiệu hiển thị.',
      btn: 'Manage Brands',
      to: '/admin/brands'
    },
    {
      title: 'Order Management',
      desc: 'Review orders and update their status.',
      btn: 'Manage Orders',
      to: '/admin/orders'
    },
    {
      title: 'Customer Contacts',
      desc: 'Xem và xử lý liên hệ từ khách hàng.',
      btn: 'Manage Contacts',
      to: '/admin/contacts'
    },
    {
      title: 'Blog & Tin tức',
      desc: 'Đăng bài viết, chuyên mục, mẹo vặt và bài đánh giá.',
      btn: 'Quản lý Blog',
      to: '/admin/blog'
    }
  ];

  return (
    <main className="container py-10">
      <div className="mb-6">
        <h1 className="section-title text-3xl mb-1">Admin Dashboard</h1>
        <p className="text-gray-500 mb-0">Simple store management in one place.</p>
      </div>
      <ErrorMessage message={error} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        {cards.map((card) => (
          <div key={card.label}>
            <Link to={card.link} className="no-underline block h-full">
              <div className="dashboard-card bg-white rounded-2xl border-0 shadow-sm h-full p-6">
                <div className="text-3xl">{card.icon}</div>
                <div className="text-4xl font-bold text-gray-900 mt-2">{card.value}</div>
                <div className="text-gray-500 mt-1">{card.label}</div>
              </div>
            </Link>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {managementCards.map((m) => (
          <div key={m.title} className="bg-white rounded-2xl border-0 shadow-sm h-full p-6 flex flex-col">
            <h5 className="text-lg font-semibold mb-2">{m.title}</h5>
            <p className="text-gray-500 mb-4 flex-grow">{m.desc}</p>
            <div>
              <Link
                className="inline-block px-4 py-2 rounded-xl font-medium bg-primary hover:bg-primary-hover text-white transition-colors"
                to={m.to}
              >
                {m.btn}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

export default AdminDashboard;
