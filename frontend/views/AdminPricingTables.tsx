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
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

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
    setFormErrors({});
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
    setFormErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!form.name.trim()) {
      errors.name = 'Vui lòng nhập tên bảng giá.';
    } else if (form.name.trim().length > 150) {
      errors.name = 'Tên bảng giá không được vượt quá 150 ký tự.';
    }
    if (form.code.trim()) {
      if (form.code.trim().length > 50) {
        errors.code = 'Mã bảng giá không được vượt quá 50 ký tự.';
      } else if (!/^[A-Za-z0-9_-]+$/.test(form.code.trim())) {
        errors.code = 'Mã bảng giá chỉ gồm chữ không dấu, số, "_" hoặc "-".';
      }
    }
    if (form.heading && form.heading.trim().length > 255) {
      errors.heading = 'Tiêu đề H2 không được vượt quá 255 ký tự.';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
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
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          tabIndex={-1}
          style={{
            backgroundColor: 'rgba(2, 13, 26, 0.65)',
            backdropFilter: 'blur(3px)',
            zIndex: 1055
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setModalOpen(false);
          }}
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] shadow-xl overflow-hidden">
            <div className="flex items-center justify-between bg-gray-50 dark:bg-[#1F2A37] px-6 py-3.5 border-b border-gray-200 dark:border-[#27303E]">
              <h3 className="text-lg font-bold text-[#111928] dark:text-white mb-0">
                {editingId ? 'Chỉnh sửa bảng giá' : 'Thêm bảng giá mới'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} autoComplete="off" noValidate>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                    Mã bảng giá (code)
                  </label>
                  <input
                    type="text"
                    value={form.code}
                    onChange={(e) => {
                      setForm({ ...form, code: e.target.value });
                      if (formErrors.code) setFormErrors((prev) => ({ ...prev, code: '' }));
                    }}
                    placeholder="VD: WEBSITE_DESIGN (để trống sẽ tự tạo)"
                    className={`w-full px-3 py-2 border rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none text-sm font-mono transition-colors ${
                      formErrors.code
                        ? 'border-red-500 focus:ring-2 focus:ring-red-200 dark:focus:ring-red-900/30'
                        : 'border-gray-300 dark:border-[#27303E] focus:ring-2 focus:ring-primary/25 focus:border-primary'
                    }`}
                  />
                  {formErrors.code && (
                    <p className="text-red-500 text-xs mt-1 font-medium">{formErrors.code}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                    Tên bảng giá (nhãn nhỏ trên tiêu đề) <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => {
                      setForm({ ...form, name: e.target.value });
                      if (formErrors.name) setFormErrors((prev) => ({ ...prev, name: '' }));
                    }}
                    placeholder="VD: Bảng giá thiết kế website"
                    className={`w-full px-3 py-2 border rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none text-sm transition-colors ${
                      formErrors.name
                        ? 'border-red-500 focus:ring-2 focus:ring-red-200 dark:focus:ring-red-900/30'
                        : 'border-gray-300 dark:border-[#27303E] focus:ring-2 focus:ring-primary/25 focus:border-primary'
                    }`}
                  />
                  {formErrors.name && (
                    <p className="text-red-500 text-xs mt-1 font-medium">{formErrors.name}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                    Tiêu đề H2 (heading)
                  </label>
                  <input
                    type="text"
                    value={form.heading}
                    onChange={(e) => {
                      setForm({ ...form, heading: e.target.value });
                      if (formErrors.heading) setFormErrors((prev) => ({ ...prev, heading: '' }));
                    }}
                    placeholder="VD: Chọn gói website phù hợp với doanh nghiệp của bạn"
                    className={`w-full px-3 py-2 border rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none text-sm transition-colors ${
                      formErrors.heading
                        ? 'border-red-500 focus:ring-2 focus:ring-red-200 dark:focus:ring-red-900/30'
                        : 'border-gray-300 dark:border-[#27303E] focus:ring-2 focus:ring-primary/25 focus:border-primary'
                    }`}
                  />
                  {formErrors.heading && (
                    <p className="text-red-500 text-xs mt-1 font-medium">{formErrors.heading}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                    Mô tả ngắn (description)
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Đoạn mô tả ngắn dưới tiêu đề..."
                    className="w-full px-3 py-2 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm transition-colors"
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
              </div>

              <div className="bg-gray-50 dark:bg-[#1F2A37] border-t border-gray-200 dark:border-[#27303E] py-3.5 px-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium rounded-xl border border-gray-300 dark:border-[#27303E] text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#1F2A37] transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium rounded-xl bg-primary hover:bg-primary/90 text-white inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
                >
                  {saving && (
                    <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  )}
                  <span>{saving ? 'Đang lưu...' : editingId ? 'Lưu thay đổi' : '+ Tạo bảng giá'}</span>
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
