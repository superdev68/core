import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createBlogCategory,
  deleteBlogCategory,
  getAdminBlogCategories,
  updateBlogCategory
} from '../services/api';
import Loading from '../components/Loading';
import ToastNotify from '../components/ToastNotify';
import ConfirmModal from '../components/ConfirmModal';

const emptyForm = {
  name: '',
  slug: '',
  parentId: '',
  description: '',
  sortOrder: 0
};

function AdminBlogCategories() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [notify, setNotify] = useState(null);
  const toastTimeoutRef = useRef(null);

  const showNotify = (message, type = 'success') => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setNotify({ id: Date.now(), message, type });
    toastTimeoutRef.current = setTimeout(() => setNotify(null), 3500);
  };

  const loadCategories = () => {
    setLoading(true);
    getAdminBlogCategories()
      .then((res) => setCategories(res.data || []))
      .catch(() => showNotify('Không thể tải danh sách danh mục blog.', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleEdit = (cat) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name || '',
      slug: cat.slug || '',
      parentId: cat.parent?.id || '',
      description: cat.description || '',
      sortOrder: cat.sortOrder || 0
    });
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showNotify('Vui lòng nhập tên danh mục.', 'error');
      return;
    }

    setSaving(true);
    const payload = {
      ...form,
      parentId: form.parentId ? Number(form.parentId) : null,
      sortOrder: Number(form.sortOrder) || 0
    };

    try {
      if (editingId) {
        await updateBlogCategory(editingId, payload);
        showNotify('Cập nhật danh mục thành công!');
      } else {
        await createBlogCategory(payload);
        showNotify('Tạo mới danh mục thành công!');
      }
      handleCancel();
      loadCategories();
    } catch (err) {
      const msg = err.response?.data?.message || 'Có lỗi xảy ra khi lưu danh mục.';
      showNotify(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!categoryToDelete) return;
    try {
      await deleteBlogCategory(categoryToDelete.id);
      showNotify('Đã xóa danh mục thành công!');
      setCategoryToDelete(null);
      loadCategories();
    } catch (err) {
      const msg = err.response?.data?.message || 'Không thể xóa danh mục.';
      showNotify(msg, 'error');
    }
  };

  return (
    <main className="container-fluid py-4 px-lg-5">
      <ToastNotify notify={notify} />

      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1">Danh mục Blog</h1>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0 small">
              <li className="breadcrumb-item"><Link to="/admin">Admin</Link></li>
              <li className="breadcrumb-item"><Link to="/admin/blog">Bài viết blog</Link></li>
              <li className="breadcrumb-item active">Danh mục</li>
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
        {/* Form thêm / sửa (bên trái) */}
        <div className="col-lg-4">
          <div className="card shadow-sm border-0 sticky-top" style={{ top: '80px' }}>
            <div className="card-header bg-white py-3">
              <h5 className="card-title mb-0 fw-bold">
                {editingId ? '✏️ Sửa danh mục' : '➕ Thêm danh mục mới'}
              </h5>
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label fw-semibold">
                    Tên danh mục <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="VD: Tin tức công nghệ..."
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">Đường dẫn tĩnh (Slug)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Tự động tạo nếu để trống"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">Danh mục cha</label>
                  <select
                    className="form-select"
                    value={form.parentId}
                    onChange={(e) => setForm({ ...form, parentId: e.target.value })}
                  >
                    <option value="">-- Là danh mục gốc (không có cha) --</option>
                    {categories
                      .filter((c) => !editingId || c.id !== editingId)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">Thứ tự hiển thị</label>
                  <input
                    type="number"
                    className="form-control"
                    value={form.sortOrder}
                    onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">Mô tả danh mục</label>
                  <textarea
                    className="form-control"
                    rows="3"
                    placeholder="Mô tả ngắn gọn về chủ đề bài viết trong danh mục này..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  ></textarea>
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

        {/* Danh sách danh mục (bên phải) */}
        <div className="col-lg-8">
          <div className="card shadow-sm border-0">
            <div className="card-body p-0">
              {loading ? (
                <div className="py-5 text-center">
                  <Loading message="Đang tải danh mục blog..." />
                </div>
              ) : categories.length === 0 ? (
                <div className="py-5 text-center text-muted">
                  <h5>Chưa có danh mục blog nào</h5>
                  <p className="small">Vui lòng điền form bên trái để tạo danh mục đầu tiên.</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th style={{ width: '60px' }}>Thứ tự</th>
                        <th>Tên danh mục</th>
                        <th>Slug</th>
                        <th>Mô tả</th>
                        <th className="text-end" style={{ width: '120px' }}>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {categories.map((cat) => (
                        <tr key={cat.id}>
                          <td className="fw-bold text-center text-muted">{cat.sortOrder}</td>
                          <td>
                            <div className="fw-semibold text-dark">{cat.name}</div>
                            {cat.parent && (
                              <div className="small text-muted">↳ Danh mục cha: {cat.parent.name}</div>
                            )}
                          </td>
                          <td>
                            <span className="badge bg-light text-dark border">/{cat.slug}</span>
                          </td>
                          <td className="small text-muted text-truncate" style={{ maxWidth: '250px' }}>
                            {cat.description || '—'}
                          </td>
                          <td className="text-end">
                            <button
                              className="btn btn-outline-primary btn-sm me-1"
                              onClick={() => handleEdit(cat)}
                              title="Sửa"
                            >
                              ✏️
                            </button>
                            <button
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => setCategoryToDelete(cat)}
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
        isOpen={!!categoryToDelete}
        title="Xác nhận xóa danh mục blog"
        message={`Bạn có chắc chắn muốn xóa danh mục "${categoryToDelete?.name}"?`}
        confirmText="Xóa danh mục"
        cancelText="Hủy"
        onConfirm={handleDeleteConfirm}
        onClose={() => setCategoryToDelete(null)}
      />
    </main>
  );
}

export default AdminBlogCategories;
