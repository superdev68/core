import { useEffect, useRef, useState } from 'react';
import {
  createBrand,
  deleteBrand,
  getBrands,
  resolveImageUrl,
  toggleBrandActive,
  updateBrand
} from '../services/api';
import Loading from '../components/Loading';
import ToastNotify from '../components/ToastNotify';
import ConfirmModal from '../components/ConfirmModal';

const emptyForm = {
  name: '',
  imageUrl: '',
  description: '',
  displayOrder: 0,
  active: true
};

const TARGET_VISIBLE_ROWS = 7;
const HEADER_HEIGHT = 44;

function AdminBrands() {
  const formRef = useRef(null);
  const filterCardRef = useRef(null);
  const toastTimeoutRef = useRef(null);
  const [leftHeight, setLeftHeight] = useState(0);
  const [rowHeight, setRowHeight] = useState(74);
  const [tableMaxHeight, setTableMaxHeight] = useState(HEADER_HEIGHT + 74 * TARGET_VISIBLE_ROWS);
  const [isDesktop, setIsDesktop] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= 992 : true
  );
  const [brands, setBrands] = useState([]);
  const [form, setForm] = useState<any>(emptyForm);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [brandToDelete, setBrandToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [notify, setNotify] = useState(null);

  const showNotify = (message, type = 'success') => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setNotify({ id: Date.now(), message, type });
    toastTimeoutRef.current = setTimeout(() => setNotify(null), 3500);
  };

  const loadBrands = (silent = false) => {
    if (!silent) setLoading(true);
    return getBrands()
      .then((response) => setBrands(Array.isArray(response.data) ? response.data : []))
      .catch(() => showNotify('Không thể tải danh sách thương hiệu.', 'error'))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    loadBrands();
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 992);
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
      const availableForTable = Math.max(formH - filterH, HEADER_HEIGHT + 70 * TARGET_VISIBLE_ROWS);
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

    const trimmedName = form.name.trim();
    if (!trimmedName) {
      showNotify('Vui lòng nhập tên thương hiệu.', 'error');
      return;
    }

    const isDuplicate = brands.some(
      (b) => b.name && b.name.toLowerCase() === trimmedName.toLowerCase() && b.id !== editingId
    );
    if (isDuplicate) {
      showNotify(`Tên thương hiệu "${trimmedName}" đã tồn tại.`, 'error');
      return;
    }

    if (!selectedFile && !form.imageUrl.trim()) {
      showNotify('Vui lòng chọn file ảnh logo từ máy hoặc nhập đường dẫn ảnh.', 'error');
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
      formData.append('name', trimmedName);
      formData.append('description', form.description || '');
      formData.append('displayOrder', String(orderNum || 0));
      formData.append('active', String(Boolean(form.active)));
      if (selectedFile) {
        formData.append('image', selectedFile);
      } else if (form.imageUrl) {
        formData.append('imageUrl', form.imageUrl.trim());
      }

      if (editingId) {
        await updateBrand(editingId, formData);
        showNotify('Đã cập nhật thương hiệu thành công!', 'success');
      } else {
        await createBrand(formData);
        showNotify('Đã thêm thương hiệu mới thành công!', 'success');
      }
      setForm(emptyForm);
      setSelectedFile(null);
      setFilePreview('');
      setEditingId(null);
      await loadBrands(true);
    } catch (err) {
      showNotify(err.response?.data?.message || 'Không thể lưu thương hiệu.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (brand) => {
    setSelectedFile(null);
    setFilePreview('');
    setEditingId(brand.id);
    setForm({
      name: brand.name || '',
      imageUrl: brand.imageUrl || '',
      description: brand.description || '',
      displayOrder: brand.displayOrder ?? 0,
      active: brand.active !== false
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm(emptyForm);
    setSelectedFile(null);
    setFilePreview('');
  };

  const handleToggleActive = async (brand) => {
    try {
      const res = await toggleBrandActive(brand.id);
      setBrands((prev) =>
        prev.map((item) => (item.id === brand.id ? res.data : item))
      );
      showNotify(
        `Đã ${res.data.active ? 'bật hiển thị' : 'ẩn'} thương hiệu "${brand.name}".`,
        'success'
      );
    } catch (err) {
      showNotify(err.response?.data?.message || 'Không thể thay đổi trạng thái thương hiệu.', 'error');
    }
  };

  const confirmDeleteBrand = async () => {
    if (!brandToDelete) return;
    setIsDeleting(true);
    try {
      await deleteBrand(brandToDelete.id);
      if (editingId === brandToDelete.id) {
        setEditingId(null);
        setForm(emptyForm);
        setSelectedFile(null);
        setFilePreview('');
      }
      showNotify(`Đã xóa thương hiệu "${brandToDelete.name}".`, 'success');
      setBrandToDelete(null);
      loadBrands(true);
    } catch (err) {
      showNotify(err.response?.data?.message || 'Không thể xóa thương hiệu.', 'error');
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

    if (file.size > 5 * 1024 * 1024) {
      showNotify('Kích thước ảnh tối đa 5MB.', 'error');
      event.target.value = '';
      return;
    }

    setSelectedFile(file);
    setFilePreview(URL.createObjectURL(file));
    event.target.value = '';
  };

  const filteredBrands = brands.filter((brand) => {
    const matchKeyword =
      !keyword.trim() ||
      (brand.name && brand.name.toLowerCase().includes(keyword.toLowerCase())) ||
      (brand.description && brand.description.toLowerCase().includes(keyword.toLowerCase()));
    const matchStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && brand.active) ||
      (statusFilter === 'INACTIVE' && !brand.active);
    return matchKeyword && matchStatus;
  });

  return (
    <main className="container py-10">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div>
          <h1 className="section-title text-3xl mb-2">Quản lý thương hiệu</h1>
          <p className="text-gray-500 mb-0">
            Thêm, chỉnh sửa, thay đổi logo, sắp xếp thứ tự và bật/tắt thương hiệu hiển thị trên trang khách hàng.
          </p>
        </div>
      </div>

      <ToastNotify notify={notify} onClose={() => setNotify(null)} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Thêm / Sửa Thương Hiệu */}
        <div className="lg:col-span-5">
          <form ref={formRef} onSubmit={handleSubmit} noValidate className="bg-white rounded-2xl border-0 shadow-sm">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h5 className="text-lg font-bold mb-0">
                  {editingId ? `Chỉnh sửa thương hiệu #${editingId}` : 'Thêm thương hiệu mới'}
                </h5>
                {editingId && (
                  <span className="inline-block px-2.5 py-0.5 rounded-md text-xs font-medium bg-blue-50 text-primary">
                    Đang chỉnh sửa
                  </span>
                )}
              </div>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tên thương hiệu *</label>
                <input
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                  placeholder="VD: Apple, Dell, Asus..."
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Logo thương hiệu (Chọn file ảnh hoặc nhập URL) *
                </label>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <label
                    className={`px-3 py-1.5 text-xs font-medium rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-100 cursor-pointer transition-colors mb-0 ${
                      saving ? 'opacity-60 pointer-events-none' : ''
                    }`}
                  >
                    📁 Chọn file ảnh từ máy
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
                      className="px-3 py-1.5 text-xs font-medium rounded-xl border border-red-500 text-red-600 hover:bg-red-50 transition-colors"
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
                    <span className="inline-block px-2.5 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Đã chọn file: {selectedFile.name}
                    </span>
                  ) : (
                    <span className="text-gray-500 text-xs">
                      (Ảnh sẽ gửi kèm form-data khi lưu)
                    </span>
                  )}
                </div>

                <input
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                  placeholder="Hoặc dán đường dẫn: /images/brand-logo-img/apple.webp, https://..."
                  value={form.imageUrl}
                  onChange={(e) => {
                    setSelectedFile(null);
                    setFilePreview('');
                    setForm({ ...form, imageUrl: e.target.value });
                  }}
                />
              </div>

              {/* Xem trước Logo */}
              <div className="mb-4">
                <label className="block text-xs text-gray-500 font-semibold mb-1.5">
                  Xem trước Logo:
                </label>
                <div
                  className="flex items-center justify-center bg-white border border-gray-200 rounded-xl p-2 shadow-sm"
                  style={{ height: '88px', minHeight: '88px' }}
                >
                  {filePreview || form.imageUrl ? (
                    <img
                      src={filePreview || resolveImageUrl(form.imageUrl)}
                      alt={form.name || 'Brand preview'}
                      style={{ maxHeight: '68px', maxWidth: '180px', objectFit: 'contain' }}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="text-gray-400 text-xs flex flex-col items-center justify-center opacity-75">
                      <svg
                        width="22"
                        height="22"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        className="mb-1 text-gray-400"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                      <span className="text-gray-400" style={{ fontSize: '13px' }}>
                        Chưa chọn logo
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Thứ tự hiển thị</label>
                  <input
                    type="number"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                    value={form.displayOrder}
                    onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer">
                    <input
                      className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                      type="checkbox"
                      id="brandActiveSwitch"
                      checked={Boolean(form.active)}
                      onChange={(e) => setForm({ ...form, active: e.target.checked })}
                    />
                    <span className="text-sm font-semibold text-gray-700">
                      {form.active ? 'Đang hiển thị' : 'Đang ẩn'}
                    </span>
                  </label>
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Mô tả</label>
                <textarea
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                  rows={3}
                  placeholder="Mô tả ngắn về thương hiệu (tùy chọn)"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="flex gap-2">
                <button
                  className="px-4 py-2 rounded-xl font-medium bg-primary hover:bg-primary-hover text-white transition-colors disabled:opacity-60"
                  type="submit"
                  disabled={saving || uploading}
                >
                  {saving
                    ? 'Đang lưu...'
                    : editingId
                    ? 'Cập nhật thương hiệu'
                    : '+ Thêm thương hiệu'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="px-4 py-2 rounded-xl font-medium border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors"
                    onClick={handleCancel}
                    disabled={saving || uploading}
                  >
                    Hủy
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>

        {/* Danh sách Thương Hiệu */}
        <div className="lg:col-span-7">
          <div
            className="flex flex-col"
            style={{
              height: isDesktop && leftHeight > 0 ? `${leftHeight}px` : undefined,
              maxHeight: isDesktop && leftHeight > 0 ? `${leftHeight}px` : undefined
            }}
          >
            <div ref={filterCardRef} className="bg-white rounded-2xl border-0 shadow-sm mb-4 shrink-0">
              <div className="p-4">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <div className="sm:col-span-7">
                    <input
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm"
                      placeholder="Tìm kiếm theo tên hoặc mô tả thương hiệu..."
                      value={keyword}
                      onChange={(e) => setKeyword(e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <select
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="ALL">Tất cả trạng thái ({brands.length})</option>
                      <option value="ACTIVE">
                        Đang hiển thị ({brands.filter((b) => b.active).length})
                      </option>
                      <option value="INACTIVE">
                        Đang ẩn ({brands.filter((b) => !b.active).length})
                      </option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="bg-white border-0 shadow-sm rounded-2xl flex-grow flex items-center justify-center p-12">
                <Loading />
              </div>
            ) : filteredBrands.length === 0 ? (
              <div className="bg-white border-0 shadow-sm rounded-2xl p-12 text-center text-gray-400 flex-grow flex items-center justify-center">
                Không tìm thấy thương hiệu nào.
              </div>
            ) : (
              <div className="bg-white border-0 shadow-sm rounded-2xl flex-grow flex flex-col overflow-hidden">
                <div
                  className="overflow-x-auto flex-grow custom-brand-scrollbar"
                  style={{
                    height: isDesktop ? `${tableMaxHeight}px` : undefined,
                    maxHeight: isDesktop ? `${tableMaxHeight}px` : undefined,
                    overflowY: 'auto',
                    scrollSnapType: 'y proximity',
                    scrollPaddingTop: `${HEADER_HEIGHT}px`
                  }}
                >
                  <table className="w-full text-sm text-left align-middle">
                    <thead className="bg-gray-50 sticky-table-header">
                      <tr style={{ height: `${HEADER_HEIGHT}px` }}>
                        <th className="text-center whitespace-nowrap px-3 font-semibold" style={{ width: '75px' }}>
                          Thứ tự
                        </th>
                        <th className="text-center whitespace-nowrap px-3 font-semibold" style={{ width: '105px' }}>
                          Logo
                        </th>
                        <th className="text-center whitespace-nowrap px-3 font-semibold">Thương hiệu</th>
                        <th className="text-center whitespace-nowrap px-3 font-semibold" style={{ width: '130px' }}>
                          Trạng thái
                        </th>
                        <th className="text-center whitespace-nowrap px-3 font-semibold" style={{ width: '130px' }}>
                          Thao tác
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredBrands.map((brand, idx) => {
                        const isLastRow = idx === filteredBrands.length - 1;
                        return (
                          <tr
                            key={brand.id}
                            className={`hover:bg-gray-50/80 transition-colors ${
                              !brand.active ? 'opacity-75' : ''
                            }`}
                            style={{
                              height: `${rowHeight}px`,
                              scrollSnapAlign: 'start'
                            }}
                          >
                            <td
                              className={`text-center py-2 px-3 font-semibold text-gray-500 whitespace-nowrap ${
                                isLastRow ? 'border-b-0' : ''
                              }`}
                            >
                              #{brand.displayOrder ?? 0}
                            </td>
                            <td className={`text-center py-2 px-3 ${isLastRow ? 'border-b-0' : ''}`}>
                              <div
                                className="flex items-center justify-center bg-white border border-gray-200 rounded-xl p-1 mx-auto"
                                style={{ width: '84px', height: '46px' }}
                              >
                                <img
                                  src={resolveImageUrl(brand.imageUrl)}
                                  alt={brand.name}
                                  style={{
                                    maxWidth: '74px',
                                    maxHeight: '38px',
                                    objectFit: 'contain'
                                  }}
                                />
                              </div>
                            </td>
                            <td className={`text-center py-2 px-3 ${isLastRow ? 'border-b-0' : ''}`}>
                              <div
                                className="font-semibold text-gray-900 truncate mx-auto"
                                style={{ maxWidth: '180px' }}
                              >
                                {brand.name}
                              </div>
                              {brand.description && (
                                <div
                                  className="text-xs text-gray-500 truncate mx-auto"
                                  style={{ maxWidth: '180px' }}
                                >
                                  {brand.description}
                                </div>
                              )}
                            </td>
                            <td
                              className={`text-center py-2 px-3 whitespace-nowrap ${
                                isLastRow ? 'border-b-0' : ''
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleToggleActive(brand)}
                                className={`text-xs font-medium rounded-full px-3 py-1 whitespace-nowrap transition-colors ${
                                  brand.active
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                    : 'bg-gray-100 text-gray-600 border border-gray-200 hover:bg-gray-200'
                                }`}
                                title="Nhấn để bật/tắt hiển thị trên trang chủ"
                              >
                                {brand.active ? '● Hiển thị' : '○ Đang ẩn'}
                              </button>
                            </td>
                            <td
                              className={`text-center py-2 px-3 whitespace-nowrap ${
                                isLastRow ? 'border-b-0' : ''
                              }`}
                            >
                              <div className="flex justify-center gap-2 flex-nowrap">
                                <button
                                  type="button"
                                  className="px-3 py-1 text-xs font-medium rounded-xl border border-primary text-primary hover:bg-primary hover:text-white whitespace-nowrap transition-colors"
                                  onClick={() => handleEdit(brand)}
                                >
                                  Sửa
                                </button>
                                <button
                                  type="button"
                                  className="px-3 py-1 text-xs font-medium rounded-xl border border-red-500 text-red-600 hover:bg-red-600 hover:text-white whitespace-nowrap transition-colors"
                                  onClick={() => setBrandToDelete(brand)}
                                >
                                  Xóa
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(brandToDelete)}
        title="Xác nhận xóa thương hiệu"
        itemName={brandToDelete?.name}
        confirmText="Xác nhận xóa"
        loading={isDeleting}
        onClose={() => setBrandToDelete(null)}
        onConfirm={confirmDeleteBrand}
      />
    </main>
  );
}

export default AdminBrands;
