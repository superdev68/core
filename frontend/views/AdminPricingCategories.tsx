import { useEffect, useState } from 'react';
import { Link } from '../lib/router';
import {
  createPricingCategory,
  deletePricingCategory,
  getAdminPricingCategories,
  updatePricingCategory
} from '../services/api';
import Loading from '../components/Loading';
import ToastNotify, { useToast } from '../components/ToastNotify';
import ConfirmModal from '../components/ConfirmModal';

const emptyForm = {
  name: '',
  slug: '',
  description: '',
  status: 1,
  sortOrder: 0
};

function AdminPricingCategories() {
  const [categories, setCategories] = useState<any[]>([]);
  const [form, setForm] = useState<any>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { notify, showNotify, closeNotify } = useToast();

  const loadCategories = () => {
    setLoading(true);
    getAdminPricingCategories()
      .then((res) => setCategories(res.data || []))
      .catch(() => showNotify('Không thể tải danh sách danh mục bảng giá.', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleEdit = (cat: any) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name || '',
      slug: cat.slug || '',
      description: cat.description || '',
      status: cat.status ?? 1,
      sortOrder: cat.sortOrder ?? 0
    });
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showNotify('Vui lòng nhập tên danh mục.', 'error');
      return;
    }

    setSaving(true);
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim() || null,
      description: form.description.trim() || null,
      status: Number(form.status),
      sortOrder: Number(form.sortOrder) || 0
    };

    try {
      if (editingId) {
        await updatePricingCategory(editingId, payload);
        showNotify('Cập nhật danh mục bảng giá thành công!');
      } else {
        await createPricingCategory(payload);
        showNotify('Tạo danh mục bảng giá thành công!');
      }
      handleCancel();
      loadCategories();
    } catch (err: any) {
      showNotify(err.response?.data?.message || 'Có lỗi xảy ra khi lưu danh mục.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!categoryToDelete) return;
    setIsDeleting(true);
    try {
      await deletePricingCategory(categoryToDelete.id);
      if (editingId === categoryToDelete.id) handleCancel();
      showNotify('Đã xóa danh mục thành công!');
      setCategoryToDelete(null);
      loadCategories();
    } catch (err: any) {
      showNotify(err.response?.data?.message || 'Không thể xóa danh mục.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <ToastNotify notify={notify} onClose={closeNotify} />

      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white mb-1">Danh mục bảng giá</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-0">
            Phân loại các nhóm bảng giá dịch vụ hiển thị ngoài trang khách hàng.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/admin/pricing"
            className="inline-flex items-center gap-2 rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] px-4 py-2 text-sm font-medium text-[#111928] dark:text-white hover:bg-gray-50 dark:hover:bg-[#1F2A37] no-underline"
          >
            ← Danh sách bảng giá
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form thêm / sửa */}
        <div className="lg:col-span-4">
          <div className="rounded-[10px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] p-6 shadow-sm">
            <h3 className="text-base font-bold text-[#111928] dark:text-white mb-4">
              {editingId ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Tên danh mục <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="VD: Thiết kế website"
                  className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Slug (để trống sẽ tự tạo)
                </label>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="thiet-ke-website"
                  className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Mô tả
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Mô tả ngắn về danh mục bảng giá..."
                  className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    Thứ tự hiển thị
                  </label>
                  <input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                    className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    Trạng thái
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: Number(e.target.value) })}
                    className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                  >
                    <option value={1}>Hiển thị</option>
                    <option value={0}>Ẩn</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60 transition-colors"
                >
                  {saving ? 'Đang lưu...' : editingId ? 'Cập nhật' : 'Thêm mới'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="rounded-lg border border-[#E6EBF1] dark:border-[#27303E] px-4 py-2.5 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#1F2A37]"
                  >
                    Hủy
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

        {/* Danh sách */}
        <div className="lg:col-span-8">
          <div className="rounded-[10px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E6EBF1] dark:border-[#27303E] flex items-center justify-between">
              <h3 className="text-base font-bold text-[#111928] dark:text-white mb-0">
                Danh sách danh mục ({categories.length})
              </h3>
            </div>

            {loading ? (
              <div className="p-8">
                <Loading />
              </div>
            ) : categories.length === 0 ? (
              <div className="p-10 text-center text-sm text-gray-500 dark:text-gray-400">
                Chưa có danh mục bảng giá nào. Hãy tạo danh mục đầu tiên bên trái.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F7F9FC] dark:bg-[#1F2A37] text-xs uppercase text-gray-500 dark:text-gray-400 border-b border-[#E6EBF1] dark:border-[#27303E]">
                      <th className="py-3 px-4 font-semibold">Thứ tự</th>
                      <th className="py-3 px-4 font-semibold">Tên & Slug</th>
                      <th className="py-3 px-4 font-semibold">Trạng thái</th>
                      <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E] text-sm">
                    {categories.map((cat) => (
                      <tr key={cat.id} className="hover:bg-gray-50/70 dark:hover:bg-[#1F2A37]/40">
                        <td className="py-3.5 px-4 text-gray-600 dark:text-gray-300 font-medium">
                          {cat.sortOrder ?? 0}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-[#111928] dark:text-white">{cat.name}</div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">/{cat.slug}</div>
                          {cat.description && (
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-1">
                              {cat.description}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {cat.status === 1 ? (
                            <span className="inline-flex items-center rounded-full bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                              Hiển thị
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-gray-100 dark:bg-gray-700 px-2.5 py-0.5 text-xs font-medium text-gray-600 dark:text-gray-300">
                              Ẩn
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleEdit(cat)}
                            className="mr-2 rounded-md border border-[#E6EBF1] dark:border-[#27303E] px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/5"
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => setCategoryToDelete(cat)}
                            className="rounded-md border border-red-200 dark:border-red-900/50 px-2.5 py-1 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                          >
                            Xóa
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

      <ConfirmModal
        show={!!categoryToDelete}
        title="Xóa danh mục bảng giá"
        message={`Bạn có chắc muốn xóa danh mục "${categoryToDelete?.name}"? (Chỉ xóa được khi không còn bảng giá thuộc danh mục này.)`}
        confirmText="Xóa"
        cancelText="Hủy"
        variant="danger"
        loading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setCategoryToDelete(null)}
      />
    </div>
  );
}

export default AdminPricingCategories;
