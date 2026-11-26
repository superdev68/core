import { useEffect, useRef, useState } from 'react';
import { Link } from '../lib/router';
import {
  createBlogPost,
  deleteBlogPost,
  getAdminBlogAuthors,
  getAdminBlogCategories,
  getAdminBlogPost,
  getAdminBlogPosts,
  getAdminBlogStats,
  resolveImageUrl,
  updateBlogPost,
  updateBlogPostStatus,
  uploadBlogImage
} from '../services/api';
import Loading from '../components/Loading';
import ToastNotify from '../components/ToastNotify';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';
import RichTextEditor from '../components/RichTextEditor';

const emptyForm = {
  title: '',
  slug: '',
  categoryId: '',
  authorId: '',
  excerpt: '',
  content: '',
  thumbnailUrl: '',
  readMinutes: 5,
  status: 'draft',
  publishedAt: '',
  tagNames: [],
  relatedPostIds: []
};

function AdminBlogPosts() {
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [stats, setStats] = useState(null);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalElements, setTotalElements] = useState(0);

  // Filters
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Form & Modal
  const [form, setForm] = useState<any>(emptyForm);
  const [tagInput, setTagInput] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState('editor'); // 'editor' | 'preview'
  const [postToDelete, setPostToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState(null);

  // States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notify, setNotify] = useState(null);
  const toastTimeoutRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = () => {
      setOpenDropdownId(null);
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const showNotify = (message, type = 'success') => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setNotify({ id: Date.now(), message, type });
    toastTimeoutRef.current = setTimeout(() => setNotify(null), 3500);
  };

  const loadData = (page = 0, size = pageSize) => {
    setLoading(true);
    const params = {
      page,
      size,
      keyword: keyword || undefined,
      status: statusFilter || undefined,
      categoryId: categoryFilter || undefined
    };

    Promise.allSettled([
      getAdminBlogPosts(params),
      getAdminBlogCategories(),
      getAdminBlogAuthors(),
      getAdminBlogStats()
    ])
      .then(([postsRes, catsRes, authorsRes, statsRes]) => {
        if (postsRes.status === 'fulfilled') {
          setPosts(postsRes.value.data.content || []);
          setTotalPages(postsRes.value.data.totalPages || 1);
          setCurrentPage(postsRes.value.data.number || 0);
          setTotalElements(postsRes.value.data.totalElements || 0);
        } else {
          showNotify('Không thể tải dữ liệu bài viết blog.', 'error');
        }
        if (catsRes.status === 'fulfilled') {
          setCategories(catsRes.value.data || []);
        }
        if (authorsRes.status === 'fulfilled') {
          setAuthors(authorsRes.value.data || []);
        }
        if (statsRes.status === 'fulfilled') {
          setStats(statsRes.value.data || null);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData(0);
  }, [statusFilter, categoryFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadData(0);
  };

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      categoryId: categories.length > 0 ? categories[0].id : '',
      authorId: authors.length > 0 ? authors[0].id : ''
    });
    setTagInput('');
    setActiveTab('editor');
    setShowModal(true);
  };

  const handleOpenEdit = (post) => {
    setEditingId(post.id);
    setLoading(true);
    getAdminBlogPost(post.id)
      .then((res) => {
        const p = res.data;
        setForm({
          title: p.title || '',
          slug: p.slug || '',
          categoryId: p.category?.id || '',
          authorId: p.author?.id || '',
          excerpt: p.excerpt || '',
          content: p.content || '',
          thumbnailUrl: p.thumbnailUrl || '',
          readMinutes: p.readMinutes || 5,
          status: p.status || 'draft',
          publishedAt: p.publishedAt ? p.publishedAt.substring(0, 16) : '',
          tagNames: (p.tags || []).map((t) => t.name),
          relatedPostIds: (p.relatedPosts || []).map((rp) => rp.id)
        });
        setTagInput('');
        setActiveTab('editor');
        setShowModal(true);
      })
      .catch(() => showNotify('Không thể tải chi tiết bài viết.', 'error'))
      .finally(() => setLoading(false));
  };

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const data = await uploadBlogImage(file);
      setForm((prev) => ({ ...prev, thumbnailUrl: data.url }));
      showNotify('Tải ảnh đại diện lên thành công!');
    } catch {
      showNotify('Tải ảnh thất bại.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleAddTag = () => {
    if (!tagInput.trim()) return;
    const cleanTag = tagInput.trim();
    if (!form.tagNames.includes(cleanTag)) {
      setForm((prev) => ({ ...prev, tagNames: [...prev.tagNames, cleanTag] }));
    }
    setTagInput('');
  };

  const handleRemoveTag = (tagName) => {
    setForm((prev) => ({
      ...prev,
      tagNames: prev.tagNames.filter((t) => t !== tagName)
    }));
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showNotify('Vui lòng nhập tiêu đề bài viết.', 'error');
      return;
    }
    if (!form.categoryId) {
      showNotify('Vui lòng chọn danh mục bài viết.', 'error');
      return;
    }
    const rawText = form.content ? form.content.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, '').trim() : '';
    if (!form.content || (!rawText && !form.content.includes('<img') && !form.content.includes('<iframe'))) {
      showNotify('Vui lòng nhập nội dung bài viết.', 'error');
      return;
    }

    setSaving(true);
    const payload = {
      ...form,
      categoryId: Number(form.categoryId),
      authorId: form.authorId ? Number(form.authorId) : null,
      readMinutes: Number(form.readMinutes) || 5,
      publishedAt: form.publishedAt ? form.publishedAt + ':00' : null
    };

    try {
      if (editingId) {
        await updateBlogPost(editingId, payload);
        showNotify('Cập nhật bài viết thành công!');
      } else {
        await createBlogPost(payload);
        showNotify('Tạo bài viết mới thành công!');
      }
      setShowModal(false);
      loadData(currentPage);
    } catch (err) {
      const msg = err.response?.data?.message || 'Có lỗi xảy ra khi lưu bài viết.';
      showNotify(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatusChange = async (post, newStatus) => {
    setOpenDropdownId(null);
    try {
      await updateBlogPostStatus(post.id, newStatus);
      showNotify(`Đã chuyển trạng thái sang "${newStatus}".`);
      loadData(currentPage);
    } catch {
      showNotify('Không thể cập nhật trạng thái.', 'error');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!postToDelete) return;
    setIsDeleting(true);
    try {
      await deleteBlogPost(postToDelete.id);
      showNotify('Đã xóa bài viết thành công!');
      setPostToDelete(null);
      loadData(currentPage);
    } catch (err) {
      showNotify(err.response?.data?.message || 'Không thể xóa bài viết.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const statusBadge = (st) => {
    switch (st) {
      case 'published':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-600 text-white">
            Đã xuất bản
          </span>
        );
      case 'archived':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-gray-500 text-white">
            Lưu trữ
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-amber-400 text-gray-900">
            Bản nháp
          </span>
        );
    }
  };

  return (
    <main className="w-full py-6 px-4 lg:px-10">
      <ToastNotify notify={notify} />

      {/* Header & Subnav */}
      <div className="flex flex-wrap justify-between items-center mb-6 gap-3">
        <div>
          <h1 className="text-2xl font-bold mb-1">Quản lý Blog & Tin tức</h1>
          <nav aria-label="breadcrumb">
            <ol className="flex items-center gap-1.5 mb-0 text-xs text-gray-500 list-none p-0">
              <li>
                <Link to="/admin" className="text-primary hover:underline">
                  Admin
                </Link>
              </li>
              <li>/</li>
              <li className="text-gray-600">Bài viết blog</li>
            </ol>
          </nav>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/blog/categories"
            className="px-3.5 py-2 text-sm font-medium rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors"
          >
            📁 Quản lý Danh mục
          </Link>
          <Link
            to="/admin/blog/authors"
            className="px-3.5 py-2 text-sm font-medium rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors"
          >
            ✍️ Quản lý Tác giả
          </Link>
          <button
            className="px-4 py-2 text-sm font-medium rounded-xl bg-primary hover:bg-primary-hover text-white transition-colors"
            onClick={handleOpenAdd}
          >
            ➕ Viết bài mới
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-6">
          <div className="bg-white rounded-2xl shadow-sm border-0 text-center p-4">
            <div className="text-gray-500 text-xs">Tổng bài viết</div>
            <div className="text-2xl font-bold text-gray-900 mt-1">{stats.totalPosts}</div>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border-0 text-center p-4">
            <div className="text-emerald-600 text-xs">Đã xuất bản</div>
            <div className="text-2xl font-bold text-emerald-600 mt-1">{stats.publishedPosts}</div>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border-0 text-center p-4">
            <div className="text-amber-500 text-xs">Bản nháp</div>
            <div className="text-2xl font-bold text-amber-500 mt-1">{stats.draftPosts}</div>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border-0 text-center p-4">
            <div className="text-sky-500 text-xs">Lượt xem</div>
            <div className="text-2xl font-bold text-sky-500 mt-1">{stats.totalViews}</div>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border-0 text-center p-4">
            <div className="text-primary text-xs">Lượt chia sẻ</div>
            <div className="text-2xl font-bold text-primary mt-1">{stats.totalShares}</div>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border-0 text-center p-4">
            <div className="text-gray-500 text-xs">Danh mục blog</div>
            <div className="text-2xl font-bold text-gray-900 mt-1">{stats.totalCategories}</div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-sm border-0 mb-6">
        <div className="p-4">
          <form className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center" onSubmit={handleSearchSubmit}>
            <div className="md:col-span-4">
              <div className="flex items-center border border-gray-300 rounded-xl bg-white overflow-hidden focus-within:ring-2 focus-within:ring-primary/25 focus-within:border-primary">
                <span className="px-3 py-2 bg-white text-gray-400">🔍</span>
                <input
                  type="text"
                  className="w-full pr-3 py-2 bg-white text-gray-900 focus:outline-none text-sm"
                  placeholder="Tìm theo tiêu đề, slug..."
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>
            </div>
            <div className="md:col-span-3">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="">-- Tất cả danh mục --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">-- Tất cả trạng thái --</option>
                <option value="published">Đã xuất bản (Published)</option>
                <option value="draft">Bản nháp (Draft)</option>
                <option value="archived">Lưu trữ (Archived)</option>
              </select>
            </div>
            <div className="md:col-span-2 flex gap-2">
              <button
                type="submit"
                className="w-full px-4 py-2 text-sm font-medium rounded-xl bg-primary hover:bg-primary-hover text-white transition-colors"
              >
                Lọc
              </button>
              {(keyword || categoryFilter || statusFilter) && (
                <button
                  type="button"
                  className="px-3 py-2 text-sm font-medium rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors"
                  onClick={() => {
                    setKeyword('');
                    setCategoryFilter('');
                    setStatusFilter('');
                  }}
                >
                  Xóa
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border-0">
        <div className="p-0">
          {loading ? (
            <div className="py-12 text-center">
              <Loading message="Đang tải danh sách bài viết..." />
            </div>
          ) : posts.length === 0 ? (
            <div className="py-12 text-center text-gray-400">
              <div className="text-4xl mb-2">📝</div>
              <h5 className="text-lg font-semibold text-gray-700">Chưa có bài viết nào phù hợp</h5>
              <p className="text-xs mb-4">Hãy tạo bài viết mới để bắt đầu xây dựng nội dung cho blog!</p>
              <button
                className="px-3.5 py-2 text-sm font-medium rounded-xl bg-primary hover:bg-primary-hover text-white transition-colors"
                onClick={handleOpenAdd}
              >
                Tạo bài viết đầu tiên
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left align-middle">
                <thead className="bg-gray-50 text-gray-700 border-b border-gray-200">
                  <tr>
                    <th style={{ width: '80px' }} className="px-4 py-3 font-semibold">Ảnh</th>
                    <th className="px-4 py-3 font-semibold">Tiêu đề & Slug</th>
                    <th className="px-4 py-3 font-semibold">Danh mục</th>
                    <th className="px-4 py-3 font-semibold">Tác giả</th>
                    <th className="px-4 py-3 font-semibold text-center">Lượt xem / Share</th>
                    <th className="px-4 py-3 font-semibold">Trạng thái</th>
                    <th className="px-4 py-3 font-semibold">Ngày đăng</th>
                    <th className="px-4 py-3 font-semibold text-right" style={{ width: '150px' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {posts.map((post) => (
                    <tr key={post.id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="px-4 py-3">
                        <img
                          src={resolveImageUrl(post.thumbnailUrl) || 'https://via.placeholder.com/80x60?text=No+Image'}
                          alt={post.title}
                          className="rounded-lg object-cover"
                          style={{ width: '70px', height: '48px', objectFit: 'cover' }}
                          onError={(e: any) => {
                            e.target.src = 'https://via.placeholder.com/80x60?text=No+Image';
                          }}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-gray-900 truncate" style={{ maxWidth: '320px' }}>
                          {post.title}
                        </div>
                        <div className="text-gray-400 text-xs truncate" style={{ maxWidth: '320px' }}>
                          /{post.slug}
                        </div>
                        {post.tags && post.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {post.tags.map((t) => (
                              <span
                                key={t.id}
                                className="inline-block px-1.5 py-0.5 rounded bg-gray-100 text-gray-800 border border-gray-200"
                                style={{ fontSize: '10px' }}
                              >
                                #{t.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-block px-2.5 py-0.5 rounded-md text-xs font-medium bg-sky-50 text-sky-800">
                          {post.category?.name || 'Chưa phân loại'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {post.author?.avatarUrl ? (
                            <img
                              src={resolveImageUrl(post.author.avatarUrl)}
                              alt={post.author.name}
                              className="rounded-full"
                              style={{ width: '24px', height: '24px', objectFit: 'cover' }}
                            />
                          ) : (
                            <span className="text-gray-400 text-xs">👤</span>
                          )}
                          <span className="text-xs text-gray-700">{post.author?.name || 'Ẩn danh'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="text-xs text-gray-500 mr-2" title="Lượt xem">
                          👁️ {post.viewCount || 0}
                        </span>
                        <span className="text-xs text-gray-500" title="Lượt chia sẻ">
                          🔗 {post.shareCount || 0}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div
                          className="relative inline-block"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            className="p-0 bg-transparent border-0 inline-flex items-center gap-1 cursor-pointer"
                            type="button"
                            onClick={() =>
                              setOpenDropdownId((prev) => (prev === post.id ? null : post.id))
                            }
                          >
                            {statusBadge(post.status)}
                            <svg className="w-3 h-3 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                          {openDropdownId === post.id && (
                            <ul className="absolute left-0 mt-1 w-44 bg-white rounded-xl shadow-lg border border-gray-200 py-1 z-30 list-none m-0">
                              <li>
                                <button
                                  type="button"
                                  className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100"
                                  onClick={() => handleQuickStatusChange(post, 'published')}
                                >
                                  ✅ Xuất bản ngay
                                </button>
                              </li>
                              <li>
                                <button
                                  type="button"
                                  className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100"
                                  onClick={() => handleQuickStatusChange(post, 'draft')}
                                >
                                  ⏳ Chuyển thành nháp
                                </button>
                              </li>
                              <li>
                                <button
                                  type="button"
                                  className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100"
                                  onClick={() => handleQuickStatusChange(post, 'archived')}
                                >
                                  📦 Lưu trữ (Ẩn)
                                </button>
                              </li>
                            </ul>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">
                        {post.publishedAt ? new Date(post.publishedAt).toLocaleDateString('vi-VN') : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          className="px-2.5 py-1.5 text-xs rounded-xl border border-primary text-primary hover:bg-primary hover:text-white mr-1 transition-colors"
                          onClick={() => handleOpenEdit(post)}
                          title="Chỉnh sửa"
                        >
                          ✏️
                        </button>
                        <button
                          className="px-2.5 py-1.5 text-xs rounded-xl border border-red-500 text-red-600 hover:bg-red-600 hover:text-white transition-colors"
                          onClick={() => setPostToDelete(post)}
                          title="Xóa bài viết"
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {totalElements > 0 && (
          <div className="bg-white border-t border-gray-100 p-4 rounded-b-2xl">
            <Pagination
              currentPage={currentPage + 1}
              totalItems={totalElements}
              totalPages={totalPages}
              pageSize={pageSize}
              onPageChange={(p) => loadData(p - 1, pageSize)}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                loadData(0, newSize);
              }}
              pageSizeOptions={[5, 10, 20, 50]}
              itemLabel="bài viết"
            />
          </div>
        )}
      </div>

      {/* Modal Thêm / Sửa bài viết */}
      {showModal && (
        <div
          className="fixed inset-0 flex items-center justify-center p-3 md:p-4"
          tabIndex={-1}
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', overflowY: 'auto', zIndex: 1055 }}
        >
          <div className="w-full max-w-6xl my-3 md:my-4">
            <form
              className="bg-white rounded-2xl shadow-xl flex flex-col overflow-hidden"
              onSubmit={handleSubmitForm}
              style={{ maxHeight: 'calc(100vh - 3rem)' }}
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 shrink-0">
                <h5 className="text-lg font-bold mb-0">
                  {editingId ? '✏️ Chỉnh sửa bài viết' : '➕ Tạo bài viết mới'}
                </h5>
                <button
                  type="button"
                  className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                >
                  ✕
                </button>
              </div>

              <div className="p-6 overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  {/* Tiêu đề & Slug */}
                  <div className="md:col-span-8">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Tiêu đề bài viết <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                      placeholder="VD: Đánh giá chi tiết MacBook Pro M3..."
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="md:col-span-4">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Đường dẫn tĩnh (Slug)
                    </label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                      placeholder="Tự động tạo nếu để trống"
                      value={form.slug}
                      onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    />
                  </div>

                  {/* Danh mục & Tác giả */}
                  <div className="md:col-span-4">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Danh mục <span className="text-red-600">*</span>
                    </label>
                    <select
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                      value={form.categoryId}
                      onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                      required
                    >
                      <option value="">-- Chọn danh mục --</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-4">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tác giả</label>
                    <select
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                      value={form.authorId}
                      onChange={(e) => setForm({ ...form, authorId: e.target.value })}
                    >
                      <option value="">-- Chọn tác giả --</option>
                      {authors.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Thời gian đọc</label>
                    <div className="flex items-center border border-gray-300 rounded-xl overflow-hidden bg-white focus-within:ring-2 focus-within:ring-primary/25 focus-within:border-primary">
                      <input
                        type="number"
                        className="w-full px-3 py-2 bg-white text-gray-900 focus:outline-none"
                        min="1"
                        max="120"
                        value={form.readMinutes}
                        onChange={(e) => setForm({ ...form, readMinutes: e.target.value })}
                      />
                      <span className="px-3 py-2 bg-gray-50 text-gray-500 text-sm border-l border-gray-300">
                        phút
                      </span>
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Trạng thái</label>
                    <select
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                    >
                      <option value="draft">Bản nháp</option>
                      <option value="published">Xuất bản</option>
                      <option value="archived">Lưu trữ</option>
                    </select>
                  </div>

                  {/* Thumbnail URL & Upload */}
                  <div className="md:col-span-8">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Ảnh đại diện (Thumbnail)
                    </label>
                    <div className="flex items-center border border-gray-300 rounded-xl overflow-hidden bg-white focus-within:ring-2 focus-within:ring-primary/25 focus-within:border-primary">
                      <input
                        type="text"
                        className="w-full px-3 py-2 bg-white text-gray-900 focus:outline-none"
                        placeholder="Dán URL ảnh hoặc chọn file tải lên..."
                        value={form.thumbnailUrl}
                        onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
                      />
                      <label className="px-3.5 py-2 bg-gray-50 hover:bg-gray-100 text-gray-700 text-sm font-medium border-l border-gray-300 cursor-pointer whitespace-nowrap mb-0">
                        {uploading ? 'Đang tải...' : '📁 Tải lên'}
                        <input
                          type="file"
                          hidden
                          accept="image/*"
                          onChange={handleUploadImage}
                          disabled={uploading}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="md:col-span-4">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Ngày xuất bản</label>
                    <input
                      type="datetime-local"
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                      value={form.publishedAt}
                      onChange={(e) => setForm({ ...form, publishedAt: e.target.value })}
                    />
                  </div>

                  {/* Preview Thumbnail nếu có */}
                  {form.thumbnailUrl && (
                    <div className="md:col-span-12">
                      <div className="flex items-center gap-3 p-2.5 bg-gray-50 rounded-xl">
                        <img
                          src={resolveImageUrl(form.thumbnailUrl)}
                          alt="Preview thumbnail"
                          className="rounded-lg"
                          style={{ width: '120px', height: '70px', objectFit: 'cover' }}
                        />
                        <div className="text-xs text-gray-500">
                          Ảnh đại diện hiển thị ở danh sách bài viết và đầu trang chi tiết.
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Tóm tắt */}
                  <div className="md:col-span-12">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Tóm tắt ngắn (Excerpt)
                    </label>
                    <textarea
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                      rows={2}
                      placeholder="Một vài câu mô tả ngắn gọn về bài viết để thu hút người đọc..."
                      value={form.excerpt}
                      onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                    ></textarea>
                  </div>

                  {/* Tags */}
                  <div className="md:col-span-12">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Thẻ Tags</label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {form.tagNames.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-blue-50 text-blue-800"
                        >
                          #{tag}
                          <button
                            type="button"
                            className="text-blue-600 hover:text-blue-900 font-bold"
                            onClick={() => handleRemoveTag(tag)}
                          >
                            ✕
                          </button>
                        </span>
                      ))}
                    </div>
                    <div
                      className="flex items-center border border-gray-300 rounded-xl overflow-hidden bg-white"
                      style={{ maxWidth: '350px' }}
                    >
                      <input
                        type="text"
                        className="w-full px-3 py-1.5 text-sm bg-white text-gray-900 focus:outline-none"
                        placeholder="Nhập thẻ tag và bấm Thêm..."
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddTag();
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="px-3 py-1.5 text-sm font-medium bg-gray-50 hover:bg-gray-100 text-gray-700 border-l border-gray-300"
                        onClick={handleAddTag}
                      >
                        Thêm
                      </button>
                    </div>
                  </div>

                  {/* Nội dung bài viết */}
                  <div className="md:col-span-12">
                    <div className="flex flex-wrap justify-between items-center mb-2 gap-2">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-0">
                          Nội dung bài viết (Trình soạn thảo trực quan) <span className="text-red-600">*</span>
                        </label>
                        <div className="text-xs text-gray-500">
                          Soạn thảo trực quan theo chuẩn CKEditor 5: định dạng chữ, chèn ảnh, bảng biểu, liên kết, danh sách hoặc nhấn nút <code className="bg-gray-100 px-1 rounded">&lt;&gt; Source</code> để xem/sửa mã HTML.
                        </div>
                      </div>
                      <div className="inline-flex rounded-xl overflow-hidden border border-primary">
                        <button
                          type="button"
                          className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                            activeTab === 'editor'
                              ? 'bg-primary text-white'
                              : 'bg-white text-primary hover:bg-blue-50'
                          }`}
                          onClick={() => setActiveTab('editor')}
                        >
                          ✏️ Soạn thảo (CKEditor 5)
                        </button>
                        <button
                          type="button"
                          className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                            activeTab === 'preview'
                              ? 'bg-primary text-white'
                              : 'bg-white text-primary hover:bg-blue-50'
                          }`}
                          onClick={() => setActiveTab('preview')}
                        >
                          👁️ Xem trước giao diện
                        </button>
                      </div>
                    </div>

                    {activeTab === 'editor' ? (
                      <RichTextEditor
                        value={form.content}
                        onChange={(content) => setForm((prev) => ({ ...prev, content }))}
                        onImageUpload={async (file) => {
                          const data = await uploadBlogImage(file);
                          return { url: resolveImageUrl(data.url) };
                        }}
                        placeholder="Bắt đầu viết nội dung bài viết tại đây. Bạn có thể định dạng tiêu đề, bôi đậm, thêm hình ảnh, bảng biểu, danh sách trực tiếp..."
                        minHeight="420px"
                      />
                    ) : (
                      <div
                        className="border border-gray-200 rounded-xl p-6 bg-white"
                        style={{ minHeight: '420px', maxHeight: '550px', overflowY: 'auto' }}
                      >
                        {form.content ? (
                          <div
                            className="blog-content-preview"
                            dangerouslySetInnerHTML={{ __html: form.content }}
                          />
                        ) : (
                          <span className="text-gray-400 italic">Chưa có nội dung để xem trước...</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-gray-200 shrink-0 bg-white">
                <button
                  type="button"
                  className="px-4 py-2 text-sm font-medium rounded-xl bg-gray-600 hover:bg-gray-700 text-white transition-colors"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium rounded-xl bg-primary hover:bg-primary-hover text-white transition-colors disabled:opacity-60"
                  disabled={saving}
                >
                  {saving ? 'Đang lưu...' : editingId ? '💾 Cập nhật bài viết' : '🚀 Đăng bài viết'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!postToDelete}
        title="Xác nhận xóa bài viết"
        itemName={postToDelete?.title}
        confirmText="Xóa vĩnh viễn"
        cancelText="Hủy bỏ"
        loading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => setPostToDelete(null)}
      />
    </main>
  );
}

export default AdminBlogPosts;
