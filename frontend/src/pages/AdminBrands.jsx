import { useEffect, useRef, useState } from 'react';
import {
  createBrand,
  deleteBrand,
  getBrands,
  resolveImageUrl,
  toggleBrandActive,
  updateBrand,
  uploadBrandImage
} from '../services/api';
import ErrorMessage from '../components/ErrorMessage';
import Loading from '../components/Loading';

const PRESET_LOGOS = [
  { name: 'Apple', imageUrl: '/images/brand-logo-img/apple.webp' },
  { name: 'Dell', imageUrl: '/images/brand-logo-img/del.webp' },
  { name: 'HP', imageUrl: '/images/brand-logo-img/hp.webp' },
  { name: 'Asus', imageUrl: '/images/brand-logo-img/asus.webp' },
  { name: 'MSI', imageUrl: '/images/brand-logo-img/msi.webp' },
  { name: 'LG', imageUrl: '/images/brand-logo-img/lg.webp' },
  { name: 'Samsung', imageUrl: '/images/brand-logo-img/samsung.webp' },
  { name: 'Sony', imageUrl: '/images/brand-logo-img/sony.webp' },
  { name: 'BenQ', imageUrl: '/images/brand-logo-img/benq.webp' },
  { name: 'Toshiba', imageUrl: '/images/brand-logo-img/toshiba.webp' },
  { name: 'Xiaomi', imageUrl: '/images/brand-logo-img/xiaomi.webp' },
  { name: 'Adidas', imageUrl: '/images/brand-logo-img/adidas.webp' },
  { name: 'Bvlgari', imageUrl: '/images/brand-logo-img/bvlgari.webp' },
  { name: 'Dior', imageUrl: '/images/brand-logo-img/dior.webp' },
  { name: 'Dolce & Gabbana', imageUrl: '/images/brand-logo-img/dolce-gabbana.webp' },
  { name: 'Gucci', imageUrl: '/images/brand-logo-img/gucci.webp' },
  { name: "L'Oréal", imageUrl: '/images/brand-logo-img/loreal.webp' },
  { name: 'Louis Vuitton', imageUrl: '/images/brand-logo-img/louis-vuitton.webp' },
  { name: 'MAC', imageUrl: '/images/brand-logo-img/mac.webp' },
  { name: 'Maybelline', imageUrl: '/images/brand-logo-img/maybelline.webp' },
  { name: 'Patek Philippe', imageUrl: '/images/brand-logo-img/patek-philippe.webp' },
  { name: 'Puma', imageUrl: '/images/brand-logo-img/puma.webp' },
  { name: 'Rolex', imageUrl: '/images/brand-logo-img/rolex.webp' },
  { name: 'Versace', imageUrl: '/images/brand-logo-img/versace.webp' }
];

const emptyForm = {
  name: '',
  imageUrl: '',
  description: '',
  displayOrder: 0,
  active: true
};

function AdminBrands() {
  const formRef = useRef(null);
  const toastTimeoutRef = useRef(null);
  const [leftHeight, setLeftHeight] = useState(0);
  const [isDesktop, setIsDesktop] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= 992 : true
  );
  const [brands, setBrands] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadBrands = () => {
    setLoading(true);
    getBrands()
      .then((response) => setBrands(Array.isArray(response.data) ? response.data : []))
      .catch(() => setError('Không thể tải danh sách thương hiệu.'))
      .finally(() => setLoading(false));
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
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.target) {
          setLeftHeight(entry.target.offsetHeight);
        }
      }
    });
    observer.observe(formRef.current);
    return () => observer.disconnect();
  }, []);

  const showSuccess = (msg) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setSuccessMsg(msg);
    toastTimeoutRef.current = setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setUploadError('');

    if (!selectedFile && !form.imageUrl.trim()) {
      setError('Vui lòng chọn file ảnh logo từ máy hoặc nhập/chọn đường dẫn ảnh.');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', form.name.trim());
      formData.append('description', form.description || '');
      formData.append('displayOrder', String(Number(form.displayOrder) || 0));
      formData.append('active', String(Boolean(form.active)));
      if (selectedFile) {
        formData.append('image', selectedFile);
      } else if (form.imageUrl) {
        formData.append('imageUrl', form.imageUrl.trim());
      }

      if (editingId) {
        await updateBrand(editingId, formData);
        showSuccess('Đã cập nhật thương hiệu thành công!');
      } else {
        await createBrand(formData);
        showSuccess('Đã thêm thương hiệu mới thành công!');
      }
      setForm(emptyForm);
      setSelectedFile(null);
      setFilePreview('');
      setEditingId(null);
      loadBrands();
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể lưu thương hiệu.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (brand) => {
    setError('');
    setUploadError('');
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
    setError('');
    setUploadError('');
  };

  const handleToggleActive = async (brand) => {
    setError('');
    try {
      const res = await toggleBrandActive(brand.id);
      setBrands((prev) =>
        prev.map((item) => (item.id === brand.id ? res.data : item))
      );
      showSuccess(
        `Đã ${res.data.active ? 'bật hiển thị' : 'ẩn'} thương hiệu "${brand.name}".`
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể thay đổi trạng thái thương hiệu.');
    }
  };

  const handleDelete = async (brand) => {
    if (!window.confirm(`Bạn có chắc muốn xóa thương hiệu "${brand.name}"?`)) return;
    setError('');
    setUploadError('');
    try {
      await deleteBrand(brand.id);
      if (editingId === brand.id) {
        setEditingId(null);
        setForm(emptyForm);
        setSelectedFile(null);
        setFilePreview('');
      }
      showSuccess(`Đã xóa thương hiệu "${brand.name}".`);
      loadBrands();
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể xóa thương hiệu.');
    }
  };

  const handlePresetSelect = (preset) => {
    setUploadError('');
    setSelectedFile(null);
    setFilePreview('');
    setForm((prev) => ({
      ...prev,
      name: prev.name ? prev.name : preset.name,
      imageUrl: preset.imageUrl
    }));
  };

  const handleFileUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Kích thước ảnh tối đa 5MB.');
      return;
    }
    setUploadError('');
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
    <main className="container py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="section-title mb-1">Brand Management (Quản lý thương hiệu)</h1>
          <p className="text-secondary mb-0">
            Thêm, chỉnh sửa, thay đổi logo, sắp xếp thứ tự và bật/tắt thương hiệu hiển thị trên trang khách hàng.
          </p>
        </div>
      </div>

      <ErrorMessage message={error} />

      {/* Toast Notification góc trên phía bên phải */}
      {successMsg && (
        <div
          className="position-fixed top-0 end-0 p-3 p-md-4"
          style={{ zIndex: 9999 }}
        >
          <div
            className="toast show align-items-center bg-white border-0 shadow-lg rounded-4 overflow-hidden"
            role="alert"
            style={{
              minWidth: '300px',
              maxWidth: '380px',
              animation: 'toastSlideIn 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
              boxShadow: '0 12px 32px rgba(0, 0, 0, 0.12), 0 4px 12px rgba(0, 0, 0, 0.06)'
            }}
          >
            <div className="d-flex align-items-center p-3">
              <div
                className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0 me-3"
                style={{
                  width: '38px',
                  height: '38px',
                  backgroundColor: '#dcfce7',
                  color: '#16a34a'
                }}
              >
                <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div className="flex-grow-1">
                <div className="fw-bold text-dark" style={{ fontSize: '14px' }}>Thành công</div>
                <div className="text-secondary small">{successMsg}</div>
              </div>
              <button
                type="button"
                className="btn-close ms-2 me-1"
                onClick={() => setSuccessMsg('')}
                aria-label="Close"
              ></button>
            </div>
            {/* Thanh tiến trình tự tắt */}
            <div
              style={{
                height: '3px',
                backgroundColor: '#16a34a',
                animation: 'toastProgress 3s linear forwards'
              }}
            />
          </div>
        </div>
      )}

      <div className="row g-4 align-items-start">
        {/* Form Thêm / Sửa Thương Hiệu */}
        <div className="col-lg-5">
          <form ref={formRef} onSubmit={handleSubmit} className="card border-0 shadow-sm">
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0 fw-bold">
                  {editingId ? `Chỉnh sửa thương hiệu #${editingId}` : 'Thêm thương hiệu mới'}
                </h5>
                {editingId && (
                  <span className="badge bg-primary-subtle text-primary">Đang chỉnh sửa</span>
                )}
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">Tên thương hiệu *</label>
                <input
                  className="form-control"
                  placeholder="VD: Apple, Dell, Asus..."
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">
                  Logo thương hiệu (Chọn file ảnh hoặc nhập URL) *
                </label>
                <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                  <label className={`btn btn-sm btn-outline-secondary mb-0 ${saving ? 'disabled' : ''}`}>
                    📁 Chọn file ảnh từ máy
                    <input
                      type="file"
                      accept="image/*"
                      className="d-none"
                      onChange={handleFileUpload}
                      disabled={saving}
                    />
                  </label>
                  {(selectedFile || form.imageUrl) && (
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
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
                    <span className="badge bg-success-subtle text-success border border-success-subtle">
                      Đã chọn file: {selectedFile.name}
                    </span>
                  ) : (
                    <span className="text-secondary small">
                      (Ảnh sẽ gửi kèm form-data khi lưu)
                    </span>
                  )}
                </div>

                {uploadError && (
                  <div className="text-danger small mb-2">{uploadError}</div>
                )}

                <input
                  className="form-control form-control-sm"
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
              {(filePreview || form.imageUrl) && (
                <div className="mb-3">
                  <label className="form-label small text-secondary fw-semibold mb-1">
                    Xem trước Logo:
                  </label>
                  <div
                    className="d-flex align-items-center justify-content-center bg-white border rounded-3 p-3 shadow-sm"
                    style={{ height: '90px' }}
                  >
                    <img
                      src={filePreview || resolveImageUrl(form.imageUrl)}
                      alt={form.name || 'Brand preview'}
                      style={{ maxHeight: '68px', maxWidth: '180px', objectFit: 'contain' }}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="row g-3 mb-3">
                <div className="col-sm-6">
                  <label className="form-label fw-semibold">Thứ tự hiển thị</label>
                  <input
                    type="number"
                    className="form-control"
                    value={form.displayOrder}
                    onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
                  />
                </div>
                <div className="col-sm-6 d-flex align-items-end">
                  <div className="form-check form-switch mb-2">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="brandActiveSwitch"
                      checked={Boolean(form.active)}
                      onChange={(e) => setForm({ ...form, active: e.target.checked })}
                    />
                    <label className="form-check-label fw-semibold" htmlFor="brandActiveSwitch">
                      {form.active ? 'Đang hiển thị' : 'Đang ẩn'}
                    </label>
                  </div>
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">Mô tả</label>
                <textarea
                  className="form-control"
                  rows="2"
                  placeholder="Mô tả ngắn về thương hiệu (tùy chọn)"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="d-flex gap-2">
                <button className="btn btn-primary" type="submit" disabled={saving || uploading}>
                  {saving
                    ? 'Đang lưu...'
                    : editingId
                      ? 'Cập nhật thương hiệu'
                      : '+ Thêm thương hiệu'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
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
        <div className="col-lg-7">
          <div
            className="d-flex flex-column"
            style={{
              height: isDesktop && leftHeight > 0 ? `${leftHeight}px` : undefined,
              maxHeight: isDesktop && leftHeight > 0 ? `${leftHeight}px` : undefined,
            }}
          >
            <div className="card border-0 shadow-sm mb-3 flex-shrink-0">
              <div className="card-body p-3">
                <div className="row g-2 align-items-center">
                  <div className="col-sm-7">
                    <input
                      className="form-control"
                      placeholder="Tìm kiếm theo tên hoặc mô tả thương hiệu..."
                      value={keyword}
                      onChange={(e) => setKeyword(e.target.value)}
                    />
                  </div>
                  <div className="col-sm-5">
                    <select
                      className="form-select"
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
              <div className="card border-0 shadow-sm bg-white rounded-4 flex-grow-1 d-flex align-items-center justify-content-center p-5">
                <Loading />
              </div>
            ) : filteredBrands.length === 0 ? (
              <div className="card border-0 shadow-sm bg-white rounded-4 p-5 text-center text-muted flex-grow-1 d-flex align-items-center justify-content-center">
                Không tìm thấy thương hiệu nào.
              </div>
            ) : (
              <div className="card border-0 shadow-sm bg-white rounded-4 flex-grow-1 d-flex flex-column overflow-hidden">
                <div
                  className="table-responsive flex-grow-1 custom-brand-scrollbar"
                  style={{ overflowY: 'auto' }}
                >
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light sticky-table-header">
                      <tr>
                        <th className="text-center" style={{ width: '80px' }}>Thứ tự</th>
                        <th className="text-center" style={{ width: '120px' }}>Logo</th>
                        <th className="text-center">Thương hiệu</th>
                        <th className="text-center" style={{ width: '130px' }}>Trạng thái</th>
                        <th className="text-center" style={{ width: '140px' }}>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBrands.map((brand) => (
                        <tr key={brand.id} className={!brand.active ? 'opacity-75' : ''}>
                          <td className="text-center fw-semibold text-secondary">#{brand.displayOrder ?? 0}</td>
                          <td className="text-center">
                            <div
                              className="d-flex align-items-center justify-content-center bg-white border rounded-3 p-1 mx-auto"
                              style={{ width: '96px', height: '54px' }}
                            >
                              <img
                                src={resolveImageUrl(brand.imageUrl)}
                                alt={brand.name}
                                style={{
                                  maxWidth: '84px',
                                  maxHeight: '44px',
                                  objectFit: 'contain'
                                }}
                              />
                            </div>
                          </td>
                          <td className="text-center">
                            <div className="fw-semibold">{brand.name}</div>
                            {brand.description && (
                              <div className="small text-secondary text-truncate mx-auto" style={{ maxWidth: '240px' }}>
                                {brand.description}
                              </div>
                            )}
                          </td>
                          <td className="text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleActive(brand)}
                              className={`btn btn-sm rounded-pill px-3 ${
                                brand.active
                                  ? 'btn-success-subtle text-success border border-success-subtle'
                                  : 'btn-secondary-subtle text-secondary border border-secondary-subtle'
                              }`}
                              title="Nhấn để bật/tắt hiển thị trên trang chủ"
                            >
                              {brand.active ? '● Hiển thị' : '○ Đang ẩn'}
                            </button>
                          </td>
                          <td className="text-center">
                            <div className="d-flex justify-content-center gap-2">
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-primary"
                                onClick={() => handleEdit(brand)}
                              >
                                Sửa
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => handleDelete(brand)}
                              >
                                Xóa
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
    </main>
  );
}

export default AdminBrands;
