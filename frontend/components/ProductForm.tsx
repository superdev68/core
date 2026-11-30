import { useEffect, useRef, useState } from 'react';
import { resolveImageUrl, uploadImage, uploadImageFromUrl } from '../services/api';
import ToastNotify, { useToast } from './ToastNotify';
import ConfirmModal from './ConfirmModal';

const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];

const emptyForm = {
  name: '',
  description: '',
  price: '',
  discount: '',
  stock: '',
  imageUrl: '',
  slug: '',
  starRating: '5',
  isOffer: false,
  categoryId: '',
  brandId: '',
  images: [] // [{ url, sortOrder }]
};

export const COMMON_SPEC_SUGGESTIONS = [
  { key: 'cpu', label: 'Bộ vi xử lý (CPU)', type: 'text', placeholder: 'VD: Apple M3 Pro, Intel Core i7' },
  { key: 'ram', label: 'RAM', type: 'text', placeholder: 'VD: 16 GB, 32 GB LPDDR5' },
  { key: 'ssd', label: 'Ổ cứng SSD', type: 'text', placeholder: 'VD: 512 GB, 1 TB NVMe' },
  { key: 'storage', label: 'Bộ nhớ trong (Storage)', type: 'text', placeholder: 'VD: 128 GB, 256 GB' },
  { key: 'screen', label: 'Màn hình', type: 'text', placeholder: 'VD: 14.2 inch Liquid Retina XDR' },
  { key: 'resolution', label: 'Độ phân giải', type: 'text', placeholder: 'VD: 3024 x 1964, 2560 x 1600' },
  { key: 'refresh_rate', label: 'Tần số quét', type: 'text', placeholder: 'VD: 120Hz ProMotion, 165Hz' },
  { key: 'display_type', label: 'Loại màn hình / Tấm nền', type: 'text', placeholder: 'VD: Mini-LED, IPS, OLED' },
  { key: 'graphic', label: 'Card đồ họa (GPU)', type: 'text', placeholder: 'VD: 14-core GPU, 18-core GPU' },
  { key: 'battery', label: 'Pin', type: 'text', placeholder: 'VD: 70Wh, Lên đến 18 giờ' },
  { key: 'operating_system', label: 'Hệ điều hành', type: 'text', placeholder: 'VD: macOS Sonoma, Windows 11' },
  { key: 'color', label: 'Màu sắc', type: 'text', placeholder: 'VD: Space Black, Silver, Midnight' },
  { key: 'ports', label: 'Các cổng kết nối', type: 'text', placeholder: 'VD: 3x Thunderbolt 4, HDMI, SDXC, MagSafe 3' },
  { key: 'connectionType', label: 'Loại kết nối', type: 'text', placeholder: 'VD: Có dây (Wired), Bluetooth, Wireless 2.4GHz' },
  { key: 'type', label: 'Loại sản phẩm', type: 'text', placeholder: 'VD: Laptop, Bàn phím cơ, Chuột không dây' },
  { key: 'layout', label: 'Bố cục bàn phím', type: 'text', placeholder: 'VD: English (US)' },
  { key: 'warranty', label: 'Bảo hành', type: 'text', placeholder: 'VD: 12 tháng chính hãng' },
  { key: 'width', label: 'Chiều rộng', type: 'text', placeholder: 'VD: 31.26 cm' },
  { key: 'height', label: 'Chiều cao', type: 'text', placeholder: 'VD: 1.55 cm' },
  { key: 'depth', label: 'Độ sâu', type: 'text', placeholder: 'VD: 22.12 cm' },
  { key: 'mechanical_keys', label: 'Phím cơ', type: 'boolean', placeholder: '' },
  { key: 'backlit_keys', label: 'Bàn phím có đèn nền', type: 'boolean', placeholder: '' },
  { key: 'designed_for_gaming', label: 'Thiết kế cho Gaming', type: 'boolean', placeholder: '' },
  { key: 'wireless', label: 'Kết nối không dây', type: 'boolean', placeholder: '' },
  { key: 'noise_cancelling', label: 'Chống ồn', type: 'boolean', placeholder: '' },
  { key: 'waterproof', label: 'Kháng nước', type: 'boolean', placeholder: '' },
];

const SPEC_TEMPLATES = {
  macbook: {
    label: 'Mẫu MacBook / Laptop',
    items: [
      { key: 'cpu', value: 'Apple M3 Pro', type: 'text' },
      { key: 'ram', value: '18 GB', type: 'text' },
      { key: 'ssd', value: '512 GB', type: 'text' },
      { key: 'screen', value: '14.2 inch Liquid Retina XDR', type: 'text' },
      { key: 'resolution', value: '3024 x 1964', type: 'text' },
      { key: 'refresh_rate', value: '120Hz ProMotion', type: 'text' },
      { key: 'graphic', value: '14-core GPU', type: 'text' },
      { key: 'battery', value: '70Wh, Lên đến 18 giờ', type: 'text' },
      { key: 'operating_system', value: 'macOS Sonoma', type: 'text' },
      { key: 'color', value: 'Space Black', type: 'text' },
      { key: 'ports', value: '3x Thunderbolt 4, HDMI, SDXC, MagSafe 3', type: 'text' },
      { key: 'warranty', value: '12 tháng chính hãng', type: 'text' }
    ]
  },
  keyboard: {
    label: 'Mẫu Bàn phím / Phụ kiện',
    items: [
      { key: 'type', value: 'Bàn phím cơ', type: 'text' },
      { key: 'connectionType', value: 'Có dây / Bluetooth', type: 'text' },
      { key: 'ports', value: 'USB Type-C', type: 'text' },
      { key: 'layout', value: 'English (US)', type: 'text' },
      { key: 'mechanical_keys', value: 'true', type: 'boolean' },
      { key: 'backlit_keys', value: 'true', type: 'boolean' },
      { key: 'designed_for_gaming', value: 'true', type: 'boolean' },
      { key: 'warranty', value: '24 tháng', type: 'text' }
    ]
  },
  audio: {
    label: 'Mẫu Tai nghe / Loa',
    items: [
      { key: 'type', value: 'Tai nghe chụp tai / In-ear', type: 'text' },
      { key: 'connectionType', value: 'Bluetooth 5.3', type: 'text' },
      { key: 'wireless', value: 'true', type: 'boolean' },
      { key: 'noise_cancelling', value: 'true', type: 'boolean' },
      { key: 'battery', value: 'Lên đến 30 giờ', type: 'text' },
      { key: 'warranty', value: '12 tháng', type: 'text' }
    ]
  }
};

const inputCls =
  'na-input';
const inputSmCls =
  'w-full px-3 py-2 text-sm border-[1.5px] border-[#E6EBF1] dark:border-[#27303E] rounded-[7px] bg-white dark:bg-[#122031] text-[#111928] dark:text-white focus:outline-none focus:border-primary transition-colors';
const labelCls = 'na-label';

function ProductForm({ categories = [], brands = [], initialProduct, onSubmit, submitLabel }: any) {
  const [form, setForm] = useState(emptyForm);
  const [specs, setSpecs] = useState([]);
  const [jsonMode, setJsonMode] = useState(false);
  const [jsonText, setJsonText] = useState('');
  const [jsonError, setJsonError] = useState('');
  const [showTemplateMenu, setShowTemplateMenu] = useState(false);
  const templateMenuRef = useRef<HTMLDivElement>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadGallery, setUploadGallery] = useState(false);
  const [downloadingUrl, setDownloadingUrl] = useState(false);
  const [galleryUrlInput, setGalleryUrlInput] = useState('');
  const [discountAmountInput, setDiscountAmountInput] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [confirmConfig, setConfirmConfig] = useState(null);
  const { notify, showNotify, closeNotify } = useToast();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (templateMenuRef.current && !templateMenuRef.current.contains(e.target as Node)) {
        setShowTemplateMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (initialProduct) {
      const pPrice = Number(initialProduct.price) || 0;
      let initDisc = initialProduct.discount ?? '';
      let initAmount = '';

      if (initDisc !== '' && initDisc !== null) {
        const numDisc = Number(initDisc);
        if (numDisc > 100 && pPrice > 0) {
          // Dữ liệu cũ nhập số tiền (như 10000, 12000) -> tự quy đổi sang % tương ứng
          initAmount = String(numDisc);
          initDisc = String(Math.min(100, Math.round((numDisc / pPrice) * 100)));
        } else if (numDisc <= 100 && pPrice > 0) {
          initAmount = String(Math.round((pPrice * numDisc) / 100));
        }
      }

      setDiscountAmountInput(initAmount);

      setForm({
        name: initialProduct.name || '',
        description: initialProduct.description || '',
        price: initialProduct.price ?? '',
        discount: initDisc,
        stock: initialProduct.stock ?? '',
        imageUrl: initialProduct.imageUrl || '',
        slug: initialProduct.slug || '',
        starRating: initialProduct.starRating ?? '5',
        isOffer: Boolean(initialProduct.isOffer),
        categoryId: initialProduct.category?.id || '',
        brandId: initialProduct.brand?.id || '',
        images: initialProduct.images ? initialProduct.images.map((img, idx) => ({
          url: img.url,
          sortOrder: img.sortOrder ?? idx
        })) : []
      });

      // Load existing details / specifications
      if (initialProduct.details && typeof initialProduct.details === 'object' && Object.keys(initialProduct.details).length > 0) {
        const loadedSpecs = Object.entries(initialProduct.details).map(([k, v]) => ({
          key: k,
          value: typeof v === 'boolean' ? (v ? 'true' : 'false') : String(v ?? ''),
          type: typeof v === 'boolean' ? 'boolean' : 'text'
        }));
        setSpecs(loadedSpecs);
        setJsonText(JSON.stringify(initialProduct.details, null, 2));
      } else {
        setSpecs([]);
        setJsonText('{}');
      }
    }
  }, [initialProduct]);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => {
      const updated = {
        ...current,
        [name]: type === 'checkbox' ? checked : value
      };

      // Nếu thay đổi giá bán (price), cập nhật lại số tiền giảm tương ứng
      if (name === 'price') {
        const p = Number(value) || 0;
        const d = Number(updated.discount) || 0;
        if (p > 0 && d > 0 && d <= 100) {
          setDiscountAmountInput(String(Math.round((p * d) / 100)));
        } else if (!value || d <= 0) {
          setDiscountAmountInput('');
        }
      }

      return updated;
    });
  };

  const handleDiscountPercentChange = (e) => {
    const val = e.target.value;
    setForm((prev) => ({ ...prev, discount: val }));

    const p = Number(form.price) || 0;
    const d = Number(val);
    if (val !== '' && !isNaN(d) && p > 0) {
      if (d <= 100) {
        setDiscountAmountInput(String(Math.round((p * d) / 100)));
      } else {
        // Người dùng nhập số tiền vào ô percent
        setDiscountAmountInput(String(d));
      }
    } else {
      setDiscountAmountInput('');
    }
  };

  const handleDiscountAmountChange = (e) => {
    const val = e.target.value;
    setDiscountAmountInput(val);

    const p = Number(form.price) || 0;
    const amount = Number(val);
    if (val !== '' && !isNaN(amount) && p > 0) {
      const pct = Math.min(100, Math.round((amount / p) * 100));
      setForm((prev) => ({ ...prev, discount: String(pct) }));
    } else if (val === '') {
      setForm((prev) => ({ ...prev, discount: '' }));
    }
  };

  const handleFetchImageUrl = async () => {
    const rawUrl = form.imageUrl?.trim();
    if (!rawUrl) {
      showNotify('Vui lòng nhập đường dẫn ảnh (URL) trước khi tải.', 'error');
      return;
    }
    if (!rawUrl.startsWith('http://') && !rawUrl.startsWith('https://')) {
      showNotify('Đường dẫn ảnh phải bắt đầu bằng http:// hoặc https://', 'error');
      return;
    }
    try {
      setDownloadingUrl(true);
      const res = await uploadImageFromUrl(rawUrl, 'products');
      if (res?.url) {
        setForm((prev) => ({ ...prev, imageUrl: res.url }));
        showNotify('Đã tải và lưu ảnh về máy chủ thành công!', 'success');
      }
    } catch (err) {
      showNotify('Không thể tải ảnh tự động từ link. URL vẫn sẽ được lưu trực tiếp.', 'warning');
    } finally {
      setDownloadingUrl(false);
    }
  };

  const handleAddGalleryFromUrl = async () => {
    const rawUrl = galleryUrlInput?.trim();
    if (!rawUrl) {
      showNotify('Vui lòng nhập đường dẫn ảnh chi tiết.', 'error');
      return;
    }
    try {
      setUploadGallery(true);
      let targetUrl = rawUrl;
      if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
        try {
          const res = await uploadImageFromUrl(rawUrl, 'products');
          if (res?.url) targetUrl = res.url;
        } catch {
          // fallback giữ nguyên URL
        }
      }
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, { url: targetUrl, sortOrder: prev.images.length }]
      }));
      setGalleryUrlInput('');
      showNotify('Đã thêm ảnh chi tiết thành công!', 'success');
    } catch (err) {
      showNotify('Không thể thêm ảnh chi tiết.', 'error');
    } finally {
      setUploadGallery(false);
    }
  };

  const handleFileChange = async (event) => {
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

    try {
      setUploading(true);
      setUploadError('');
      const data = await uploadImage(file, 'products');
      if (data?.url) {
        setForm((current) => ({ ...current, imageUrl: data.url }));
        showNotify('Đã tải ảnh đại diện lên thành công!', 'success');
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Tải ảnh lên thất bại. Vui lòng thử lại.';
      setUploadError(msg);
      showNotify(msg, 'error');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const handleGalleryFilesChange = async (event) => {
    const files: any[] = Array.from(event.target.files || []);
    if (!files.length) return;

    if (files.length > 10) {
      showNotify('Vui lòng chọn tối đa 10 ảnh cùng lúc.', 'error');
      event.target.value = '';
      return;
    }

    for (const file of files) {
      const ext = file.name.includes('.')
        ? file.name.substring(file.name.lastIndexOf('.')).toLowerCase()
        : '';
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        showNotify(`File "${file.name}" không hợp lệ. Chỉ chấp nhận JPG, JPEG, PNG, GIF, WEBP, SVG.`, 'error');
        event.target.value = '';
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        showNotify(`Ảnh "${file.name}" vượt quá kích thước tối đa 5MB.`, 'error');
        event.target.value = '';
        return;
      }
    }

    try {
      setUploadGallery(true);
      setUploadError('');
      const uploadedUrls = [];
      for (const file of files) {
        const res = await uploadImage(file, 'products');
        if (res?.url) uploadedUrls.push(res.url);
      }

      setForm((current) => {
        const nextOrderStart = current.images.length;
        const newImgs = uploadedUrls.map((url, i) => ({
          url,
          sortOrder: nextOrderStart + i
        }));
        return {
          ...current,
          images: [...current.images, ...newImgs]
        };
      });
      showNotify(`Đã tải lên ${uploadedUrls.length} ảnh chi tiết thành công!`, 'success');
    } catch (err) {
      const msg = err.response?.data?.message || 'Tải ảnh chi tiết thất bại. Vui lòng thử lại.';
      setUploadError(msg);
      showNotify(msg, 'error');
    } finally {
      setUploadGallery(false);
      event.target.value = '';
    }
  };

  const handleRemoveGalleryImage = (indexToRemove) => {
    setForm((current) => ({
      ...current,
      images: current.images.filter((_, idx) => idx !== indexToRemove)
    }));
  };

  const handleRemoveImage = () => {
    setForm((current) => ({ ...current, imageUrl: '' }));
  };

  // Specification handlers
  const handleAddSpec = (preset = null) => {
    if (preset) {
      setSpecs((current) => [
        ...current,
        {
          key: preset.key,
          value: preset.type === 'boolean' ? 'true' : '',
          type: preset.type || 'text'
        }
      ]);
    } else {
      setSpecs((current) => [
        ...current,
        { key: '', value: '', type: 'text' }
      ]);
    }
  };

  const handleRemoveSpec = (index) => {
    setSpecs((current) => current.filter((_, idx) => idx !== index));
  };

  const handleSpecChange = (index, field, value) => {
    setSpecs((current) => {
      const next = [...current];
      next[index] = { ...next[index], [field]: value };

      // Khi thay đổi key từ dropdown gợi ý, tự động cập nhật type và value tương ứng
      if (field === 'key') {
        const matched = COMMON_SPEC_SUGGESTIONS.find((s) => s.key === value);
        if (matched) {
          next[index].type = matched.type;
          if (matched.type === 'boolean' && next[index].value !== 'true' && next[index].value !== 'false') {
            next[index].value = 'true';
          }
        }
      }

      if (field === 'type' && value === 'boolean') {
        if (next[index].value !== 'true' && next[index].value !== 'false') {
          next[index].value = 'true';
        }
      }
      return next;
    });
  };

  const handleApplyTemplate = (templateKey) => {
    setShowTemplateMenu(false);
    const template = SPEC_TEMPLATES[templateKey];
    if (!template) return;
    if (specs.length > 0) {
      setConfirmConfig({
        title: 'Áp dụng mẫu thông số',
        message: `Áp dụng "${template.label}" sẽ thay thế các thông số hiện có. Bạn có muốn tiếp tục?`,
        confirmText: 'Áp dụng',
        confirmVariant: 'primary',
        onConfirm: () => {
          setSpecs(template.items.map((item) => ({ ...item })));
          setConfirmConfig(null);
        }
      });
      return;
    }
    setSpecs(template.items.map((item) => ({ ...item })));
  };

  const handleClearAllSpecs = () => {
    if (specs.length === 0) return;
    setConfirmConfig({
      title: 'Xác nhận xóa thông số',
      message: 'Bạn có chắc chắn muốn xóa toàn bộ thông số kỹ thuật không?',
      confirmText: 'Xóa toàn bộ',
      confirmVariant: 'danger',
      onConfirm: () => {
        setSpecs([]);
        setConfirmConfig(null);
      }
    });
  };

  // Đồng bộ giữa giao diện trực quan và chế độ JSON
  const handleToggleJsonMode = () => {
    if (!jsonMode) {
      const obj = {};
      specs.forEach((s) => {
        const k = s.key?.trim();
        if (!k) return;
        if (s.type === 'boolean') {
          obj[k] = s.value === 'true' || s.value === true;
        } else {
          obj[k] = s.value;
        }
      });
      setJsonText(JSON.stringify(obj, null, 2));
      setJsonError('');
      setJsonMode(true);
    } else {
      try {
        const parsed = JSON.parse(jsonText || '{}');
        if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
          const nextSpecs = Object.entries(parsed).map(([k, v]) => ({
            key: k,
            value: typeof v === 'boolean' ? (v ? 'true' : 'false') : String(v ?? ''),
            type: typeof v === 'boolean' ? 'boolean' : 'text'
          }));
          setSpecs(nextSpecs);
          setJsonError('');
          setJsonMode(false);
        } else {
          setJsonError('Dữ liệu JSON phải là một Object dạng { "key": "value" }.');
          showNotify('Dữ liệu JSON phải là một Object dạng { "key": "value" }.', 'error');
        }
      } catch (err) {
        setJsonError('Định dạng JSON không hợp lệ: ' + err.message);
        showNotify('Định dạng JSON không hợp lệ: ' + err.message, 'error');
      }
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const trimmedName = form.name.trim();
    if (!trimmedName) {
      showNotify('Vui lòng nhập tên sản phẩm.', 'error');
      return;
    }

    if (form.price === '' || form.price === null || isNaN(Number(form.price)) || Number(form.price) < 0) {
      showNotify('Giá sản phẩm phải là số lớn hơn hoặc bằng 0.', 'error');
      return;
    }

    let finalDiscount = null;
    if (form.discount !== '' && form.discount !== null) {
      const disc = Number(form.discount);
      if (isNaN(disc) || disc < 0) {
        showNotify('Giảm giá không được âm.', 'error');
        return;
      }
      if (disc > 100) {
        const priceNum = Number(form.price);
        if (priceNum > 0) {
          if (disc > priceNum) {
            showNotify('Số tiền giảm giá không thể lớn hơn giá gốc của sản phẩm.', 'error');
            return;
          }
          finalDiscount = Math.min(100, Math.round((disc / priceNum) * 100));
        } else {
          finalDiscount = 0;
        }
      } else {
        finalDiscount = disc;
      }
    }

    if (form.stock === '' || form.stock === null || isNaN(Number(form.stock)) || Number(form.stock) < 0) {
      showNotify('Số lượng tồn kho phải là số nguyên không âm.', 'error');
      return;
    }

    if (!form.categoryId) {
      showNotify('Vui lòng chọn danh mục cho sản phẩm.', 'error');
      return;
    }

    let detailsObj = {};
    if (jsonMode) {
      try {
        detailsObj = JSON.parse(jsonText || '{}');
      } catch (err) {
        showNotify('Dữ liệu JSON thông số kỹ thuật bị lỗi: ' + err.message, 'error');
        return;
      }
    } else {
      specs.forEach((item) => {
        const k = item.key?.trim();
        if (!k) return;
        if (item.type === 'boolean') {
          detailsObj[k] = item.value === 'true' || item.value === true;
        } else {
          detailsObj[k] = item.value;
        }
      });
    }

    onSubmit({
      ...form,
      name: trimmedName,
      price: Number(form.price),
      discount: finalDiscount,
      stock: Number(form.stock),
      categoryId: form.categoryId,
      brandId: form.brandId ? Number(form.brandId) : null,
      starRating: form.starRating ? Number(form.starRating) : null,
      isOffer: Boolean(form.isOffer),
      slug: form.slug?.trim() || null,
      images: form.images,
      details: detailsObj
    });
  };

  return (
    <>
      <ToastNotify notify={notify} onClose={closeNotify} />

      <form onSubmit={handleSubmit} className="na-card p-6 md:p-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-6">
            <label className={labelCls}>Product Name *</label>
            <input className={inputCls} name="name" value={form.name} onChange={handleChange} required />
          </div>

          <div className="md:col-span-6">
            <label className={labelCls}>Slug (SEO Friendly URL)</label>
            <input className={inputCls} name="slug" value={form.slug} onChange={handleChange} placeholder="Tự sinh từ tên nếu để trống" />
          </div>

          <div className="md:col-span-4">
            <label className={labelCls}>Price (₫) *</label>
            <input className={inputCls} type="number" min="0" step="1000" name="price" value={form.price} onChange={handleChange} required placeholder="VD: 1000000" />
          </div>

          <div className="md:col-span-4">
            <label className={labelCls}>Discount (%) - Giảm giá</label>
            <input
              className={inputCls}
              type="number"
              min="0"
              max="100"
              step="1"
              name="discount"
              value={form.discount}
              onChange={handleDiscountPercentChange}
              placeholder="VD: 10 (tương đương 10%)"
            />
          </div>

          <div className="md:col-span-4">
            <label className={labelCls}>Hoặc nhập số tiền giảm (₫)</label>
            <input
              className={inputCls}
              type="number"
              min="0"
              step="1000"
              value={discountAmountInput}
              onChange={handleDiscountAmountChange}
              placeholder="VD: 10000"
            />
          </div>

          {Number(form.price) > 0 && form.discount !== '' && Number(form.discount) > 0 && (
            <div className="md:col-span-12">
              <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800">
                <span className="text-sm">🏷️</span>
                <span>
                  Giá gốc: <strong>₫{Number(form.price).toLocaleString('vi-VN')}</strong>
                  {' | '}
                  Giảm: <strong>-{Number(form.discount)}% (-₫{(Math.round((Number(form.price) * Number(form.discount)) / 100)).toLocaleString('vi-VN')})</strong>
                  {' → '}
                  Giá bán sau giảm: <strong className="text-primary text-sm">₫{(Number(form.price) - Math.round((Number(form.price) * Number(form.discount)) / 100)).toLocaleString('vi-VN')}</strong>
                </span>
              </div>
            </div>
          )}

          <div className="md:col-span-4">
            <label className={labelCls}>Stock *</label>
            <input className={inputCls} type="number" min="0" name="stock" value={form.stock} onChange={handleChange} required />
          </div>

          <div className="md:col-span-4">
            <label className={labelCls}>Star Rating</label>
            <select className={inputCls} name="starRating" value={form.starRating} onChange={handleChange}>
              <option value="5">5 ⭐⭐⭐⭐⭐</option>
              <option value="4">4 ⭐⭐⭐⭐</option>
              <option value="3">3 ⭐⭐⭐</option>
              <option value="2">2 ⭐⭐</option>
              <option value="1">1 ⭐</option>
            </select>
          </div>

          <div className="md:col-span-4">
            <label className={labelCls}>Category *</label>
            <select className={inputCls} name="categoryId" value={form.categoryId} onChange={handleChange} required>
              <option value="">-- Select category --</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-6">
            <label className={labelCls}>Brand</label>
            <select className={inputCls} name="brandId" value={form.brandId} onChange={handleChange}>
              <option value="">-- Select brand (Optional) --</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>{brand.name}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-6 flex items-center pt-6">
            <label className="inline-flex items-center gap-2.5 cursor-pointer">
              <input
                className="w-4 h-4 text-primary border-gray-300 dark:border-[#27303E] dark:bg-[#122031] rounded focus:ring-primary"
                type="checkbox"
                id="isOfferCheck"
                name="isOffer"
                checked={form.isOffer}
                onChange={handleChange}
              />
              <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">Special Offer / Hot Deal</span>
            </label>
          </div>

          {/* PHẦN UPLOAD VÀ XEM TRƯỚC ẢNH ĐẠI DIỆN CHÍNH */}
          <div className="md:col-span-6">
            <label className={labelCls}>Primary Product Image</label>
            <div className="mb-2">
              <input
                type="file"
                className="block w-full text-sm text-gray-600 dark:text-gray-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-gray-100 dark:file:bg-[#1F2A37] file:text-gray-700 dark:file:text-gray-200 hover:file:bg-gray-200 dark:hover:file:bg-[#27303E] border border-gray-300 dark:border-[#27303E] rounded-xl p-1 bg-white dark:bg-[#122031]"
                accept="image/*"
                onChange={handleFileChange}
                disabled={uploading || downloadingUrl}
              />
            </div>
            {uploading && (
              <div className="text-primary text-sm mb-2 flex items-center gap-1.5">
                <span className="inline-block w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" role="status" aria-hidden="true"></span>
                Đang tải ảnh lên máy chủ...
              </div>
            )}
            {downloadingUrl && (
              <div className="text-primary text-sm mb-2 flex items-center gap-1.5">
                <span className="inline-block w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" role="status" aria-hidden="true"></span>
                Đang tải và lưu ảnh từ link về máy chủ...
              </div>
            )}

            <div className="flex gap-2">
              <input
                className={inputSmCls}
                name="imageUrl"
                value={form.imageUrl}
                onChange={handleChange}
                placeholder="Dán đường dẫn ảnh (https://...)..."
              />
              {form.imageUrl?.startsWith('http') && (
                <button
                  type="button"
                  className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-primary text-primary hover:bg-primary hover:text-white transition-colors whitespace-nowrap"
                  onClick={handleFetchImageUrl}
                  disabled={downloadingUrl}
                  title="Tải ảnh về máy chủ để không lo link bị lỗi"
                >
                  ⚡ Tải về máy chủ
                </button>
              )}
            </div>

            {form.imageUrl && (
              <div className="mt-2 relative inline-block">
                <img
                  src={resolveImageUrl(form.imageUrl)}
                  referrerPolicy="no-referrer"
                  alt="Product preview"
                  className="p-1 bg-white dark:bg-[#1A2634] border border-gray-200 dark:border-[#27303E] rounded-xl"
                  style={{ width: '130px', height: '130px', objectFit: 'cover' }}
                  onError={(e: any) => {
                    e.target.onerror = null;
                    e.target.src = 'https://placehold.co/130x130?text=No+Image';
                  }}
                />
                <button
                  type="button"
                  className="bg-red-600 hover:bg-red-700 text-white rounded-lg absolute top-0 right-0 m-1"
                  style={{ padding: '0.15rem 0.4rem', fontSize: '0.75rem', lineHeight: 1 }}
                  onClick={handleRemoveImage}
                  title="Xóa ảnh"
                >
                  ✕
                </button>
              </div>
            )}
          </div>

          {/* PHẦN GALLERY / ẢNH PHỤ */}
          <div className="md:col-span-6">
            <label className={labelCls}>Gallery Images (Ảnh chi tiết)</label>
            <div className="mb-2">
              <input
                type="file"
                className="block w-full text-sm text-gray-600 dark:text-gray-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-gray-100 dark:file:bg-[#1F2A37] file:text-gray-700 dark:file:text-gray-200 hover:file:bg-gray-200 dark:hover:file:bg-[#27303E] border border-gray-300 dark:border-[#27303E] rounded-xl p-1 bg-white dark:bg-[#122031]"
                accept="image/*"
                multiple
                onChange={handleGalleryFilesChange}
                disabled={uploadGallery}
              />
            </div>

            <div className="flex gap-2 mb-2">
              <input
                className={inputSmCls}
                value={galleryUrlInput}
                onChange={(e) => setGalleryUrlInput(e.target.value)}
                placeholder="Dán link ảnh chi tiết (https://...)..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddGalleryFromUrl();
                  }
                }}
              />
              <button
                type="button"
                className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-primary text-white hover:bg-primary-hover transition-colors whitespace-nowrap"
                onClick={handleAddGalleryFromUrl}
                disabled={uploadGallery || !galleryUrlInput.trim()}
              >
                + Thêm từ link
              </button>
            </div>

            {uploadGallery && (
              <div className="text-primary text-sm mb-2 flex items-center gap-1.5">
                <span className="inline-block w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" role="status" aria-hidden="true"></span>
                Đang tải danh sách ảnh lên...
              </div>
            )}

            {uploadError && (
              <div className="text-red-600 dark:text-red-400 text-sm mb-2">{uploadError}</div>
            )}

            <div className="flex flex-wrap gap-2 mt-2">
              {form.images?.map((img, idx) => (
                <div key={idx} className="relative inline-block">
                  <img
                    src={resolveImageUrl(img.url)}
                    referrerPolicy="no-referrer"
                    alt={`Gallery ${idx + 1}`}
                    className="p-0.5 bg-white dark:bg-[#1A2634] border border-gray-200 dark:border-[#27303E] rounded-lg"
                    style={{ width: '65px', height: '65px', objectFit: 'cover' }}
                    onError={(e: any) => {
                      e.target.onerror = null;
                      e.target.src = 'https://placehold.co/65x65?text=Img';
                    }}
                  />
                  <button
                    type="button"
                    className="bg-red-600 hover:bg-red-700 text-white rounded absolute top-0 right-0"
                    style={{ padding: '0.05rem 0.3rem', fontSize: '0.65rem', lineHeight: 1 }}
                    onClick={() => handleRemoveGalleryImage(idx)}
                    title="Xóa ảnh"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* ======================================================== */}
          {/* PHẦN THÔNG SỐ KỸ THUẬT (SPECIFICATIONS / DETAILS)         */}
          {/* ======================================================== */}
          <div className="md:col-span-12">
            <div className="border border-gray-200 dark:border-[#27303E] rounded-xl p-4 bg-slate-50/70 dark:bg-[#1A2634]">
              <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
                <div>
                  <h5 className="mb-0 font-bold text-primary flex items-center gap-2 text-lg">
                    <span>⚙️</span> Thông số kỹ thuật (Specifications)
                  </h5>
                  <small className="text-gray-500 dark:text-gray-400 text-xs">
                    Các thông số này sẽ hiển thị trực tiếp ở mục &quot;Chi tiết sản phẩm&quot; phía khách hàng.
                  </small>
                </div>

                <div className="flex flex-wrap gap-2">
                  <div className="relative" ref={templateMenuRef}>
                    <button
                      type="button"
                      className="px-3 py-1.5 text-sm font-medium rounded-xl border border-gray-300 dark:border-[#27303E] bg-white dark:bg-[#122031] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-[#1F2A37] inline-flex items-center gap-1"
                      onClick={() => setShowTemplateMenu((prev) => !prev)}
                    >
                      ⚡ Mẫu thông số có sẵn
                      <svg className="w-3.5 h-3.5 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {showTemplateMenu && (
                      <ul className="absolute right-0 mt-1 w-56 bg-white dark:bg-[#122031] rounded-xl shadow-lg border border-gray-200 dark:border-[#27303E] py-1 z-30 list-none m-0">
                        {Object.entries(SPEC_TEMPLATES).map(([key, tpl]) => (
                          <li key={key}>
                            <button
                              type="button"
                              className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-[#1F2A37]"
                              onClick={() => handleApplyTemplate(key)}
                            >
                              {tpl.label}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <button
                    type="button"
                    className="px-3 py-1.5 text-sm font-medium rounded-xl border border-primary text-primary bg-white dark:bg-[#122031] hover:bg-primary hover:text-white transition-colors"
                    onClick={handleToggleJsonMode}
                  >
                    {jsonMode ? '📝 Quay lại giao diện bảng' : '💻 Chế độ JSON'}
                  </button>

                  {!jsonMode && (
                    <button
                      type="button"
                      className="px-3 py-1.5 text-sm font-medium rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                      onClick={() => handleAddSpec()}
                    >
                      + Thêm thông số
                    </button>
                  )}

                  {specs.length > 0 && !jsonMode && (
                    <button
                      type="button"
                      className="px-3 py-1.5 text-sm font-medium rounded-xl border border-red-500 text-red-600 dark:text-red-400 bg-white dark:bg-[#122031] hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                      onClick={handleClearAllSpecs}
                      title="Xóa toàn bộ thông số"
                    >
                      Xóa tất cả
                    </button>
                  )}
                </div>
              </div>

              {jsonMode ? (
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1.5">
                    Dán hoặc chỉnh sửa mã JSON thông số kỹ thuật (dạng key - value):
                  </label>
                  <textarea
                    className={`${inputCls} font-mono text-sm ${jsonError ? 'border-red-500' : ''}`}
                    rows={8}
                    value={jsonText}
                    onChange={(e) => {
                      setJsonText(e.target.value);
                      setJsonError('');
                    }}
                    placeholder={'{\n  "cpu": "Apple M3 Pro",\n  "ram": "18 GB",\n  "ssd": "512 GB"\n}'}
                  />
                  {jsonError && <div className="text-red-600 dark:text-red-400 text-xs mt-1">{jsonError}</div>}
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
                    Mẹo: Các khóa chuẩn tương thích bộ dịch tự động gồm: <code className="bg-gray-100 dark:bg-[#122031] dark:text-gray-300 px-1 rounded">cpu</code>, <code className="bg-gray-100 dark:bg-[#122031] dark:text-gray-300 px-1 rounded">ram</code>, <code className="bg-gray-100 dark:bg-[#122031] dark:text-gray-300 px-1 rounded">ssd</code>, <code className="bg-gray-100 dark:bg-[#122031] dark:text-gray-300 px-1 rounded">screen</code>, <code className="bg-gray-100 dark:bg-[#122031] dark:text-gray-300 px-1 rounded">resolution</code>, <code className="bg-gray-100 dark:bg-[#122031] dark:text-gray-300 px-1 rounded">refresh_rate</code>, <code className="bg-gray-100 dark:bg-[#122031] dark:text-gray-300 px-1 rounded">graphic</code>, <code className="bg-gray-100 dark:bg-[#122031] dark:text-gray-300 px-1 rounded">battery</code>, <code className="bg-gray-100 dark:bg-[#122031] dark:text-gray-300 px-1 rounded">operating_system</code>, <code className="bg-gray-100 dark:bg-[#122031] dark:text-gray-300 px-1 rounded">ports</code>, <code className="bg-gray-100 dark:bg-[#122031] dark:text-gray-300 px-1 rounded">connectionType</code>, <code className="bg-gray-100 dark:bg-[#122031] dark:text-gray-300 px-1 rounded">warranty</code>, <code className="bg-gray-100 dark:bg-[#122031] dark:text-gray-300 px-1 rounded">color</code>, <code className="bg-gray-100 dark:bg-[#122031] dark:text-gray-300 px-1 rounded">mechanical_keys</code>, <code className="bg-gray-100 dark:bg-[#122031] dark:text-gray-300 px-1 rounded">backlit_keys</code>, <code className="bg-gray-100 dark:bg-[#122031] dark:text-gray-300 px-1 rounded">designed_for_gaming</code>.
                  </div>
                </div>
              ) : (
                <div>
                  {specs.length === 0 ? (
                    <div className="text-center py-6 border border-dashed border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-500 dark:text-gray-400">
                      <p className="mb-3 text-sm">Chưa có thông số kỹ thuật nào được thiết lập.</p>
                      <div className="flex justify-center gap-2">
                        <button
                          type="button"
                          className="px-3 py-1.5 text-sm font-medium rounded-xl bg-primary hover:bg-primary-hover text-white transition-colors"
                          onClick={() => handleAddSpec()}
                        >
                          + Thêm dòng thông số
                        </button>
                        <button
                          type="button"
                          className="px-3 py-1.5 text-sm font-medium rounded-xl border border-primary text-primary bg-transparent hover:bg-primary hover:text-white transition-colors"
                          onClick={() => handleApplyTemplate('macbook')}
                        >
                          Áp dụng mẫu MacBook
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="overflow-x-auto bg-white dark:bg-[#122031] rounded-xl border border-gray-200 dark:border-[#27303E]">
                      <table className="w-full text-sm text-left align-middle">
                        <thead className="bg-gray-50 dark:bg-[#1F2A37] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#27303E]">
                          <tr>
                            <th className="px-3 py-2.5 font-semibold" style={{ width: '32%' }}>Tên thông số (Key)</th>
                            <th className="px-3 py-2.5 font-semibold" style={{ width: '20%' }}>Loại dữ liệu</th>
                            <th className="px-3 py-2.5 font-semibold" style={{ width: '40%' }}>Giá trị (Value)</th>
                            <th className="px-3 py-2.5 font-semibold text-center" style={{ width: '8%' }}>Xóa</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-[#27303E]">
                          {specs.map((item, index) => {
                            const isCustomKey = !COMMON_SPEC_SUGGESTIONS.some((s) => s.key === item.key);
                            const matchedSuggestion = COMMON_SPEC_SUGGESTIONS.find((s) => s.key === item.key);

                            return (
                              <tr key={index}>
                                <td className="p-2">
                                  <div className="flex flex-col gap-1">
                                    <select
                                      className={inputSmCls}
                                      value={isCustomKey && item.key ? '__custom__' : item.key}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        if (val === '__custom__') {
                                          handleSpecChange(index, 'key', '');
                                        } else {
                                          handleSpecChange(index, 'key', val);
                                        }
                                      }}
                                    >
                                      <option value="">-- Chọn thông số mẫu --</option>
                                      {COMMON_SPEC_SUGGESTIONS.map((s) => (
                                        <option key={s.key} value={s.key}>
                                          {s.label} ({s.key})
                                        </option>
                                      ))}
                                      <option value="__custom__">✎ Tùy chỉnh (Tự nhập mã khác)...</option>
                                    </select>

                                    {(isCustomKey || !item.key) && (
                                      <input
                                        className={inputSmCls}
                                        placeholder="Nhập mã key (vd: weight, material)..."
                                        value={item.key}
                                        onChange={(e) => handleSpecChange(index, 'key', e.target.value)}
                                      />
                                    )}
                                  </div>
                                </td>

                                <td className="p-2">
                                  <select
                                    className={inputSmCls}
                                    value={item.type}
                                    onChange={(e) => handleSpecChange(index, 'type', e.target.value)}
                                  >
                                    <option value="text">Văn bản (Text)</option>
                                    <option value="boolean">Có / Không (Boolean)</option>
                                  </select>
                                </td>

                                <td className="p-2">
                                  {item.type === 'boolean' ? (
                                    <select
                                      className={inputSmCls}
                                      value={item.value === 'true' || item.value === true ? 'true' : 'false'}
                                      onChange={(e) => handleSpecChange(index, 'value', e.target.value)}
                                    >
                                      <option value="true">Có (True)</option>
                                      <option value="false">Không (False)</option>
                                    </select>
                                  ) : (
                                    <input
                                      className={inputSmCls}
                                      value={item.value}
                                      onChange={(e) => handleSpecChange(index, 'value', e.target.value)}
                                      placeholder={matchedSuggestion?.placeholder || 'Nhập giá trị thông số...'}
                                    />
                                  )}
                                </td>

                                <td className="p-2 text-center">
                                  <button
                                    type="button"
                                    className="px-2 py-1 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors"
                                    onClick={() => handleRemoveSpec(index)}
                                    title="Xóa thông số này"
                                  >
                                    ✕
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="flex justify-between items-center mt-3">
                    <button
                      type="button"
                      className="px-3 py-1.5 text-sm font-medium rounded-xl border border-primary text-primary bg-white dark:bg-[#122031] hover:bg-primary hover:text-white transition-colors"
                      onClick={() => handleAddSpec()}
                    >
                      + Thêm thông số mới
                    </button>

                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Đã cấu hình <strong>{specs.filter((s) => s.key?.trim()).length}</strong> thông số.
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-12">
            <label className={labelCls}>Description</label>
            <textarea className={inputCls} rows={4} name="description" value={form.description} onChange={handleChange}></textarea>
          </div>
        </div>
        <div className="mt-6 flex gap-2">
          <button
            className="px-5 py-2.5 rounded-xl font-medium bg-primary hover:bg-primary-hover text-white transition-colors disabled:opacity-60"
            type="submit"
            disabled={uploading || uploadGallery}
          >
            {submitLabel}
          </button>
        </div>
      </form>

      <ConfirmModal
        isOpen={Boolean(confirmConfig)}
        title={confirmConfig?.title || 'Xác nhận xóa'}
        message={confirmConfig?.message}
        confirmText={confirmConfig?.confirmText || 'Xóa'}
        confirmVariant={confirmConfig?.confirmVariant || 'danger'}
        onClose={() => setConfirmConfig(null)}
        onConfirm={confirmConfig?.onConfirm}
      />
    </>
  );
}

export default ProductForm;
