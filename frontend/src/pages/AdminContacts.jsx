import { useEffect, useState } from 'react';
import { getContacts, updateContactStatus } from '../services/api';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';

function AdminContacts() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchContacts = () => {
    setLoading(true);
    getContacts()
      .then((res) => setContacts(res.data))
      .catch(() => setError('Không thể tải danh sách liên hệ.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  const handleToggleStatus = async (contact) => {
    const newStatus = contact.status === 'PROCESSED' ? 'NEW' : 'PROCESSED';
    try {
      await updateContactStatus(contact.id, newStatus);
      setContacts((prev) =>
        prev.map((c) => (c.id === contact.id ? { ...c, status: newStatus } : c))
      );
    } catch {
      alert('Không thể cập nhật trạng thái liên hệ.');
    }
  };

  return (
    <main className="container py-5">
      <div className="mb-4">
        <h1 className="section-title mb-1">Khách hàng liên hệ</h1>
        <p className="text-secondary mb-0">
          Danh sách thông tin liên hệ được khách hàng gửi từ website.
        </p>
      </div>

      <ErrorMessage message={error} />

      {loading ? (
        <Loading />
      ) : contacts.length === 0 ? (
        <div className="alert alert-info">Chưa có liên hệ nào từ khách hàng.</div>
      ) : (
        <div className="table-responsive bg-white rounded-4 shadow-sm">
          <table className="table align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>ID</th>
                <th>Họ tên</th>
                <th>Email</th>
                <th>Số điện thoại</th>
                <th>Nội dung</th>
                <th>Thời gian</th>
                <th>Trạng thái</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((c) => (
                <tr key={c.id}>
                  <td>#{c.id}</td>
                  <td className="fw-semibold">{c.name}</td>
                  <td>
                    <a href={`mailto:${c.email}`} className="text-decoration-none">
                      {c.email}
                    </a>
                  </td>
                  <td>
                    <a href={`tel:${c.phone}`} className="text-decoration-none">
                      {c.phone}
                    </a>
                  </td>
                  <td style={{ maxWidth: '300px', whiteSpace: 'pre-wrap' }}>
                    {c.message}
                  </td>
                  <td className="text-muted small">
                    {c.createdAt ? new Date(c.createdAt).toLocaleString('vi-VN') : '—'}
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        c.status === 'PROCESSED'
                          ? 'text-bg-success'
                          : 'text-bg-warning'
                      }`}
                    >
                      {c.status === 'PROCESSED' ? 'Đã xử lý' : 'Mới'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => handleToggleStatus(c)}
                    >
                      {c.status === 'PROCESSED' ? 'Đánh dấu chưa xử lý' : 'Đánh dấu đã xử lý'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

export default AdminContacts;

