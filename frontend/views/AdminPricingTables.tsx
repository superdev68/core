import { useEffect, useState } from 'react';
import { Link } from '../lib/router';
import {
  createPricingTable,
  deletePricingTable,
  getAdminPricingCategories,
  getAdminPricingTables,
  updatePricingTable
} from '../services/api';
import Loading from '../components/Loading';
import ToastNotify, { useToast } from '../components/ToastNotify';
import ConfirmModal from '../components/ConfirmModal';

const emptyForm = {
  categoryId: '',
  title: '',
  subtitle: '',
  description: '',
  slug: '',
  status: 1,
  sortOrder: 0
};

function AdminPricingTables() {
  const [tables, setTables] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [keyword, setKeyword] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<any>(emptyForm);

  const [tableToDelete, setTableToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { notify, showNotify, closeNotify } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [catRes, tblRes] = await Promise.all([
        getAdminPricingCategories(),
        getAdminPricingTables({
          categoryId: filterCategory || undefined,
          status: filterStatus !== '' ? Number(filterStatus) : undefined,
          keyword: keyword.trim() || undefined
        })
      ]);
      setCategories(catRes.data || []);
      setTables(tblRes.data || []);
    } catch {
      showNotify('Không thể tải dữ liệu bảng giá.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterCategory, filterStatus]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      categoryId: categories[0]?.id ? String(categories[0].id) : ''
    });
    setModalOpen(true);
  };

  const openEditModal = (tbl: any) => {
    setEditingId(tbl.id);
    setForm({
      categoryId: String(tbl.categoryId || ''),
      title: tbl.title || '',
      subtitle: tbl.subtitle || '',
      description: tbl.description || '',
      slug: tbl.slug || '',
      status: tbl.status ?? 1,
      sortOrder: tbl.sortOrder ?? 0
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.categoryId) {
      showNotify('Vui lòng chọn danh mục bảng giá.', 'error');
      return;
    }
    if (!form.title.trim()) {
      showNotify('Vui lòng nhập tiêu đề bảng giá.', 'error');
      return;
    }

    setSaving(true);
    const payload = {
      categoryId: Number(form.categoryId),
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || null,
      description: form.description.trim() || null,
      slug: form.slug.trim() || null,
      status: Number(form.status),
      sortOrder: Number(form.sortOrder) || 0
    };

    try {
      if (editingId) {
        await updatePricingTable(editingId, payload);
        showNotify('Cập nhật bảng giá thành công!');
      } else {
        await createPricingTable(payload);
        showNotify('Tạo bảng giá mới thành công!');
      }
      setModalOpen(false);
      loadData();
    } catch (err: any) {
      showNotify(err.response?.data?.message || 'Có lỗi xảy ra khi lưu bảng giá.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!tableToDelete) return;
    setIsDeleting(true);
    try {
      await deletePricingTable(tableToDelete.id);
      showNotify('Đã xóa bảng giá thành công!');
      setTableToDelete(null);
      loadData();
    } catch (err: any) {
      showNotify(err.response?.data?.message || 'Không thể xóa bảng giá.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <ToastNotify notify={notify} onClose={closeNotify} />

      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white mb-1">Quản lý bảng giá</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-0">
            Tạo bảng giá dịch vụ, quản lý các gói và ma trận so sánh tính năng.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/pricing/categories"
            className="rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] px-3.5 py-2 text-sm font-medium text-[#111928] dark:text-white hover:bg-gray-50 dark:hover:bg-[#1F2A37] no-underline"
          >
            Danh mục
          </Link>
          <Link
            to="/admin/pricing/features"
            className="rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] px-3.5 py-2 text-sm font-medium text-[#111928] dark:text-white hover:bg-gray-50 dark:hover:bg-[#1F2A37] no-underline"
          >
            Thư viện tính năng
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 shadow-sm"
          >
            + Thêm bảng giá
          </button>
        </div>
      </div>

      {/* Bộ lọc */}
      <div className="rounded-[10px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] p-4 shadow-sm">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-3 items-center">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm theo tiêu đề, slug..."
            className="w-full sm:w-64 rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
          />
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
          >
            <option value="">Tất cả danh mục</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="1">Hiển thị</option>
            <option value="0">Ẩn</option>
          </select>
          <button
            type="submit"
            className="rounded-lg border border-[#E6EBF1] dark:border-[#27303E] px-4 py-2 text-sm font-medium text-[#111928] dark:text-white hover:bg-gray-50 dark:hover:bg-[#1F2A37]"
          >
            Tìm kiếm
          </button>
        </form>
      </div>

      {/* Bảng dữ liệu */}
      <div className="rounded-[10px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8">
            <Loading />
          </div>
        ) : tables.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
              Chưa có bảng giá nào phù hợp.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90"
            >
              + Tạo bảng giá đầu tiên
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F9FC] dark:bg-[#1F2A37] text-xs uppercase text-gray-500 dark:text-gray-400 border-b border-[#E6EBF1] dark:border-[#27303E]">
                  <th className="py-3.5 px-4 font-semibold">#</th>
                  <th className="py-3.5 px-4 font-semibold">Tiêu đề bảng giá</th>
                  <th className="py-3.5 px-4 font-semibold">Danh mục</th>
                  <th className="py-3.5 px-4 font-semibold text-center">Số gói</th>
                  <th className="py-3.5 px-4 font-semibold">Trạng thái</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E] text-sm">
                {tables.map((tbl) => (
                  <tr key={tbl.id} className="hover:bg-gray-50/70 dark:hover:bg-[#1F2A37]/40">
                    <td className="py-3.5 px-4 text-gray-500">{tbl.sortOrder ?? 0}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#111928] dark:text-white">{tbl.title}</div>
                      {tbl.subtitle && (
                        <div className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1">
                          {tbl.subtitle}
                        </div>
                      )}
                      <div className="text-xs text-primary mt-0.5">/pricing/{tbl.slug}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex rounded-md bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                        {tbl.categoryName}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-semibold text-[#111928] dark:text-white">
                      {tbl.packageCount ?? 0}
                    </td>
                    <td className="py-3.5 px-4">
                      {tbl.status === 1 ? (
                        <span className="inline-flex items-center rounded-full bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                          Hiển thị
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-gray-100 dark:bg-gray-700 px-2.5 py-0.5 text-xs font-medium text-gray-600 dark:text-gray-300">
                          Ẩn
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                      <Link
                        to={`/admin/pricing/${tbl.id}`}
                        className="inline-flex items-center rounded-md bg-primary/10 dark:bg-primary/25 px-3 py-1.5 text-xs font-semibold text-primary dark:text-white hover:bg-primary hover:text-white transition-colors no-underline"
                      >
                        Gói & Ma trận
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEditModal(tbl)}
                        className="rounded-md border border-[#E6EBF1] dark:border-[#27303E] px-2.5 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#1F2A37]"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => setTableToDelete(tbl)}
                        className="rounded-md border border-red-200 dark:border-red-900/50 px-2.5 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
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

      {/* Modal thêm/sửa bảng giá */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-xl border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6EBF1] dark:border-[#27303E]">
              <h3 className="text-lg font-bold text-[#111928] dark:text-white mb-0">
                {editingId ? 'Chỉnh sửa bảng giá' : 'Thêm bảng giá mới'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Danh mục <span className="text-red-500">*</span>
                </label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                  required
                >
                  <option value="">-- Chọn danh mục --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Tiêu đề bảng giá <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="VD: Bảng giá thiết kế website"
                  className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Tiêu đề phụ (Subtitle)
                </label>
                <input
                  type="text"
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  placeholder="Giải pháp website chuyên nghiệp cho doanh nghiệp"
                  className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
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

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E6EBF1] dark:border-[#27303E]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[#E6EBF1] dark:border-[#27303E] px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#1F2A37]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
                >
                  {saving ? 'Đang lưu...' : editingId ? 'Lưu thay đổi' : 'Tạo bảng giá'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        show={!!tableToDelete}
        title="Xóa bảng giá"
        message={`Xóa bảng giá "${tableToDelete?.title}" sẽ xóa luôn tất cả các gói dịch vụ thuộc bảng giá này. Bạn có chắc chắn?`}
        confirmText="Xóa"
        cancelText="Hủy"
        variant="danger"
        loading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setTableToDelete(null)}
      />
    </div>
  );
}

export default AdminPricingTables;
