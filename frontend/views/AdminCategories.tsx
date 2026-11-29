import { useEffect, useState, useMemo } from 'react';
import { Link } from '../lib/router';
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
    const params: any = {};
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

    const isDuplicate = categories.some(
      (c) => c.name && c.name.trim().toLowerCase() === trimmedName.toLowerCase() && c.id !== editingId
    );
    if (isDuplicate) {
      showNotify(`Tên danh mục "${trimmedName}" đã tồn tại.`, 'error');
      return;
    }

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
    <div className="space-y-6">
      {/* Page Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <nav className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
            <Link to="/admin" className="hover:text-primary">Dashboard</Link>
            <span>/</span>
            <span className="text-primary font-semibold">Categories</span>
          </nav>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white">Category Management</h2>
        </div>
        <Link to="/categories" className="na-btn-outline self-start sm:self-auto">
          Store Categories
        </Link>
      </div>

      <ToastNotify notify={notify} onClose={closeNotify} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Add / Edit Category */}
        <div className="lg:col-span-4">
          <form onSubmit={handleSubmit} className="na-card sticky top-24 overflow-hidden">
            <div className="border-b border-[#E6EBF1] dark:border-[#27303E] px-6 py-4 flex items-center justify-between">
              <h5 className="text-base font-bold text-[#111928] dark:text-white mb-0">
                {editingId ? 'Edit Category' : 'Add New Category'}
              </h5>
              {editingId && (
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                  Editing
                </span>
              )}
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="na-label">
                  Category Name <span className="text-[#F23030]">*</span>
                </label>
                <input
                  type="text"
                  className="na-input"
                  placeholder="e.g. MacBook Pro, Accessories..."
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="na-label">Parent Category</label>
                <CustomSelect
                  value={form.parentId}
                  onChange={(val) => setForm({ ...form, parentId: val })}
                  options={parentOptions}
                  placeholder="-- None (Root Category) --"
                  maxHeight="250px"
                  searchable={true}
                />
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
                  Chọn danh mục cha nếu muốn tạo danh mục con.
                </div>
              </div>

              <div>
                <label className="na-label">Description</label>
                <textarea
                  className="na-input"
                  rows={3}
                  placeholder="Brief description about this category..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                ></textarea>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="submit"
                  className="na-btn-primary flex-1"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <span
                        className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
                        role="status"
                        aria-hidden="true"
                      ></span>
                      Saving...
                    </>
                  ) : editingId ? (
                    'Update Category'
                  ) : (
                    'Create Category'
                  )}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="na-btn-outline"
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

        {/* Categories Table */}
        <div className="lg:col-span-8">
          <div className="na-card overflow-hidden">
            <div className="p-5 border-b border-[#E6EBF1] dark:border-[#27303E]">
              <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                <div className="sm:col-span-6">
                  <input
                    type="text"
                    className="na-input py-2"
                    placeholder="Search by name or description..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-4">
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
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="na-btn-primary w-full py-2"
                  >
                    Filter
                  </button>
                </div>
              </form>
            </div>

            {loading ? (
              <Loading />
            ) : categories.length === 0 ? (
              <div className="p-12 text-center text-gray-400">
                Không tìm thấy danh mục nào.
              </div>
            ) : (
              <>
                <div className="overflow-x-auto custom-brand-scrollbar">
                  <table className="w-full min-w-[700px] text-sm text-left align-middle border-collapse">
                    <thead>
                      <tr>
                        <th style={{ width: '50px' }} className="na-table-th text-center">#</th>
                        <th className="na-table-th min-w-[160px]">Category Name</th>
                        <th className="na-table-th">Hierarchy</th>
                        <th className="na-table-th">Products</th>
                        <th className="na-table-th">Description</th>
                        <th
                          style={{ width: '140px' }}
                          className="na-table-th text-right pr-6 sticky right-0 z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.04)]"
                        >
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E]">
                      {paginatedCategories.map((category, idx) => (
                        <tr
                          key={category.id}
                          className="hover:bg-[#F7F9FC] dark:hover:bg-[#182534] transition-colors group"
                        >
                          <td className="px-3 py-3.5 text-center text-gray-400 text-xs font-semibold whitespace-nowrap">
                            {startIndex + idx + 1}
                          </td>
                          <td className="px-4 py-3.5 min-w-[160px] max-w-[220px]">
                            <div
                              className="font-semibold text-[#111928] dark:text-white truncate"
                              title={category.name}
                            >
                              {category.name}
                            </div>
                            <span className="text-[11px] text-gray-400 font-mono">
                              ID: {category.id ? category.id.substring(0, 8) : ''}...
                            </span>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            {category.parentName ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[6px] text-xs font-semibold bg-primary/10 text-primary">
                                ↳ {category.parentName}
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] text-xs font-semibold bg-[#F7F9FC] dark:bg-[#1F2A37] text-gray-600 dark:text-gray-300 border border-[#E6EBF1] dark:border-[#27303E]">
                                Root
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#22AD5C]/10 text-[#22AD5C]">
                              {category.productCount || 0} items
                            </span>
                          </td>
                          <td
                            style={{ maxWidth: '180px' }}
                            className="px-4 py-3.5 truncate text-gray-500 dark:text-gray-400"
                            title={category.description}
                          >
                            {category.description || '—'}
                          </td>
                          <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap sticky right-0 bg-white dark:bg-[#122031] group-hover:bg-[#F7F9FC] dark:group-hover:bg-[#182534] transition-colors z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.04)]">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                className="p-2 rounded-[7px] text-primary hover:bg-primary/10 transition-colors"
                                onClick={() => editCategory(category)}
                                title="Edit Category"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                              <button
                                type="button"
                                className="p-2 rounded-[7px] text-[#F23030] hover:bg-[#F23030]/10 transition-colors"
                                onClick={() => setCategoryToDelete(category)}
                                title="Delete Category"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {categories.length > 0 && (
                  <div className="border-t border-[#E6EBF1] dark:border-[#27303E] p-4 md:px-6 bg-white dark:bg-[#122031]">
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
              </>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(categoryToDelete)}
        title="Xác nhận xóa danh mục"
        itemName={categoryToDelete?.name}
        confirmText="Xác nhận xóa"
        loading={isDeleting}
        onClose={() => setCategoryToDelete(null)}
        onConfirm={confirmDeleteCategory}
      />
    </div>
  );
}

export default AdminCategories;
