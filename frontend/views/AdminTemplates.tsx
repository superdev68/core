import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from '../lib/router';
import {
  deleteTemplate,
  getAdminTemplates,
  resolveImageUrl,
  updateTemplateStatus,
} from '../services/api';
import Loading from '../components/Loading';
import ToastNotify, { useToast } from '../components/ToastNotify';
import Pagination from '../components/Pagination';
import ConfirmModal from '../components/ConfirmModal';

const STATUS_BADGES: Record<string, { label: string; cls: string }> = {
  published: {
    label: 'Đã xuất bản',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800',
  },
  draft: {
    label: 'Bản nháp',
    cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800',
  },
  archived: {
    label: 'Lưu trữ',
    cls: 'bg-gray-100 text-gray-600 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700',
  },
};

function formatPrice(price: any, currency = 'USD') {
  const num = Number(price || 0);
  if (num <= 0) return 'Miễn phí';
  if (currency === 'VND') {
    return `${num.toLocaleString('vi-VN')} ₫`;
  }
  return `$${num.toLocaleString('en-US')}`;
}

function AdminTemplates() {
  const location = useLocation();
  const [templates, setTemplates] = useState<any[]>([]);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [templateToDelete, setTemplateToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { notify, showNotify, closeNotify } = useToast();

  const loadTemplates = (silent = false) => {
    if (!silent) setLoading(true);
    getAdminTemplates()
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        setTemplates(list);
      })
      .catch(() => showNotify('Không thể tải danh sách template.', 'error'))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  useEffect(() => {
    if (location.state?.notify) {
      showNotify(location.state.notify.message, location.state.notify.type || 'success');
      window.history.replaceState({}, document.title);
    }
  }, [location.state, showNotify]);

  const handleTogglePublish = async (tpl: any) => {
    const nextStatus = tpl.status === 'published' ? 'draft' : 'published';
    try {
      await updateTemplateStatus(tpl.id, nextStatus);
      showNotify(
        `Đã chuyển "${tpl.title}" sang trạng thái ${nextStatus === 'published' ? 'Đã xuất bản' : 'Bản nháp'}.`,
        'success'
      );
      loadTemplates(true);
    } catch {
      showNotify('Không thể cập nhật trạng thái template.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!templateToDelete) return;
    setIsDeleting(true);
    try {
      await deleteTemplate(templateToDelete.id);
      showNotify(`Đã xóa template "${templateToDelete.title}" thành công!`, 'success');
      setTemplateToDelete(null);
      loadTemplates(true);
    } catch (err: any) {
      showNotify(err?.response?.data?.message || 'Không thể xóa template.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    const kw = keyword.toLowerCase().trim();
    return templates.filter((t) => {
      if (statusFilter && t.status !== statusFilter) return false;
      if (!kw) return true;
      return (
        (t.title && t.title.toLowerCase().includes(kw)) ||
        (t.creator?.name && t.creator.name.toLowerCase().includes(kw)) ||
        (t.category?.name && t.category.name.toLowerCase().includes(kw))
      );
    });
  }, [templates, keyword, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const validCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const paginated = useMemo(() => {
    const start = (validCurrentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, validCurrentPage, pageSize]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <nav className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
            <Link to="/admin" className="hover:text-primary">Tổng quan</Link>
            <span>/</span>
            <span className="text-primary font-semibold">Templates</span>
          </nav>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white">Quản lý kho Templates</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/admin/templates/creators" className="na-btn-outline">
            Tác giả (Creators)
          </Link>
          <Link to="/admin/templates/tags" className="na-btn-outline">
            Thẻ (Tags)
          </Link>
          <Link to="/admin/templates/add" className="na-btn-primary">
            + Thêm Template mới
          </Link>
        </div>
      </div>

      <ToastNotify notify={notify} onClose={closeNotify} />

      {/* Bộ lọc */}
      <div className="na-card p-4 flex flex-col sm:flex-row gap-3 items-center justify-between">
        <input
          type="text"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="Tìm theo tên template, tác giả, danh mục..."
          className="na-input sm:max-w-md"
        />

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="na-input sm:w-44"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="published">Đã xuất bản</option>
            <option value="draft">Bản nháp</option>
            <option value="archived">Lưu trữ</option>
          </select>
        </div>
      </div>

      {/* Bảng danh sách */}
      {loading ? (
        <Loading />
      ) : (
        <div className="na-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#0B1524] text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
                  <th className="py-3.5 px-4">Template</th>
                  <th className="py-3.5 px-4">Tác giả / Danh mục</th>
                  <th className="py-3.5 px-4">Giá</th>
                  <th className="py-3.5 px-4">Tương tác</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E] text-sm">
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-gray-400">
                      Chưa có template nào. Hãy nhấn &ldquo;+ Thêm Template mới&rdquo; để bắt đầu.
                    </td>
                  </tr>
                ) : (
                  paginated.map((tpl) => {
                    const badge = STATUS_BADGES[tpl.status] || STATUS_BADGES.draft;
                    return (
                      <tr
                        key={tpl.id}
                        className="hover:bg-[#F7F9FC]/70 dark:hover:bg-[#1F2A37]/40 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={resolveImageUrl(tpl.coverUrl)}
                              alt={tpl.title}
                              className="w-20 h-12 rounded-lg object-cover border border-[#E6EBF1] dark:border-[#27303E] shrink-0 bg-gray-100"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-[#111928] dark:text-white truncate max-w-xs flex items-center gap-1.5">
                                <span>{tpl.title}</span>
                                {tpl.isFeatured && (
                                  <span className="px-1.5 py-0.5 text-[10px] rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                                    Nổi bật
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-gray-400 truncate max-w-xs">
                                /{tpl.slug}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-[#111928] dark:text-white">
                            {tpl.creator?.name || '—'}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {tpl.category?.name || '—'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-[#111928] dark:text-white">
                          {formatPrice(tpl.price, tpl.currency)}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-gray-500 dark:text-gray-400 space-y-0.5">
                          <div>👁 {tpl.viewCount || 0} lượt xem</div>
                          <div>❤️ {tpl.likeCount || 0} thích · ⚡ {tpl.useCount || 0} dùng</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => handleTogglePublish(tpl)}
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.cls}`}
                            title="Nhấn để chuyển nhanh giữa Xuất bản / Bản nháp"
                          >
                            {badge.label}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                          <Link
                            to={`/admin/templates/edit/${tpl.id}`}
                            className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                          >
                            Sửa
                          </Link>
                          <button
                            type="button"
                            onClick={() => setTemplateToDelete(tpl)}
                            className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400 transition-colors"
                          >
                            Xóa
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {filtered.length > 0 && (
            <div className="p-4 border-t border-[#E6EBF1] dark:border-[#27303E]">
              <Pagination
                currentPage={validCurrentPage}
                totalPages={totalPages}
                totalItems={filtered.length}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
              />
            </div>
          )}
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(templateToDelete)}
        title="Xác nhận xóa Template"
        message={`Bạn có chắc muốn xóa template "${templateToDelete?.title || ''}"? Hành động này sẽ ẩn template khỏi hệ thống.`}
        confirmText={isDeleting ? 'Đang xóa...' : 'Xóa Template'}
        onConfirm={confirmDelete}
        onCancel={() => setTemplateToDelete(null)}
        isDanger
      />
    </div>
  );
}

export default AdminTemplates;
