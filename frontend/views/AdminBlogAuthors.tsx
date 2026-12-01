import { useEffect, useRef, useState } from "react";
import { Link } from "../lib/router";
import {
  createBlogAuthor,
  deleteBlogAuthor,
  getAdminBlogAuthors,
  resolveImageUrl,
  updateBlogAuthor,
  uploadBlogImage,
} from "../services/api";
import Loading from "../components/Loading";
import ToastNotify, { useToast } from "../components/ToastNotify";
import ConfirmModal from "../components/ConfirmModal";

const emptyForm = {
  name: "",
  avatarUrl: "",
};

function AdminBlogAuthors() {
  const [authors, setAuthors] = useState<any[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [authorToDelete, setAuthorToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { notify, showNotify, closeNotify } = useToast();

  const loadAuthors = () => {
    setLoading(true);
    getAdminBlogAuthors()
      .then((res) => setAuthors(res.data || []))
      .catch(() => showNotify("Không thể tải danh sách tác giả.", "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAuthors();
  }, []);

  const handleEdit = (a: any) => {
    setEditingId(a.id);
    setForm({
      name: a.name || "",
      avatarUrl: a.avatarUrl || "",
    });
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleUploadAvatar = async (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const data = await uploadBlogImage(file);
      setForm((prev) => ({ ...prev, avatarUrl: data.url }));
      showNotify("Tải ảnh đại diện tác giả thành công!");
    } catch {
      showNotify("Tải ảnh thất bại.", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showNotify("Vui lòng nhập tên tác giả.", "error");
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateBlogAuthor(editingId, form);
        showNotify("Cập nhật tác giả thành công!");
      } else {
        await createBlogAuthor(form);
        showNotify("Thêm tác giả thành công!");
      }
      handleCancel();
      loadAuthors();
    } catch (err: any) {
      const msg =
        err.response?.data?.message || "Có lỗi xảy ra khi lưu tác giả.";
      showNotify(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!authorToDelete) return;
    setIsDeleting(true);
    try {
      await deleteBlogAuthor(authorToDelete.id);
      if (editingId === authorToDelete.id) {
        handleCancel();
      }
      showNotify("Đã xóa tác giả thành công!");
      setAuthorToDelete(null);
      loadAuthors();
    } catch (err: any) {
      showNotify(
        err.response?.data?.message || "Không thể xóa tác giả.",
        "error",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <ToastNotify notify={notify} onClose={closeNotify} />

      {/* Header chuẩn NextAdmin */}
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white mb-1">
            Tác giả
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-0">
            Quản lý danh sách tác giả và người viết bài.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/blog" className="na-btn-outline">
            ← Quản lý Bài viết
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form thêm / sửa tác giả */}
        <div className="lg:col-span-4">
          <div className="na-card sticky" style={{ top: "80px" }}>
            <div className="px-6 py-4 border-b border-[#E6EBF1] dark:border-[#27303E]">
              <h5 className="text-base font-bold text-[#111928] dark:text-white mb-0">
                {editingId ? "Chỉnh sửa tác giả" : "Thêm tác giả mới"}
              </h5>
            </div>
            <div className="p-6">
              <form onSubmit={handleSubmit}>
                <div className="mb-4">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                    Họ và tên tác giả <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500"
                    placeholder="VD: Nguyễn Văn A..."
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                    Ảnh đại diện (Avatar)
                  </label>
                  <div className="flex items-center border border-gray-300 dark:border-[#27303E] rounded-xl overflow-hidden bg-white dark:bg-[#122031] mb-2 focus-within:ring-2 focus-within:ring-primary/25 focus-within:border-primary">
                    <input
                      type="text"
                      className="w-full px-3 py-2 bg-white dark:bg-[#122031] text-gray-900 dark:text-white focus:outline-none text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500"
                      placeholder="Dán link ảnh hoặc tải lên..."
                      value={form.avatarUrl}
                      onChange={(e) =>
                        setForm({ ...form, avatarUrl: e.target.value })
                      }
                    />
                    <label className="px-3.5 py-2 bg-gray-50 hover:bg-gray-100 dark:bg-[#1F2A37] dark:hover:bg-[#27303E] text-gray-700 dark:text-gray-300 text-sm font-medium border-l border-gray-300 dark:border-[#27303E] cursor-pointer whitespace-nowrap mb-0">
                      {uploading ? "Đang tải..." : "Tải lên"}
                      <input
                        type="file"
                        hidden
                        accept="image/*"
                        onChange={handleUploadAvatar}
                        disabled={uploading}
                      />
                    </label>
                  </div>
                  {form.avatarUrl && (
                    <div className="flex items-center gap-2.5 p-2 bg-gray-50 dark:bg-[#1F2A37] rounded-xl">
                      <img
                        src={resolveImageUrl(form.avatarUrl)}
                        alt="Avatar preview"
                        className="rounded-full object-cover border border-gray-200 dark:border-[#27303E]"
                        style={{ width: "44px", height: "44px" }}
                      />
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        Xem trước ảnh đại diện
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl text-sm font-medium bg-primary hover:bg-primary-hover text-white flex-grow transition-colors disabled:opacity-60"
                    disabled={saving}
                  >
                    {saving
                      ? "Đang lưu..."
                      : editingId
                        ? "Cập nhật"
                        : "Thêm mới"}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      className="px-4 py-2 rounded-xl text-sm font-medium border border-gray-300 dark:border-[#27303E] text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#1F2A37] transition-colors"
                      onClick={handleCancel}
                    >
                      Hủy
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Danh sách tác giả */}
        <div className="lg:col-span-8">
          <div className="na-card overflow-hidden">
            {loading ? (
              <div className="py-12 text-center">
                <Loading message="Đang tải danh sách tác giả..." />
              </div>
            ) : authors.length === 0 ? (
              <div className="py-12 text-center text-gray-400 dark:text-gray-500">
                <h5 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                  Chưa có tác giả nào
                </h5>
                <p className="text-xs">
                  Vui lòng tạo tác giả đầu tiên bằng form bên trái.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto custom-brand-scrollbar">
                <table className="w-full min-w-[500px] text-sm text-left align-middle">
                  <thead className="bg-[#F7F9FC] dark:bg-[#1F2A37] text-gray-600 dark:text-gray-300 border-b border-[#E6EBF1] dark:border-[#27303E] whitespace-nowrap">
                    <tr>
                      <th
                        style={{ width: "45px" }}
                        className="px-3 py-3 text-center font-semibold"
                      >
                        #
                      </th>
                      <th
                        style={{ width: "60px" }}
                        className="px-3 py-3 font-semibold"
                      >
                        Ảnh đại diện
                      </th>
                      <th className="px-3 py-3 font-semibold">Tên tác giả</th>
                      <th className="px-3 py-3 font-semibold">Ngày tạo</th>
                      <th
                        style={{ width: "150px" }}
                        className="py-3 pl-2 pr-5 font-semibold text-right whitespace-nowrap sticky right-0 bg-[#F7F9FC] dark:bg-[#1F2A37] z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.06)] dark:shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.3)]"
                      >
                        Hành động
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-[#27303E]">
                    {authors.map((a, idx) => (
                      <tr
                        key={a.id}
                        className="hover:bg-[#F7F9FC] dark:hover:bg-[#182534] transition-colors group"
                      >
                        <td className="px-3 py-3 text-center text-gray-400 text-xs font-semibold whitespace-nowrap">
                          {idx + 1}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          {a.avatarUrl ? (
                            <img
                              src={resolveImageUrl(a.avatarUrl)}
                              alt={a.name}
                              className="rounded-full object-cover border border-gray-200 dark:border-[#27303E]"
                              style={{ width: "36px", height: "36px" }}
                            />
                          ) : (
                            <div
                              className="rounded-full bg-gray-200 dark:bg-[#1F2A37] flex items-center justify-center text-gray-600 dark:text-gray-300 font-semibold text-xs border border-gray-300 dark:border-[#27303E]"
                              style={{ width: "36px", height: "36px" }}
                            >
                              {a.name?.charAt(0)?.toUpperCase() || "?"}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 font-semibold text-gray-900 dark:text-white min-w-[120px]">
                          {a.name}
                        </td>
                        <td className="px-3 py-3 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                          {a.createdAt
                            ? new Date(a.createdAt).toLocaleDateString("vi-VN")
                            : "—"}
                        </td>
                        <td className="py-3 pl-2 pr-5 text-right whitespace-nowrap sticky right-0 bg-white dark:bg-[#122031] group-hover:bg-[#F7F9FC] dark:group-hover:bg-[#182534] transition-colors z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.06)] dark:shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.3)]">
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              className="px-3 py-1.5 text-xs font-medium rounded-xl border border-primary text-primary hover:bg-primary hover:text-white transition-colors"
                              onClick={() => handleEdit(a)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="px-3 py-1.5 text-xs font-medium rounded-xl border border-red-500 text-red-600 hover:bg-red-600 hover:text-white transition-colors"
                              onClick={() => setAuthorToDelete(a)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={!!authorToDelete}
        title="Xác nhận xóa tác giả"
        itemName={authorToDelete?.name}
        confirmText="Xác nhận xóa"
        cancelText="Hủy"
        loading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => setAuthorToDelete(null)}
      />
    </div>
  );
}

export default AdminBlogAuthors;
