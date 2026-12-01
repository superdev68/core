import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from '../lib/router';
import {
  createPricingPackage,
  deletePricingPackage,
  getAdminPricingTableDetail,
  saveAdminPricingMatrix,
  updatePricingPackage
} from '../services/api';
import Loading from '../components/Loading';
import ToastNotify, { useToast } from '../components/ToastNotify';
import ConfirmModal from '../components/ConfirmModal';

const emptyPkgForm = {
  name: '',
  slug: '',
  shortDescription: '',
  description: '',
  priceType: 'from',
  priceMin: '',
  priceMax: '',
  priceLabel: '',
  currency: 'VND',
  duration: '',
  buttonText: 'Tư vấn ngay',
  buttonUrl: '',
  isFeatured: false,
  isActive: true,
  sortOrder: 0
};

type MatrixState = Record<
  string,
  {
    packageId: number;
    featureId: number;
    isIncluded: boolean;
    valueText: string;
    valueNumber: string;
    sortOrder: number;
    dirty?: boolean;
  }
>;

function formatPricePreview(pkg: any) {
  if (pkg.priceLabel) return pkg.priceLabel;
  if (pkg.priceType === 'contact') return 'Liên hệ';
  const fmt = (val: any) =>
    val !== null && val !== undefined && val !== ''
      ? new Intl.NumberFormat('vi-VN').format(Number(val)) + ' ' + (pkg.currency || 'VND')
      : '';
  if (pkg.priceType === 'from') return `Từ ${fmt(pkg.priceMin)}`;
  if (pkg.priceType === 'range') return `${fmt(pkg.priceMin)} - ${fmt(pkg.priceMax)}`;
  return fmt(pkg.priceMin) || 'Liên hệ';
}

function AdminPricingTableDetail() {
  const { id } = useParams<{ id: string }>();
  const tableId = Number(id);

  const [detail, setDetail] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'packages' | 'matrix'>('packages');

  // Package Modal
  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [editingPkgId, setEditingPkgId] = useState<number | null>(null);
  const [pkgForm, setPkgForm] = useState<any>(emptyPkgForm);
  const [savingPkg, setSavingPkg] = useState(false);
  const [pkgToDelete, setPkgToDelete] = useState<any>(null);
  const [isDeletingPkg, setIsDeletingPkg] = useState(false);

  // Matrix state
  const [matrixMap, setMatrixMap] = useState<MatrixState>({});
  const [savingMatrix, setSavingMatrix] = useState(false);
  const [matrixFilter, setMatrixFilter] = useState('');

  const { notify, showNotify, closeNotify } = useToast();

  const buildMatrixMap = (data: any): MatrixState => {
    const map: MatrixState = {};
    (data?.matrix || []).forEach((cell: any) => {
      const key = `${cell.packageId}_${cell.featureId}`;
      map[key] = {
        packageId: cell.packageId,
        featureId: cell.featureId,
        isIncluded: !!cell.isIncluded,
        valueText: cell.valueText || '',
        valueNumber:
          cell.valueNumber !== null && cell.valueNumber !== undefined
            ? String(cell.valueNumber)
            : '',
        sortOrder: cell.sortOrder ?? 0
      };
    });
    return map;
  };

  const loadDetail = async () => {
    if (!tableId) return;
    setLoading(true);
    try {
      const res = await getAdminPricingTableDetail(tableId);
      setDetail(res.data);
      setMatrixMap(buildMatrixMap(res.data));
    } catch (err: any) {
      showNotify(err.response?.data?.message || 'Không thể tải chi tiết bảng giá.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tableId) loadDetail();
  }, [tableId]);

  const packages = detail?.packages || [];
  const featureGroups = detail?.featureGroups || [];

  const filteredFeatureGroups = useMemo(() => {
    const q = matrixFilter.trim().toLowerCase();
    if (!q) return featureGroups;
    return featureGroups
      .map((g: any) => ({
        ...g,
        features: (g.features || []).filter(
          (f: any) =>
            (f.name || '').toLowerCase().includes(q) ||
            (g.groupName || '').toLowerCase().includes(q)
        )
      }))
      .filter((g: any) => g.features.length > 0);
  }, [featureGroups, matrixFilter]);

  // ================= PACKAGE HANDLERS =================

  const openCreatePkg = () => {
    setEditingPkgId(null);
    setPkgForm({
      ...emptyPkgForm,
      sortOrder: packages.length + 1
    });
    setPkgModalOpen(true);
  };

  const openEditPkg = (pkg: any) => {
    setEditingPkgId(pkg.id);
    setPkgForm({
      name: pkg.name || '',
      slug: pkg.slug || '',
      shortDescription: pkg.shortDescription || '',
      description: pkg.description || '',
      priceType: pkg.priceType || 'fixed',
      priceMin: pkg.priceMin !== null && pkg.priceMin !== undefined ? String(pkg.priceMin) : '',
      priceMax: pkg.priceMax !== null && pkg.priceMax !== undefined ? String(pkg.priceMax) : '',
      priceLabel: pkg.priceLabel || '',
      currency: pkg.currency || 'VND',
      duration: pkg.duration || '',
      buttonText: pkg.buttonText || 'Liên hệ',
      buttonUrl: pkg.buttonUrl || '',
      isFeatured: !!pkg.isFeatured,
      isActive: pkg.isActive !== false,
      sortOrder: pkg.sortOrder ?? 0
    });
    setPkgModalOpen(true);
  };

  const handlePkgSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgForm.name.trim()) {
      showNotify('Vui lòng nhập tên gói dịch vụ.', 'error');
      return;
    }

    setSavingPkg(true);
    const payload = {
      pricingTableId: tableId,
      name: pkgForm.name.trim(),
      slug: pkgForm.slug.trim() || null,
      shortDescription: pkgForm.shortDescription.trim() || null,
      description: pkgForm.description.trim() || null,
      priceType: pkgForm.priceType,
      priceMin: pkgForm.priceMin !== '' ? Number(pkgForm.priceMin) : null,
      priceMax: pkgForm.priceMax !== '' ? Number(pkgForm.priceMax) : null,
      priceLabel: pkgForm.priceLabel.trim() || null,
      currency: pkgForm.currency.trim() || 'VND',
      duration: pkgForm.duration.trim() || null,
      buttonText: pkgForm.buttonText.trim() || 'Liên hệ',
      buttonUrl: pkgForm.buttonUrl.trim() || null,
      isFeatured: !!pkgForm.isFeatured,
      isActive: !!pkgForm.isActive,
      sortOrder: Number(pkgForm.sortOrder) || 0
    };

    try {
      if (editingPkgId) {
        await updatePricingPackage(editingPkgId, payload);
        showNotify('Cập nhật gói dịch vụ thành công!');
      } else {
        await createPricingPackage(payload);
        showNotify('Thêm gói dịch vụ mới thành công!');
      }
      setPkgModalOpen(false);
      loadDetail();
    } catch (err: any) {
      showNotify(err.response?.data?.message || 'Có lỗi khi lưu gói dịch vụ.', 'error');
    } finally {
      setSavingPkg(false);
    }
  };

  const handleDeletePkgConfirm = async () => {
    if (!pkgToDelete) return;
    setIsDeletingPkg(true);
    try {
      await deletePricingPackage(pkgToDelete.id);
      showNotify('Đã xóa gói dịch vụ!');
      setPkgToDelete(null);
      loadDetail();
    } catch (err: any) {
      showNotify(err.response?.data?.message || 'Không thể xóa gói dịch vụ.', 'error');
    } finally {
      setIsDeletingPkg(false);
    }
  };

  // ================= MATRIX HANDLERS =================

  const updateCell = (
    packageId: number,
    featureId: number,
    featureSortOrder: number,
    patch: Partial<{ isIncluded: boolean; valueText: string; valueNumber: string }>
  ) => {
    const key = `${packageId}_${featureId}`;
    setMatrixMap((prev) => {
      const existing = prev[key] || {
        packageId,
        featureId,
        isIncluded: false,
        valueText: '',
        valueNumber: '',
        sortOrder: featureSortOrder || 0
      };
      return {
        ...prev,
        [key]: {
          ...existing,
          ...patch,
          dirty: true
        }
      };
    });
  };

  const handleSaveMatrix = async () => {
    setSavingMatrix(true);
    try {
      const cells = Object.values(matrixMap).map((cell) => ({
        packageId: cell.packageId,
        featureId: cell.featureId,
        isIncluded: cell.isIncluded,
        valueText: cell.valueText.trim() || null,
        valueNumber: cell.valueNumber !== '' ? Number(cell.valueNumber) : null,
        sortOrder: cell.sortOrder ?? 0,
        remove: false
      }));
      const res = await saveAdminPricingMatrix(tableId, cells);
      setDetail(res.data);
      setMatrixMap(buildMatrixMap(res.data));
      showNotify('Đã lưu ma trận tính năng thành công!');
    } catch (err: any) {
      showNotify(err.response?.data?.message || 'Không thể lưu ma trận tính năng.', 'error');
    } finally {
      setSavingMatrix(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10">
        <Loading />
      </div>
    );
  }

  if (!detail) {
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
            <span className="text-primary font-medium">{detail.categoryName}</span>
          </div>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white mb-1">{detail.title}</h2>
          {detail.subtitle && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-0">{detail.subtitle}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/pricing"
            className="rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] px-3.5 py-2 text-sm font-medium text-[#111928] dark:text-white hover:bg-gray-50 dark:hover:bg-[#1F2A37] no-underline"
          >
            ← Quay lại
          </Link>
          <button
            type="button"
            onClick={openCreatePkg}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 shadow-sm"
          >
            + Thêm gói dịch vụ
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-[#E6EBF1] dark:border-[#27303E] flex gap-6">
        <button
          type="button"
          onClick={() => setActiveTab('packages')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'packages'
              ? 'border-primary text-primary'
              : 'border-transparent text-gray-500 hover:text-[#111928] dark:hover:text-white'
          }`}
        >
          Các gói dịch vụ ({packages.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('matrix')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'matrix'
              ? 'border-primary text-primary'
              : 'border-transparent text-gray-500 hover:text-[#111928] dark:hover:text-white'
          }`}
        >
          Ma trận so sánh tính năng
        </button>
      </div>

      {/* TAB 1: PACKAGES */}
      {activeTab === 'packages' && (
        <div>
          {packages.length === 0 ? (
            <div className="rounded-[10px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] p-12 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                Bảng giá này chưa có gói dịch vụ nào.
              </p>
              <button
                type="button"
                onClick={openCreatePkg}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white"
              >
                + Thêm gói đầu tiên
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {packages.map((pkg: any) => (
                <div
                  key={pkg.id}
                  className={`relative rounded-xl border p-6 bg-white dark:bg-[#122031] shadow-sm flex flex-col justify-between ${
                    pkg.isFeatured
                      ? 'border-primary ring-1 ring-primary/30'
                      : 'border-[#E6EBF1] dark:border-[#27303E]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <h3 className="text-lg font-bold text-[#111928] dark:text-white mb-0.5">
                          {pkg.name}
                        </h3>
                        <span className="text-xs text-gray-400">#{pkg.sortOrder} · {pkg.slug}</span>
                      </div>
                      <div className="flex flex-wrap gap-1 justify-end">
                        {pkg.isFeatured && (
                          <span className="rounded-full bg-amber-100 dark:bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                            Nổi bật
                          </span>
                        )}
                        {!pkg.isActive && (
                          <span className="rounded-full bg-gray-100 dark:bg-gray-700 px-2.5 py-0.5 text-[11px] font-medium text-gray-600 dark:text-gray-300">
                            Đang ẩn
                          </span>
                        )}
                      </div>
                    </div>

                    {pkg.shortDescription && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                        {pkg.shortDescription}
                      </p>
                    )}

                    <div className="rounded-lg bg-[#F7F9FC] dark:bg-[#1F2A37] p-3.5 mb-4">
                      <div className="text-xl font-extrabold text-primary">
                        {formatPricePreview(pkg)}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-3 text-xs text-gray-500 dark:text-gray-400">
                        <span>Loại: <strong>{pkg.priceType}</strong></span>
                        {pkg.duration && <span>Thời gian: <strong>{pkg.duration}</strong></span>}
                      </div>
                    </div>

                    <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
                      <div>
                        Nút CTA: <strong className="text-[#111928] dark:text-white">{pkg.buttonText || 'Liên hệ'}</strong>
                      </div>
                      {pkg.buttonUrl && (
                        <div className="truncate">Link: {pkg.buttonUrl}</div>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-[#E6EBF1] dark:border-[#27303E] flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEditPkg(pkg)}
                      className="rounded-md border border-[#E6EBF1] dark:border-[#27303E] px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/5"
                    >
                      Chỉnh sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => setPkgToDelete(pkg)}
                      className="rounded-md border border-red-200 dark:border-red-900/50 px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FEATURE MATRIX */}
      {activeTab === 'matrix' && (
        <div className="rounded-[10px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[#E6EBF1] dark:border-[#27303E] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={matrixFilter}
                onChange={(e) => setMatrixFilter(e.target.value)}
                placeholder="Lọc tính năng hoặc nhóm..."
                className="w-60 rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#1F2A37] px-3 py-1.5 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
              />
              <Link
                to="/admin/pricing/features"
                className="text-xs font-medium text-primary hover:underline no-underline"
              >
                + Quản lý thư viện tính năng
              </Link>
            </div>
            <button
              type="button"
              disabled={savingMatrix || packages.length === 0}
              onClick={handleSaveMatrix}
              className="rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50 shadow-sm"
            >
              {savingMatrix ? 'Đang lưu...' : 'Lưu ma trận tính năng'}
            </button>
          </div>

          {packages.length === 0 ? (
            <div className="p-10 text-center text-sm text-gray-500">
              Vui lòng thêm ít nhất 1 gói dịch vụ ở tab "Các gói dịch vụ" trước khi cấu hình ma trận.
            </div>
          ) : filteredFeatureGroups.length === 0 ? (
            <div className="p-10 text-center text-sm text-gray-500">
              Chưa có tính năng nào trong thư viện.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="bg-[#F7F9FC] dark:bg-[#1F2A37] border-b border-[#E6EBF1] dark:border-[#27303E]">
                    <th className="py-3.5 px-4 text-xs font-bold uppercase text-gray-500 dark:text-gray-300 w-72">
                      Tính năng so sánh
                    </th>
                    {packages.map((pkg: any) => (
                      <th
                        key={pkg.id}
                        className="py-3.5 px-4 text-center text-sm font-bold text-[#111928] dark:text-white border-l border-[#E6EBF1] dark:border-[#27303E]"
                      >
                        <div>{pkg.name}</div>
                        <div className="text-[11px] font-normal text-primary">
                          {formatPricePreview(pkg)}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E] text-sm">
                  {filteredFeatureGroups.map((group: any) => (
                    <>
                      <tr
                        key={`grp_${group.groupName}`}
                        className="bg-primary/[0.04] dark:bg-primary/10"
                      >
                        <td
                          colSpan={packages.length + 1}
                          className="py-2.5 px-4 text-xs font-bold uppercase tracking-wider text-primary"
                        >
                          {group.groupName}
                        </td>
                      </tr>
                      {(group.features || []).map((feature: any) => (
                        <tr
                          key={feature.id}
                          className="hover:bg-gray-50/60 dark:hover:bg-[#1F2A37]/30"
                        >
                          <td className="py-3 px-4 align-top">
                            <div className="font-medium text-[#111928] dark:text-white">
                              {feature.name}
                            </div>
                            <div className="text-[11px] text-gray-400">
                              Kiểu: {feature.valueType}
                              {feature.description ? ` · ${feature.description}` : ''}
                            </div>
                          </td>
                          {packages.map((pkg: any) => {
                            const key = `${pkg.id}_${feature.id}`;
                            const cell = matrixMap[key] || {
                              packageId: pkg.id,
                              featureId: feature.id,
                              isIncluded: false,
                              valueText: '',
                              valueNumber: '',
                              sortOrder: feature.sortOrder ?? 0
                            };
                            return (
                              <td
                                key={key}
                                className="py-3 px-3 border-l border-[#E6EBF1] dark:border-[#27303E] align-top"
                              >
                                <div className="flex flex-col gap-2">
                                  <label className="inline-flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={cell.isIncluded}
                                      onChange={(e) =>
                                        updateCell(pkg.id, feature.id, feature.sortOrder, {
                                          isIncluded: e.target.checked
                                        })
                                      }
                                      className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                                    />
                                    <span>{cell.isIncluded ? 'Có bao gồm' : 'Không'}</span>
                                  </label>

                                  {feature.valueType === 'number' ? (
                                    <input
                                      type="number"
                                      step="any"
                                      value={cell.valueNumber}
                                      onChange={(e) =>
                                        updateCell(pkg.id, feature.id, feature.sortOrder, {
                                          valueNumber: e.target.value,
                                          isIncluded: e.target.value !== '' ? true : cell.isIncluded
                                        })
                                      }
                                      placeholder="Nhập số..."
                                      className="w-full rounded border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-2.5 py-1 text-xs text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                                    />
                                  ) : (
                                    <input
                                      type="text"
                                      value={cell.valueText}
                                      onChange={(e) =>
                                        updateCell(pkg.id, feature.id, feature.sortOrder, {
                                          valueText: e.target.value,
                                          isIncluded: e.target.value.trim() ? true : cell.isIncluded
                                        })
                                      }
                                      placeholder={
                                        feature.valueType === 'boolean'
                                          ? 'Nhãn tùy chọn (VD: Có)...'
                                          : 'Nhập giá trị hiển thị...'
                                      }
                                      className="w-full rounded border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-2.5 py-1 text-xs text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                                    />
                                  )}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {packages.length > 0 && filteredFeatureGroups.length > 0 && (
            <div className="p-4 border-t border-[#E6EBF1] dark:border-[#27303E] flex justify-end">
              <button
                type="button"
                disabled={savingMatrix}
                onClick={handleSaveMatrix}
                className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
              >
                {savingMatrix ? 'Đang lưu...' : 'Lưu ma trận tính năng'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Modal thêm/sửa gói */}
      {pkgModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-2xl rounded-xl border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] shadow-xl my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6EBF1] dark:border-[#27303E]">
              <h3 className="text-lg font-bold text-[#111928] dark:text-white mb-0">
                {editingPkgId ? 'Chỉnh sửa gói dịch vụ' : 'Thêm gói dịch vụ mới'}
              </h3>
              <button
                type="button"
                onClick={() => setPkgModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handlePkgSubmit} className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Tên gói <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={pkgForm.name}
                    onChange={(e) => setPkgForm({ ...pkgForm, name: e.target.value })}
                    placeholder="VD: Website doanh nghiệp"
                    className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Slug (tự tạo nếu để trống)
                  </label>
                  <input
                    type="text"
                    value={pkgForm.slug}
                    onChange={(e) => setPkgForm({ ...pkgForm, slug: e.target.value })}
                    placeholder="website-doanh-nghiep"
                    className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Mô tả ngắn
                </label>
                <input
                  type="text"
                  value={pkgForm.shortDescription}
                  onChange={(e) => setPkgForm({ ...pkgForm, shortDescription: e.target.value })}
                  placeholder="Phù hợp cá nhân và doanh nghiệp nhỏ..."
                  className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Kiểu giá
                  </label>
                  <select
                    value={pkgForm.priceType}
                    onChange={(e) => setPkgForm({ ...pkgForm, priceType: e.target.value })}
                    className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                  >
                    <option value="fixed">Cố định (fixed)</option>
                    <option value="from">Giá từ (from)</option>
                    <option value="range">Khoảng giá (range)</option>
                    <option value="contact">Liên hệ (contact)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Giá tối thiểu / cố định
                  </label>
                  <input
                    type="number"
                    value={pkgForm.priceMin}
                    onChange={(e) => setPkgForm({ ...pkgForm, priceMin: e.target.value })}
                    placeholder="5000000"
                    className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Giá tối đa (nếu range)
                  </label>
                  <input
                    type="number"
                    value={pkgForm.priceMax}
                    onChange={(e) => setPkgForm({ ...pkgForm, priceMax: e.target.value })}
                    placeholder="15000000"
                    className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Nhãn giá hiển thị
                  </label>
                  <input
                    type="text"
                    value={pkgForm.priceLabel}
                    onChange={(e) => setPkgForm({ ...pkgForm, priceLabel: e.target.value })}
                    placeholder="VD: Từ 5 triệu / Liên hệ"
                    className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Tiền tệ
                  </label>
                  <input
                    type="text"
                    value={pkgForm.currency}
                    onChange={(e) => setPkgForm({ ...pkgForm, currency: e.target.value })}
                    placeholder="VND"
                    className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Thời gian thực hiện
                  </label>
                  <input
                    type="text"
                    value={pkgForm.duration}
                    onChange={(e) => setPkgForm({ ...pkgForm, duration: e.target.value })}
                    placeholder="VD: 5-7 ngày"
                    className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Chữ trên nút CTA
                  </label>
                  <input
                    type="text"
                    value={pkgForm.buttonText}
                    onChange={(e) => setPkgForm({ ...pkgForm, buttonText: e.target.value })}
                    placeholder="Tư vấn ngay"
                    className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Đường dẫn nút CTA (mặc định /contact)
                  </label>
                  <input
                    type="text"
                    value={pkgForm.buttonUrl}
                    onChange={(e) => setPkgForm({ ...pkgForm, buttonUrl: e.target.value })}
                    placeholder="/contact hoặc https://..."
                    className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Mô tả chi tiết
                </label>
                <textarea
                  rows={2}
                  value={pkgForm.description}
                  onChange={(e) => setPkgForm({ ...pkgForm, description: e.target.value })}
                  className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3.5 py-2 text-sm text-[#111928] dark:text-white focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <div className="w-28">
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                    Thứ tự
                  </label>
                  <input
                    type="number"
                    value={pkgForm.sortOrder}
                    onChange={(e) => setPkgForm({ ...pkgForm, sortOrder: e.target.value })}
                    className="w-full rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] px-3 py-1.5 text-sm text-[#111928] dark:text-white"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer mt-4">
                  <input
                    type="checkbox"
                    checked={pkgForm.isFeatured}
                    onChange={(e) => setPkgForm({ ...pkgForm, isFeatured: e.target.checked })}
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  Gói nổi bật (Phổ biến nhất)
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer mt-4">
                  <input
                    type="checkbox"
                    checked={pkgForm.isActive}
                    onChange={(e) => setPkgForm({ ...pkgForm, isActive: e.target.checked })}
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  Đang hiển thị
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-[#E6EBF1] dark:border-[#27303E]">
                <button
                  type="button"
                  onClick={() => setPkgModalOpen(false)}
                  className="rounded-lg border border-[#E6EBF1] dark:border-[#27303E] px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingPkg}
                  className="rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
                >
                  {savingPkg ? 'Đang lưu...' : editingPkgId ? 'Lưu gói' : 'Thêm gói'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        show={!!pkgToDelete}
        title="Xóa gói dịch vụ"
        message={`Bạn có chắc muốn xóa gói "${pkgToDelete?.name}"? Các thiết lập tính năng của gói này cũng sẽ bị xóa.`}
        confirmText="Xóa"
        cancelText="Hủy"
        variant="danger"
        loading={isDeletingPkg}
        onConfirm={handleDeletePkgConfirm}
        onCancel={() => setPkgToDelete(null)}
      />
    </div>
  );
}

export default AdminPricingTableDetail;
