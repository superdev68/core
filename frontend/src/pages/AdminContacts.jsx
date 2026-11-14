import { useEffect, useState } from 'react';
import { getContacts, deleteContact } from '../services/api';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';

function AdminContacts() {
  const [contacts, setContacts] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedContact, setSelectedContact] = useState(null);

  const loadContacts = () => {
    setLoading(true);
    getContacts()
      .then((response) => setContacts(response.data))
      .catch(() => setError('Could not load contacts.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadContacts();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this contact?')) return;
    try {
      await deleteContact(id);
      loadContacts();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete contact.');
    }
  };

  const filtered = contacts.filter((c) => {
    const q = keyword.toLowerCase();
    return (
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      (c.phone && c.phone.toLowerCase().includes(q)) ||
      (c.message && c.message.toLowerCase().includes(q))
    );
  });

  return (
    <main className="container py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="section-title mb-1">Contact Management</h1>
          <p className="text-secondary mb-0">Review and manage customer contact messages.</p>
        </div>
      </div>

      <ErrorMessage message={error} />

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <label className="form-label">Search contacts</label>
          <input
            className="form-control"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Type a customer name, email, phone or message keyword"
          />
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : filtered.length === 0 ? (
        <div className="card border-0 shadow-sm bg-white rounded-4 p-5 text-center text-muted">
          No contacts found.
        </div>
      ) : (
        <div className="table-responsive bg-white rounded-4 shadow-sm">
          <table className="table align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: '70px' }}>Avatar</th>
                <th>Customer</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Message</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((contact) => (
                <tr key={contact.id}>
                  <td>
                    <div
                      className="admin-thumb d-flex align-items-center justify-content-center text-white fw-bold shadow-sm"
                      style={{
                        backgroundColor: '#1dbfaf',
                        borderRadius: '12px',
                        width: '48px',
                        height: '48px',
                        fontSize: '18px',
                      }}
                    >
                      {contact.name ? contact.name.trim().charAt(0).toUpperCase() : 'C'}
                    </div>
                  </td>
                  <td>
                    <div className="fw-semibold">{contact.name}</div>
                    <div className="small text-secondary">ID: {contact.id}</div>
                  </td>
                  <td>
                    <a
                      href={`mailto:${contact.email}`}
                      className="text-decoration-none"
                    >
                      {contact.email}
                    </a>
                  </td>
                  <td>
                    <a
                      href={`tel:${contact.phone}`}
                      className="text-decoration-none"
                    >
                      {contact.phone}
                    </a>
                  </td>
                  <td>
                    <div
                      style={{
                        maxWidth: '280px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                      title={contact.message}
                    >
                      {contact.message}
                    </div>
                  </td>
                  <td className="text-secondary small" style={{ whiteSpace: 'nowrap' }}>
                    {contact.createdAt
                      ? new Date(contact.createdAt).toLocaleString('vi-VN')
                      : '—'}
                  </td>
                  <td>
                    <div className="d-flex gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => setSelectedContact(contact)}
                      >
                        View
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleDelete(contact.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* View Detail Modal */}
      {selectedContact && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 rounded-4 shadow">
              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold">Chi tiết liên hệ #{selectedContact.id}</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setSelectedContact(null)}
                />
              </div>
              <div className="modal-body py-4">
                <div className="mb-3">
                  <div className="text-secondary small">Khách hàng</div>
                  <div className="fw-semibold fs-5">{selectedContact.name}</div>
                </div>
                <div className="row g-3 mb-3">
                  <div className="col-6">
                    <div className="text-secondary small">Email</div>
                    <a href={`mailto:${selectedContact.email}`} className="text-decoration-none fw-medium">
                      {selectedContact.email}
                    </a>
                  </div>
                  <div className="col-6">
                    <div className="text-secondary small">Số điện thoại</div>
                    <a href={`tel:${selectedContact.phone}`} className="text-decoration-none fw-medium">
                      {selectedContact.phone}
                    </a>
                  </div>
                </div>
                <div className="mb-3">
                  <div className="text-secondary small">Thời gian gửi</div>
                  <div>
                    {selectedContact.createdAt
                      ? new Date(selectedContact.createdAt).toLocaleString('vi-VN')
                      : '—'}
                  </div>
                </div>
                <div className="p-3 bg-light rounded-3">
                  <div className="text-secondary small mb-1 fw-bold">Nội dung liên hệ:</div>
                  <div style={{ whiteSpace: 'pre-wrap' }}>{selectedContact.message}</div>
                </div>
              </div>
              <div className="modal-footer border-0 pt-0">
                <button
                  type="button"
                  className="btn btn-secondary rounded-pill px-4"
                  onClick={() => setSelectedContact(null)}
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default AdminContacts;
