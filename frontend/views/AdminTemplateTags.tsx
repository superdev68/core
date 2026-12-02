import { useEffect, useState } from 'react';
import { Link } from '../lib/router';
import {
  createTemplateTag,
  deleteTemplateTag,
  getAdminTemplateTags,
  updateTemplateTag,
} from '../services/api';
import Loading from '../components/Loading';
import ToastNotify, { useToast } from '../components/ToastNotify';
import ConfirmModal from '../components/ConfirmModal';

function AdminTemplateTags() {
  const [tags, setTags] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingItem, setDeletingItem] = useState<any>(null);
  const { notify, showNotify, closeNotify } = useToast();

  const loadTags = () => {
    setLoading(true);
    getAdminTemplateTags()
      .then((res) => setTags(Array.isArray(res.data) ? res.data : []))
      .catch(() => showNotify('Không thể tải danh sách thẻ.', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTags();
  }, []);

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!name.trim()) {
      showNotify('Vui lòng nhập tên thẻ.', 'error');
      return;
    }
    try {
      if (editingId) {
        await updateTemplateTag(editingId, { name, slug });
        showNotify('Cập nhật thẻ thành công!', 'success');
      } else {
        await createTemplateTag({ name, slug });
        showNotify('Thêm thẻ mới thành công!', 'success');
      }
      setName('');
      setSlug('');
      setEditingId(null);
      loadTags();
    } catch (err: any) {
      showNotify(err?.response?.data?.message || 'Thao tác thất bại.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deletingItem) return;
    try {
      await deleteTemplateTag(deletingItem.id);
      showNotify(`Đã xóa thẻ "${deletingItem.name}".`, 'success');
      setDeletingItem(null);
      loadTags();
    } catch (err: any) {
      showNotify(err?.response?.data?.message || 'Không thể xóa thẻ.', 'error');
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
            <span className="text-primary font-semibold">Thẻ (Tags)</span>
          </nav>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white">Quản lý thẻ Template</h2>
        </div>
        <Link to="/admin/templates" className="na-btn-outline">
          ← Danh sách Template
        </Link>
      </div>

      <ToastNotify notify={notify} onClose={closeNotify} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleSubmit} className="na-card p-6 space-y-4 h-fit">
          <h3 className="text-base font-bold text-[#111928] dark:text-white border-b border-[#E6EBF1] dark:border-[#27303E] pb-3">
            {editingId ? 'Chỉnh sửa thẻ' : 'Thêm thẻ mới'}
          </h3>
          <div>
            <label className="na-label">Tên thẻ <span className="text-red-500">*</span></label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: SaaS, Landing Page, Portfolio..."
              className="na-input"
              required
            />
          </div>
          <div>
            <label className="na-label">Slug (tùy chọn)</label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="landing-page"
              className="na-input"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="na-btn-primary flex-1 justify-center">
              {editingId ? 'Cập nhật' : 'Thêm thẻ'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setName('');
                  setSlug('');
                }}
                className="na-btn-outline"
              >
                Hủy
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2 na-card overflow-hidden">
          {loading ? (
            <Loading />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#0B1524] text-xs font-semibold uppercase text-gray-500">
                    <th className="py-3.5 px-4">Tên thẻ</th>
                    <th className="py-3.5 px-4">Slug</th>
                    <th className="py-3.5 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E] text-sm">
                  {tags.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-10 text-center text-gray-400">
                        Chưa có thẻ nào.
                      </td>
                    </tr>
                  ) : (
                    tags.map((tag) => (
                      <tr key={tag.id} className="hover:bg-[#F7F9FC]/70 dark:hover:bg-[#1F2A37]/40">
                        <td className="py-3 px-4 font-semibold text-[#111928] dark:text-white">
                          #{tag.name}
                        </td>
                        <td className="py-3 px-4 text-xs text-gray-500">{tag.slug}</td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(tag.id);
                              setName(tag.name || '');
                              setSlug(tag.slug || '');
                            }}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-primary/10 text-primary hover:bg-primary/20"
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingItem(tag)}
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
        title="Xác nhận xóa thẻ"
        message={`Bạn có chắc muốn xóa thẻ "#${deletingItem?.name || ''}"?`}
        confirmText="Xóa"
        onConfirm={confirmDelete}
        onCancel={() => setDeletingItem(null)}
        isDanger
      />
    </div>
  );
}

export default AdminTemplateTags;
