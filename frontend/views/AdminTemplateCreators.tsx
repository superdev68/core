import { useEffect, useState } from 'react';
import { Link } from '../lib/router';
import {
  createTemplateCreator,
  deleteTemplateCreator,
  getAdminTemplateCreators,
  resolveImageUrl,
  updateTemplateCreator,
  uploadTemplateImage,
  uploadTemplateImageFromUrl,
} from '../services/api';
import Loading from '../components/Loading';
import ToastNotify, { useToast } from '../components/ToastNotify';
import ConfirmModal from '../components/ConfirmModal';

const emptyCreator = { name: '', slug: '', avatarUrl: '', profileUrl: '' };

function AdminTemplateCreators() {
  const [creators, setCreators] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyCreator);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [deletingItem, setDeletingItem] = useState<any>(null);
  const { notify, showNotify, closeNotify } = useToast();

  const loadCreators = () => {
    setLoading(true);
    getAdminTemplateCreators()
      .then((res) => setCreators(Array.isArray(res.data) ? res.data : []))
      .catch(() => showNotify('Không thể tải danh sách tác giả.', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCreators();
  }, []);

  const handleAvatarUpload = async (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingAvatar(true);
      const res = await uploadTemplateImage(file);
      if (res?.url) {
        setForm((prev) => ({ ...prev, avatarUrl: res.url }));
        showNotify('Đã tải ảnh đại diện lên thành công!', 'success');
      }
    } catch {
      showNotify('Tải ảnh đại diện thất bại.', 'error');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleDownloadAvatarUrl = async () => {
    const raw = form.avatarUrl.trim();
    if (!raw.startsWith('http://') && !raw.startsWith('https://')) {
      showNotify('Vui lòng nhập URL ảnh bắt đầu bằng http:// hoặc https://', 'error');
      return;
    }
    try {
      setUploadingAvatar(true);
      const res = await uploadTemplateImageFromUrl(raw);
      if (res?.url) {
        setForm((prev) => ({ ...prev, avatarUrl: res.url }));
        showNotify('Đã lưu ảnh đại diện về máy chủ!', 'success');
      }
    } catch {
      showNotify('Không thể tải ảnh từ URL, sẽ dùng trực tiếp link gốc.', 'warning');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showNotify('Vui lòng nhập tên tác giả.', 'error');
      return;
    }
    try {
      if (editingId) {
        await updateTemplateCreator(editingId, form);
        showNotify('Cập nhật tác giả thành công!', 'success');
      } else {
        await createTemplateCreator(form);
        showNotify('Thêm tác giả thành công!', 'success');
      }
      setForm(emptyCreator);
      setEditingId(null);
      loadCreators();
    } catch (err: any) {
      showNotify(err?.response?.data?.message || 'Thao tác thất bại.', 'error');
    }
  };

  const handleEdit = (item: any) => {
    setEditingId(item.id);
    setForm({
      name: item.name || '',
      slug: item.slug || '',
      avatarUrl: item.avatarUrl || '',
      profileUrl: item.profileUrl || '',
    });
  };

  const confirmDelete = async () => {
    if (!deletingItem) return;
    try {
      await deleteTemplateCreator(deletingItem.id);
      showNotify(`Đã xóa tác giả "${deletingItem.name}".`, 'success');
      setDeletingItem(null);
      loadCreators();
    } catch (err: any) {
      showNotify(err?.response?.data?.message || 'Không thể xóa tác giả.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <nav className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
            <Link to="/admin" className="hover:text-primary">Tổng quan</Link>
            <span>/</span>
            <Link to="/admin/templates" className="hover:text-primary">Templates</Link>
            <span>/</span>
            <span className="text-primary font-semibold">Tác giả (Creators)</span>
          </nav>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white">Quản lý tác giả Template</h2>
        </div>
        <Link to="/admin/templates" className="na-btn-outline">
          ← Danh sách Template
        </Link>
      </div>

      <ToastNotify notify={notify} onClose={closeNotify} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form thêm / sửa */}
        <form onSubmit={handleSubmit} className="na-card p-6 space-y-4 h-fit">
          <h3 className="text-base font-bold text-[#111928] dark:text-white border-b border-[#E6EBF1] dark:border-[#27303E] pb-3">
            {editingId ? 'Chỉnh sửa tác giả' : 'Thêm tác giả mới'}
          </h3>

          <div>
            <label className="na-label">Tên tác giả <span className="text-red-500">*</span></label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="VD: Studio Design"
              className="na-input"
              required
            />
          </div>

          <div>
            <label className="na-label">Slug (tùy chọn)</label>
            <input
              type="text"
              value={form.slug}
              onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
              placeholder="studio-design"
              className="na-input"
            />
          </div>

          <div className="space-y-2">
            <label className="na-label">Ảnh đại diện (Avatar)</label>
            <div className="flex items-center gap-3">
              {form.avatarUrl ? (
                <img
                  src={resolveImageUrl(form.avatarUrl)}
                  alt="Avatar"
                  className="w-12 h-12 rounded-full object-cover border border-[#E6EBF1]"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-[#1F2A37] flex items-center justify-center text-gray-400 text-xs">
                  IMG
                </div>
              )}
              <label className="na-btn-outline text-xs cursor-pointer">
                {uploadingAvatar ? 'Đang tải...' : 'Tải ảnh lên'}
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
              </label>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.avatarUrl}
                onChange={(e) => setForm((p) => ({ ...p, avatarUrl: e.target.value }))}
                placeholder="Hoặc dán URL avatar..."
                className="na-input text-xs flex-1"
              />
              <button
                type="button"
                onClick={handleDownloadAvatarUrl}
                className="na-btn-outline text-xs px-2.5 shrink-0"
              >
                Lưu link
              </button>
            </div>
          </div>

          <div>
            <label className="na-label">Link hồ sơ (Profile URL)</label>
            <input
              type="url"
              value={form.profileUrl}
              onChange={(e) => setForm((p) => ({ ...p, profileUrl: e.target.value }))}
              placeholder="https://www.figma.com/@creator"
              className="na-input"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button type="submit" className="na-btn-primary flex-1 justify-center">
              {editingId ? 'Cập nhật' : 'Thêm tác giả'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyCreator);
                }}
                className="na-btn-outline"
              >
                Hủy
              </button>
            )}
          </div>
        </form>

        {/* Danh sách */}
        <div className="lg:col-span-2 na-card overflow-hidden">
          {loading ? (
            <Loading />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#0B1524] text-xs font-semibold uppercase text-gray-500">
                    <th className="py-3.5 px-4">Tác giả</th>
                    <th className="py-3.5 px-4">Slug</th>
                    <th className="py-3.5 px-4">Profile</th>
                    <th className="py-3.5 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E] text-sm">
                  {creators.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-gray-400">
                        Chưa có tác giả nào.
                      </td>
                    </tr>
                  ) : (
                    creators.map((c) => (
                      <tr key={c.id} className="hover:bg-[#F7F9FC]/70 dark:hover:bg-[#1F2A37]/40">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            {c.avatarUrl ? (
                              <img
                                src={resolveImageUrl(c.avatarUrl)}
                                alt={c.name}
                                className="w-9 h-9 rounded-full object-cover border border-[#E6EBF1]"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center text-xs">
                                {c.name?.charAt(0)?.toUpperCase() || 'C'}
                              </div>
                            )}
                            <span className="font-semibold text-[#111928] dark:text-white">{c.name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-gray-500 text-xs">{c.slug}</td>
                        <td className="py-3 px-4 text-xs">
                          {c.profileUrl ? (
                            <a
                              href={c.profileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-primary hover:underline truncate block max-w-[180px]"
                            >
                              {c.profileUrl}
                            </a>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleEdit(c)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-primary/10 text-primary hover:bg-primary/20"
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingItem(c)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400"
                          >
                            Xóa
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(deletingItem)}
        title="Xác nhận xóa tác giả"
        message={`Bạn có chắc muốn xóa tác giả "${deletingItem?.name || ''}"?`}
        confirmText="Xóa"
        onConfirm={confirmDelete}
        onCancel={() => setDeletingItem(null)}
        isDanger
      />
    </div>
  );
}

export default AdminTemplateCreators;
