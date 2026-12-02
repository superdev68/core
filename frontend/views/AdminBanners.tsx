import { useEffect, useRef, useState } from 'react';
import { Link } from '../lib/router';
import {
  createBanner,
  deleteBanner,
  getBanners,
  resolveImageUrl,
  toggleBannerActive,
  updateBanner
} from '../services/api';
import Loading from '../components/Loading';
import ToastNotify from '../components/ToastNotify';
import ConfirmModal from '../components/ConfirmModal';

const emptyForm = {
  title: '',
  description: '',
  imageUrl: '',
  linkUrl: '/',
  displayOrder: 0,
  active: true
};

const TARGET_VISIBLE_ROWS = 6;
const HEADER_HEIGHT = 44;

function AdminBanners() {
  const formRef = useRef<HTMLFormElement>(null);
  const filterCardRef = useRef<HTMLDivElement>(null);
  const toastTimeoutRef = useRef<any>(null);
  const [leftHeight, setLeftHeight] = useState(0);
  const [rowHeight, setRowHeight] = useState(86);
  const [tableMaxHeight, setTableMaxHeight] = useState(HEADER_HEIGHT + 86 * TARGET_VISIBLE_ROWS);
  const [isDesktop, setIsDesktop] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [banners, setBanners] = useState([]);
  const [form, setForm] = useState<any>(emptyForm);
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [filePreview, setFilePreview] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [bannerToDelete, setBannerToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [notify, setNotify] = useState<any>(null);

  const showNotify = (message, type = 'success') => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setNotify({ id: Date.now(), message, type });
    toastTimeoutRef.current = setTimeout(() => setNotify(null), 3500);
  };

  const loadBanners = (silent = false) => {
    if (!silent) setLoading(true);
    return getBanners()
      .then((response) => setBanners(Array.isArray(response.data) ? response.data : []))
      .catch(() => showNotify('Không thể tải danh sách banner.', 'error'))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    loadBanners();
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!formRef.current) return;
    const updateTableHeight = () => {
      if (!formRef.current) return;
      const formH = formRef.current.offsetHeight;
      const filterH = filterCardRef.current ? filterCardRef.current.offsetHeight + 16 : 86;
      const availableForTable = Math.max(formH - filterH, HEADER_HEIGHT + 80 * TARGET_VISIBLE_ROWS);
      const exactRowH = (availableForTable - HEADER_HEIGHT) / TARGET_VISIBLE_ROWS;
      setLeftHeight(formH);
      setRowHeight(exactRowH);
      setTableMaxHeight(availableForTable);
    };

    updateTableHeight();
    const observer = new ResizeObserver(updateTableHeight);
    observer.observe(formRef.current);
    if (filterCardRef.current) {
      observer.observe(filterCardRef.current);
    }
    return () => observer.disconnect();
  }, []);

  const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedTitle = form.title.trim();
    if (!trimmedTitle) {
      showNotify('Vui lòng nhập tiêu đề banner.', 'error');
      return;
    }

    if (!selectedFile && !form.imageUrl.trim()) {
      showNotify('Vui lòng chọn file ảnh banner từ máy hoặc nhập đường dẫn ảnh.', 'error');
      return;
    }

    const orderNum = Number(form.displayOrder);
    if (Number.isNaN(orderNum) || orderNum < 0) {
      showNotify('Thứ tự hiển thị phải là số không âm.', 'error');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('title', trimmedTitle);
      formData.append('description', form.description || '');
      formData.append('linkUrl', form.linkUrl?.trim() || '/');
      formData.append('displayOrder', String(orderNum || 0));
      formData.append('active', String(Boolean(form.active)));
      if (selectedFile) {
        formData.append('image', selectedFile);
      } else if (form.imageUrl) {
        formData.append('imageUrl', form.imageUrl.trim());
      }

      if (editingId) {
        await updateBanner(editingId, formData);
        showNotify('Đã cập nhật banner thành công!', 'success');
      } else {
        await createBanner(formData);
        showNotify('Đã thêm banner mới thành công!', 'success');
      }
      setForm(emptyForm);
      setSelectedFile(null);
      setFilePreview('');
      setEditingId(null);
      await loadBanners(true);
    } catch (err: any) {
      showNotify(err.response?.data?.message || 'Không thể lưu banner.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (banner) => {
    setSelectedFile(null);
    setFilePreview('');
    setEditingId(banner.id);
    setForm({
      title: banner.title || '',
      description: banner.description || '',
      imageUrl: banner.imageUrl || '',
      linkUrl: banner.linkUrl || '/',
      displayOrder: banner.displayOrder ?? 0,
      active: banner.active !== false
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm(emptyForm);
    setSelectedFile(null);
    setFilePreview('');
  };

  const handleToggleActive = async (banner) => {
    try {
      const res = await toggleBannerActive(banner.id);
      setBanners((prev: any) =>
        prev.map((item) => (item.id === banner.id ? res.data : item))
      );
      showNotify(
        `Đã ${res.data.active ? 'bật hiển thị' : 'ẩn'} banner "${banner.title}".`,
        'success'
      );
    } catch (err: any) {
      showNotify(err.response?.data?.message || 'Không thể thay đổi trạng thái banner.', 'error');
    }
  };

  const confirmDeleteBanner = async () => {
    if (!bannerToDelete) return;
    setIsDeleting(true);
    try {
      await deleteBanner(bannerToDelete.id);
      if (editingId === bannerToDelete.id) {
        setEditingId(null);
        setForm(emptyForm);
        setSelectedFile(null);
        setFilePreview('');
      }
      showNotify(`Đã xóa banner "${bannerToDelete.title}".`, 'success');
      setBannerToDelete(null);
      loadBanners(true);
    } catch (err: any) {
      showNotify(err.response?.data?.message || 'Không thể xóa banner.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleFileUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const ext = file.name.includes('.')
      ? file.name.substring(file.name.lastIndexOf('.')).toLowerCase()
      : '';
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      showNotify('Định dạng file không hợp lệ. Chỉ chấp nhận JPG, JPEG, PNG, GIF, WEBP, SVG.', 'error');
      event.target.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showNotify('Kích thước ảnh tối đa 10MB.', 'error');
      event.target.value = '';
      return;
    }

    setSelectedFile(file);
    setFilePreview(URL.createObjectURL(file));
    event.target.value = '';
  };

  const filteredBanners = banners.filter((banner: any) => {
    const matchKeyword =
      !keyword.trim() ||
      (banner.title && banner.title.toLowerCase().includes(keyword.toLowerCase())) ||
      (banner.description && banner.description.toLowerCase().includes(keyword.toLowerCase())) ||
      (banner.linkUrl && banner.linkUrl.toLowerCase().includes(keyword.toLowerCase()));
    const matchStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && banner.active) ||
      (statusFilter === 'INACTIVE' && !banner.active);
    return matchKeyword && matchStatus;
  });

  const previewSrc = filePreview || (form.imageUrl ? resolveImageUrl(form.imageUrl) : '');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <nav className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
            <Link to="/admin" className="hover:text-primary">Tổng quan</Link>
            <span>/</span>
            <span className="text-primary font-semibold">Banner</span>
          </nav>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white">Quản lý Banner trang chủ</h2>
        </div>
      </div>

      <ToastNotify notify={notify} onClose={() => setNotify(null)} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Add / Edit Banner */}
        <div className="lg:col-span-5">
          <form ref={formRef} onSubmit={handleSubmit} noValidate className="na-card overflow-hidden">
            <div className="border-b border-[#E6EBF1] dark:border-[#27303E] px-6 py-4 flex justify-between items-center">
              <h5 className="text-base font-bold text-[#111928] dark:text-white mb-0">
                {editingId ? `Chỉnh sửa banner #${editingId}` : 'Thêm banner mới'}
              </h5>
              {editingId && (
                <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                  Đang chỉnh sửa
                </span>
              )}
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="na-label">Tiêu đề banner *</label>
                <input
                  className="na-input"
                  placeholder="VD: MacBook Pro M4 Series - Hiệu năng vượt trội"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>

              <div>
                <label className="na-label">
                  Ảnh nền Banner (File hoặc URL) *
                </label>
                <div className="flex flex-wrap items-center gap-2 mb-2.5">
                  <label
                    className={`na-btn-outline py-1.5 px-3 text-xs cursor-pointer mb-0 ${
                      saving ? 'opacity-60 pointer-events-none' : ''
                    }`}
                  >
                    📁 Chọn file ảnh
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleFileUpload}
                      disabled={saving}
                    />
                  </label>
                  {(selectedFile || form.imageUrl) && (
                    <button
                      type="button"
                      className="px-3 py-1.5 text-xs font-medium rounded-[7px] border border-[#F23030]/40 text-[#F23030] hover:bg-[#F23030]/10 transition-colors"
                      onClick={() => {
                        setSelectedFile(null);
                        setFilePreview('');
                        setForm((prev) => ({ ...prev, imageUrl: '' }));
                      }}
                      disabled={saving}
                    >
                      ✕ Xóa ảnh
                    </button>
                  )}
                  {selectedFile ? (
                    <span className="inline-block px-2.5 py-0.5 rounded-md text-xs font-medium bg-[#22AD5C]/10 text-[#22AD5C] truncate max-w-[180px]">
                      {selectedFile.name}
                    </span>
                  ) : null}
                </div>

                <input
                  className="na-input py-2"
                  placeholder="Hoặc dán đường dẫn ảnh: https://..."
                  value={form.imageUrl}
                  onChange={(e) => {
                    setSelectedFile(null);
                    setFilePreview('');
                    setForm({ ...form, imageUrl: e.target.value });
                  }}
                />
              </div>

              {/* Banner Preview */}
              <div>
                <label className="block text-xs text-gray-500 dark:text-gray-400 font-semibold mb-1.5">
                  Xem trước Banner:
                </label>
                <div
                  className="relative flex items-center justify-center bg-[#F7F9FC] dark:bg-[#1F2A37] border border-[#E6EBF1] dark:border-[#27303E] rounded-[8px] overflow-hidden"
                  style={{ height: '140px', minHeight: '140px' }}
                >
                  {previewSrc ? (
                    <>
                      <img
                        src={previewSrc}
                        alt={form.title || 'Xem trước banner'}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                      {(form.title || form.description) && (
                        <div className="absolute inset-x-4 bottom-3 bg-slate-900/65 backdrop-blur-sm text-white rounded-md px-3 py-2 pointer-events-none">
                          {form.title && (
                            <div className="text-xs font-semibold truncate">{form.title}</div>
                          )}
                          {form.description && (
                            <div className="text-[11px] text-gray-200 line-clamp-1 mt-0.5">
                              {form.description}
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-gray-400 text-xs flex flex-col items-center justify-center opacity-75">
                      <span>Chưa chọn ảnh banner (khuyến nghị tỉ lệ 16:7 hoặc 1920x700)</span>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="na-label">Đường dẫn khi nhấn (Link URL)</label>
                <input
                  className="na-input"
                  placeholder="VD: /offers, /macbook, https://..."
                  value={form.linkUrl}
                  onChange={(e) => setForm({ ...form, linkUrl: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="na-label">Thứ tự hiển thị</label>
                  <input
                    type="number"
                    className="na-input"
                    value={form.displayOrder}
                    onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
                  />
                </div>
                <div className="flex items-end pb-2.5">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer">
                    <input
                      className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                      type="checkbox"
                      id="bannerActiveSwitch"
                      checked={Boolean(form.active)}
                      onChange={(e) => setForm({ ...form, active: e.target.checked })}
                    />
                    <span className="text-sm font-semibold text-[#111928] dark:text-white">
                      {form.active ? 'Đang hiển thị' : 'Đang ẩn'}
                    </span>
                  </label>
                </div>
              </div>

              <div>
                <label className="na-label">Mô tả</label>
                <textarea
                  className="na-input"
                  rows={3}
                  placeholder="Mô tả ngắn hiển thị trên hộp nội dung của banner"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  className="na-btn-primary flex-1"
                  type="submit"
                  disabled={saving}
                >
                  {saving
                    ? 'Đang lưu...'
                    : editingId
                    ? 'Cập nhật banner'
                    : '+ Thêm banner'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="na-btn-outline"
                    onClick={handleCancel}
                    disabled={saving}
                  >
                    Hủy
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>

        {/* Banners Table */}
        <div className="lg:col-span-7">
          <div
            className="flex flex-col"
            style={{
              height: isDesktop && leftHeight > 0 ? `${leftHeight}px` : undefined,
              maxHeight: isDesktop && leftHeight > 0 ? `${leftHeight}px` : undefined
            }}
          >
            <div ref={filterCardRef} className="na-card mb-4 shrink-0 p-4">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                <div className="sm:col-span-7">
                  <input
                    className="na-input py-2"
                    placeholder="Tìm kiếm theo tiêu đề, mô tả hoặc đường dẫn..."
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-5">
                  <select
                    className="na-select py-2"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="ALL">Tất cả trạng thái ({banners.length})</option>
                    <option value="ACTIVE">
                      Đang hiển thị ({banners.filter((b: any) => b.active).length})
                    </option>
                    <option value="INACTIVE">
                      Đang ẩn ({banners.filter((b: any) => !b.active).length})
                    </option>
                  </select>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="na-card flex-grow flex items-center justify-center p-12">
                <Loading />
              </div>
            ) : filteredBanners.length === 0 ? (
              <div className="na-card p-12 text-center text-gray-400 flex-grow flex items-center justify-center">
                Chưa có banner nào. Hãy thêm banner mới ở cột bên trái.
              </div>
            ) : (
              <div className="na-card flex-grow flex flex-col overflow-hidden">
                <div
                  className="overflow-x-auto flex-grow custom-brand-scrollbar"
                  style={{
                    height: isDesktop ? `${tableMaxHeight}px` : undefined,
                    maxHeight: isDesktop ? `${tableMaxHeight}px` : undefined,
                    overflowY: 'auto'
                  }}
                >
                  <table className="w-full text-sm text-left align-middle border-collapse">
                    <thead className="sticky-table-header">
                      <tr style={{ height: `${HEADER_HEIGHT}px` }}>
                        <th className="na-table-th text-center" style={{ width: '70px' }}>Thứ tự</th>
                        <th className="na-table-th text-center" style={{ width: '130px' }}>Ảnh banner</th>
                        <th className="na-table-th">Nội dung</th>
                        <th className="na-table-th text-center" style={{ width: '130px' }}>Trạng thái</th>
                        <th className="na-table-th text-right pr-6" style={{ width: '110px' }}>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E]">
                      {filteredBanners.map((banner: any) => (
                        <tr
                          key={banner.id}
                          className={`hover:bg-[#F7F9FC] dark:hover:bg-[#182534] transition-colors ${
                            !banner.active ? 'opacity-70' : ''
                          }`}
                          style={{ height: `${rowHeight}px` }}
                        >
                          <td className="text-center py-2 px-3 font-semibold text-gray-500 dark:text-gray-400 whitespace-nowrap">
                            #{banner.displayOrder ?? 0}
                          </td>
                          <td className="text-center py-2 px-3">
                            <div
                              className="flex items-center justify-center bg-gray-100 dark:bg-[#1F2A37] border border-[#E6EBF1] dark:border-[#27303E] rounded-[8px] overflow-hidden mx-auto"
                              style={{ width: '112px', height: '54px' }}
                            >
                              <img
                                src={resolveImageUrl(banner.imageUrl)}
                                alt={banner.title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          </td>
                          <td className="py-2 px-4">
                            <div className="font-semibold text-[#111928] dark:text-white truncate max-w-[210px]">
                              {banner.title}
                            </div>
                            {banner.description && (
                              <div className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-[210px]">
                                {banner.description}
                              </div>
                            )}
                            {banner.linkUrl && (
                              <div className="text-[11px] text-primary/80 truncate max-w-[210px] mt-0.5">
                                {banner.linkUrl}
                              </div>
                            )}
                          </td>
                          <td className="text-center py-2 px-3 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleToggleActive(banner)}
                              className={`text-xs font-semibold rounded-full px-3 py-1 whitespace-nowrap transition-colors ${
                                banner.active
                                  ? 'bg-[#22AD5C]/10 text-[#22AD5C] hover:bg-[#22AD5C]/20'
                                  : 'bg-gray-500/10 text-gray-500 dark:text-gray-400 hover:bg-gray-500/20'
                              }`}
                            >
                              {banner.active ? '● Đang hiển thị' : '○ Đang ẩn'}
                            </button>
                          </td>
                          <td className="text-right py-2 pl-3 pr-6 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                className="p-2 rounded-[7px] text-primary hover:bg-primary/10 transition-colors"
                                onClick={() => handleEdit(banner)}
                                title="Sửa"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                              <button
                                type="button"
                                className="p-2 rounded-[7px] text-[#F23030] hover:bg-[#F23030]/10 transition-colors"
                                onClick={() => setBannerToDelete(banner)}
                                title="Xóa"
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
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(bannerToDelete)}
        title="Xác nhận xóa banner"
        itemName={bannerToDelete?.title}
        confirmText="Xác nhận xóa"
        loading={isDeleting}
        onClose={() => setBannerToDelete(null)}
        onConfirm={confirmDeleteBanner}
      />
    </div>
  );
}

export default AdminBanners;
