import { useEffect, useState } from 'react';
import {
  resolveImageUrl,
  uploadTemplateImage,
  uploadTemplateImageFromUrl,
} from '../services/api';
import RichTextEditor from './RichTextEditor';
import ToastNotify, { useToast } from './ToastNotify';

const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];

const emptyForm = {
  title: '',
  slug: '',
  creatorId: '',
  categoryId: '',
  summary: '',
  description: '',
  coverUrl: '',
  previewUrl: '',
  sourceUrl: '',
  price: '0',
  currency: 'USD',
  status: 'published',
  isFeatured: false,
  tagIds: [] as number[],
  images: [] as { url: string; alt: string; sortOrder: number }[],
};

function TemplateForm({
  categories = [],
  creators = [],
  tags = [],
  initialTemplate,
  onSubmit,
  submitLabel = 'Lưu Template',
}: any) {
  const [form, setForm] = useState(emptyForm);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [downloadingCoverUrl, setDownloadingCoverUrl] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [galleryUrlInput, setGalleryUrlInput] = useState('');
  const [galleryAltInput, setGalleryAltInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { notify, showNotify, closeNotify } = useToast();

  useEffect(() => {
    if (initialTemplate) {
      setForm({
        title: initialTemplate.title || '',
        slug: initialTemplate.slug || '',
        creatorId: initialTemplate.creator?.id ? String(initialTemplate.creator.id) : '',
        categoryId: initialTemplate.category?.id || '',
        summary: initialTemplate.summary || '',
        description: initialTemplate.description || '',
        coverUrl: initialTemplate.coverUrl || '',
        previewUrl: initialTemplate.previewUrl || '',
        sourceUrl: initialTemplate.sourceUrl || '',
        price: initialTemplate.price !== undefined && initialTemplate.price !== null ? String(initialTemplate.price) : '0',
        currency: initialTemplate.currency || 'USD',
        status: initialTemplate.status || 'draft',
        isFeatured: Boolean(initialTemplate.isFeatured),
        tagIds: Array.isArray(initialTemplate.tags)
          ? initialTemplate.tags.map((t: any) => Number(t.id))
          : [],
        images: Array.isArray(initialTemplate.images)
          ? initialTemplate.images.map((img: any, idx: number) => ({
              url: img.url || '',
              alt: img.alt || '',
              sortOrder: img.sortOrder ?? idx,
            }))
          : [],
      });
    }
  }, [initialTemplate]);

  const handleChange = (e: any) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleToggleTag = (tagId: number) => {
    setForm((prev) => {
      const exists = prev.tagIds.includes(tagId);
      return {
        ...prev,
        tagIds: exists
          ? prev.tagIds.filter((id) => id !== tagId)
          : [...prev.tagIds, tagId],
      };
    });
  };

  // Upload cover file
  const handleCoverFileChange = async (event: any) => {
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

    try {
      setUploadingCover(true);
      const data = await uploadTemplateImage(file);
      if (data?.url) {
        setForm((prev) => ({ ...prev, coverUrl: data.url }));
        showNotify('Đã tải ảnh bìa lên thành công!', 'success');
      }
    } catch (err: any) {
      showNotify(err?.response?.data?.message || 'Tải ảnh bìa thất bại.', 'error');
    } finally {
      setUploadingCover(false);
      event.target.value = '';
    }
  };

  // Download cover from URL
  const handleDownloadCoverFromUrl = async () => {
    const rawUrl = form.coverUrl?.trim();
    if (!rawUrl) {
      showNotify('Vui lòng nhập đường dẫn ảnh bìa (URL) trước khi tải.', 'error');
      return;
    }
    if (!rawUrl.startsWith('http://') && !rawUrl.startsWith('https://')) {
      showNotify('Đường dẫn ảnh phải bắt đầu bằng http:// hoặc https://', 'error');
      return;
    }
    try {
      setDownloadingCoverUrl(true);
      const res = await uploadTemplateImageFromUrl(rawUrl);
      if (res?.url) {
        setForm((prev) => ({ ...prev, coverUrl: res.url }));
        showNotify('Đã tải và lưu ảnh bìa về máy chủ thành công!', 'success');
      }
    } catch {
      showNotify('Không thể tải ảnh tự động từ link. URL vẫn sẽ được lưu trực tiếp.', 'warning');
    } finally {
      setDownloadingCoverUrl(false);
    }
  };

  // Upload multiple gallery files
  const handleGalleryFilesChange = async (event: any) => {
    const files: File[] = Array.from(event.target.files || []);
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
        showNotify(`File "${file.name}" không hợp lệ.`, 'error');
        event.target.value = '';
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        showNotify(`Ảnh "${file.name}" vượt quá 10MB.`, 'error');
        event.target.value = '';
        return;
      }
    }

    try {
      setUploadingGallery(true);
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const res = await uploadTemplateImage(file);
        if (res?.url) uploadedUrls.push(res.url);
      }

      setForm((prev) => {
        const start = prev.images.length;
        const newImgs = uploadedUrls.map((url, idx) => ({
          url,
          alt: prev.title ? `${prev.title} - ảnh ${start + idx + 1}` : '',
          sortOrder: start + idx,
        }));
        return { ...prev, images: [...prev.images, ...newImgs] };
      });
      showNotify(`Đã tải lên ${uploadedUrls.length} ảnh chi tiết thành công!`, 'success');
    } catch (err: any) {
      showNotify(err?.response?.data?.message || 'Tải ảnh chi tiết thất bại.', 'error');
    } finally {
      setUploadingGallery(false);
      event.target.value = '';
    }
  };

  // Add gallery image from URL
  const handleAddGalleryFromUrl = async () => {
    const rawUrl = galleryUrlInput?.trim();
    if (!rawUrl) {
      showNotify('Vui lòng nhập đường dẫn ảnh chi tiết.', 'error');
      return;
    }
    try {
      setUploadingGallery(true);
      let targetUrl = rawUrl;
      if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
        try {
          const res = await uploadTemplateImageFromUrl(rawUrl);
          if (res?.url) targetUrl = res.url;
        } catch {
          // fallback giữ nguyên link gốc
        }
      }
      setForm((prev) => ({
        ...prev,
        images: [
          ...prev.images,
          {
            url: targetUrl,
            alt: galleryAltInput.trim() || (prev.title ? `${prev.title} - ảnh ${prev.images.length + 1}` : ''),
            sortOrder: prev.images.length,
          },
        ],
      }));
      setGalleryUrlInput('');
      setGalleryAltInput('');
      showNotify('Đã thêm ảnh chi tiết thành công!', 'success');
    } catch {
      showNotify('Không thể thêm ảnh chi tiết.', 'error');
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleGalleryAltChange = (index: number, alt: string) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((img, i) => (i === index ? { ...img, alt } : img)),
    }));
  };

  const handleMoveGalleryImage = (index: number, direction: -1 | 1) => {
    setForm((prev) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.images.length) return prev;
      const next = [...prev.images];
      const temp = next[index];
      next[index] = next[targetIndex];
      next[targetIndex] = temp;
      return {
        ...prev,
        images: next.map((img, i) => ({ ...img, sortOrder: i })),
      };
    });
  };

  const handleRemoveGalleryImage = (index: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images
        .filter((_, i) => i !== index)
        .map((img, i) => ({ ...img, sortOrder: i })),
    }));
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showNotify('Vui lòng nhập tiêu đề template.', 'error');
      return;
    }
    if (!form.creatorId) {
      showNotify('Vui lòng chọn tác giả (Creator).', 'error');
      return;
    }
    if (!form.categoryId) {
      showNotify('Vui lòng chọn danh mục.', 'error');
      return;
    }
    if (!form.coverUrl.trim()) {
      showNotify('Vui lòng tải lên hoặc nhập link ảnh bìa.', 'error');
      return;
    }
    if (!form.sourceUrl.trim()) {
      showNotify('Vui lòng nhập đường dẫn nguồn (Source / Figma URL).', 'error');
      return;
    }

    const payload = {
      title: form.title.trim(),
      slug: form.slug.trim() || null,
      creatorId: Number(form.creatorId),
      categoryId: form.categoryId,
      summary: form.summary.trim() || null,
      description: form.description || null,
      coverUrl: form.coverUrl.trim(),
      previewUrl: form.previewUrl.trim() || null,
      sourceUrl: form.sourceUrl.trim(),
      price: form.price !== '' ? Number(form.price) : 0,
      currency: form.currency || 'USD',
      status: form.status || 'draft',
      isFeatured: Boolean(form.isFeatured),
      tagIds: form.tagIds,
      images: form.images.map((img, idx) => ({
        url: img.url,
        alt: img.alt || null,
        sortOrder: idx,
      })),
    };

    try {
      setSubmitting(true);
      await onSubmit(payload);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <ToastNotify notify={notify} onClose={closeNotify} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cột trái: Thông tin chính + Mô tả + Gallery */}
        <div className="lg:col-span-2 space-y-6">
          {/* Thông tin cơ bản */}
          <div className="na-card p-6 space-y-5">
            <h3 className="text-base font-bold text-[#111928] dark:text-white border-b border-[#E6EBF1] dark:border-[#27303E] pb-3">
              Thông tin chung
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="na-label">
                  Tiêu đề Template <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="VD: Whitepace - SaaS Landing Page"
                  className="na-input"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className="na-label">Slug (để trống để tự sinh từ tiêu đề)</label>
                <input
                  type="text"
                  name="slug"
                  value={form.slug}
                  onChange={handleChange}
                  placeholder="whitepace-saas-landing-page"
                  className="na-input"
                />
              </div>

              <div className="md:col-span-2">
                <label className="na-label">Mô tả ngắn (Summary)</label>
                <textarea
                  name="summary"
                  value={form.summary}
                  onChange={handleChange}
                  rows={2}
                  maxLength={500}
                  placeholder="Tóm tắt ngắn gọn nổi bật về giao diện template này..."
                  className="na-input"
                />
              </div>

              <div>
                <label className="na-label">
                  Link nguồn / Mở Template (Source URL) <span className="text-red-500">*</span>
                </label>
                <input
                  type="url"
                  name="sourceUrl"
                  value={form.sourceUrl}
                  onChange={handleChange}
                  placeholder="https://www.figma.com/community/file/..."
                  className="na-input"
                  required
                />
              </div>

              <div>
                <label className="na-label">Link xem trước trực tiếp (Preview URL)</label>
                <input
                  type="url"
                  name="previewUrl"
                  value={form.previewUrl}
                  onChange={handleChange}
                  placeholder="https://demo.example.com"
                  className="na-input"
                />
              </div>
            </div>
          </div>

          {/* Mô tả chi tiết */}
          <div className="na-card p-6 space-y-4">
            <h3 className="text-base font-bold text-[#111928] dark:text-white border-b border-[#E6EBF1] dark:border-[#27303E] pb-3">
              Mô tả chi tiết (About this template)
            </h3>
            <RichTextEditor
              value={form.description}
              onChange={(val: string) => setForm((prev) => ({ ...prev, description: val }))}
              onImageUpload={uploadTemplateImage}
              placeholder="Nhập mô tả chi tiết các tính năng, số lượng màn hình, font chữ, hướng dẫn sử dụng..."
            />
          </div>

          {/* Ảnh chi tiết / Gallery (Upload + Thêm từ Link giống Product) */}
          <div className="na-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6EBF1] dark:border-[#27303E] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#111928] dark:text-white">
                  Thư viện ảnh chi tiết ({form.images.length})
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Hỗ trợ tải nhiều ảnh từ máy tính hoặc dán link URL ảnh trực tiếp.
                </p>
              </div>
              <label className="na-btn-primary cursor-pointer text-xs">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                {uploadingGallery ? 'Đang tải...' : 'Tải nhiều ảnh lên'}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleGalleryFilesChange}
                  disabled={uploadingGallery}
                />
              </label>
            </div>

            {/* Thêm ảnh gallery từ link */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={galleryUrlInput}
                onChange={(e) => setGalleryUrlInput(e.target.value)}
                placeholder="Dán đường dẫn ảnh (https://...)"
                className="na-input sm:col-span-6"
              />
              <input
                type="text"
                value={galleryAltInput}
                onChange={(e) => setGalleryAltInput(e.target.value)}
                placeholder="Tên trang / Alt (VD: Overview, Landing Page V1...)"
                className="na-input sm:col-span-3"
              />
              <button
                type="button"
                onClick={handleAddGalleryFromUrl}
                disabled={uploadingGallery}
                className="na-btn-outline sm:col-span-3 justify-center"
              >
                {uploadingGallery ? 'Đang thêm...' : '+ Thêm từ link'}
              </button>
            </div>

            {/* Danh sách ảnh gallery */}
            {form.images.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {form.images.map((img, idx) => (
                  <div
                    key={`${img.url}-${idx}`}
                    className="group relative border border-[#E6EBF1] dark:border-[#27303E] rounded-xl overflow-hidden bg-gray-50 dark:bg-[#0B1524]"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-gray-100 dark:bg-[#122031]">
                      <img
                        src={resolveImageUrl(img.url)}
                        alt={img.alt || `Ảnh ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-3 space-y-2">
                      <input
                        type="text"
                        value={img.alt || ''}
                        onChange={(e) => handleGalleryAltChange(idx, e.target.value)}
                        placeholder="Tên trang / Alt (VD: Overview, Design Style Guide...)"
                        className="w-full px-2.5 py-1.5 text-xs border border-[#E6EBF1] dark:border-[#27303E] rounded-md bg-white dark:bg-[#122031] text-[#111928] dark:text-white"
                      />
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-400">Thứ tự #{idx + 1}</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveGalleryImage(idx, -1)}
                            disabled={idx === 0}
                            className="px-2 py-1 rounded bg-gray-200/70 dark:bg-[#1F2A37] disabled:opacity-40"
                            title="Lên trước"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveGalleryImage(idx, 1)}
                            disabled={idx === form.images.length - 1}
                            className="px-2 py-1 rounded bg-gray-200/70 dark:bg-[#1F2A37] disabled:opacity-40"
                            title="Xuống sau"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveGalleryImage(idx)}
                            className="px-2 py-1 rounded bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400"
                          >
                            Xóa
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 border border-dashed border-[#E6EBF1] dark:border-[#27303E] rounded-xl text-sm text-gray-400">
                Chưa có ảnh chi tiết nào. Hãy tải ảnh lên hoặc dán link ảnh ở trên.
              </div>
            )}
          </div>
        </div>

        {/* Cột phải: Ảnh bìa + Phân loại + Giá + Trạng thái + Tags */}
        <div className="space-y-6">
          {/* Ảnh bìa (Cover URL) */}
          <div className="na-card p-6 space-y-4">
            <h3 className="text-base font-bold text-[#111928] dark:text-white border-b border-[#E6EBF1] dark:border-[#27303E] pb-3">
              Ảnh bìa (Cover) <span className="text-red-500">*</span>
            </h3>

            {form.coverUrl ? (
              <div className="relative rounded-xl overflow-hidden border border-[#E6EBF1] dark:border-[#27303E] aspect-[16/10] bg-gray-100 dark:bg-[#0B1524]">
                <img
                  src={resolveImageUrl(form.coverUrl)}
                  alt="Cover preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, coverUrl: '' }))}
                  className="absolute top-2 right-2 px-2.5 py-1 text-xs font-semibold rounded-lg bg-red-600/90 text-white hover:bg-red-700"
                >
                  Xóa ảnh
                </button>
              </div>
            ) : (
              <div className="aspect-[16/10] rounded-xl border-2 border-dashed border-[#E6EBF1] dark:border-[#27303E] flex flex-col items-center justify-center text-gray-400 text-xs p-4 text-center">
                <span>Tỷ lệ khuyến nghị 16:10 (VD: 1600×1000)</span>
              </div>
            )}

            <div>
              <label className="na-btn-primary w-full justify-center cursor-pointer text-xs">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                {uploadingCover ? 'Đang tải ảnh bìa...' : 'Chọn ảnh từ máy tính'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleCoverFileChange}
                  disabled={uploadingCover}
                />
              </label>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Hoặc dán đường dẫn ảnh bìa (URL)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  name="coverUrl"
                  value={form.coverUrl}
                  onChange={handleChange}
                  placeholder="https://..."
                  className="na-input text-xs flex-1"
                />
                <button
                  type="button"
                  onClick={handleDownloadCoverFromUrl}
                  disabled={downloadingCoverUrl}
                  className="na-btn-outline text-xs shrink-0 px-3"
                  title="Tải ảnh từ link này về lưu trên server"
                >
                  {downloadingCoverUrl ? '...' : 'Lưu về server'}
                </button>
              </div>
            </div>
          </div>

          {/* Phân loại & Tác giả */}
          <div className="na-card p-6 space-y-4">
            <h3 className="text-base font-bold text-[#111928] dark:text-white border-b border-[#E6EBF1] dark:border-[#27303E] pb-3">
              Phân loại & Xuất bản
            </h3>

            <div>
              <label className="na-label">
                Tác giả (Creator) <span className="text-red-500">*</span>
              </label>
              <select
                name="creatorId"
                value={form.creatorId}
                onChange={handleChange}
                className="na-input"
                required
              >
                <option value="">-- Chọn tác giả --</option>
                {creators.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="na-label">
                Danh mục (Category) <span className="text-red-500">*</span>
              </label>
              <select
                name="categoryId"
                value={form.categoryId}
                onChange={handleChange}
                className="na-input"
                required
              >
                <option value="">-- Chọn danh mục --</option>
                {categories.map((cat: any) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="na-label">Giá (0 = Miễn phí)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  name="price"
                  value={form.price}
                  onChange={handleChange}
                  className="na-input"
                />
              </div>
              <div>
                <label className="na-label">Tiền tệ</label>
                <select
                  name="currency"
                  value={form.currency}
                  onChange={handleChange}
                  className="na-input"
                >
                  <option value="USD">USD ($)</option>
                  <option value="VND">VND (₫)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="na-label">Trạng thái</label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className="na-input"
              >
                <option value="published">Đã xuất bản (Published)</option>
                <option value="draft">Bản nháp (Draft)</option>
                <option value="archived">Lưu trữ (Archived)</option>
              </select>
            </div>

            <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                name="isFeatured"
                checked={form.isFeatured}
                onChange={handleChange}
                className="w-4 h-4 rounded text-primary focus:ring-primary"
              />
              <span className="text-sm font-medium text-[#111928] dark:text-white">
                Đánh dấu Template nổi bật (Featured)
              </span>
            </label>
          </div>

          {/* Tags */}
          <div className="na-card p-6 space-y-3">
            <h3 className="text-base font-bold text-[#111928] dark:text-white border-b border-[#E6EBF1] dark:border-[#27303E] pb-3">
              Thẻ phân loại (Tags)
            </h3>
            {tags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {tags.map((tag: any) => {
                  const active = form.tagIds.includes(Number(tag.id));
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => handleToggleTag(Number(tag.id))}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-primary text-white border-primary'
                          : 'bg-gray-50 dark:bg-[#122031] text-gray-600 dark:text-gray-300 border-[#E6EBF1] dark:border-[#27303E] hover:border-primary'
                      }`}
                    >
                      #{tag.name}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-gray-400">
                Chưa có thẻ nào. Bạn có thể tạo thẻ tại mục Templates → Thẻ (Tags).
              </p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="na-btn-primary w-full justify-center py-3 text-sm font-semibold"
          >
            {submitting ? 'Đang lưu...' : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}

export default TemplateForm;
