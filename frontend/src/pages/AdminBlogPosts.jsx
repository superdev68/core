import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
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
  const [totalElements, setTotalElements] = useState(0);

  // Filters
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Form & Modal
  const [form, setForm] = useState(emptyForm);
  const [tagInput, setTagInput] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState('editor'); // 'editor' | 'preview'
  const [postToDelete, setPostToDelete] = useState(null);

  // States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notify, setNotify] = useState(null);
  const toastTimeoutRef = useRef(null);

  const showNotify = (message, type = 'success') => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setNotify({ id: Date.now(), message, type });
    toastTimeoutRef.current = setTimeout(() => setNotify(null), 3500);
  };

  const loadData = (page = 0) => {
    setLoading(true);
    const params = {
      page,
      size: 10,
      keyword: keyword || undefined,
      status: statusFilter || undefined,
      categoryId: categoryFilter || undefined
    };

    Promise.all([
      getAdminBlogPosts(params),
      getAdminBlogCategories(),
      getAdminBlogAuthors(),
      getAdminBlogStats()
    ])
      .then(([postsRes, catsRes, authorsRes, statsRes]) => {
        setPosts(postsRes.data.content || []);
        setTotalPages(postsRes.data.totalPages || 1);
        setCurrentPage(postsRes.data.number || 0);
        setTotalElements(postsRes.data.totalElements || 0);
        setCategories(catsRes.data || []);
        setAuthors(authorsRes.data || []);
        setStats(statsRes.data || null);
      })
      .catch(() => showNotify('Không thể tải dữ liệu bài viết blog.', 'error'))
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

  const handleInsertEditorImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const data = await uploadBlogImage(file);
      const fullUrl = resolveImageUrl(data.url);
      const imgTag = `\n<img src="${fullUrl}" alt="Hình ảnh bài viết" style="width:100%; border-radius:10px; margin:16px 0;" />\n`;
      setForm((prev) => ({ ...prev, content: prev.content + imgTag }));
      showNotify('Đã chèn ảnh vào nội dung!');
    } catch {
      showNotify('Chèn ảnh thất bại.', 'error');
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
    if (!form.content.trim()) {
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
    try {
      await deleteBlogPost(postToDelete.id);
      showNotify('Đã xóa bài viết thành công!');
      setPostToDelete(null);
      loadData(currentPage);
    } catch {
      showNotify('Không thể xóa bài viết.', 'error');
    }
  };

  // Helper chèn cú pháp nhanh vào content
  const insertContentMarkup = (prefix, suffix = '') => {
    setForm((prev) => ({
      ...prev,
      content: prev.content + `\n${prefix}${suffix}\n`
    }));
  };

  const statusBadge = (st) => {
    switch (st) {
      case 'published':
        return <span className="badge bg-success">Đã xuất bản</span>;
      case 'archived':
        return <span className="badge bg-secondary">Lưu trữ</span>;
      default:
        return <span className="badge bg-warning text-dark">Bản nháp</span>;
    }
  };

  return (
    <main className="container-fluid py-4 px-lg-5">
      <ToastNotify notify={notify} />

      {/* Header & Subnav */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1">Quản lý Blog & Tin tức</h1>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0 small">
              <li className="breadcrumb-item"><Link to="/admin">Admin</Link></li>
              <li className="breadcrumb-item active">Bài viết blog</li>
            </ol>
          </nav>
        </div>
        <div className="d-flex gap-2">
          <Link to="/admin/blog/categories" className="btn btn-outline-secondary">
            📁 Quản lý Danh mục
          </Link>
          <Link to="/admin/blog/authors" className="btn btn-outline-secondary">
            ✍️ Quản lý Tác giả
          </Link>
          <button className="btn btn-primary" onClick={handleOpenAdd}>
            ➕ Viết bài mới
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="row g-3 mb-4">
          <div className="col-6 col-md-4 col-xl-2">
            <div className="card shadow-sm border-0 text-center p-3">
              <div className="text-secondary small">Tổng bài viết</div>
              <div className="fs-4 fw-bold text-dark">{stats.totalPosts}</div>
            </div>
          </div>
          <div className="col-6 col-md-4 col-xl-2">
            <div className="card shadow-sm border-0 text-center p-3">
              <div className="text-success small">Đã xuất bản</div>
              <div className="fs-4 fw-bold text-success">{stats.publishedPosts}</div>
            </div>
          </div>
          <div className="col-6 col-md-4 col-xl-2">
            <div className="card shadow-sm border-0 text-center p-3">
              <div className="text-warning small">Bản nháp</div>
              <div className="fs-4 fw-bold text-warning">{stats.draftPosts}</div>
            </div>
          </div>
          <div className="col-6 col-md-4 col-xl-2">
            <div className="card shadow-sm border-0 text-center p-3">
              <div className="text-info small">Lượt xem</div>
              <div className="fs-4 fw-bold text-info">{stats.totalViews}</div>
            </div>
          </div>
          <div className="col-6 col-md-4 col-xl-2">
            <div className="card shadow-sm border-0 text-center p-3">
              <div className="text-primary small">Lượt chia sẻ</div>
              <div className="fs-4 fw-bold text-primary">{stats.totalShares}</div>
            </div>
          </div>
          <div className="col-6 col-md-4 col-xl-2">
            <div className="card shadow-sm border-0 text-center p-3">
              <div className="text-secondary small">Danh mục blog</div>
              <div className="fs-4 fw-bold text-dark">{stats.totalCategories}</div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card shadow-sm border-0 mb-4">
        <div className="card-body p-3">
          <form className="row g-3 align-items-center" onSubmit={handleSearchSubmit}>
            <div className="col-md-4">
              <div className="input-group">
                <span className="input-group-text bg-white">🔍</span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Tìm theo tiêu đề, slug..."
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>
            </div>
            <div className="col-md-3">
              <select
                className="form-select"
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
            <div className="col-md-3">
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">-- Tất cả trạng thái --</option>
                <option value="published">Đã xuất bản (Published)</option>
                <option value="draft">Bản nháp (Draft)</option>
                <option value="archived">Lưu trữ (Archived)</option>
              </select>
            </div>
            <div className="col-md-2 d-flex gap-2">
              <button type="submit" className="btn btn-primary w-100">
                Lọc
              </button>
              {(keyword || categoryFilter || statusFilter) && (
                <button
                  type="button"
                  className="btn btn-light"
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
      <div className="card shadow-sm border-0">
        <div className="card-body p-0">
          {loading ? (
            <div className="py-5 text-center">
              <Loading message="Đang tải danh sách bài viết..." />
            </div>
          ) : posts.length === 0 ? (
            <div className="py-5 text-center text-muted">
              <div className="fs-1 mb-2">📝</div>
              <h5>Chưa có bài viết nào phù hợp</h5>
              <p className="small mb-3">Hãy tạo bài viết mới để bắt đầu xây dựng nội dung cho blog!</p>
              <button className="btn btn-primary btn-sm" onClick={handleOpenAdd}>
                Tạo bài viết đầu tiên
              </button>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: '80px' }}>Ảnh</th>
                    <th>Tiêu đề & Slug</th>
                    <th>Danh mục</th>
                    <th>Tác giả</th>
                    <th className="text-center">Lượt xem / Share</th>
                    <th>Trạng thái</th>
                    <th>Ngày đăng</th>
                    <th className="text-end" style={{ width: '150px' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {posts.map((post) => (
                    <tr key={post.id}>
                      <td>
                        <img
                          src={resolveImageUrl(post.thumbnailUrl) || 'https://via.placeholder.com/80x60?text=No+Image'}
                          alt={post.title}
                          className="rounded object-fit-cover"
                          style={{ width: '70px', height: '48px', objectFit: 'cover' }}
                          onError={(e) => {
                            e.target.src = 'https://via.placeholder.com/80x60?text=No+Image';
                          }}
                        />
                      </td>
                      <td>
                        <div className="fw-semibold text-dark text-truncate" style={{ maxWidth: '320px' }}>
                          {post.title}
                        </div>
                        <div className="text-muted small text-truncate" style={{ maxWidth: '320px' }}>
                          /{post.slug}
                        </div>
                        {post.tags && post.tags.length > 0 && (
                          <div className="d-flex flex-wrap gap-1 mt-1">
                            {post.tags.map((t) => (
                              <span key={t.id} className="badge bg-light text-dark border small" style={{ fontSize: '10px' }}>
                                #{t.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className="badge bg-info-subtle text-info-emphasis">
                          {post.category?.name || 'Chưa phân loại'}
                        </span>
                      </td>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          {post.author?.avatarUrl ? (
                            <img
                              src={resolveImageUrl(post.author.avatarUrl)}
                              alt={post.author.name}
                              className="rounded-circle"
                              style={{ width: '24px', height: '24px', objectFit: 'cover' }}
                            />
                          ) : (
                            <span className="text-muted small">👤</span>
                          )}
                          <span className="small">{post.author?.name || 'Ẩn danh'}</span>
                        </div>
                      </td>
                      <td className="text-center">
                        <span className="small text-muted me-2" title="Lượt xem">👁️ {post.viewCount || 0}</span>
                        <span className="small text-muted" title="Lượt chia sẻ">🔗 {post.shareCount || 0}</span>
                      </td>
                      <td>
                        <div className="dropdown">
                          <button
                            className="btn btn-sm btn-link p-0 text-decoration-none dropdown-toggle"
                            type="button"
                            data-bs-toggle="dropdown"
                            aria-expanded="false"
                          >
                            {statusBadge(post.status)}
                          </button>
                          <ul className="dropdown-menu shadow-sm">
                            <li>
                              <button
                                className="dropdown-item small"
                                onClick={() => handleQuickStatusChange(post, 'published')}
                              >
                                ✅ Xuất bản ngay
                              </button>
                            </li>
                            <li>
                              <button
                                className="dropdown-item small"
                                onClick={() => handleQuickStatusChange(post, 'draft')}
                              >
                                ⏳ Chuyển thành nháp
                              </button>
                            </li>
                            <li>
                              <button
                                className="dropdown-item small"
                                onClick={() => handleQuickStatusChange(post, 'archived')}
                              >
                                📦 Lưu trữ (Ẩn)
                              </button>
                            </li>
                          </ul>
                        </div>
                      </td>
                      <td className="small text-muted">
                        {post.publishedAt ? new Date(post.publishedAt).toLocaleDateString('vi-VN') : '—'}
                      </td>
                      <td className="text-end">
                        <button
                          className="btn btn-outline-primary btn-sm me-1"
                          onClick={() => handleOpenEdit(post)}
                          title="Chỉnh sửa"
                        >
                          ✏️
                        </button>
                        <button
                          className="btn btn-outline-danger btn-sm"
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

        {totalPages > 1 && (
          <div className="card-footer bg-white border-0 py-3 d-flex justify-content-between align-items-center">
            <div className="small text-muted">
              Hiển thị {posts.length} trên tổng số {totalElements} bài viết
            </div>
            <Pagination
              currentPage={currentPage + 1}
              totalPages={totalPages}
              onPageChange={(p) => loadData(p - 1)}
            />
          </div>
        )}
      </div>

      {/* Modal Thêm / Sửa bài viết */}
      {showModal && (
        <div
          className="modal show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', overflowY: 'auto' }}
        >
          <div className="modal-dialog modal-xl modal-dialog-scrollable my-3 my-md-4">
            <form
              className="modal-content"
              onSubmit={handleSubmitForm}
              style={{ maxHeight: 'calc(100vh - 3rem)' }}
            >
              <div className="modal-header flex-shrink-0">
                <h5 className="modal-title fw-bold">
                  {editingId ? '✏️ Chỉnh sửa bài viết' : '➕ Tạo bài viết mới'}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                ></button>
              </div>

              <div className="modal-body" style={{ overflowY: 'auto' }}>
                <div className="row g-3">
                    {/* Tiêu đề & Slug */}
                    <div className="col-md-8">
                      <label className="form-label fw-semibold">
                        Tiêu đề bài viết <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="VD: Đánh giá chi tiết MacBook Pro M3..."
                        value={form.title}
                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label fw-semibold">Đường dẫn tĩnh (Slug)</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Tự động tạo nếu để trống"
                        value={form.slug}
                        onChange={(e) => setForm({ ...form, slug: e.target.value })}
                      />
                    </div>

                    {/* Danh mục & Tác giả */}
                    <div className="col-md-4">
                      <label className="form-label fw-semibold">
                        Danh mục <span className="text-danger">*</span>
                      </label>
                      <select
                        className="form-select"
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

                    <div className="col-md-4">
                      <label className="form-label fw-semibold">Tác giả</label>
                      <select
                        className="form-select"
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

                    <div className="col-md-2">
                      <label className="form-label fw-semibold">Thời gian đọc</label>
                      <div className="input-group">
                        <input
                          type="number"
                          className="form-control"
                          min="1"
                          max="120"
                          value={form.readMinutes}
                          onChange={(e) => setForm({ ...form, readMinutes: e.target.value })}
                        />
                        <span className="input-group-text">phút</span>
                      </div>
                    </div>

                    <div className="col-md-2">
                      <label className="form-label fw-semibold">Trạng thái</label>
                      <select
                        className="form-select"
                        value={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.value })}
                      >
                        <option value="draft">Bản nháp</option>
                        <option value="published">Xuất bản</option>
                        <option value="archived">Lưu trữ</option>
                      </select>
                    </div>

                    {/* Thumbnail URL & Upload */}
                    <div className="col-md-8">
                      <label className="form-label fw-semibold">Ảnh đại diện (Thumbnail)</label>
                      <div className="input-group">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Dán URL ảnh hoặc chọn file tải lên..."
                          value={form.thumbnailUrl}
                          onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
                        />
                        <label className="btn btn-outline-secondary mb-0">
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

                    <div className="col-md-4">
                      <label className="form-label fw-semibold">Ngày xuất bản</label>
                      <input
                        type="datetime-local"
                        className="form-control"
                        value={form.publishedAt}
                        onChange={(e) => setForm({ ...form, publishedAt: e.target.value })}
                      />
                    </div>

                    {/* Preview Thumbnail nếu có */}
                    {form.thumbnailUrl && (
                      <div className="col-12">
                        <div className="d-flex align-items-center gap-3 p-2 bg-light rounded">
                          <img
                            src={resolveImageUrl(form.thumbnailUrl)}
                            alt="Preview thumbnail"
                            className="rounded"
                            style={{ width: '120px', height: '70px', objectFit: 'cover' }}
                          />
                          <div className="small text-muted">
                            Ảnh đại diện hiển thị ở danh sách bài viết và đầu trang chi tiết.
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Tóm tắt */}
                    <div className="col-12">
                      <label className="form-label fw-semibold">Tóm tắt ngắn (Excerpt)</label>
                      <textarea
                        className="form-control"
                        rows="2"
                        placeholder="Một vài câu mô tả ngắn gọn về bài viết để thu hút người đọc..."
                        value={form.excerpt}
                        onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                      ></textarea>
                    </div>

                    {/* Tags */}
                    <div className="col-12">
                      <label className="form-label fw-semibold">Thẻ Tags</label>
                      <div className="d-flex flex-wrap gap-2 mb-2">
                        {form.tagNames.map((tag) => (
                          <span key={tag} className="badge bg-primary-subtle text-primary-emphasis d-flex align-items-center gap-1">
                            #{tag}
                            <button
                              type="button"
                              className="btn-close btn-close-white"
                              style={{ fontSize: '8px' }}
                              onClick={() => handleRemoveTag(tag)}
                            ></button>
                          </span>
                        ))}
                      </div>
                      <div className="input-group" style={{ maxWidth: '350px' }}>
                        <input
                          type="text"
                          className="form-control form-control-sm"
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
                        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleAddTag}>
                          Thêm
                        </button>
                      </div>
                    </div>

                    {/* Nội dung bài viết */}
                    <div className="col-12">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <label className="form-label fw-semibold mb-0">
                          Nội dung bài viết (HTML / Trình bày) <span className="text-danger">*</span>
                        </label>
                        <div className="btn-group btn-group-sm">
                          <button
                            type="button"
                            className={`btn ${activeTab === 'editor' ? 'btn-primary' : 'btn-outline-primary'}`}
                            onClick={() => setActiveTab('editor')}
                          >
                            ✏️ Soạn thảo
                          </button>
                          <button
                            type="button"
                            className={`btn ${activeTab === 'preview' ? 'btn-primary' : 'btn-outline-primary'}`}
                            onClick={() => setActiveTab('preview')}
                          >
                            👁️ Xem trước
                          </button>
                        </div>
                      </div>

                      {activeTab === 'editor' ? (
                        <div>
                          {/* Quick toolbar */}
                          <div className="d-flex flex-wrap gap-1 p-2 bg-light border border-bottom-0 rounded-top">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              onClick={() => insertContentMarkup('<h2>', 'Tiêu đề mục lớn</h2>')}
                            >
                              H2
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              onClick={() => insertContentMarkup('<h3>', 'Tiêu đề mục con</h3>')}
                            >
                              H3
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              onClick={() => insertContentMarkup('<p><strong>', 'Nội dung in đậm</strong></p>')}
                            >
                              B
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              onClick={() => insertContentMarkup('<blockquote><p>', 'Trích dẫn...</p></blockquote>')}
                            >
                              Trích dẫn
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              onClick={() => insertContentMarkup('<ul>\n  <li>Mục 1</li>\n  <li>Mục 2</li>\n</ul>')}
                            >
                              Danh sách
                            </button>
                            <label className="btn btn-sm btn-outline-primary mb-0 ms-auto">
                              📷 Chèn ảnh vào bài
                              <input
                                type="file"
                                hidden
                                accept="image/*"
                                onChange={handleInsertEditorImage}
                              />
                            </label>
                          </div>
                          <textarea
                            className="form-control rounded-top-0 font-monospace"
                            rows="12"
                            placeholder="Nhập nội dung bài viết dưới dạng HTML chuẩn (h2, p, ul, img, blockquote...)..."
                            value={form.content}
                            onChange={(e) => setForm({ ...form, content: e.target.value })}
                            required
                          ></textarea>
                        </div>
                      ) : (
                        <div
                          className="border rounded p-3 bg-white"
                          style={{ minHeight: '300px', maxHeight: '500px', overflowY: 'auto' }}
                        >
                          {form.content ? (
                            <div
                              className="blog-content-preview"
                              dangerouslySetInnerHTML={{ __html: form.content }}
                            />
                          ) : (
                            <span className="text-muted fst-italic">Chưa có nội dung để xem trước...</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="modal-footer flex-shrink-0 bg-white">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowModal(false)}
                    disabled={saving}
                  >
                    Đóng
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Đang lưu...' : editingId ? '💾 Cập nhật bài viết' : '🚀 Đăng bài viết'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      {/* Modal xác nhận xóa */}
      <ConfirmModal
        isOpen={!!postToDelete}
        title="Xác nhận xóa bài viết"
        message={`Bạn có chắc chắn muốn xóa bài viết "${postToDelete?.title}"? Hành động này không thể hoàn tác.`}
        confirmText="Xóa vĩnh viễn"
        cancelText="Hủy bỏ"
        onConfirm={handleDeleteConfirm}
        onClose={() => setPostToDelete(null)}
      />
    </main>
  );
}

export default AdminBlogPosts;
