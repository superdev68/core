import { useEffect, useState, useMemo, useRef } from 'react';
import { Link } from '../lib/router';
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
  uploadImage,
  resolveImageUrl
} from '../services/api';
import Loading from '../components/Loading';
import CustomSelect from '../components/CustomSelect';
import ToastNotify, { useToast } from '../components/ToastNotify';
import Pagination from '../components/Pagination';
import ConfirmModal from '../components/ConfirmModal';

const emptyForm = { name: '', description: '', link: '', icon: '', parentId: '' };

const CATEGORY_ICON_OPTIONS = [
  { value: '', label: 'Tự động' },
  { value: 'laptop', label: 'Laptop' },
  { value: 'mobile', label: 'Điện thoại' },
  { value: 'monitor', label: 'Màn hình / PC' },
  { value: 'headphones', label: 'Tai nghe' },
  { value: 'tag', label: 'Phụ kiện' },
  { value: 'fashion', label: 'Thời trang' },
  { value: 'toys', label: 'Đồ chơi' },
  { value: 'cosmetic', label: 'Mỹ phẩm' },
  { value: 'home', label: 'Nhà cửa' },
  { value: 'sport', label: 'Thể thao' },
  { value: 'book', label: 'Sách / VPP' },
  { value: 'template', label: 'Template' },
  { value: 'offer', label: 'Khuyến mãi' },
  { value: 'category', label: 'Mặc định' },
];

const renderCategoryIconSvg = (iconKey: string, className = 'w-4 h-4') => {
  switch (iconKey) {
    case 'laptop':
      return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h12a2 2 0 012 2v9H4V6zm-2 11h20a1 1 0 01-1 1H3a1 1 0 01-1-1z" />
        </svg>
      );
    case 'mobile':
      return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 4a2 2 0 012-2h6a2 2 0 012 2v16a2 2 0 01-2 2H9a2 2 0 01-2-2V4zm5 14h.01" />
        </svg>
      );
    case 'monitor':
      return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V5zm5 16h8m-4-4v4" />
        </svg>
      );
    case 'headphones':
      return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 13v-1a8 8 0 0116 0v1m-16 0a2 2 0 012-2h1a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2v-4zm16 0a2 2 0 00-2-2h-1a2 2 0 00-2 2v4a2 2 0 002 2h1a2 2 0 002-2v-4z" />
        </svg>
      );
    case 'tag':
      return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M3 11l8.586-8.586a2 2 0 012.828 0L21 9l-9.586 9.586a2 2 0 01-2.828 0L3 13a2 2 0 010-2z" />
        </svg>
      );
    case 'fashion':
      return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 4l4 3-2 4-2-1v10H8V10l-2 1-2-4 4-3a4 4 0 008 0z" />
        </svg>
      );
    case 'toys':
      return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l1.5-4.5A2 2 0 018.4 7h7.2a2 2 0 011.9 1.5L19 13m-14 0h14v4a1 1 0 01-1 1h-1a2 2 0 11-4 0H11a2 2 0 11-4 0H6a1 1 0 01-1-1v-4z" />
        </svg>
      );
    case 'cosmetic':
      return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 016.364 0L12 7.636l1.318-1.318a4.5 4.5 0 116.364 6.364L12 20.364l-7.682-7.682a4.5 4.5 0 010-6.364z" />
        </svg>
      );
    case 'home':
      return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9.5z" />
        </svg>
      );
    case 'sport':
      return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <circle cx="12" cy="12" r="9" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v4m0 10v4M3 12h4m10 0h4m-11.5-2.5L12 8l2.5 1.5v3L12 14l-2.5-1.5v-3z" />
        </svg>
      );
    case 'book':
      return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.5c-2.2-1.5-5.2-1.8-8-1v12c2.8-.8 5.8-.5 8 1m0-12c2.2-1.5 5.2-1.8 8-1v12c-2.8-.8-5.8-.5-8 1m0-12v12" />
        </svg>
      );
    case 'template':
      return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v4H4V5zm0 8h7v7H5a1 1 0 01-1-1v-6zm11 0h5v6a1 1 0 01-1 1h-4v-7z" />
        </svg>
      );
    case 'offer':
      return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 15l6-6m-5.5.5h.01m4.99 5h.01M12 3l2.2 2.2h3.1v3.1L19.5 10.5 17.3 12.7v3.1h-3.1L12 18l-2.2-2.2H6.7v-3.1L4.5 10.5l2.2-2.2V5.2h3.1L12 3z" />
        </svg>
      );
    case 'category':
      return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 4h6v6H4V4zm10 0h6v6h-6V4zM4 14h6v6H4v-6zm10 0h6v6h-6v-6z" />
        </svg>
      );
    default:
      return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l1.9 4.6L19 9.5l-3.8 3.2 1.2 4.8L12 15l-4.4 2.5 1.2-4.8L5 9.5l5.1-1.9L12 3z" />
        </svg>
      );
  }
};

const ICONIFY_PATTERN = /^[a-z0-9-]+:[a-z0-9-]+$/i;

const isImageIconValue = (val: string) => {
  const v = (val || '').trim();
  return (
    /^https?:\/\//i.test(v) ||
    v.startsWith('/images/') ||
    v.startsWith('/uploads/') ||
    v.startsWith('/public/') ||
    v.startsWith('data:image/')
  );
};

const isPresetIconKey = (val: string) => {
  const v = (val || '').trim();
  return CATEGORY_ICON_OPTIONS.some((opt) => opt.value === v);
};

const getIconifySvgUrl = (iconifyName: string) => {
  const [prefix, name] = iconifyName.trim().split(':');
  return `https://api.iconify.design/${encodeURIComponent(prefix)}/${encodeURIComponent(name)}.svg`;
};

const renderAdminCategoryIcon = (iconValue: string, className = 'w-4 h-4') => {
  const v = (iconValue || '').trim();
  if (!v || isPresetIconKey(v)) {
    return renderCategoryIconSvg(v, className);
  }
  if (isImageIconValue(v)) {
    return (
      <img
        src={resolveImageUrl(v)}
        alt="icon"
        className={`${className} object-contain`}
      />
    );
  }
  if (ICONIFY_PATTERN.test(v)) {
    const svgUrl = getIconifySvgUrl(v);
    return (
      <span
        className={`${className} inline-block shrink-0`}
        style={{
          backgroundColor: 'currentColor',
          WebkitMaskImage: `url("${svgUrl}")`,
          maskImage: `url("${svgUrl}")`,
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
          WebkitMaskPosition: 'center',
          maskPosition: 'center'
        }}
      />
    );
  }
  return (
    <span className="inline-flex items-center justify-center leading-none text-base">
      {v}
    </span>
  );
};

function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const iconFileInputRef = useRef<HTMLInputElement>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [parentFilter, setParentFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { notify, showNotify, closeNotify } = useToast();

  const loadCategories = (keyword = searchTerm, parentId = parentFilter, silent = false) => {
    if (!silent) setLoading(true);
    const params: any = {};
    if (keyword) params.keyword = keyword;
    if (parentId) params.parentId = parentId;

    return getCategories(params)
      .then((response) => {
        const list = Array.isArray(response.data) ? response.data : [];
        setCategories(list);
        if (!keyword && !parentId) {
          setAllCategories(list);
        }
      })
      .catch(() => showNotify('Không thể tải danh sách danh mục.', 'error'))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  const loadAllCategories = () => {
    return getCategories({})
      .then((response) => setAllCategories(Array.isArray(response.data) ? response.data : []))
      .catch(() => {});
  };

  useEffect(() => {
    setCurrentPage(1);
    loadCategories(searchTerm, parentFilter);
  }, [parentFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    loadCategories(searchTerm, parentFilter);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedName = form.name.trim();
    if (!trimmedName) {
      showNotify('Vui lòng nhập tên danh mục.', 'error');
      return;
    }

    const isDuplicate = allCategories.some(
      (c) => c.name && c.name.trim().toLowerCase() === trimmedName.toLowerCase() && c.id !== editingId
    );
    if (isDuplicate) {
      showNotify(`Tên danh mục "${trimmedName}" đã tồn tại.`, 'error');
      return;
    }

    if (editingId && form.parentId === editingId) {
      showNotify('Danh mục không thể làm cha của chính nó.', 'error');
      return;
    }

    setSaving(true);
    try {
      const isRootCategory = !form.parentId || !form.parentId.trim();
      const payload = {
        name: trimmedName,
        description: form.description ? form.description.trim() : '',
        link: form.link ? form.link.trim() : null,
        icon: isRootCategory && form.icon ? form.icon.trim() : null,
        parentId: form.parentId ? form.parentId.trim() : null
      };

      if (editingId) {
        await updateCategory(editingId, payload);
        showNotify(`Đã cập nhật danh mục "${trimmedName}" thành công!`, 'success');
      } else {
        await createCategory(payload);
        showNotify(`Đã thêm danh mục mới "${trimmedName}" thành công!`, 'success');
      }
      setForm(emptyForm);
      setEditingId(null);
      await Promise.all([
        loadCategories(searchTerm, parentFilter, true),
        ...(searchTerm || parentFilter ? [loadAllCategories()] : [])
      ]);
    } catch (err) {
      let msg = err.response?.data?.message || 'Không thể lưu danh mục.';
      if (typeof msg === 'string') {
        const lower = msg.toLowerCase();
        if (lower.includes('already exists')) {
          msg = `Tên danh mục "${trimmedName}" đã tồn tại.`;
        } else if (lower.includes('name is required') || lower.includes('required')) {
          msg = 'Vui lòng nhập tên danh mục.';
        } else if (lower.includes('own parent')) {
          msg = 'Danh mục không thể làm cha của chính nó.';
        } else if (lower.includes('circular reference')) {
          msg = 'Không thể chọn danh mục con làm danh mục cha (phát hiện vòng lặp tham chiếu).';
        }
      }
      showNotify(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleIconFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingIcon(true);
    try {
      const res = await uploadImage(file, 'categories');
      if (res?.url) {
        setForm((prev) => ({ ...prev, icon: res.url }));
        showNotify('Đã tải icon lên thành công!', 'success');
      } else {
        showNotify('Không nhận được đường dẫn ảnh sau khi tải lên.', 'error');
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Không thể tải file icon lên.';
      showNotify(msg, 'error');
    } finally {
      setUploadingIcon(false);
      if (iconFileInputRef.current) {
        iconFileInputRef.current.value = '';
      }
    }
  };

  const editCategory = (category) => {
    setEditingId(category.id);
    setForm({
      name: category.name || '',
      description: category.description || '',
      link: category.link || '',
      icon: category.icon || '',
      parentId: category.parentId || ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const confirmDeleteCategory = async () => {
    if (!categoryToDelete) return;
    const { id, name: catName } = categoryToDelete;

    setIsDeleting(true);
    try {
      await deleteCategory(id);
      if (editingId === id) {
        setEditingId(null);
        setForm(emptyForm);
      }
      showNotify(`Đã xóa danh mục "${catName || 'này'}" thành công!`, 'success');
      setCategoryToDelete(null);
      await Promise.all([
        loadCategories(searchTerm, parentFilter, true),
        ...(searchTerm || parentFilter ? [loadAllCategories()] : [])
      ]);
    } catch (err) {
      let msg = err.response?.data?.message || 'Không thể xóa danh mục.';
      if (typeof msg === 'string') {
        const lower = msg.toLowerCase();
        if (lower.includes('still has products')) {
          msg = `Không thể xóa danh mục "${catName}" vì vẫn còn sản phẩm liên kết.`;
        } else if (lower.includes('has subcategories')) {
          msg = `Không thể xóa danh mục "${catName}" vì đang có danh mục con. Vui lòng chuyển hoặc xóa danh mục con trước.`;
        } else if (lower.includes('cannot be deleted') || lower.includes('foreign key')) {
          msg = `Không thể xóa danh mục "${catName}" vì đang được sử dụng ở dữ liệu khác.`;
        }
      }
      showNotify(msg, 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const availableParents = useMemo(() => {
    if (!editingId) return allCategories;
    const excludedIds = new Set([editingId]);
    let added = true;
    while (added) {
      added = false;
      for (const c of allCategories) {
        if (c.parentId && excludedIds.has(c.parentId) && !excludedIds.has(c.id)) {
          excludedIds.add(c.id);
          added = true;
        }
      }
    }
    return allCategories.filter((c) => !excludedIds.has(c.id));
  }, [allCategories, editingId]);

  const parentOptions = useMemo(() => {
    return [
      { value: '', label: '-- Không có (Danh mục gốc) --' },
      ...availableParents.map((cat) => ({
        value: cat.id,
        label: cat.name
      }))
    ];
  }, [availableParents]);

  const filterOptions = useMemo(() => {
    return [
      { value: '', label: 'Tất cả danh mục' },
      { value: 'root', label: 'Chỉ danh mục gốc' },
      ...allCategories
        .filter((c) => !c.parentId)
        .map((root) => ({
          value: root.id,
          label: `Con của ${root.name}`
        }))
    ];
  }, [allCategories]);

  const totalPages = Math.max(1, Math.ceil(categories.length / pageSize));
  const validCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (validCurrentPage - 1) * pageSize;
  const paginatedCategories = useMemo(() => {
    return categories.slice(startIndex, startIndex + pageSize);
  }, [categories, startIndex, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  return (
    <div className="space-y-6">
      {/* Page Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <nav className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
            <Link to="/admin" className="hover:text-primary">Tổng quan</Link>
            <span>/</span>
            <span className="text-primary font-semibold">Danh mục</span>
          </nav>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white">Quản lý danh mục</h2>
        </div>
        <Link to="/categories" className="na-btn-outline self-start sm:self-auto">
          Xem danh mục cửa hàng
        </Link>
      </div>

      <ToastNotify notify={notify} onClose={closeNotify} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Add / Edit Category */}
        <div className="lg:col-span-4">
          <form onSubmit={handleSubmit} className="na-card sticky top-24 overflow-hidden">
            <div className="border-b border-[#E6EBF1] dark:border-[#27303E] px-6 py-4 flex items-center justify-between">
              <h5 className="text-base font-bold text-[#111928] dark:text-white mb-0">
                {editingId ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}
              </h5>
              {editingId && (
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                  Đang chỉnh sửa
                </span>
              )}
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="na-label">
                  Tên danh mục <span className="text-[#F23030]">*</span>
                </label>
                <input
                  type="text"
                  className="na-input"
                  placeholder="VD: MacBook Pro, Phụ kiện..."
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="na-label">Danh mục cha</label>
                <CustomSelect
                  value={form.parentId}
                  onChange={(val) =>
                    setForm((prev) => ({
                      ...prev,
                      parentId: val,
                      icon: val ? '' : prev.icon
                    }))
                  }
                  options={parentOptions}
                  placeholder="-- Không có (Danh mục gốc) --"
                  maxHeight="250px"
                  searchable={true}
                />
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
                  Chọn danh mục cha nếu muốn tạo danh mục con.
                </div>
              </div>

              <div>
                <label className="na-label">Link động (tuỳ chọn)</label>
                <input
                  type="text"
                  className="na-input"
                  placeholder="VD: /templates, /pricing hoặc https://..."
                  value={form.link}
                  onChange={(e) => setForm({ ...form, link: e.target.value })}
                />
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
                  Để trống sẽ tự động dùng đường dẫn theo slug danh mục (/slug).
                </div>
              </div>

              {!form.parentId && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="na-label mb-0">Icon hiển thị trên Menu</label>
                    {form.icon && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, icon: '' })}
                        className="text-xs text-gray-400 hover:text-[#F23030] transition-colors"
                      >
                        Đặt lại tự động
                      </button>
                    )}
                  </div>

                  {/* Preview + Upload + Input nguồn ngoài (URL / Iconify / Emoji) */}
                  <div className="flex items-center gap-2 mb-3">
                    <div
                      className="w-10 h-10 rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#182534] flex items-center justify-center text-primary shrink-0"
                      title="Xem trước icon"
                    >
                      {renderAdminCategoryIcon(form.icon, 'w-5 h-5')}
                    </div>
                    <input
                      type="text"
                      className="na-input py-2 text-xs flex-1"
                      placeholder="Dán URL ảnh, mã Iconify (mdi:apple) hoặc Emoji (💻)..."
                      value={form.icon}
                      onChange={(e) => setForm({ ...form, icon: e.target.value })}
                    />
                    <input
                      ref={iconFileInputRef}
                      type="file"
                      accept=".svg,.png,.jpg,.jpeg,.webp,.gif,image/*"
                      className="hidden"
                      onChange={handleIconFileUpload}
                    />
                    <button
                      type="button"
                      disabled={uploadingIcon}
                      onClick={() => iconFileInputRef.current?.click()}
                      className="na-btn-outline py-2 px-3 text-xs whitespace-nowrap"
                      title="Tải file icon SVG/PNG/WebP lên"
                    >
                      {uploadingIcon ? 'Đang tải...' : 'Tải lên'}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {CATEGORY_ICON_OPTIONS.map((opt) => {
                      const active = (form.icon || '') === opt.value;
                      return (
                        <button
                          key={opt.value || 'auto'}
                          type="button"
                          onClick={() => setForm({ ...form, icon: opt.value })}
                          className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors text-left ${
                            active
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-[#E6EBF1] dark:border-[#27303E] text-gray-600 dark:text-gray-300 hover:border-primary/50'
                          }`}
                          title={opt.label}
                        >
                          <span className="shrink-0">
                            {renderCategoryIconSvg(opt.value, 'w-4 h-4')}
                          </span>
                          <span className="truncate">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
                    Chỉ áp dụng cho danh mục gốc. Chọn nhanh bên trên, tải file SVG/PNG, dán link ảnh, Emoji hoặc tìm hơn 200.000 icon tại{' '}
                    <a
                      href="https://icon-sets.iconify.design/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline hover:opacity-80"
                    >
                      Iconify
                    </a>{' '}
                    rồi dán mã (VD: <code className="font-mono">mdi:apple</code>).
                  </div>
                </div>
              )}

              <div>
                <label className="na-label">Mô tả</label>
                <textarea
                  className="na-input"
                  rows={3}
                  placeholder="Mô tả ngắn về danh mục này..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                ></textarea>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="submit"
                  className="na-btn-primary flex-1"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <span
                        className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
                        role="status"
                        aria-hidden="true"
                      ></span>
                      Đang lưu...
                    </>
                  ) : editingId ? (
                    'Cập nhật danh mục'
                  ) : (
                    'Tạo danh mục'
                  )}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="na-btn-outline"
                    disabled={saving}
                    onClick={() => {
                      setEditingId(null);
                      setForm(emptyForm);
                    }}
                  >
                    Hủy
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>

        {/* Categories Table */}
        <div className="lg:col-span-8">
          <div className="na-card overflow-hidden">
            <div className="p-5 border-b border-[#E6EBF1] dark:border-[#27303E]">
              <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                <div className="sm:col-span-6">
                  <input
                    type="text"
                    className="na-input py-2"
                    placeholder="Tìm theo tên hoặc mô tả..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-4">
                  <CustomSelect
                    size="sm"
                    value={parentFilter}
                    onChange={(val) => setParentFilter(val)}
                    options={filterOptions}
                    placeholder="Tất cả danh mục"
                    maxHeight="220px"
                    searchable={true}
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="na-btn-primary w-full py-2"
                  >
                    Lọc
                  </button>
                </div>
              </form>
            </div>

            {loading ? (
              <Loading />
            ) : categories.length === 0 ? (
              <div className="p-12 text-center text-gray-400">
                Không tìm thấy danh mục nào.
              </div>
            ) : (
              <>
                <div className="overflow-x-auto custom-brand-scrollbar">
                  <table className="w-full min-w-[700px] text-sm text-left align-middle border-collapse">
                    <thead>
                      <tr>
                        <th style={{ width: '50px' }} className="na-table-th text-center">#</th>
                        <th className="na-table-th min-w-[160px]">Tên danh mục</th>
                        <th className="na-table-th">Phân cấp</th>
                        <th className="na-table-th">Link động</th>
                        <th className="na-table-th">Sản phẩm</th>
                        <th className="na-table-th">Mô tả</th>
                        <th
                          style={{ width: '140px' }}
                          className="na-table-th text-right pr-6 sticky right-0 z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.04)]"
                        >
                          Thao tác
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E]">
                      {paginatedCategories.map((category, idx) => (
                        <tr
                          key={category.id}
                          className="hover:bg-[#F7F9FC] dark:hover:bg-[#182534] transition-colors group"
                        >
                          <td className="px-3 py-3.5 text-center text-gray-400 text-xs font-semibold whitespace-nowrap">
                            {startIndex + idx + 1}
                          </td>
                          <td className="px-4 py-3.5 min-w-[160px] max-w-[220px]">
                            <div className="flex items-center gap-2">
                              {!category.parentId && (
                                <span
                                  className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-primary/10 text-primary shrink-0"
                                  title={category.icon ? `Icon: ${category.icon}` : 'Icon: Tự động'}
                                >
                                  {renderAdminCategoryIcon(category.icon || '', 'w-4 h-4')}
                                </span>
                              )}
                              <div className="min-w-0">
                                <div
                                  className="font-semibold text-[#111928] dark:text-white truncate"
                                  title={category.name}
                                >
                                  {category.name}
                                </div>
                                <span className="text-[11px] text-gray-400 font-mono">
                                  ID: {category.id ? category.id.substring(0, 8) : ''}...
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            {category.parentName ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[6px] text-xs font-semibold bg-primary/10 text-primary">
                                ↳ {category.parentName}
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] text-xs font-semibold bg-[#F7F9FC] dark:bg-[#1F2A37] text-gray-600 dark:text-gray-300 border border-[#E6EBF1] dark:border-[#27303E]">
                                Danh mục gốc
                              </span>
                            )}
                          </td>
                          <td
                            style={{ maxWidth: '180px' }}
                            className="px-4 py-3.5 truncate"
                            title={category.link || 'Tự động theo slug'}
                          >
                            {category.link ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-300 truncate max-w-full">
                                {category.link}
                              </span>
                            ) : (
                              <span className="text-xs text-gray-400 italic">Mặc định (slug)</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#22AD5C]/10 text-[#22AD5C]">
                              {category.productCount || 0} sản phẩm
                            </span>
                          </td>
                          <td
                            style={{ maxWidth: '180px' }}
                            className="px-4 py-3.5 truncate text-gray-500 dark:text-gray-400"
                            title={category.description}
                          >
                            {category.description || '—'}
                          </td>
                          <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap sticky right-0 bg-white dark:bg-[#122031] group-hover:bg-[#F7F9FC] dark:group-hover:bg-[#182534] transition-colors z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.04)]">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                className="p-2 rounded-[7px] text-primary hover:bg-primary/10 transition-colors"
                                onClick={() => editCategory(category)}
                                title="Chỉnh sửa danh mục"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                              <button
                                type="button"
                                className="p-2 rounded-[7px] text-[#F23030] hover:bg-[#F23030]/10 transition-colors"
                                onClick={() => setCategoryToDelete(category)}
                                title="Xóa danh mục"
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
                {categories.length > 0 && (
                  <div className="border-t border-[#E6EBF1] dark:border-[#27303E] p-4 md:px-6 bg-white dark:bg-[#122031]">
                    <Pagination
                      currentPage={validCurrentPage}
                      totalItems={categories.length}
                      pageSize={pageSize}
                      onPageChange={(p) => setCurrentPage(p)}
                      onPageSizeChange={(newSize) => {
                        setPageSize(newSize);
                        setCurrentPage(1);
                      }}
                      pageSizeOptions={[5, 10, 20, 50, 100]}
                      itemLabel="danh mục"
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(categoryToDelete)}
        title="Xác nhận xóa danh mục"
        itemName={categoryToDelete?.name}
        confirmText="Xác nhận xóa"
        loading={isDeleting}
        onClose={() => setCategoryToDelete(null)}
        onConfirm={confirmDeleteCategory}
      />
    </div>
  );
}

export default AdminCategories;
