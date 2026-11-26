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
    <main className="container py-10">
      {/* Tiêu đề & Nút thêm mới */}
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div>
          <h1 className="section-title text-3xl mb-1">Contact Management</h1>
          <p className="text-gray-500 mb-0">Quản lý danh sách và thông tin phản hồi từ khách hàng.</p>
        </div>
        <button
          className="px-4 py-2 rounded-xl font-semibold bg-primary hover:bg-primary-hover text-white inline-flex items-center gap-2 transition-colors"
          onClick={() => setShowAddModal(true)}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          Thêm liên hệ
        </button>
      </div>

      <ToastNotify notify={notify} onClose={closeNotify} />

      {/* KPI / Quick Filter Badges */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        <div
          className={`rounded-xl shadow-sm p-4 cursor-pointer transition-all border ${
            statusFilter === 'ALL'
              ? 'border-primary bg-blue-50'
              : 'border-transparent bg-white hover:shadow-md'
          }`}
          onClick={() => {
            setStatusFilter('ALL');
            setCurrentPage(1);
          }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-500 font-semibold">Tất cả liên hệ</span>
            <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-gray-600 text-white">
              {counts.ALL}
            </span>
          </div>
          <div className="text-2xl font-bold text-gray-900">{counts.ALL}</div>
        </div>

        <div
          className={`rounded-xl shadow-sm p-4 cursor-pointer transition-all border ${
            statusFilter === 'NEW'
              ? 'border-red-500 bg-red-50'
              : 'border-transparent bg-white hover:shadow-md'
          }`}
          onClick={() => {
            setStatusFilter('NEW');
            setCurrentPage(1);
          }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-red-600 font-semibold">Mới nhận</span>
            <span className="status-dot bg-red-500" />
          </div>
          <div className="text-2xl font-bold text-red-600">{counts.NEW}</div>
        </div>

        <div
          className={`rounded-xl shadow-sm p-4 cursor-pointer transition-all border ${
            statusFilter === 'PROCESSING'
              ? 'border-amber-500 bg-amber-50'
              : 'border-transparent bg-white hover:shadow-md'
          }`}
          onClick={() => {
            setStatusFilter('PROCESSING');
            setCurrentPage(1);
          }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-amber-700 font-semibold">Đang xử lý</span>
            <span className="status-dot bg-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-700">{counts.PROCESSING}</div>
        </div>

        <div
          className={`rounded-xl shadow-sm p-4 cursor-pointer transition-all border ${
            statusFilter === 'RESOLVED'
              ? 'border-emerald-500 bg-emerald-50'
              : 'border-transparent bg-white hover:shadow-md'
          }`}
          onClick={() => {
            setStatusFilter('RESOLVED');
            setCurrentPage(1);
          }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-emerald-700 font-semibold">Đã giải quyết</span>
            <span className="status-dot bg-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-700">{counts.RESOLVED}</div>
        </div>

        <div
          className={`rounded-xl shadow-sm p-4 cursor-pointer transition-all border ${
            statusFilter === 'CANCELLED'
              ? 'border-gray-400 bg-gray-100'
              : 'border-transparent bg-white hover:shadow-md'
          }`}
          onClick={() => {
            setStatusFilter('CANCELLED');
            setCurrentPage(1);
          }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-600 font-semibold">Đã hủy</span>
            <span className="status-dot bg-gray-400" />
          </div>
          <div className="text-2xl font-bold text-gray-600">{counts.CANCELLED}</div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border-0 shadow-sm mb-6">
        <div className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-7 lg:col-span-8">
              <div className="relative">
                <span
                  className="absolute top-1/2 -translate-y-1/2 text-gray-400 pl-3.5"
                  style={{ pointerEvents: 'none' }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                </span>
                <input
                  className="w-full pl-10 pr-9 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                  value={keyword}
                  onChange={(e) => {
                    setKeyword(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Tìm theo họ tên, email, số điện thoại hoặc nội dung..."
                />
                {keyword && (
                  <button
                    type="button"
                    className="absolute top-1/2 right-0 -translate-y-1/2 mr-2 text-gray-400 hover:text-gray-600 p-1"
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
            <div className="md:col-span-5 lg:col-span-4 flex gap-2">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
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
                  className="px-3 py-2 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-100 whitespace-nowrap text-sm font-medium transition-colors"
                  onClick={() => {
                    setKeyword('');
                    setStatusFilter('ALL');
                    setCurrentPage(1);
                  }}
                  title="Đặt lại bộ lọc"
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
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left align-middle">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th style={{ width: '50px' }} className="px-3 py-3 text-center text-gray-500 text-xs font-bold">
                    #
                  </th>
                  <th style={{ minWidth: '180px' }} className="px-3 py-3 text-gray-500 text-xs font-bold">
                    KHÁCH HÀNG
                  </th>
                  <th style={{ minWidth: '190px' }} className="px-3 py-3 text-gray-500 text-xs font-bold">
                    EMAIL
                  </th>
                  <th
                    style={{ minWidth: '130px', whiteSpace: 'nowrap' }}
                    className="px-3 py-3 text-gray-500 text-xs font-bold"
                  >
                    ĐIỆN THOẠI
                  </th>
                  <th style={{ minWidth: '240px' }} className="px-3 py-3 text-gray-500 text-xs font-bold">
                    NỘI DUNG
                  </th>
                  <th
                    style={{ width: '160px', minWidth: '150px', whiteSpace: 'nowrap' }}
                    className="px-3 py-3 text-gray-500 text-xs font-bold"
                  >
                    THỜI GIAN
                  </th>
                  <th
                    style={{ width: '160px', minWidth: '150px' }}
                    className="px-3 py-3 text-gray-500 text-xs font-bold"
                  >
                    TRẠNG THÁI
                  </th>
                  <th
                    style={{ width: '150px', minWidth: '140px' }}
                    className="px-3 py-3 text-right text-gray-500 text-xs font-bold pr-4"
                  >
                    THAO TÁC
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paginatedContacts.map((contact, idx) => (
                  <tr key={contact.id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="px-3 py-3 text-center text-gray-400 text-xs font-semibold">
                      {startIndex + idx + 1}
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-bold text-gray-900">{contact.name}</div>
                      <div className="text-xs text-gray-500">ID: #{contact.id}</div>
                    </td>
                    <td className="px-3 py-3">
                      <a
                        href={`mailto:${contact.email}`}
                        className="no-underline text-primary hover:underline font-medium text-xs"
                      >
                        {contact.email}
                      </a>
                    </td>
                    <td className="px-3 py-3">
                      <a
                        href={`tel:${contact.phone}`}
                        className="no-underline text-gray-900 hover:underline font-medium text-xs whitespace-nowrap"
                      >
                        {contact.phone}
                      </a>
                    </td>
                    <td className="px-3 py-3">
                      <div
                        className="truncate text-gray-500 text-xs cursor-pointer hover:text-gray-800"
                        style={{ maxWidth: '280px' }}
                        title={`${contact.message} (Click để xem chi tiết)`}
                        onClick={() => setSelectedContact(contact)}
                      >
                        {contact.message}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className="text-xs text-gray-500 whitespace-nowrap">
                        {formatDate(contact.createdAt)}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="inline-flex items-center">
                        <select
                          className={`status-select-pill status-${contact.status}`}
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
                            className="inline-block w-3.5 h-3.5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin ml-2"
                            title="Đang cập nhật..."
                          />
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right pr-4">
                      <div className="inline-flex gap-2">
                        <button
                          className="px-2.5 py-1.5 text-xs font-medium rounded-xl border border-primary text-primary hover:bg-primary hover:text-white inline-flex items-center gap-1 transition-colors"
                          onClick={() => setSelectedContact(contact)}
                          title="Xem chi tiết"
                        >
                          <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                            <circle cx="12" cy="12" r="3"></circle>
                          </svg>
                          <span>Xem</span>
                        </button>
                        <button
                          className="px-2.5 py-1.5 text-xs font-medium rounded-xl border border-red-500 text-red-600 hover:bg-red-600 hover:text-white inline-flex items-center gap-1 transition-colors"
                          onClick={() => setContactToDelete(contact)}
                          title="Xóa liên hệ"
                        >
                          <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                          </svg>
                          <span>Xóa</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-12">
                      <div className="text-gray-500 py-3">
                        <div className="text-4xl mb-2">📭</div>
                        <div className="font-semibold text-gray-900">Không tìm thấy liên hệ nào.</div>
                        <div className="text-xs text-gray-400 mt-1">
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
                itemLabel="liên hệ"
              />
            </div>
          )}
        </div>
      )}

      {/* Modal View Detail */}
      {selectedContact && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          tabIndex={-1}
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1055 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedContact(null);
          }}
        >
          <div className="w-full max-w-3xl">
            <div className="bg-white border-0 rounded-2xl shadow-xl overflow-hidden">
              <div className="flex items-center justify-between bg-gray-50 border-b border-gray-200 py-3.5 px-6">
                <div className="flex items-center gap-3">
                  <h5 className="text-lg font-bold mb-0">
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
                  className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
                  onClick={() => setSelectedContact(null)}
                >
                  ✕
                </button>
              </div>

              <div className="p-6 max-h-[80vh] overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <div className="p-4 bg-gray-50 rounded-xl h-full border border-gray-200">
                      <div className="text-gray-500 text-xs font-bold uppercase mb-3 flex items-center gap-2">
                        <span>👤</span> THÔNG TIN KHÁCH HÀNG
                      </div>
                      <div className="text-xl font-bold text-gray-900 mb-3">
                        {selectedContact.name}
                      </div>
                      <div className="flex items-center justify-between mb-2 pb-2 border-b border-gray-200">
                        <span className="text-gray-400 text-xs">Email:</span>
                        <a
                          href={`mailto:${selectedContact.email}`}
                          className="text-primary hover:underline font-medium text-xs"
                        >
                          {selectedContact.email}
                        </a>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400 text-xs">Điện thoại:</span>
                        <a
                          href={`tel:${selectedContact.phone}`}
                          className="text-emerald-600 hover:underline font-bold text-xs"
                        >
                          {selectedContact.phone}
                        </a>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="p-4 bg-gray-50 rounded-xl h-full border border-gray-200">
                      <div className="text-gray-500 text-xs font-bold uppercase mb-3 flex items-center gap-2">
                        <span>⏱️</span> THỜI GIAN & TRẠNG THÁI
                      </div>
                      <div className="mb-3 pb-2 border-b border-gray-200">
                        <span className="text-gray-400 text-xs block">Thời điểm gửi:</span>
                        <span className="font-semibold text-gray-900 text-sm">
                          {formatDate(selectedContact.createdAt)}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 text-xs block mb-2">Chuyển trạng thái:</span>
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(STATUS_CONFIG).map(([key, config]) => {
                            const isActive = selectedContact.status === key;
                            const activeCls =
                              key === 'NEW'
                                ? 'bg-red-600 text-white shadow-sm'
                                : key === 'PROCESSING'
                                ? 'bg-amber-400 text-gray-900 shadow-sm'
                                : key === 'RESOLVED'
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'bg-gray-600 text-white shadow-sm';
                            return (
                              <button
                                key={key}
                                type="button"
                                className={`text-xs rounded-full px-3 py-1.5 inline-flex items-center gap-1.5 font-semibold transition-colors ${
                                  isActive
                                    ? activeCls
                                    : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-100'
                                }`}
                                disabled={updatingId === selectedContact.id}
                                onClick={() => handleStatusChange(selectedContact.id, key)}
                              >
                                <span
                                  className="rounded-full inline-block"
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
                  <div className="text-gray-500 text-xs font-bold uppercase mb-2 flex items-center gap-2">
                    <span>💬</span> NỘI DUNG LỜI NHẮN:
                  </div>
                  <div
                    className="p-4 rounded-xl border border-gray-200 bg-white shadow-sm"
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

              <div className="bg-gray-50 border-t border-gray-200 py-3.5 px-6 flex justify-between items-center">
                <div>
                  <button
                    type="button"
                    className="px-3 py-1.5 text-xs font-medium rounded-xl border border-red-500 text-red-600 hover:bg-red-600 hover:text-white inline-flex items-center gap-1 transition-colors"
                    onClick={() => setContactToDelete(selectedContact)}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="3 6 5 6 21 6"></polyline>
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                    <span>Xóa liên hệ</span>
                  </button>
                </div>
                <div className="flex gap-2">
                  <a
                    href={`tel:${selectedContact.phone}`}
                    className="px-3.5 py-2 text-sm font-medium rounded-xl border border-emerald-600 text-emerald-600 hover:bg-emerald-600 hover:text-white inline-flex items-center gap-1.5 transition-colors"
                  >
                    📞 Gọi điện
                  </a>
                  <a
                    href={`mailto:${selectedContact.email}?subject=Phản hồi liên hệ #${selectedContact.id}`}
                    className="px-3.5 py-2 text-sm font-medium rounded-xl bg-primary hover:bg-primary-hover text-white inline-flex items-center gap-1.5 transition-colors"
                  >
                    ✉️ Gửi Email
                  </a>
                  <button
                    type="button"
                    className="px-4 py-2 text-sm font-medium rounded-xl bg-gray-600 hover:bg-gray-700 text-white transition-colors"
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
          className="fixed inset-0 flex items-center justify-center p-4"
          tabIndex={-1}
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1055 }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) setShowAddModal(false);
          }}
        >
          <div className="w-full max-w-lg">
            <div className="bg-white border-0 rounded-2xl shadow-xl overflow-hidden">
              <div className="flex items-center justify-between bg-gray-50 border-b border-gray-200 py-3.5 px-6">
                <h5 className="text-lg font-bold mb-0">Thêm liên hệ mới</h5>
                <button
                  type="button"
                  className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
                  onClick={() => setShowAddModal(false)}
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateContact}>
                <div className="p-6">
                  <div className="mb-4">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Họ tên khách hàng <span className="text-red-600">*</span>
                    </label>
                    <input
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                      value={addForm.name}
                      onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                      placeholder="Ví dụ: Nguyễn Văn A"
                      required
                    />
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Email <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="email"
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                      value={addForm.email}
                      onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                      placeholder="example@gmail.com"
                      required
                    />
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Số điện thoại <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="tel"
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                      value={addForm.phone}
                      onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                      placeholder="0912345678"
                      required
                    />
                  </div>

                  <div className="mb-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Nội dung liên hệ <span className="text-red-600">*</span>
                    </label>
                    <textarea
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                      rows={4}
                      value={addForm.message}
                      onChange={(e) => setAddForm({ ...addForm, message: e.target.value })}
                      placeholder="Nhập nội dung cần tư vấn hoặc ghi chú..."
                      required
                    />
                  </div>
                </div>

                <div className="bg-gray-50 border-t border-gray-200 py-3.5 px-6 flex justify-end gap-2">
                  <button
                    type="button"
                    className="px-4 py-2 text-sm font-medium rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors"
                    onClick={() => setShowAddModal(false)}
                    disabled={submitting}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium rounded-xl bg-primary hover:bg-primary-hover text-white inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
                    disabled={submitting}
                  >
                    {submitting && (
                      <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    )}
                    <span>{submitting ? 'Đang lưu...' : '+ Lưu liên hệ'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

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
