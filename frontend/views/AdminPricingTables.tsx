import { useEffect, useState } from 'react';
import { Link } from '../lib/router';
import {
  createPricingTable,
  deletePricingTable,
  getAdminPricingTables,
  updatePricingTable
} from '../services/api';
import Loading from '../components/Loading';
import ToastNotify, { useToast } from '../components/ToastNotify';
import ConfirmModal from '../components/ConfirmModal';

const emptyForm = {
  code: '',
  name: '',
  heading: '',
  description: '',
  isActive: true
};

function AdminPricingTables() {
  const [tables, setTables] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<any>(emptyForm);

  const [tableToDelete, setTableToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { notify, showNotify, closeNotify } = useToast();

  const loadTables = () => {
    setLoading(true);
    getAdminPricingTables({
      keyword: keyword.trim() || undefined,
      isActive: statusFilter === '' ? undefined : statusFilter === 'true'
    })
      .then((res) => setTables(res.data || []))
      .catch(() => showNotify('Không thể tải danh sách bảng giá.', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTables();
  }, [statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadTables();
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEditModal = (tbl: any) => {
    setEditingId(tbl.id);
    setForm({
      code: tbl.code || '',
      name: tbl.name || '',
      heading: tbl.heading || '',
      description: tbl.description || '',
      isActive: tbl.isActive !== false
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showNotify('Vui lòng nhập tên bảng giá.', 'error');
      return;
    }

    setSaving(true);
    const payload = {
      code: form.code.trim() || null,
      name: form.name.trim(),
      heading: form.heading.trim() || null,
      description: form.description.trim() || null,
      isActive: !!form.isActive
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
      loadTables();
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
      loadTables();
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
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white mb-1">
            Quản lý bảng giá
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-0">
            Quản lý các khối bảng giá (<code>pricing_tables</code>), các gói dịch vụ và bullet quyền lợi đi kèm.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 shadow-sm"
        >
          + Thêm bảng giá
        </button>
      </div>

      {/* Bộ lọc */}
      <div className="rounded-[10px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] p-4 shadow-sm">
        <form onSubmit={handleSearch} className="flex flex-wrap gap-3 items-center">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm theo mã code, tên, tiêu đề..."
            className="w-full sm:w-64 rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="true">Đang hiển thị</option>
            <option value="false">Đang ẩn</option>
          </select>
          <button
            type="submit"
            className="rounded-lg border border-[#E6EBF1] dark:border-[#27303E] px-4 py-2 text-sm font-medium text-[#111928] dark:text-white hover:bg-gray-50 dark:hover:bg-[#1F2A37]"
          >
            Tìm kiếm
          </button>
        </form>
      </div>

      {/* Danh sách bảng giá */}
      <div className="rounded-[10px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8">
            <Loading />
          </div>
        ) : tables.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
              Chưa có bảng giá nào.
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
                  <th className="py-3.5 px-4 font-semibold">Mã (Code)</th>
                  <th className="py-3.5 px-4 font-semibold">Tên & Tiêu đề H2</th>
                  <th className="py-3.5 px-4 font-semibold text-center">Số gói</th>
                  <th className="py-3.5 px-4 font-semibold">Trạng thái</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E] text-sm">
                {tables.map((tbl) => (
                  <tr key={tbl.id} className="hover:bg-gray-50/70 dark:hover:bg-[#1F2A37]/40">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-primary">
                      {tbl.code}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#111928] dark:text-white">{tbl.name}</div>
                      {tbl.heading && (
                        <div className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">
                          {tbl.heading}
                        </div>
                      )}
                      {tbl.description && (
                        <div className="text-xs text-gray-400 line-clamp-1 mt-0.5">
                          {tbl.description}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-[#111928] dark:text-white">
                      {tbl.planCount ?? 0}
                    </td>
                    <td className="py-3.5 px-4">
                      {tbl.isActive ? (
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
                        Quản lý các gói ({tbl.planCount ?? 0})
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
                className="text-gray-400 hover:text-gray-600 text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Mã bảng giá (code)
                </label>
                <input
                  type="text"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="VD: WEBSITE_DESIGN (để trống sẽ tự tạo)"
                  className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm font-mono text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Tên bảng giá (nhãn nhỏ trên tiêu đề) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="VD: Bảng giá thiết kế website"
                  className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Tiêu đề H2 (heading)
                </label>
                <input
                  type="text"
                  value={form.heading}
                  onChange={(e) => setForm({ ...form, heading: e.target.value })}
                  placeholder="VD: Chọn gói website phù hợp với doanh nghiệp của bạn"
                  className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Mô tả ngắn (description)
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Đoạn mô tả ngắn dưới tiêu đề..."
                  className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                />
                Đang hiển thị (is_active)
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E6EBF1] dark:border-[#27303E]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[#E6EBF1] dark:border-[#27303E] px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300"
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
        isOpen={!!tableToDelete}
        title="Xóa bảng giá"
        message={`Xóa bảng giá "${tableToDelete?.name}" (${tableToDelete?.code}) sẽ xóa luôn toàn bộ các gói và hạng mục bên trong. Bạn có chắc chắn?`}
        confirmText="Xóa"
        cancelText="Hủy"
        confirmVariant="danger"
        loading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => setTableToDelete(null)}
      />
    </div>
  );
}

export default AdminPricingTables;
