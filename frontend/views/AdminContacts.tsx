import { useEffect, useState, useMemo } from 'react';
import { getContacts, createContact, updateContactStatus, deleteContact } from '../services/api';
import Loading from '../components/Loading';
import ToastNotify, { useToast } from '../components/ToastNotify';
import Pagination from '../components/Pagination';
import ConfirmModal from '../components/ConfirmModal';

const STATUS_CONFIG = {
  NEW: {
    label: 'Mới nhận',
    color: '#b91c1c',
    bg: '#fee2e2',
    border: '#fca5a5',
    dotColor: '#ef4444',
    badgeClass: 'status-pill status-NEW'
  },
  PROCESSING: {
    label: 'Đang xử lý',
    color: '#b45309',
    bg: '#fef3c7',
    border: '#fcd34d',
    dotColor: '#f59e0b',
    badgeClass: 'status-pill status-PROCESSING'
  },
  RESOLVED: {
    label: 'Đã giải quyết',
    color: '#15803d',
    bg: '#dcfce7',
    border: '#86efac',
    dotColor: '#10b981',
    badgeClass: 'status-pill status-RESOLVED'
  },
  CANCELLED: {
    label: 'Đã hủy',
    color: '#475569',
    bg: '#f1f5f9',
    border: '#cbd5e1',
    dotColor: '#94a3b8',
    badgeClass: 'status-pill status-CANCELLED'
  }
};

const initialAddForm = {
  name: '',
  email: '',
  phone: '',
  message: ''
};

function AdminContacts() {
  const [contacts, setContacts] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [selectedContact, setSelectedContact] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState(initialAddForm);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [contactToDelete, setContactToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { notify, showNotify, closeNotify } = useToast();

  const loadContacts = (silent = false) => {
    if (!silent) setLoading(true);
    getContacts()
      .then((response) => {
        const list = Array.isArray(response.data) ? response.data : [];
        // Đảm bảo liên hệ mới nhất luôn hiển thị ở đầu danh sách
        list.sort((a, b) => {
          const dateA = new Date(a.createdAt || 0).getTime();
          const dateB = new Date(b.createdAt || 0).getTime();
          return dateB - dateA;
        });
        setContacts(list);
      })
      .catch(() => showNotify('Không thể tải danh sách liên hệ.', 'error'))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    loadContacts();
  }, []);

  const confirmDeleteContact = async () => {
    if (!contactToDelete) return;
    setIsDeleting(true);
    try {
      await deleteContact(contactToDelete.id);
      showNotify(`Đã xóa liên hệ của "${contactToDelete.name}" thành công!`, 'success');
      if (selectedContact && selectedContact.id === contactToDelete.id) {
        setSelectedContact(null);
      }
      setContactToDelete(null);
      loadContacts(true);
    } catch (err) {
      showNotify(err.response?.data?.message || 'Không thể xóa liên hệ.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    setUpdatingId(id);
    try {
      await updateContactStatus(id, newStatus);
      setContacts((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c))
      );
      if (selectedContact && selectedContact.id === id) {
        setSelectedContact((prev) => ({ ...prev, status: newStatus }));
      }
      showNotify(`Đã chuyển trạng thái sang "${STATUS_CONFIG[newStatus]?.label || newStatus}"`, 'success');
    } catch {
      showNotify('Cập nhật trạng thái thất bại. Vui lòng thử lại.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCreateContact = async (e) => {
    e.preventDefault();
    if (!addForm.name.trim() || !addForm.email.trim() || !addForm.phone.trim() || !addForm.message.trim()) {
      showNotify('Vui lòng điền đầy đủ các thông tin bắt buộc.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await createContact(addForm);
      showNotify(`Đã thêm liên hệ của "${addForm.name}" thành công!`, 'success');
      setAddForm(initialAddForm);
      setShowAddModal(false);
      loadContacts(true);
    } catch (err) {
      showNotify(err.response?.data?.message || 'Không thể thêm liên hệ mới.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Thống kê số lượng theo từng trạng thái
  const counts = useMemo(() => {
    const res = {
      ALL: contacts.length,
      NEW: 0,
      PROCESSING: 0,
      RESOLVED: 0,
      CANCELLED: 0
    };
    contacts.forEach((c) => {
      if (res[c.status] !== undefined) {
        res[c.status]++;
      }
    });
    return res;
  }, [contacts]);

  const filtered = useMemo(() => {
    const kw = keyword.toLowerCase().trim();
    return contacts.filter((contact) => {
      const matchKeyword =
        !kw ||
        (contact.name && contact.name.toLowerCase().includes(kw)) ||
        (contact.email && contact.email.toLowerCase().includes(kw)) ||
        (contact.phone && contact.phone.toLowerCase().includes(kw)) ||
        (contact.message && contact.message.toLowerCase().includes(kw));
      const matchStatus = statusFilter === 'ALL' || contact.status === statusFilter;
      return matchKeyword && matchStatus;
    });
  }, [contacts, keyword, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const validCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (validCurrentPage - 1) * pageSize;
  const paginatedContacts = useMemo(() => {
    return filtered.slice(startIndex, startIndex + pageSize);
  }, [filtered, startIndex, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const pad = (n) => String(n).padStart(2, '0');
      const hours = pad(d.getHours());
      const minutes = pad(d.getMinutes());
      const day = pad(d.getDate());
      const month = pad(d.getMonth() + 1);
      const year = d.getFullYear();
      return `${hours}:${minutes} - ${day}/${month}/${year}`;
    } catch {
      return dateStr;
    }
  };

  return (
    <main className="container py-5">
      {/* Tiêu đề & Nút thêm mới */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="section-title mb-1">Contact Management</h1>
          <p className="text-secondary mb-0">Quản lý danh sách và thông tin phản hồi từ khách hàng.</p>
        </div>
        <button
          className="btn btn-primary d-inline-flex align-items-center gap-2 px-3 py-2 fw-semibold"
          onClick={() => setShowAddModal(true)}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          Thêm liên hệ
        </button>
      </div>

      {/* Toast Notification */}
      <ToastNotify notify={notify} onClose={closeNotify} />

      {/* KPI / Quick Filter Badges */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md">
          <div
            className={`card border-0 shadow-sm rounded-3 p-3 contact-stat-card ${statusFilter === 'ALL' ? 'active-stat border-primary bg-primary-subtle' : 'bg-white'}`}
            onClick={() => {
              setStatusFilter('ALL');
              setCurrentPage(1);
            }}
          >
            <div className="d-flex align-items-center justify-content-between mb-1">
              <span className="small text-secondary fw-semibold">Tất cả liên hệ</span>
              <span className="badge rounded-pill bg-secondary">{counts.ALL}</span>
            </div>
            <div className="fs-4 fw-bold text-dark">{counts.ALL}</div>
          </div>
        </div>
        <div className="col-6 col-md">
          <div
            className={`card border-0 shadow-sm rounded-3 p-3 contact-stat-card ${statusFilter === 'NEW' ? 'active-stat border-danger bg-danger-subtle' : 'bg-white'}`}
            onClick={() => {
              setStatusFilter('NEW');
              setCurrentPage(1);
            }}
          >
            <div className="d-flex align-items-center justify-content-between mb-1">
              <span className="small text-danger fw-semibold">Mới nhận</span>
              <span className="status-dot bg-danger" />
            </div>
            <div className="fs-4 fw-bold text-danger">{counts.NEW}</div>
          </div>
        </div>
        <div className="col-6 col-md">
          <div
            className={`card border-0 shadow-sm rounded-3 p-3 contact-stat-card ${statusFilter === 'PROCESSING' ? 'active-stat border-warning bg-warning-subtle' : 'bg-white'}`}
            onClick={() => {
              setStatusFilter('PROCESSING');
              setCurrentPage(1);
            }}
          >
            <div className="d-flex align-items-center justify-content-between mb-1">
              <span className="small text-warning-emphasis fw-semibold">Đang xử lý</span>
              <span className="status-dot bg-warning" />
            </div>
            <div className="fs-4 fw-bold text-warning-emphasis">{counts.PROCESSING}</div>
          </div>
        </div>
        <div className="col-6 col-md">
          <div
            className={`card border-0 shadow-sm rounded-3 p-3 contact-stat-card ${statusFilter === 'RESOLVED' ? 'active-stat border-success bg-success-subtle' : 'bg-white'}`}
            onClick={() => {
              setStatusFilter('RESOLVED');
              setCurrentPage(1);
            }}
          >
            <div className="d-flex align-items-center justify-content-between mb-1">
              <span className="small text-success fw-semibold">Đã giải quyết</span>
              <span className="status-dot bg-success" />
            </div>
            <div className="fs-4 fw-bold text-success">{counts.RESOLVED}</div>
          </div>
        </div>
        <div className="col-6 col-md">
          <div
            className={`card border-0 shadow-sm rounded-3 p-3 contact-stat-card ${statusFilter === 'CANCELLED' ? 'active-stat border-secondary bg-secondary-subtle' : 'bg-white'}`}
            onClick={() => {
              setStatusFilter('CANCELLED');
              setCurrentPage(1);
            }}
          >
            <div className="d-flex align-items-center justify-content-between mb-1">
              <span className="small text-secondary fw-semibold">Đã hủy</span>
              <span className="status-dot bg-secondary" />
            </div>
            <div className="fs-4 fw-bold text-secondary">{counts.CANCELLED}</div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-3">
          <div className="row g-3 align-items-center">
            <div className="col-md-7 col-lg-8">
              <div className="position-relative">
                <span
                  className="position-absolute top-50 translate-middle-y text-muted ps-3"
                  style={{ pointerEvents: 'none' }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                </span>
                <input
                  className="form-control ps-5 pe-4"
                  value={keyword}
                  onChange={(e) => {
                    setKeyword(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Tìm theo họ tên, email, số điện thoại hoặc nội dung..."
                  style={{ borderRadius: '10px' }}
                />
                {keyword && (
                  <button
                    type="button"
                    className="btn btn-sm position-absolute top-50 end-0 translate-middle-y me-2 text-muted border-0 p-1"
                    onClick={() => {
                      setKeyword('');
                      setCurrentPage(1);
                    }}
                    title="Xóa tìm kiếm"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
            <div className="col-md-5 col-lg-4 d-flex gap-2">
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                style={{ borderRadius: '10px' }}
              >
                <option value="ALL">Tất cả trạng thái ({contacts.length})</option>
                <option value="NEW">Mới nhận ({counts.NEW})</option>
                <option value="PROCESSING">Đang xử lý ({counts.PROCESSING})</option>
                <option value="RESOLVED">Đã giải quyết ({counts.RESOLVED})</option>
                <option value="CANCELLED">Đã hủy ({counts.CANCELLED})</option>
              </select>

              {(keyword || statusFilter !== 'ALL') && (
                <button
                  type="button"
                  className="btn btn-outline-secondary text-nowrap"
                  onClick={() => {
                    setKeyword('');
                    setStatusFilter('ALL');
                    setCurrentPage(1);
                  }}
                  title="Đặt lại bộ lọc"
                  style={{ borderRadius: '10px' }}
                >
                  Đặt lại
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : (
        <div className="bg-white rounded-4 shadow-sm overflow-hidden border">
          <div className="table-responsive">
            <table className="table align-middle mb-0 table-hover">
              <thead className="table-light">
                <tr>
                  <th style={{ width: '50px' }} className="text-center text-secondary small fw-bold">#</th>
                  <th style={{ minWidth: '180px' }} className="text-secondary small fw-bold">KHÁCH HÀNG</th>
                  <th style={{ minWidth: '190px' }} className="text-secondary small fw-bold">EMAIL</th>
                  <th style={{ minWidth: '130px', whiteSpace: 'nowrap' }} className="text-secondary small fw-bold">ĐIỆN THOẠI</th>
                  <th style={{ minWidth: '240px' }} className="text-secondary small fw-bold">NỘI DUNG</th>
                  <th style={{ width: '160px', minWidth: '150px', whiteSpace: 'nowrap' }} className="text-secondary small fw-bold">THỜI GIAN</th>
                  <th style={{ width: '160px', minWidth: '150px' }} className="text-secondary small fw-bold">TRẠNG THÁI</th>
                  <th style={{ width: '150px', minWidth: '140px' }} className="text-end text-secondary small fw-bold pe-3">THAO TÁC</th>
                </tr>
              </thead>
              <tbody>
                {paginatedContacts.map((contact, idx) => {
                  const cfg = STATUS_CONFIG[contact.status] || STATUS_CONFIG.NEW;
                  return (
                    <tr key={contact.id}>
                      <td className="text-center text-muted small fw-semibold">
                        {startIndex + idx + 1}
                      </td>
                      <td>
                        <div className="fw-bold text-dark">{contact.name}</div>
                        <div className="small text-secondary">
                          ID: #{contact.id}
                        </div>
                      </td>
                      <td>
                        <a href={`mailto:${contact.email}`} className="text-decoration-none text-primary fw-medium small">
                          {contact.email}
                        </a>
                      </td>
                      <td>
                        <a href={`tel:${contact.phone}`} className="text-decoration-none text-dark fw-medium small text-nowrap">
                          {contact.phone}
                        </a>
                      </td>
                      <td>
                        <div
                          className="text-truncate text-secondary small"
                          style={{ maxWidth: '280px', cursor: 'pointer' }}
                          title={`${contact.message} (Click để xem chi tiết)`}
                          onClick={() => setSelectedContact(contact)}
                        >
                          {contact.message}
                        </div>
                      </td>
                      <td>
                        <span className="small text-secondary text-nowrap">
                          {formatDate(contact.createdAt)}
                        </span>
                      </td>
                      <td>
                        <div className="d-inline-flex align-items-center">
                          <select
                            className={`form-select form-select-sm status-select-pill status-${contact.status}`}
                            value={contact.status}
                            onChange={(e) => handleStatusChange(contact.id, e.target.value)}
                            disabled={updatingId === contact.id}
                            title="Chọn để đổi trạng thái"
                          >
                            {Object.entries(STATUS_CONFIG).map(([key, itemConfig]) => (
                              <option key={key} value={key}>
                                {itemConfig.label}
                              </option>
                            ))}
                          </select>
                          {updatingId === contact.id && (
                            <span
                              className="spinner-border spinner-border-sm text-secondary ms-2"
                              style={{ width: '0.8rem', height: '0.8rem' }}
                              title="Đang cập nhật..."
                            />
                          )}
                        </div>
                      </td>
                      <td className="text-end pe-3">
                        <div className="d-inline-flex gap-2">
                          <button
                            className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                            onClick={() => setSelectedContact(contact)}
                            title="Xem chi tiết"
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                              <circle cx="12" cy="12" r="3"></circle>
                            </svg>
                            <span>Xem</span>
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
                            onClick={() => setContactToDelete(contact)}
                            title="Xóa liên hệ"
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="3 6 5 6 21 6"></polyline>
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                            <span>Xóa</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan="8" className="text-center py-5">
                      <div className="text-secondary py-3">
                        <div className="fs-1 mb-2">📭</div>
                        <div className="fw-semibold text-dark">Không tìm thấy liên hệ nào.</div>
                        <div className="small text-muted mt-1">
                          Thử tìm kiếm với từ khóa khác hoặc điều chỉnh bộ lọc trạng thái.
                        </div>
                      </div>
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
                itemLabel="liên hệ"
              />
            </div>
          )}
        </div>
      )}

      {/* Modal View Detail */}
      {selectedContact && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1055 }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden">
              <div className="modal-header bg-light border-bottom py-3 px-4">
                <div className="d-flex align-items-center gap-3">
                  <h5 className="modal-title fw-bold mb-0">
                    Chi tiết liên hệ #{selectedContact.id}
                  </h5>
                  <span className={`status-pill status-${selectedContact.status}`}>
                    <span className="status-dot" />
                    <span>
                      {STATUS_CONFIG[selectedContact.status]?.label || selectedContact.status}
                    </span>
                  </span>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setSelectedContact(null)}
                />
              </div>

              <div className="modal-body p-4">
                <div className="row g-4 mb-4">
                  <div className="col-md-6">
                    <div className="p-3 bg-light rounded-3 h-100 border">
                      <div className="text-secondary small fw-bold text-uppercase mb-3 d-flex align-items-center gap-2">
                        <span>👤</span> THÔNG TIN KHÁCH HÀNG
                      </div>
                      <div className="fs-5 fw-bold text-dark mb-3">
                        {selectedContact.name}
                      </div>
                      <div className="d-flex align-items-center justify-content-between mb-2 pb-2 border-bottom">
                        <span className="text-muted small">Email:</span>
                        <a
                          href={`mailto:${selectedContact.email}`}
                          className="text-primary text-decoration-none fw-medium small"
                        >
                          {selectedContact.email}
                        </a>
                      </div>
                      <div className="d-flex align-items-center justify-content-between">
                        <span className="text-muted small">Điện thoại:</span>
                        <a
                          href={`tel:${selectedContact.phone}`}
                          className="text-success text-decoration-none fw-bold small"
                        >
                          {selectedContact.phone}
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="col-md-6">
                    <div className="p-3 bg-light rounded-3 h-100 border">
                      <div className="text-secondary small fw-bold text-uppercase mb-3 d-flex align-items-center gap-2">
                        <span>⏱️</span> THỜI GIAN & TRẠNG THÁI
                      </div>
                      <div className="mb-3 pb-2 border-bottom">
                        <span className="text-muted small d-block">Thời điểm gửi:</span>
                        <span className="fw-semibold text-dark">
                          {formatDate(selectedContact.createdAt)}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted small d-block mb-2">Chuyển trạng thái:</span>
                        <div className="d-flex flex-wrap gap-2">
                          {Object.entries(STATUS_CONFIG).map(([key, config]) => {
                            const isActive = selectedContact.status === key;
                            return (
                              <button
                                key={key}
                                type="button"
                                className={`btn btn-sm rounded-pill px-3 py-1.5 d-inline-flex align-items-center gap-1.5 fw-semibold ${
                                  isActive
                                    ? key === 'NEW'
                                      ? 'btn-danger text-white shadow-sm'
                                      : key === 'PROCESSING'
                                      ? 'btn-warning text-dark shadow-sm'
                                      : key === 'RESOLVED'
                                      ? 'btn-success text-white shadow-sm'
                                      : 'btn-secondary text-white shadow-sm'
                                    : 'btn-outline-secondary'
                                }`}
                                disabled={updatingId === selectedContact.id}
                                onClick={() => handleStatusChange(selectedContact.id, key)}
                              >
                                <span
                                  className="rounded-circle"
                                  style={{
                                    width: '7px',
                                    height: '7px',
                                    backgroundColor: isActive
                                      ? key === 'PROCESSING'
                                        ? '#000'
                                        : '#fff'
                                      : config.dotColor
                                  }}
                                />
                                {config.label}
                                {isActive && <span>✓</span>}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-secondary small fw-bold text-uppercase mb-2 d-flex align-items-center gap-2">
                    <span>💬</span> NỘI DUNG LỜI NHẮN:
                  </div>
                  <div
                    className="p-3 rounded-3 border bg-white shadow-sm"
                    style={{
                      whiteSpace: 'pre-wrap',
                      lineHeight: '1.6',
                      minHeight: '110px',
                      fontSize: '15px',
                      color: '#212529'
                    }}
                  >
                    {selectedContact.message}
                  </div>
                </div>
              </div>

              <div className="modal-footer bg-light border-top py-3 px-4 d-flex justify-content-between">
                <div>
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1"
                    onClick={() => setContactToDelete(selectedContact)}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="3 6 5 6 21 6"></polyline>
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                    <span>Xóa liên hệ</span>
                  </button>
                </div>
                <div className="d-flex gap-2">
                  <a
                    href={`tel:${selectedContact.phone}`}
                    className="btn btn-outline-success d-inline-flex align-items-center gap-1.5"
                  >
                    📞 Gọi điện
                  </a>
                  <a
                    href={`mailto:${selectedContact.email}?subject=Phản hồi liên hệ #${selectedContact.id}`}
                    className="btn btn-primary d-inline-flex align-items-center gap-1.5"
                  >
                    ✉️ Gửi Email
                  </a>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setSelectedContact(null)}
                  >
                    Đóng
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Add Contact */}
      {showAddModal && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1055 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden">
              <div className="modal-header bg-light border-bottom py-3 px-4">
                <h5 className="modal-title fw-bold mb-0">Thêm liên hệ mới</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowAddModal(false)}
                />
              </div>

              <form onSubmit={handleCreateContact}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Họ tên khách hàng <span className="text-danger">*</span>
                    </label>
                    <input
                      className="form-control"
                      value={addForm.name}
                      onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                      placeholder="Ví dụ: Nguyễn Văn A"
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Email <span className="text-danger">*</span>
                    </label>
                    <input
                      type="email"
                      className="form-control"
                      value={addForm.email}
                      onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                      placeholder="example@gmail.com"
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Số điện thoại <span className="text-danger">*</span>
                    </label>
                    <input
                      type="tel"
                      className="form-control"
                      value={addForm.phone}
                      onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                      placeholder="0912345678"
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Nội dung liên hệ <span className="text-danger">*</span>
                    </label>
                    <textarea
                      className="form-control"
                      rows="4"
                      value={addForm.message}
                      onChange={(e) => setAddForm({ ...addForm, message: e.target.value })}
                      placeholder="Nhập nội dung cần tư vấn hoặc ghi chú..."
                      required
                    />
                  </div>
                </div>

                <div className="modal-footer bg-light border-top py-3 px-4">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowAddModal(false)}
                    disabled={submitting}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary d-inline-flex align-items-center gap-1.5"
                    disabled={submitting}
                  >
                    {submitting && (
                      <span className="spinner-border spinner-border-sm" />
                    )}
                    <span>{submitting ? 'Đang lưu...' : '+ Lưu liên hệ'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal xác nhận xóa liên hệ ở giữa trang */}
      <ConfirmModal
        isOpen={Boolean(contactToDelete)}
        title="Xác nhận xóa liên hệ"
        itemName={contactToDelete?.name}
        confirmText="Xác nhận xóa"
        loading={isDeleting}
        onClose={() => setContactToDelete(null)}
        onConfirm={confirmDeleteContact}
      />
    </main>
  );
}

export default AdminContacts;
