import { useEffect, useState } from 'react';
import { Link, useParams } from '../lib/router';
import {
  createPricingPlan,
  deletePricingPlan,
  getAdminPricingTableDetail,
  updatePricingPlan
} from '../services/api';
import Loading from '../components/Loading';
import ToastNotify, { useToast } from '../components/ToastNotify';
import ConfirmModal from '../components/ConfirmModal';

const emptyPlanForm = {
  code: '',
  name: '',
  tagline: '',
  description: '',
  badgeText: '',
  isFeatured: false,
  priceType: 'from',
  priceMin: '',
  priceMax: '',
  currency: 'VND',
  priceLabel: '',
  deliveryText: '',
  ctaLabel: '',
  ctaUrl: '',
  sortOrder: 0,
  isActive: true,
  features: [''],
  bonuses: ['']
};

function formatVnd(amount: number | null | undefined, currency = 'VND') {
  if (amount == null) return '';
  const num = new Intl.NumberFormat('vi-VN').format(Number(amount));
  return currency === 'VND' ? `${num}đ` : `${num} ${currency}`;
}

function formatPlanPrice(plan: any) {
  if (plan.priceType === 'contact') {
    return plan.priceLabel || 'Liên hệ báo giá';
  }
  const cur = plan.currency || 'VND';
  if (plan.priceType === 'from') {
    return `Từ ${formatVnd(plan.priceMin, cur)}`;
  }
  if (plan.priceType === 'range') {
    return `${formatVnd(plan.priceMin, cur)} – ${formatVnd(plan.priceMax, cur)}`;
  }
  return formatVnd(plan.priceMin, cur) || plan.priceLabel || 'Liên hệ';
}

function AdminPricingTableDetail() {
  const { id } = useParams<{ id: string }>();
  const tableId = Number(id);

  const [table, setTable] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<number | null>(null);
  const [form, setForm] = useState<any>(emptyPlanForm);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [planToDelete, setPlanToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { notify, showNotify, closeNotify } = useToast();

  const loadDetail = () => {
    if (!tableId) return;
    setLoading(true);
    getAdminPricingTableDetail(tableId)
      .then((res) => setTable(res.data))
      .catch((err: any) =>
        showNotify(err.response?.data?.message || 'Không thể tải chi tiết bảng giá.', 'error')
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (tableId) loadDetail();
  }, [tableId]);

  const plans = table?.plans || [];

  const openCreateModal = () => {
    setEditingPlanId(null);
    setForm({
      ...emptyPlanForm,
      sortOrder: plans.length + 1,
      features: [''],
      bonuses: ['']
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (plan: any) => {
    setEditingPlanId(plan.id);
    const featureList = (plan.items || [])
      .filter((i: any) => i.itemType === 'feature')
      .map((i: any) => i.content);
    const bonusList = (plan.items || [])
      .filter((i: any) => i.itemType === 'bonus')
      .map((i: any) => i.content);

    setForm({
      code: plan.code || '',
      name: plan.name || '',
      tagline: plan.tagline || '',
      description: plan.description || '',
      badgeText: plan.badgeText || '',
      isFeatured: !!plan.isFeatured,
      priceType: plan.priceType || 'from',
      priceMin: plan.priceMin != null ? String(plan.priceMin) : '',
      priceMax: plan.priceMax != null ? String(plan.priceMax) : '',
      currency: plan.currency || 'VND',
      priceLabel: plan.priceLabel || '',
      deliveryText: plan.deliveryText || '',
      ctaLabel: plan.ctaLabel || '',
      ctaUrl: plan.ctaUrl || '',
      sortOrder: plan.sortOrder ?? 0,
      isActive: plan.isActive !== false,
      features: featureList.length > 0 ? featureList : [''],
      bonuses: bonusList.length > 0 ? bonusList : ['']
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const updateListField = (field: 'features' | 'bonuses', idx: number, value: string) => {
    setForm((prev: any) => {
      const next = [...prev[field]];
      next[idx] = value;
      return { ...prev, [field]: next };
    });
  };

  const addListRow = (field: 'features' | 'bonuses') => {
    setForm((prev: any) => ({ ...prev, [field]: [...prev[field], ''] }));
  };

  const removeListRow = (field: 'features' | 'bonuses', idx: number) => {
    setForm((prev: any) => {
      const next = prev[field].filter((_: any, i: number) => i !== idx);
      return { ...prev, [field]: next.length > 0 ? next : [''] };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (!form.name.trim()) {
      errors.name = 'Vui lòng nhập tên gói dịch vụ.';
    } else if (form.name.trim().length > 150) {
      errors.name = 'Tên gói không được vượt quá 150 ký tự.';
    }

    if (form.code.trim()) {
      if (form.code.trim().length > 50) {
        errors.code = 'Mã gói không được vượt quá 50 ký tự.';
      } else if (!/^[A-Za-z0-9_-]+$/.test(form.code.trim())) {
        errors.code = 'Mã gói chỉ gồm chữ không dấu, số, "_" hoặc "-".';
      }
    }

    if (form.priceType === 'from' || form.priceType === 'fixed') {
      if (form.priceMin === '' || form.priceMin === null) {
        errors.priceMin = 'Vui lòng nhập giá gói.';
      } else if (Number(form.priceMin) < 0 || Number.isNaN(Number(form.priceMin))) {
        errors.priceMin = 'Giá gói phải là số không âm.';
      }
    }

    if (form.priceType === 'range') {
      if (form.priceMin === '' || form.priceMin === null) {
        errors.priceMin = 'Vui lòng nhập giá tối thiểu.';
      } else if (Number(form.priceMin) < 0 || Number.isNaN(Number(form.priceMin))) {
        errors.priceMin = 'Giá tối thiểu phải là số không âm.';
      }
      if (form.priceMax === '' || form.priceMax === null) {
        errors.priceMax = 'Vui lòng nhập giá tối đa.';
      } else if (Number(form.priceMax) < 0 || Number.isNaN(Number(form.priceMax))) {
        errors.priceMax = 'Giá tối đa phải là số không âm.';
      } else if (
        form.priceMin !== '' &&
        !Number.isNaN(Number(form.priceMin)) &&
        Number(form.priceMax) < Number(form.priceMin)
      ) {
        errors.priceMax = 'Giá tối đa phải lớn hơn hoặc bằng giá tối thiểu.';
      }
    }

    if (form.currency && form.currency.trim().length > 3) {
      errors.currency = 'Mã tiền tệ tối đa 3 ký tự (VD: VND, USD).';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});

    const items = [
      ...(form.features || [])
        .map((c: string) => c.trim())
        .filter((c: string) => c.length > 0)
        .map((content: string, idx: number) => ({
          itemType: 'feature',
          content,
          sortOrder: idx + 1
        })),
      ...(form.bonuses || [])
        .map((c: string) => c.trim())
        .filter((c: string) => c.length > 0)
        .map((content: string, idx: number) => ({
          itemType: 'bonus',
          content,
          sortOrder: idx + 1
        }))
    ];

    setSaving(true);
    const payload = {
      pricingTableId: tableId,
      code: form.code.trim() || null,
      name: form.name.trim(),
      tagline: form.tagline.trim() || null,
      description: form.description.trim() || null,
      badgeText: form.badgeText.trim() || null,
      isFeatured: !!form.isFeatured,
      priceType: form.priceType,
      priceMin: form.priceType !== 'contact' && form.priceMin !== '' ? Number(form.priceMin) : null,
      priceMax: form.priceType === 'range' && form.priceMax !== '' ? Number(form.priceMax) : null,
      currency: (form.currency || 'VND').trim().toUpperCase().slice(0, 3),
      priceLabel: form.priceLabel.trim() || null,
      deliveryText: form.deliveryText.trim() || null,
      ctaLabel: form.ctaLabel.trim() || null,
      ctaUrl: form.ctaUrl.trim() || null,
      sortOrder: Number(form.sortOrder) || 0,
      isActive: !!form.isActive,
      items
    };

    try {
      if (editingPlanId) {
        await updatePricingPlan(editingPlanId, payload);
        showNotify('Cập nhật gói dịch vụ thành công!');
      } else {
        await createPricingPlan(payload);
        showNotify('Thêm gói dịch vụ mới thành công!');
      }
      setModalOpen(false);
      loadDetail();
    } catch (err: any) {
      showNotify(err.response?.data?.message || 'Có lỗi xảy ra khi lưu gói.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!planToDelete) return;
    setIsDeleting(true);
    try {
      await deletePricingPlan(planToDelete.id);
      showNotify('Đã xóa gói dịch vụ!');
      setPlanToDelete(null);
      loadDetail();
    } catch (err: any) {
      showNotify(err.response?.data?.message || 'Không thể xóa gói dịch vụ.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10">
        <Loading />
      </div>
    );
  }

  if (!table) {
    return (
      <div className="rounded-[10px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] p-8 text-center">
        <p className="text-gray-500 mb-4">Không tìm thấy bảng giá yêu cầu.</p>
        <Link to="/admin/pricing" className="text-primary font-semibold no-underline">
          ← Quay lại danh sách bảng giá
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ToastNotify notify={notify} onClose={closeNotify} />

      {/* Header */}
      <div className="flex flex-wrap justify-between items-start gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mb-1">
            <Link to="/admin/pricing" className="hover:text-primary no-underline text-gray-500 dark:text-gray-400">
              Bảng giá
            </Link>
            <span>/</span>
            <span className="font-mono text-primary font-semibold">{table.code}</span>
          </div>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white mb-1">{table.name}</h2>
          {table.heading && (
            <p className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-0.5">{table.heading}</p>
          )}
          {table.description && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-0">{table.description}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/pricing"
            className="rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] px-3.5 py-2 text-sm font-medium text-[#111928] dark:text-white hover:bg-gray-50 dark:hover:bg-[#1F2A37] no-underline"
          >
            ← Danh sách bảng giá
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 shadow-sm"
          >
            + Thêm gói dịch vụ
          </button>
        </div>
      </div>

      {/* Plans Grid */}
      {plans.length === 0 ? (
        <div className="rounded-[10px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] p-12 text-center">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
            Bảng giá này chưa có gói dịch vụ nào.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white"
          >
            + Thêm gói đầu tiên
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {plans.map((plan: any) => {
            const features = (plan.items || []).filter((i: any) => i.itemType === 'feature');
            const bonuses = (plan.items || []).filter((i: any) => i.itemType === 'bonus');

            return (
              <div
                key={plan.id}
                className={`rounded-xl border p-6 bg-white dark:bg-[#122031] shadow-sm flex flex-col justify-between ${
                  plan.isFeatured
                    ? 'border-primary ring-1 ring-primary/30'
                    : 'border-[#E6EBF1] dark:border-[#27303E]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="text-[11px] font-mono text-gray-400">
                        #{plan.sortOrder} · {plan.code}
                      </div>
                      <h3 className="text-lg font-bold text-[#111928] dark:text-white mb-0.5">
                        {plan.name}
                      </h3>
                      {plan.tagline && (
                        <div className="text-xs text-primary font-medium">{plan.tagline}</div>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1 justify-end">
                      {(plan.badgeText || plan.isFeatured) && (
                        <span className="rounded-full bg-amber-100 dark:bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                          {plan.badgeText || 'Nổi bật'}
                        </span>
                      )}
                      {!plan.isActive && (
                        <span className="rounded-full bg-gray-100 dark:bg-gray-700 px-2.5 py-0.5 text-[11px] font-medium text-gray-600 dark:text-gray-300">
                          Đang ẩn
                        </span>
                      )}
                    </div>
                  </div>

                  {plan.description && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 my-2.5 leading-relaxed">
                      {plan.description}
                    </p>
                  )}

                  <div className="rounded-lg bg-[#F7F9FC] dark:bg-[#1F2A37] p-3.5 my-3">
                    <div className="text-xl font-extrabold text-primary">
                      {formatPlanPrice(plan)}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-3 text-xs text-gray-500 dark:text-gray-400">
                      <span>Kiểu: <strong>{plan.priceType}</strong></span>
                      {plan.deliveryText && <span>⏱ {plan.deliveryText}</span>}
                    </div>
                  </div>

                  {features.length > 0 && (
                    <div className="mt-3">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                        Hạng mục bao gồm ({features.length})
                      </div>
                      <ul className="space-y-1 pl-0 list-none m-0">
                        {features.map((item: any) => (
                          <li
                            key={item.id}
                            className="text-xs text-gray-700 dark:text-gray-300 flex items-start gap-1.5"
                          >
                            <span className="text-emerald-500 font-bold">✓</span>
                            <span>{item.content}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {bonuses.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-dashed border-[#E6EBF1] dark:border-[#27303E]">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1.5">
                        Quà tặng / Ưu đãi ({bonuses.length})
                      </div>
                      <ul className="space-y-1 pl-0 list-none m-0">
                        {bonuses.map((item: any) => (
                          <li
                            key={item.id}
                            className="text-xs text-gray-700 dark:text-gray-300 flex items-start gap-1.5"
                          >
                            <span className="text-amber-500">🎁</span>
                            <span>{item.content}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {(plan.ctaLabel || plan.ctaUrl) && (
                    <div className="mt-3 pt-2.5 border-t border-[#E6EBF1] dark:border-[#27303E] text-xs text-gray-500 dark:text-gray-400">
                      CTA: <strong className="text-[#111928] dark:text-white">{plan.ctaLabel || '—'}</strong>
                      {plan.ctaUrl && <span className="ml-1 text-primary">({plan.ctaUrl})</span>}
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-[#E6EBF1] dark:border-[#27303E] flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(plan)}
                    className="rounded-md border border-[#E6EBF1] dark:border-[#27303E] px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/5"
                  >
                    Chỉnh sửa
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanToDelete(plan)}
                    className="rounded-md border border-red-200 dark:border-red-900/50 px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                  >
                    Xóa
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal thêm / sửa gói */}
      {modalOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4 overflow-y-auto"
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
          <div className="w-full max-w-3xl rounded-2xl border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] shadow-xl my-8 overflow-hidden">
            <div className="flex items-center justify-between bg-gray-50 dark:bg-[#1F2A37] px-6 py-3.5 border-b border-gray-200 dark:border-[#27303E]">
              <h3 className="text-lg font-bold text-[#111928] dark:text-white mb-0">
                {editingPlanId ? 'Chỉnh sửa gói dịch vụ' : 'Thêm gói dịch vụ mới'}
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
              <div className="p-6 space-y-4 max-h-[76vh] overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                      Tên gói <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => {
                        setForm({ ...form, name: e.target.value });
                        if (formErrors.name) setFormErrors((prev) => ({ ...prev, name: '' }));
                      }}
                      placeholder="VD: Website cơ bản"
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
                      Mã gói (code)
                    </label>
                    <input
                      type="text"
                      value={form.code}
                      onChange={(e) => {
                        setForm({ ...form, code: e.target.value });
                        if (formErrors.code) setFormErrors((prev) => ({ ...prev, code: '' }));
                      }}
                      placeholder="VD: BASIC, BUSINESS (tự tạo nếu trống)"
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
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                      Dòng định hướng (tagline)
                    </label>
                    <input
                      type="text"
                      value={form.tagline}
                      onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                      placeholder="VD: Lên sóng nhanh trên mẫu có sẵn"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                      Nhãn nổi bật (badge_text)
                    </label>
                    <input
                      type="text"
                      value={form.badgeText}
                      onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                      placeholder="VD: Được chọn nhiều nhất"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                    Mô tả ("Phù hợp với...")
                  </label>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm transition-colors"
                  />
                </div>

                {/* Giá */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                      Kiểu giá
                    </label>
                    <select
                      value={form.priceType}
                      onChange={(e) => {
                        setForm({ ...form, priceType: e.target.value });
                        setFormErrors((prev) => ({ ...prev, priceMin: '', priceMax: '' }));
                      }}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm transition-colors"
                    >
                      <option value="from">Giá từ (from)</option>
                      <option value="fixed">Cố định (fixed)</option>
                      <option value="range">Khoảng giá (range)</option>
                      <option value="contact">Liên hệ (contact)</option>
                    </select>
                  </div>

                  {form.priceType !== 'contact' ? (
                    <>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                          {form.priceType === 'range' ? 'Giá từ' : 'Giá'}{' '}
                          <span className="text-red-600">*</span>
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={form.priceMin}
                          onChange={(e) => {
                            setForm({ ...form, priceMin: e.target.value });
                            if (formErrors.priceMin)
                              setFormErrors((prev) => ({ ...prev, priceMin: '' }));
                          }}
                          placeholder="4900000"
                          className={`w-full px-3 py-2 border rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none text-sm transition-colors ${
                            formErrors.priceMin
                              ? 'border-red-500 focus:ring-2 focus:ring-red-200 dark:focus:ring-red-900/30'
                              : 'border-gray-300 dark:border-[#27303E] focus:ring-2 focus:ring-primary/25 focus:border-primary'
                          }`}
                        />
                        {formErrors.priceMin && (
                          <p className="text-red-500 text-xs mt-1 font-medium">
                            {formErrors.priceMin}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                          Giá đến {form.priceType === 'range' && <span className="text-red-600">*</span>}
                        </label>
                        <input
                          type="number"
                          min={0}
                          disabled={form.priceType !== 'range'}
                          value={form.priceMax}
                          onChange={(e) => {
                            setForm({ ...form, priceMax: e.target.value });
                            if (formErrors.priceMax)
                              setFormErrors((prev) => ({ ...prev, priceMax: '' }));
                          }}
                          placeholder={form.priceType === 'range' ? '35000000' : 'Chỉ dùng khi range'}
                          className={`w-full px-3 py-2 border rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 disabled:opacity-50 focus:outline-none text-sm transition-colors ${
                            formErrors.priceMax
                              ? 'border-red-500 focus:ring-2 focus:ring-red-200 dark:focus:ring-red-900/30'
                              : 'border-gray-300 dark:border-[#27303E] focus:ring-2 focus:ring-primary/25 focus:border-primary'
                          }`}
                        />
                        {formErrors.priceMax && (
                          <p className="text-red-500 text-xs mt-1 font-medium">
                            {formErrors.priceMax}
                          </p>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                        Nhãn thay thế giá (price_label)
                      </label>
                      <input
                        type="text"
                        value={form.priceLabel}
                        onChange={(e) => setForm({ ...form, priceLabel: e.target.value })}
                        placeholder="VD: Liên hệ báo giá"
                        className="w-full px-3 py-2 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm transition-colors"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                      Tiền tệ
                    </label>
                    <input
                      type="text"
                      maxLength={3}
                      value={form.currency}
                      onChange={(e) => {
                        setForm({ ...form, currency: e.target.value });
                        if (formErrors.currency)
                          setFormErrors((prev) => ({ ...prev, currency: '' }));
                      }}
                      placeholder="VND"
                      className={`w-full px-3 py-2 border rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white uppercase focus:outline-none text-sm transition-colors ${
                        formErrors.currency
                          ? 'border-red-500 focus:ring-2 focus:ring-red-200 dark:focus:ring-red-900/30'
                          : 'border-gray-300 dark:border-[#27303E] focus:ring-2 focus:ring-primary/25 focus:border-primary'
                      }`}
                    />
                    {formErrors.currency && (
                      <p className="text-red-500 text-xs mt-1 font-medium">{formErrors.currency}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                      Thời gian bàn giao
                    </label>
                    <input
                      type="text"
                      value={form.deliveryText}
                      onChange={(e) => setForm({ ...form, deliveryText: e.target.value })}
                      placeholder="VD: Lên sóng sau 5–7 ngày"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                      Nút CTA (cta_label)
                    </label>
                    <input
                      type="text"
                      value={form.ctaLabel}
                      onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
                      placeholder="VD: Trao đổi cùng ZShop"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                      Link CTA (cta_url)
                    </label>
                    <input
                      type="text"
                      value={form.ctaUrl}
                      onChange={(e) => setForm({ ...form, ctaUrl: e.target.value })}
                      placeholder="VD: /contact"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm transition-colors"
                    />
                  </div>
                </div>

                {/* Bullet items: feature & bonus */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-gray-200 dark:border-[#27303E] p-3.5 bg-gray-50 dark:bg-[#1A2634] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400">
                        ✓ Hạng mục bao gồm (feature)
                      </span>
                      <button
                        type="button"
                        onClick={() => addListRow('features')}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        + Thêm
                      </button>
                    </div>
                    {form.features.map((val: string, idx: number) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={val}
                          onChange={(e) => updateListField('features', idx, e.target.value)}
                          placeholder="VD: 5–7 trang chuẩn responsive"
                          className="flex-1 px-2.5 py-1.5 border border-gray-300 dark:border-[#27303E] rounded-lg bg-white dark:bg-[#122031] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                        />
                        <button
                          type="button"
                          onClick={() => removeListRow('features', idx)}
                          className="px-2 py-1 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-amber-200/70 dark:border-amber-500/20 p-3.5 bg-amber-50/40 dark:bg-amber-900/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase text-amber-700 dark:text-amber-400">
                        🎁 Quà tặng / Ưu đãi (bonus)
                      </span>
                      <button
                        type="button"
                        onClick={() => addListRow('bonuses')}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        + Thêm
                      </button>
                    </div>
                    {form.bonuses.map((val: string, idx: number) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={val}
                          onChange={(e) => updateListField('bonuses', idx, e.target.value)}
                          placeholder="VD: Tặng hosting 1 năm"
                          className="flex-1 px-2.5 py-1.5 border border-gray-300 dark:border-[#27303E] rounded-lg bg-white dark:bg-[#122031] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                        />
                        <button
                          type="button"
                          onClick={() => removeListRow('bonuses', idx)}
                          className="px-2 py-1 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-1">
                  <div className="w-24">
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      Thứ tự
                    </label>
                    <input
                      type="number"
                      value={form.sortOrder}
                      onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                      className="w-full px-3 py-1.5 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer mt-4">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                      className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                    />
                    Gói nổi bật (is_featured)
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer mt-4">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                      className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                    />
                    Đang hiển thị (is_active)
                  </label>
                </div>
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
                  <span>{saving ? 'Đang lưu...' : editingPlanId ? 'Lưu gói' : '+ Thêm gói'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!planToDelete}
        title="Xóa gói dịch vụ"
        message={`Bạn có chắc muốn xóa gói "${planToDelete?.name}" (${planToDelete?.code})?`}
        confirmText="Xóa"
        cancelText="Hủy"
        confirmVariant="danger"
        loading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => setPlanToDelete(null)}
      />
    </div>
  );
}

export default AdminPricingTableDetail;
