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
import ToastNotify, { useToast } from '../components/ToastNotify';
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
  const [posts, setPosts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [authors, setAuthors] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalElements, setTotalElements] = useState(0);

  // Filters
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Form & Modals
  const [form, setForm] = useState<any>(emptyForm);
  const [tagInput, setTagInput] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor');
  const [postToDelete, setPostToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);

  // Preview Post Modal
  const [previewPost, setPreviewPost] = useState<any>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { notify, showNotify, closeNotify } = useToast();

  useEffect(() => {
    const handleClickOutside = () => {
      setOpenDropdownId(null);
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const loadData = (page = 0, size = pageSize, kw = keyword, st = statusFilter, cat = categoryFilter) => {
    setLoading(true);
    const params = {
      page,
      size,
      keyword: kw.trim() || undefined,
      status: st || undefined,
      categoryId: cat || undefined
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

  // Debounced search when keyword, statusFilter, or categoryFilter changes
  const isFirstMount = useRef(true);
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      loadData(0, pageSize, keyword, statusFilter, categoryFilter);
      return;
    }
    const timer = setTimeout(() => {
      loadData(0, pageSize, keyword, statusFilter, categoryFilter);
    }, 300);
    return () => clearTimeout(timer);
  }, [keyword, statusFilter, categoryFilter]);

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

  const handleOpenEdit = (post: any) => {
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
          tagNames: (p.tags || []).map((t: any) => t.name),
          relatedPostIds: (p.relatedPosts || []).map((rp: any) => rp.id)
        });
        setTagInput('');
        setActiveTab('editor');
        setShowModal(true);
      })
      .catch(() => showNotify('Không thể tải chi tiết bài viết.', 'error'))
      .finally(() => setLoading(false));
  };

  const handlePreviewPost = (post: any) => {
    setPreviewLoading(true);
    setPreviewPost(post);
    getAdminBlogPost(post.id)
      .then((res) => {
        setPreviewPost(res.data);
      })
      .catch(() => {
        showNotify('Không thể tải toàn bộ nội dung bài viết.', 'error');
      })
      .finally(() => setPreviewLoading(false));
  };

  const handleUploadImage = async (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const data = await uploadBlogImage(file);
      setForm((prev: any) => ({ ...prev, thumbnailUrl: data.url }));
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
      setForm((prev: any) => ({ ...prev, tagNames: [...prev.tagNames, cleanTag] }));
    }
    setTagInput('');
  };

  const handleRemoveTag = (tagName: string) => {
    setForm((prev: any) => ({
      ...prev,
      tagNames: prev.tagNames.filter((t: string) => t !== tagName)
    }));
  };

  const handleSubmitForm = async (e: any) => {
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
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Có lỗi xảy ra khi lưu bài viết.';
      showNotify(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatusChange = async (post: any, newStatus: string) => {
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
    } catch (err: any) {
      showNotify(err.response?.data?.message || 'Không thể xóa bài viết.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const statusBadge = (st: string, showArrow = false) => {
    switch (st) {
      case 'published':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
            Đã xuất bản
            {showArrow && (
              <svg className="w-3 h-3 text-emerald-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            )}
          </span>
        );
      case 'archived':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-gray-50 text-gray-700 border border-gray-200 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-400 shrink-0"></span>
            Lưu trữ
            {showArrow && (
              <svg className="w-3 h-3 text-gray-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            )}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0"></span>
            Bản nháp
            {showArrow && (
              <svg className="w-3 h-3 text-amber-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            )}
          </span>
        );
    }
  };

  return (
    <main className="container py-10">
      {/* Header chuẩn Product Management */}
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div>
          <h1 className="section-title text-3xl mb-1">Blog Management</h1>
          <p className="text-gray-500 mb-0">Quản lý danh sách và nội dung bài viết tin tức.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/blog/categories"
            className="px-4 py-2 rounded-xl font-medium border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors text-sm"
          >
            Quản lý Danh mục
          </Link>
          <Link
            to="/admin/blog/authors"
            className="px-4 py-2 rounded-xl font-medium border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors text-sm"
          >
            Quản lý Tác giả
          </Link>
          <button
            onClick={handleOpenAdd}
            className="px-4 py-2 rounded-xl font-medium bg-primary hover:bg-primary-hover text-white transition-colors text-sm"
          >
            + Add Post
          </button>
        </div>
      </div>

      <ToastNotify notify={notify} onClose={closeNotify} />

      {/* Thống kê tinh gọn, nhã nhặn */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100/80">
            <div className="text-xs font-medium text-gray-500">Tổng bài viết</div>
            <div className="text-2xl font-bold text-gray-900 mt-1">{stats.totalPosts}</div>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100/80">
            <div className="text-xs font-medium text-gray-500">Đã xuất bản</div>
            <div className="text-2xl font-bold text-emerald-600 mt-1">{stats.publishedPosts}</div>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100/80">
            <div className="text-xs font-medium text-gray-500">Bản nháp</div>
            <div className="text-2xl font-bold text-amber-500 mt-1">{stats.draftPosts}</div>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100/80">
            <div className="text-xs font-medium text-gray-500">Tổng lượt xem</div>
            <div className="text-2xl font-bold text-sky-600 mt-1">
              {Number(stats.totalViews || 0).toLocaleString('vi-VN')}
            </div>
          </div>
        </div>
      )}

      {/* Search & Filter Box chuẩn Product Management */}
      <div className="bg-white rounded-2xl border-0 shadow-sm mb-6">
        <div className="p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
            <label className="block text-sm font-medium text-gray-700">Search blog posts</label>
            {(keyword || categoryFilter || statusFilter) && (
              <button
                type="button"
                onClick={() => {
                  setKeyword('');
                  setCategoryFilter('');
                  setStatusFilter('');
                }}
                className="text-xs text-primary hover:underline font-medium self-start sm:self-auto"
              >
                Đặt lại bộ lọc
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6">
              <input
                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm theo tiêu đề bài viết, slug hoặc từ khóa..."
              />
            </div>
            <div className="md:col-span-3">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="">Tất cả danh mục</option>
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
                <option value="">Tất cả trạng thái</option>
                <option value="published">Đã xuất bản (Published)</option>
                <option value="draft">Bản nháp (Draft)</option>
                <option value="archived">Lưu trữ (Archived)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Table danh sách chuẩn Product Management */}
      {loading ? (
        <Loading />
      ) : (
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto custom-brand-scrollbar">
            <table className="w-full min-w-[900px] text-sm text-left align-middle">
              <thead className="bg-gray-50 text-gray-700 border-b border-gray-200 whitespace-nowrap">
                <tr>
                  <th style={{ width: '40px' }} className="px-3 py-3 text-center font-semibold">
                    #
                  </th>
                  <th style={{ width: '68px' }} className="px-3 py-3 font-semibold">Image</th>
                  <th className="px-3 py-3 font-semibold min-w-[180px] max-w-[260px]">Post</th>
                  <th className="px-3 py-3 font-semibold">Category</th>
                  <th className="px-3 py-3 font-semibold">Author</th>
                  <th className="px-3 py-3 font-semibold">Views / Shares</th>
                  <th className="px-3 py-3 font-semibold">Status / Date</th>
                  <th
                    style={{ width: '160px' }}
                    className="py-3 pl-2 pr-5 font-semibold text-right whitespace-nowrap sticky right-0 bg-gray-50 z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.06)]"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {posts.map((post, idx) => (
                  <tr key={post.id} className="hover:bg-gray-50/80 transition-colors group">
                    {/* 1. STT # */}
                    <td className="px-3 py-3 text-center text-gray-400 text-xs font-semibold whitespace-nowrap">
                      {currentPage * pageSize + idx + 1}
                    </td>

                    {/* 2. Image: Dùng class admin-thumb vuông 56x56 */}
                    <td className="px-3 py-3 whitespace-nowrap">
                      <img
                        className="admin-thumb"
                        src={resolveImageUrl(post.thumbnailUrl) || 'https://placehold.co/60x60?text=No+Img'}
                        alt={post.title}
                        onError={(e: any) => {
                          e.target.onerror = null;
                          e.target.src = 'https://placehold.co/60x60?text=No+Img';
                        }}
                      />
                    </td>

                    {/* 3. Post Info */}
                    <td className="px-3 py-3 min-w-[180px] max-w-[260px]">
                      <div className="font-semibold text-gray-900 line-clamp-1 break-words" title={post.title}>
                        {post.title}
                      </div>
                      <div className="text-xs text-gray-500 truncate max-w-full" title={post.slug}>
                        Slug: {post.slug || '—'}
                      </div>
                      {post.tags && post.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {post.tags.slice(0, 3).map((t: any) => (
                            <span
                              key={t.id}
                              className="inline-block px-1.5 py-0.2 rounded bg-gray-100 text-gray-600 text-[10px]"
                            >
                              #{t.name}
                            </span>
                          ))}
                          {post.tags.length > 3 && (
                            <span className="text-[10px] text-gray-400">+{post.tags.length - 3}</span>
                          )}
                        </div>
                      )}
                    </td>

                    {/* 4. Category */}
                    <td className="px-3 py-3 whitespace-nowrap">
                      {post.category?.name ? (
                        <span className="inline-block px-2.5 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-800 border border-gray-200">
                          {post.category.name}
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>

                    {/* 5. Author */}
                    <td className="px-3 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {post.author?.avatarUrl ? (
                          <img
                            src={resolveImageUrl(post.author.avatarUrl)}
                            alt={post.author.name}
                            className="w-6 h-6 rounded-full object-cover border border-gray-200 shrink-0"
                          />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-[10px] text-gray-600 font-semibold shrink-0">
                            {(post.author?.name || 'A')[0]}
                          </div>
                        )}
                        <span className="text-xs text-gray-700 font-medium truncate max-w-[110px]">
                          {post.author?.name || 'Admin'}
                        </span>
                      </div>
                    </td>

                    {/* 6. Views / Shares */}
                    <td className="px-3 py-3 whitespace-nowrap">
                      <div className="font-semibold text-gray-900 text-xs">
                        {post.viewCount || 0} views
                      </div>
                      <div className="text-xs text-gray-500">
                        {post.shareCount || 0} shares
                      </div>
                    </td>

                    {/* 7. Status & Published Date */}
                    <td className="px-3 py-3 whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <div className="relative inline-block" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => setOpenDropdownId((prev) => (prev === post.id ? null : post.id))}
                            className="cursor-pointer focus:outline-none block"
                          >
                            {statusBadge(post.status, true)}
                          </button>
                          {openDropdownId === post.id && (
                            <ul className="absolute left-0 mt-1 w-44 bg-white rounded-xl shadow-lg border border-gray-200 py-1.5 z-30 list-none m-0">
                              <li>
                                <button
                                  type="button"
                                  className="w-full text-left px-3.5 py-1.5 text-xs text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                                  onClick={() => handleQuickStatusChange(post, 'published')}
                                >
                                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                                  Xuất bản (Published)
                                </button>
                              </li>
                              <li>
                                <button
                                  type="button"
                                  className="w-full text-left px-3.5 py-1.5 text-xs text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                                  onClick={() => handleQuickStatusChange(post, 'draft')}
                                >
                                  <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                                  Bản nháp (Draft)
                                </button>
                              </li>
                              <li>
                                <button
                                  type="button"
                                  className="w-full text-left px-3.5 py-1.5 text-xs text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                                  onClick={() => handleQuickStatusChange(post, 'archived')}
                                >
                                  <span className="w-2 h-2 rounded-full bg-gray-400"></span>
                                  Lưu trữ (Archived)
                                </button>
                              </li>
                            </ul>
                          )}
                        </div>
                        <span className="text-[11px] text-gray-500 whitespace-nowrap pl-0.5">
                          {post.publishedAt ? new Date(post.publishedAt).toLocaleDateString('vi-VN') : '—'}
                        </span>
                      </div>
                    </td>

                    {/* 8. Actions chuẩn View, Edit, Delete như Product - Cố định sticky bên phải */}
                    <td className="py-3 pl-2 pr-5 text-right whitespace-nowrap sticky right-0 bg-white group-hover:bg-[#f9fafb] z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.06)]">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          className="px-2.5 py-1 text-xs font-medium rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors"
                          onClick={() => handlePreviewPost(post)}
                        >
                          View
                        </button>
                        <button
                          type="button"
                          className="px-2.5 py-1 text-xs font-medium rounded-xl border border-primary text-primary hover:bg-primary hover:text-white transition-colors"
                          onClick={() => handleOpenEdit(post)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="px-2.5 py-1 text-xs font-medium rounded-xl border border-red-500 text-red-600 hover:bg-red-600 hover:text-white transition-colors"
                          onClick={() => setPostToDelete(post)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {posts.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-10 text-gray-500">
                      Không tìm thấy bài viết nào phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalElements > 0 && (
            <div className="border-t border-gray-100 p-4 bg-white">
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
      )}

      {/* Modal View / Preview Bài Viết */}
      {previewPost && (
        <div
          className="fixed inset-0 flex items-center justify-center p-3 md:p-6"
          tabIndex={-1}
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', overflowY: 'auto', zIndex: 1055 }}
        >
          <div className="w-full max-w-4xl my-auto">
            <div
              className="bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden"
              style={{ maxHeight: 'calc(100vh - 4rem)' }}
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 shrink-0">
                <div className="flex items-center gap-3">
                  <h5 className="text-lg font-bold text-gray-900 mb-0">Xem trước bài viết</h5>
                  {statusBadge(previewPost.status)}
                </div>
                <button
                  type="button"
                  className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
                  onClick={() => setPreviewPost(null)}
                >
                  ✕
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4">
                {previewLoading ? (
                  <div className="py-12 text-center">
                    <Loading message="Đang tải nội dung bài viết..." />
                  </div>
                ) : (
                  <>
                    {/* Header info */}
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        {previewPost.category && (
                          <span className="inline-block px-2.5 py-0.5 rounded-md text-xs font-medium bg-blue-50 text-blue-700">
                            {previewPost.category.name}
                          </span>
                        )}
                        <span className="text-xs text-gray-400">•</span>
                        <span className="text-xs text-gray-500">
                          {previewPost.publishedAt
                            ? new Date(previewPost.publishedAt).toLocaleDateString('vi-VN', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                              })
                            : 'Chưa xuất bản'}
                        </span>
                        <span className="text-xs text-gray-400">•</span>
                        <span className="text-xs text-gray-500">{previewPost.readMinutes || 5} phút đọc</span>
                      </div>
                      <h2 className="text-2xl font-bold text-gray-900 mb-2">{previewPost.title}</h2>
                      <div className="text-xs text-gray-400">Đường dẫn: /{previewPost.slug}</div>
                    </div>

                    {/* Author bar */}
                    <div className="flex items-center gap-3 py-3 border-y border-gray-100">
                      {previewPost.author?.avatarUrl ? (
                        <img
                          src={resolveImageUrl(previewPost.author.avatarUrl)}
                          alt={previewPost.author.name}
                          className="w-10 h-10 rounded-full object-cover border border-gray-200"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-sm font-semibold text-gray-600">
                          {(previewPost.author?.name || 'A')[0]}
                        </div>
                      )}
                      <div>
                        <div className="text-sm font-semibold text-gray-800">
                          {previewPost.author?.name || 'Admin'}
                        </div>
                        <div className="text-xs text-gray-500">
                          {previewPost.viewCount || 0} lượt xem • {previewPost.shareCount || 0} chia sẻ
                        </div>
                      </div>
                    </div>

                    {/* Excerpt */}
                    {previewPost.excerpt && (
                      <div className="p-4 bg-gray-50 rounded-xl text-gray-700 italic border-l-4 border-primary text-sm">
                        {previewPost.excerpt}
                      </div>
                    )}

                    {/* Thumbnail */}
                    {previewPost.thumbnailUrl && (
                      <div className="rounded-xl overflow-hidden border border-gray-100">
                        <img
                          src={resolveImageUrl(previewPost.thumbnailUrl)}
                          alt={previewPost.title}
                          className="w-full max-h-96 object-cover"
                        />
                      </div>
                    )}

                    {/* Content */}
                    <div
                      className="blog-content-preview prose max-w-none text-gray-800 pt-2"
                      dangerouslySetInnerHTML={{ __html: previewPost.content || '' }}
                    />

                    {/* Tags */}
                    {previewPost.tags && previewPost.tags.length > 0 && (
                      <div className="pt-4 border-t border-gray-100 flex flex-wrap gap-2">
                        {previewPost.tags.map((t: any) => (
                          <span
                            key={t.id}
                            className="px-2.5 py-1 rounded-lg text-xs font-medium bg-gray-100 text-gray-700"
                          >
                            #{t.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-gray-200 shrink-0 bg-white">
                <button
                  type="button"
                  className="px-4 py-2 text-sm font-medium rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors"
                  onClick={() => setPreviewPost(null)}
                >
                  Đóng
                </button>
                <button
                  type="button"
                  className="px-4 py-2 text-sm font-medium rounded-xl bg-primary hover:bg-primary-hover text-white transition-colors"
                  onClick={() => {
                    const postToEdit = previewPost;
                    setPreviewPost(null);
                    handleOpenEdit(postToEdit);
                  }}
                >
                  Chỉnh sửa bài này
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
                <h5 className="text-lg font-bold text-gray-900 mb-0">
                  {editingId ? 'Chỉnh sửa bài viết' : 'Thêm bài viết mới'}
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
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm"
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
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm"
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
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm"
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
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm"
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
                    <div className="flex items-center border border-gray-300 rounded-xl overflow-hidden bg-white focus-within:ring-2 focus-within:ring-primary/25 focus-within:border-primary text-sm">
                      <input
                        type="number"
                        className="w-full px-3 py-2 bg-white text-gray-900 focus:outline-none"
                        min="1"
                        max="120"
                        value={form.readMinutes}
                        onChange={(e) => setForm({ ...form, readMinutes: e.target.value })}
                      />
                      <span className="px-3 py-2 bg-gray-50 text-gray-500 text-xs border-l border-gray-300">
                        phút
                      </span>
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Trạng thái</label>
                    <select
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm"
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
                        className="w-full px-3 py-2 bg-white text-gray-900 focus:outline-none text-sm"
                        placeholder="Dán URL ảnh hoặc chọn file tải lên..."
                        value={form.thumbnailUrl}
                        onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
                      />
                      <label className="px-3.5 py-2 bg-gray-50 hover:bg-gray-100 text-gray-700 text-sm font-medium border-l border-gray-300 cursor-pointer whitespace-nowrap mb-0">
                        {uploading ? 'Đang tải...' : 'Tải lên'}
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
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm"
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
                          className="rounded-lg object-cover"
                          style={{ width: '120px', height: '70px' }}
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
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm"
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
                      {form.tagNames.map((tag: string) => (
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
                          Soạn thảo (CKEditor 5)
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
                          Xem trước giao diện
                        </button>
                      </div>
                    </div>

                    {activeTab === 'editor' ? (
                      <RichTextEditor
                        value={form.content}
                        onChange={(content) => setForm((prev: any) => ({ ...prev, content }))}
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
                  className="px-4 py-2 text-sm font-medium rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors"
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
                  {saving ? 'Đang lưu...' : editingId ? 'Cập nhật bài viết' : 'Đăng bài viết'}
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
        confirmText="Xác nhận xóa"
        cancelText="Hủy bỏ"
        loading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => setPostToDelete(null)}
      />
    </main>
  );
}

export default AdminBlogPosts;
