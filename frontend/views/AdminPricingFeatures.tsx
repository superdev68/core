import { useEffect, useMemo, useState } from 'react';
import { Link } from '../lib/router';
import {
  createPricingFeature,
  deletePricingFeature,
  getAdminPricingFeatures,
  updatePricingFeature
} from '../services/api';
import Loading from '../components/Loading';
import ToastNotify, { useToast } from '../components/ToastNotify';
import ConfirmModal from '../components/ConfirmModal';

const emptyForm = {
  name: '',
  description: '',
  groupName: '',
  valueType: 'text',
  sortOrder: 0,
  isActive: true
};

const VALUE_TYPE_LABELS: Record<string, string> = {
  text: 'Văn bản (Text)',
  boolean: 'Có / Không (Boolean)',
  number: 'Số lượng (Number)'
};

function AdminPricingFeatures() {
  const [features, setFeatures] = useState<any[]>([]);
  const [form, setForm] = useState<any>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [featureToDelete, setFeatureToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { notify, showNotify, closeNotify } = useToast();

  const loadFeatures = () => {
    setLoading(true);
    getAdminPricingFeatures()
      .then((res) => setFeatures(res.data || []))
      .catch(() => showNotify('Không thể tải danh sách tính năng.', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadFeatures();
  }, []);

  const groupOptions = useMemo(() => {
    const set = new Set<string>();
    features.forEach((f) => {
      if (f.groupName) set.add(f.groupName);
    });
    return Array.from(set);
  }, [features]);

  const filteredFeatures = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return features.filter((f) => {
      if (groupFilter && (f.groupName || '') !== groupFilter) return false;
      if (q) {
        return (
          (f.name || '').toLowerCase().includes(q) ||
          (f.description || '').toLowerCase().includes(q) ||
          (f.groupName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [features, keyword, groupFilter]);

  const handleEdit = (feature: any) => {
    setEditingId(feature.id);
    setForm({
      name: feature.name || '',
      description: feature.description || '',
      groupName: feature.groupName || '',
      valueType: feature.valueType || 'text',
      sortOrder: feature.sortOrder ?? 0,
      isActive: feature.isActive !== false
    });
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showNotify('Vui lòng nhập tên tính năng.', 'error');
      return;
    }

    setSaving(true);
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      groupName: form.groupName.trim() || null,
      valueType: form.valueType,
      sortOrder: Number(form.sortOrder) || 0,
      isActive: !!form.isActive
    };

    try {
      if (editingId) {
        await updatePricingFeature(editingId, payload);
        showNotify('Cập nhật tính năng thành công!');
      } else {
        await createPricingFeature(payload);
        showNotify('Thêm tính năng thành công!');
      }
      handleCancel();
      loadFeatures();
    } catch (err: any) {
      showNotify(err.response?.data?.message || 'Có lỗi xảy ra khi lưu tính năng.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!featureToDelete) return;
    setIsDeleting(true);
    try {
      await deletePricingFeature(featureToDelete.id);
      if (editingId === featureToDelete.id) handleCancel();
      showNotify('Đã xóa tính năng!');
      setFeatureToDelete(null);
      loadFeatures();
    } catch (err: any) {
      showNotify(err.response?.data?.message || 'Không thể xóa tính năng.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <ToastNotify notify={notify} onClose={closeNotify} />

      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white mb-1">Tính năng so sánh</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-0">
            Thư viện các dòng tính năng dùng chung cho ma trận so sánh giữa các gói dịch vụ.
          </p>
        </div>
        <Link
          to="/admin/pricing"
          className="inline-flex items-center gap-2 rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] px-4 py-2 text-sm font-medium text-[#111928] dark:text-white hover:bg-gray-50 dark:hover:bg-[#1F2A37] no-underline"
        >
          ← Danh sách bảng giá
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form */}
        <div className="lg:col-span-4">
          <div className="rounded-[10px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] p-6 shadow-sm">
            <h3 className="text-base font-bold text-[#111928] dark:text-white mb-4">
              {editingId ? 'Chỉnh sửa tính năng' : 'Thêm tính năng mới'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Tên tính năng <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="VD: Thiết kế UI/UX riêng"
                  className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Nhóm tính năng (group_name)
                </label>
                <input
                  type="text"
                  list="pricing-feature-groups"
                  value={form.groupName}
                  onChange={(e) => setForm({ ...form, groupName: e.target.value })}
                  placeholder="VD: Thiết kế, SEO, Chức năng..."
                  className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                />
                <datalist id="pricing-feature-groups">
                  {groupOptions.map((g) => (
                    <option key={g} value={g} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Kiểu giá trị
                </label>
                <select
                  value={form.valueType}
                  onChange={(e) => setForm({ ...form, valueType: e.target.value })}
                  className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                >
                  <option value="text">Văn bản (text)</option>
                  <option value="boolean">Có / Không (boolean)</option>
                  <option value="number">Số (number)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Mô tả chi tiết
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Giải thích thêm về tính năng này..."
                  className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    Thứ tự
                  </label>
                  <input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                    className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                  />
                </div>
                <label className="flex items-center gap-2 pb-2 cursor-pointer text-sm text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  Đang hoạt động
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
                >
                  {saving ? 'Đang lưu...' : editingId ? 'Cập nhật' : 'Thêm tính năng'}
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
            <div className="p-4 border-b border-[#E6EBF1] dark:border-[#27303E] flex flex-wrap gap-3 items-center justify-between">
              <div className="flex flex-wrap gap-2 flex-1">
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Tìm tính năng..."
                  className="w-full sm:w-56 rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#1F2A37] px-3 py-1.5 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                />
                <select
                  value={groupFilter}
                  onChange={(e) => setGroupFilter(e.target.value)}
                  className="rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#1F2A37] px-3 py-1.5 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                >
                  <option value="">Tất cả nhóm</option>
                  {groupOptions.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <span className="text-xs font-medium text-gray-500">
                {filteredFeatures.length} tính năng
              </span>
            </div>

            {loading ? (
              <div className="p-8">
                <Loading />
              </div>
            ) : filteredFeatures.length === 0 ? (
              <div className="p-10 text-center text-sm text-gray-500 dark:text-gray-400">
                Không tìm thấy tính năng nào.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F7F9FC] dark:bg-[#1F2A37] text-xs uppercase text-gray-500 dark:text-gray-400 border-b border-[#E6EBF1] dark:border-[#27303E]">
                      <th className="py-3 px-4 font-semibold">#</th>
                      <th className="py-3 px-4 font-semibold">Tính năng</th>
                      <th className="py-3 px-4 font-semibold">Nhóm</th>
                      <th className="py-3 px-4 font-semibold">Kiểu</th>
                      <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E] text-sm">
                    {filteredFeatures.map((f) => (
                      <tr key={f.id} className="hover:bg-gray-50/70 dark:hover:bg-[#1F2A37]/40">
                        <td className="py-3 px-4 text-gray-500">{f.sortOrder ?? 0}</td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#111928] dark:text-white flex items-center gap-2">
                            {f.name}
                            {!f.isActive && (
                              <span className="rounded bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 text-[10px] text-gray-500">
                                Ẩn
                              </span>
                            )}
                          </div>
                          {f.description && (
                            <div className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1">
                              {f.description}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex rounded-md bg-blue-50 dark:bg-blue-500/15 px-2 py-0.5 text-xs font-medium text-blue-700 dark:text-blue-300">
                            {f.groupName || 'Chung'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-gray-600 dark:text-gray-300">
                          {VALUE_TYPE_LABELS[f.valueType] || f.valueType}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleEdit(f)}
                            className="mr-2 rounded-md border border-[#E6EBF1] dark:border-[#27303E] px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/5"
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => setFeatureToDelete(f)}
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
        show={!!featureToDelete}
        title="Xóa tính năng"
        message={`Xóa tính năng "${featureToDelete?.name}" sẽ xóa luôn giá trị tương ứng trong tất cả các gói dịch vụ. Bạn có chắc chắn?`}
        confirmText="Xóa"
        cancelText="Hủy"
        variant="danger"
        loading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setFeatureToDelete(null)}
      />
    </div>
  );
}

export default AdminPricingFeatures;
