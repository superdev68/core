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
    <main className="container py-10">
      <div className="flex flex-wrap justify-between items-center mb-6 gap-3">
        <div>
          <h1 className="section-title text-3xl mb-1">Category Management</h1>
          <p className="text-gray-500 mb-0">
            Quản lý danh mục, cấu trúc phân cấp, thêm, sửa và xóa danh mục sản phẩm.
          </p>
        </div>
        <Link
          to="/categories"
          className="px-4 py-2 rounded-xl font-medium border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors"
        >
          ← Danh sách Category
        </Link>
      </div>

      <ToastNotify notify={notify} onClose={closeNotify} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form thêm / sửa */}
        <div className="lg:col-span-5">
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border-0 shadow-sm sticky top-8">
            <div className="p-6">
              <h5 className="text-lg font-bold mb-4">{editingId ? 'Edit Category' : 'Add Category'}</h5>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Name <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                  placeholder="e.g. Laptops, Accessories..."
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Parent Category</label>
                <CustomSelect
                  value={form.parentId}
                  onChange={(val) => setForm({ ...form, parentId: val })}
                  options={parentOptions}
                  placeholder="-- None (Root Category) --"
                  maxHeight="250px"
                  searchable={true}
                />
                <div className="text-xs text-gray-500 mt-1">Chọn danh mục cha nếu muốn tạo danh mục con.</div>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Description</label>
                <textarea
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                  rows={3}
                  placeholder="Brief description about this category..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                ></textarea>
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl font-medium bg-primary hover:bg-primary-hover text-white inline-flex items-center transition-colors disabled:opacity-60"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <span
                        className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"
                        role="status"
                        aria-hidden="true"
                      ></span>
                      Đang lưu...
                    </>
                  ) : editingId ? (
                    'Update Category'
                  ) : (
                    'Add Category'
                  )}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="px-4 py-2 rounded-xl font-medium border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors"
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
        <div className="lg:col-span-7">
          <div className="bg-white rounded-2xl border-0 shadow-sm mb-4">
            <div className="p-4">
              <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <div className="sm:col-span-6">
                  <input
                    type="text"
                    className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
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
                <div className="sm:col-span-2 flex gap-1">
                  <button
                    type="submit"
                    className="w-full px-3 py-1.5 text-sm font-medium rounded-xl bg-primary hover:bg-primary-hover text-white transition-colors"
                  >
                    Filter
                  </button>
                </div>
              </form>
            </div>
          </div>

          {loading ? (
            <Loading />
          ) : categories.length === 0 ? (
            <div className="bg-white rounded-2xl border-0 shadow-sm p-6 text-center text-gray-400">
              Không tìm thấy danh mục nào.
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto custom-brand-scrollbar">
                <table className="w-full min-w-[760px] text-sm text-left align-middle">
                  <thead className="bg-gray-50 text-gray-700 border-b border-gray-200 whitespace-nowrap">
                    <tr>
                      <th style={{ width: '45px' }} className="px-3 py-3 text-center font-semibold">#</th>
                      <th className="px-3 py-3 font-semibold min-w-[140px] max-w-[220px]">Name</th>
                      <th className="px-3 py-3 font-semibold">Parent</th>
                      <th className="px-3 py-3 font-semibold">Products</th>
                      <th className="px-3 py-3 font-semibold">Description</th>
                      <th
                        style={{ width: '160px' }}
                        className="px-3 py-3 font-semibold text-right whitespace-nowrap sticky right-0 bg-gray-50 z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.06)]"
                      >
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {paginatedCategories.map((category, idx) => (
                      <tr key={category.id} className="hover:bg-gray-50/80 transition-colors group">
                        <td className="px-3 py-3 text-center text-gray-400 text-xs font-semibold whitespace-nowrap">
                          {startIndex + idx + 1}
                        </td>
                        <td className="px-3 py-3 min-w-[140px] max-w-[220px]">
                          <div className="font-semibold text-gray-900 truncate" title={category.name}>
                            {category.name}
                          </div>
                          <small className="text-gray-400 font-mono" style={{ fontSize: '0.75rem' }}>
                            {category.id ? category.id.substring(0, 8) : ''}...
                          </small>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          {category.parentName ? (
                            <span className="inline-block px-2 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-800 border border-gray-200">
                              📁 {category.parentName}
                            </span>
                          ) : (
                            <span className="text-gray-400 text-xs">Root</span>
                          )}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <span className="inline-block px-2 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
                            {category.productCount || 0} items
                          </span>
                        </td>
                        <td
                          style={{ maxWidth: '180px' }}
                          className="px-3 py-3 truncate text-gray-700"
                          title={category.description}
                        >
                          {category.description || <span className="text-gray-400 text-xs">—</span>}
                        </td>
                        <td className="px-3 py-3 text-right whitespace-nowrap sticky right-0 bg-white group-hover:bg-[#f9fafb] z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.06)]">
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              className="px-3 py-1.5 text-xs font-medium rounded-xl border border-primary text-primary hover:bg-primary hover:text-white transition-colors"
                              onClick={() => editCategory(category)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="px-3 py-1.5 text-xs font-medium rounded-xl border border-red-500 text-red-600 hover:bg-red-600 hover:text-white transition-colors"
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
                <div className="border-t border-gray-100 p-4 bg-white">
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
