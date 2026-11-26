import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createBlogAuthor,
  deleteBlogAuthor,
  getAdminBlogAuthors,
  resolveImageUrl,
  updateBlogAuthor,
  uploadBlogImage
} from '../services/api';
import Loading from '../components/Loading';
import ToastNotify from '../components/ToastNotify';
import ConfirmModal from '../components/ConfirmModal';

const emptyForm = {
  name: '',
  avatarUrl: ''
};

function AdminBlogAuthors() {
  const [authors, setAuthors] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [authorToDelete, setAuthorToDelete] = useState(null);
  const [notify, setNotify] = useState(null);
  const toastTimeoutRef = useRef(null);

  const showNotify = (message, type = 'success') => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setNotify({ id: Date.now(), message, type });
    toastTimeoutRef.current = setTimeout(() => setNotify(null), 3500);
  };

  const loadAuthors = () => {
    setLoading(true);
    getAdminBlogAuthors()
      .then((res) => setAuthors(res.data || []))
      .catch(() => showNotify('Không thể tải danh sách tác giả.', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAuthors();
  }, []);

  const handleEdit = (a) => {
    setEditingId(a.id);
    setForm({
      name: a.name || '',
      avatarUrl: a.avatarUrl || ''
    });
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleUploadAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const data = await uploadBlogImage(file);
      setForm((prev) => ({ ...prev, avatarUrl: data.url }));
      showNotify('Tải ảnh đại diện tác giả thành công!');
    } catch {
      showNotify('Tải ảnh thất bại.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showNotify('Vui lòng nhập tên tác giả.', 'error');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateBlogAuthor(editingId, form);
        showNotify('Cập nhật tác giả thành công!');
      } else {
        await createBlogAuthor(form);
        showNotify('Thêm tác giả thành công!');
      }
      handleCancel();
      loadAuthors();
    } catch (err) {
      const msg = err.response?.data?.message || 'Có lỗi xảy ra khi lưu tác giả.';
      showNotify(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!authorToDelete) return;
    try {
      await deleteBlogAuthor(authorToDelete.id);
      showNotify('Đã xóa tác giả thành công!');
      setAuthorToDelete(null);
      loadAuthors();
    } catch {
      showNotify('Không thể xóa tác giả.', 'error');
    }
  };

  return (
    <main className="container-fluid py-4 px-lg-5">
      <ToastNotify notify={notify} />

      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1">Tác giả Blog</h1>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0 small">
              <li className="breadcrumb-item"><Link to="/admin">Admin</Link></li>
              <li className="breadcrumb-item"><Link to="/admin/blog">Bài viết blog</Link></li>
              <li className="breadcrumb-item active">Tác giả</li>
            </ol>
          </nav>
        </div>
        <div className="d-flex gap-2">
          <Link to="/admin/blog" className="btn btn-outline-primary">
            📝 Quay lại Quản lý Bài viết
          </Link>
        </div>
      </div>

      <div className="row g-4">
        {/* Form thêm / sửa tác giả */}
        <div className="col-lg-4">
          <div className="card shadow-sm border-0 sticky-top" style={{ top: '80px' }}>
            <div className="card-header bg-white py-3">
              <h5 className="card-title mb-0 fw-bold">
                {editingId ? '✏️ Sửa tác giả' : '➕ Thêm tác giả mới'}
              </h5>
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label fw-semibold">
                    Họ và tên tác giả <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="VD: Nguyễn Văn A..."
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">Ảnh đại diện (Avatar)</label>
                  <div className="input-group mb-2">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Dán link ảnh hoặc tải lên..."
                      value={form.avatarUrl}
                      onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
                    />
                    <label className="btn btn-outline-secondary mb-0">
                      {uploading ? 'Đang tải...' : '📁 Tải lên'}
                      <input
                        type="file"
                        hidden
                        accept="image/*"
                        onChange={handleUploadAvatar}
                        disabled={uploading}
                      />
                    </label>
                  </div>
                  {form.avatarUrl && (
                    <div className="d-flex align-items-center gap-2 p-2 bg-light rounded">
                      <img
                        src={resolveImageUrl(form.avatarUrl)}
                        alt="Avatar preview"
                        className="rounded-circle"
                        style={{ width: '48px', height: '48px', objectFit: 'cover' }}
                      />
                      <span className="small text-muted">Xem trước ảnh đại diện</span>
                    </div>
                  )}
                </div>

                <div className="d-flex gap-2">
                  <button type="submit" className="btn btn-primary flex-grow-1" disabled={saving}>
                    {saving ? 'Đang lưu...' : editingId ? 'Cập nhật' : 'Thêm mới'}
                  </button>
                  {editingId && (
                    <button type="button" className="btn btn-outline-secondary" onClick={handleCancel}>
                      Hủy
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Danh sách tác giả */}
        <div className="col-lg-8">
          <div className="card shadow-sm border-0">
            <div className="card-body p-0">
              {loading ? (
                <div className="py-5 text-center">
                  <Loading message="Đang tải danh sách tác giả..." />
                </div>
              ) : authors.length === 0 ? (
                <div className="py-5 text-center text-muted">
                  <h5>Chưa có tác giả nào</h5>
                  <p className="small">Vui lòng tạo tác giả đầu tiên bằng form bên trái.</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th style={{ width: '70px' }}>Ảnh</th>
                        <th>Tên tác giả</th>
                        <th>Ngày tạo</th>
                        <th className="text-end" style={{ width: '120px' }}>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {authors.map((a) => (
                        <tr key={a.id}>
                          <td>
                            {a.avatarUrl ? (
                              <img
                                src={resolveImageUrl(a.avatarUrl)}
                                alt={a.name}
                                className="rounded-circle"
                                style={{ width: '42px', height: '42px', objectFit: 'cover' }}
                              />
                            ) : (
                              <div
                                className="rounded-circle bg-secondary-subtle d-flex align-items-center justify-content-center text-secondary fw-bold"
                                style={{ width: '42px', height: '42px' }}
                              >
                                {a.name?.charAt(0)?.toUpperCase() || '?'}
                              </div>
                            )}
                          </td>
                          <td className="fw-semibold text-dark">{a.name}</td>
                          <td className="small text-muted">
                            {a.createdAt ? new Date(a.createdAt).toLocaleDateString('vi-VN') : '—'}
                          </td>
                          <td className="text-end">
                            <button
                              className="btn btn-outline-primary btn-sm me-1"
                              onClick={() => handleEdit(a)}
                              title="Sửa"
                            >
                              ✏️
                            </button>
                            <button
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => setAuthorToDelete(a)}
                              title="Xóa"
                            >
                              🗑️
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={!!authorToDelete}
        title="Xác nhận xóa tác giả"
        message={`Bạn có chắc chắn muốn xóa tác giả "${authorToDelete?.name}"?`}
        confirmText="Xóa tác giả"
        cancelText="Hủy"
        onConfirm={handleDeleteConfirm}
        onClose={() => setAuthorToDelete(null)}
      />
    </main>
  );
}

export default AdminBlogAuthors;
