import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { createCategory, deleteCategory, getCategories, updateCategory } from '../services/api';
import Loading from '../components/Loading';
import CustomSelect from '../components/CustomSelect';
import ToastNotify, { useToast } from '../components/ToastNotify';
import Pagination from '../components/Pagination';
import ConfirmModal from '../components/ConfirmModal';

const emptyForm = { name: '', description: '', parentId: '' };

function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [parentFilter, setParentFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { notify, showNotify, closeNotify } = useToast();

  const loadCategories = (keyword = searchTerm, parentId = parentFilter, silent = false) => {
    if (!silent) setLoading(true);
    const params = {};
    if (keyword) params.keyword = keyword;
    if (parentId) params.parentId = parentId;

    return getCategories(params)
      .then((response) => setCategories(Array.isArray(response.data) ? response.data : []))
      .catch(() => showNotify('Không thể tải danh sách danh mục.', 'error'))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    setCurrentPage(1);
    loadCategories(searchTerm, parentFilter);
  }, [parentFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    loadCategories(searchTerm, parentFilter);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedName = form.name.trim();
    if (!trimmedName) {
      showNotify('Vui lòng nhập tên danh mục.', 'error');
      return;
    }

    // Kiểm tra trùng tên danh mục
    const isDuplicate = categories.some(
      (c) => c.name && c.name.trim().toLowerCase() === trimmedName.toLowerCase() && c.id !== editingId
    );
    if (isDuplicate) {
      showNotify(`Tên danh mục "${trimmedName}" đã tồn tại.`, 'error');
      return;
    }

    // Kiểm tra danh mục cha không được trùng chính nó
    if (editingId && form.parentId === editingId) {
      showNotify('Danh mục không thể làm cha của chính nó.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: trimmedName,
        description: form.description ? form.description.trim() : '',
        parentId: form.parentId ? form.parentId.trim() : null
      };

      if (editingId) {
        await updateCategory(editingId, payload);
        showNotify(`Đã cập nhật danh mục "${trimmedName}" thành công!`, 'success');
      } else {
        await createCategory(payload);
        showNotify(`Đã thêm danh mục mới "${trimmedName}" thành công!`, 'success');
      }
      setForm(emptyForm);
      setEditingId(null);
      await loadCategories(searchTerm, parentFilter, true);
    } catch (err) {
      let msg = err.response?.data?.message || 'Không thể lưu danh mục.';
      if (typeof msg === 'string') {
        const lower = msg.toLowerCase();
        if (lower.includes('already exists')) {
          msg = `Tên danh mục "${trimmedName}" đã tồn tại.`;
        } else if (lower.includes('name is required') || lower.includes('required')) {
          msg = 'Vui lòng nhập tên danh mục.';
        } else if (lower.includes('own parent')) {
          msg = 'Danh mục không thể làm cha của chính nó.';
        } else if (lower.includes('circular reference')) {
          msg = 'Không thể chọn danh mục con làm danh mục cha (phát hiện vòng lặp tham chiếu).';
        }
      }
      showNotify(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const editCategory = (category) => {
    setEditingId(category.id);
    setForm({
      name: category.name || '',
      description: category.description || '',
      parentId: category.parentId || ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const confirmDeleteCategory = async () => {
    if (!categoryToDelete) return;
    const { id, name: catName } = categoryToDelete;

    setIsDeleting(true);
    try {
      await deleteCategory(id);
      if (editingId === id) {
        setEditingId(null);
        setForm(emptyForm);
      }
      showNotify(`Đã xóa danh mục "${catName || 'này'}" thành công!`, 'success');
      setCategoryToDelete(null);
      await loadCategories(searchTerm, parentFilter, true);
    } catch (err) {
      let msg = err.response?.data?.message || 'Không thể xóa danh mục.';
      if (typeof msg === 'string') {
        const lower = msg.toLowerCase();
        if (lower.includes('still has products')) {
          msg = `Không thể xóa danh mục "${catName}" vì vẫn còn sản phẩm liên kết.`;
        } else if (lower.includes('has subcategories')) {
          msg = `Không thể xóa danh mục "${catName}" vì đang có danh mục con. Vui lòng chuyển hoặc xóa danh mục con trước.`;
        } else if (lower.includes('cannot be deleted') || lower.includes('foreign key')) {
          msg = `Không thể xóa danh mục "${catName}" vì đang được sử dụng ở dữ liệu khác.`;
        }
      }
      showNotify(msg, 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  // Danh sách các categories tiềm năng có thể làm cha khi thêm/sửa
  const availableParents = useMemo(() => {
    return categories.filter((c) => !editingId || c.id !== editingId);
  }, [categories, editingId]);

  const parentOptions = useMemo(() => {
    return [
      { value: '', label: '-- None (Root Category) --' },
      ...availableParents.map((cat) => ({
        value: cat.id,
        label: cat.name
      }))
    ];
  }, [availableParents]);

  const filterOptions = useMemo(() => {
    return [
      { value: '', label: 'All Categories' },
      { value: 'root', label: 'Root Categories Only' },
      ...categories
        .filter((c) => !c.parentId)
        .map((root) => ({
          value: root.id,
          label: `Sub of ${root.name}`
        }))
    ];
  }, [categories]);

  const totalPages = Math.max(1, Math.ceil(categories.length / pageSize));
  const validCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (validCurrentPage - 1) * pageSize;
  const paginatedCategories = useMemo(() => {
    return categories.slice(startIndex, startIndex + pageSize);
  }, [categories, startIndex, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  return (
    <main className="container py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h1 className="section-title mb-1">Category Management</h1>
          <p className="text-secondary mb-0">Quản lý danh mục, cấu trúc phân cấp, thêm, sửa và xóa danh mục sản phẩm.</p>
        </div>
        <Link to="/categories" className="btn btn-outline-secondary">
          ← Danh sách Category
        </Link>
      </div>

      {/* Toast Notification góc trên phía bên phải (Giống Brand) */}
      <ToastNotify notify={notify} onClose={closeNotify} />

      <div className="row g-4 align-items-start">
        {/* Form thêm / sửa */}
        <div className="col-lg-5">
          <form onSubmit={handleSubmit} className="card border-0 shadow-sm sticky-top" style={{ top: '2rem' }}>
            <div className="card-body p-4">
              <h5 className="mb-3">{editingId ? 'Edit Category' : 'Add Category'}</h5>

              <div className="mb-3">
                <label className="form-label fw-semibold">
                  Name <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Laptops, Accessories..."
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">Parent Category</label>
                <CustomSelect
                  value={form.parentId}
                  onChange={(val) => setForm({ ...form, parentId: val })}
                  options={parentOptions}
                  placeholder="-- None (Root Category) --"
                  maxHeight="250px"
                  searchable={true}
                />
                <div className="form-text">Chọn danh mục cha nếu muốn tạo danh mục con.</div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">Description</label>
                <textarea
                  className="form-control"
                  rows="3"
                  placeholder="Brief description about this category..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                ></textarea>
              </div>

              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                      Đang lưu...
                    </>
                  ) : (
                    editingId ? 'Update Category' : 'Add Category'
                  )}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    disabled={saving}
                    onClick={() => {
                      setEditingId(null);
                      setForm(emptyForm);
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>

        {/* Danh sách categories */}
        <div className="col-lg-7">
          {/* Filter & Search Bar */}
          <div className="card border-0 shadow-sm mb-3">
            <div className="card-body p-3">
              <form onSubmit={handleSearchSubmit} className="row g-2 align-items-center">
                <div className="col-sm-6">
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Search by name or description..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="col-sm-4">
                  <CustomSelect
                    size="sm"
                    value={parentFilter}
                    onChange={(val) => setParentFilter(val)}
                    options={filterOptions}
                    placeholder="All Categories"
                    maxHeight="220px"
                    searchable={true}
                  />
                </div>
                <div className="col-sm-2 d-flex gap-1">
                  <button type="submit" className="btn btn-sm btn-primary w-100">
                    Filter
                  </button>
                </div>
              </form>
            </div>
          </div>

          {loading ? (
            <Loading />
          ) : categories.length === 0 ? (
            <div className="card border-0 shadow-sm p-4 text-center text-muted">
              Không tìm thấy danh mục nào.
            </div>
          ) : (
            <div className="bg-white rounded-4 shadow-sm overflow-hidden">
              <div className="table-responsive">
                <table className="table align-middle mb-0 table-hover">
                  <thead className="table-light">
                    <tr>
                      <th style={{ width: '45px' }} className="text-center">#</th>
                      <th>Name</th>
                      <th>Parent</th>
                      <th>Products</th>
                      <th>Description</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedCategories.map((category, idx) => (
                      <tr key={category.id}>
                        <td className="text-center text-muted small fw-semibold">
                          {startIndex + idx + 1}
                        </td>
                        <td>
                          <div className="fw-semibold text-dark">{category.name}</div>
                          <small className="text-muted font-monospace" style={{ fontSize: '0.75rem' }}>
                            {category.id ? category.id.substring(0, 8) : ''}...
                          </small>
                        </td>
                        <td>
                          {category.parentName ? (
                            <span className="badge bg-light text-dark border">
                              📁 {category.parentName}
                            </span>
                          ) : (
                            <span className="text-muted small">Root</span>
                          )}
                        </td>
                        <td>
                          <span className="badge bg-secondary-subtle text-secondary border">
                            {category.productCount || 0} items
                          </span>
                        </td>
                        <td style={{ maxWidth: '180px' }} className="text-truncate" title={category.description}>
                          {category.description || <span className="text-muted small">—</span>}
                        </td>
                        <td className="text-end">
                          <div className="d-inline-flex gap-2">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => editCategory(category)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => setCategoryToDelete(category)}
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
              {categories.length > 0 && (
                <div className="border-top p-3 bg-white">
                  <Pagination
                    currentPage={validCurrentPage}
                    totalItems={categories.length}
                    pageSize={pageSize}
                    onPageChange={(p) => setCurrentPage(p)}
                    onPageSizeChange={(newSize) => {
                      setPageSize(newSize);
                      setCurrentPage(1);
                    }}
                    pageSizeOptions={[5, 10, 20, 50, 100]}
                    itemLabel="danh mục"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal xác nhận xóa danh mục ở giữa trang */}
      <ConfirmModal
        isOpen={Boolean(categoryToDelete)}
        title="Xác nhận xóa danh mục"
        itemName={categoryToDelete?.name}
        confirmText="Xác nhận xóa"
        loading={isDeleting}
        onClose={() => setCategoryToDelete(null)}
        onConfirm={confirmDeleteCategory}
      />
    </main>
  );
}

export default AdminCategories;
