import { useEffect, useRef, useState } from "react";
import { Link } from "../lib/router";
import {
  createBlogCategory,
  deleteBlogCategory,
  getAdminBlogCategories,
  updateBlogCategory,
} from "../services/api";
import Loading from "../components/Loading";
import ToastNotify, { useToast } from "../components/ToastNotify";
import ConfirmModal from "../components/ConfirmModal";

const emptyForm = {
  name: "",
  slug: "",
  parentId: "",
  description: "",
  sortOrder: 0,
};

function AdminBlogCategories() {
  const [categories, setCategories] = useState<any[]>([]);
  const [form, setForm] = useState<any>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { notify, showNotify, closeNotify } = useToast();

  const loadCategories = () => {
    setLoading(true);
    getAdminBlogCategories()
      .then((res) => setCategories(res.data || []))
      .catch(() =>
        showNotify("Không thể tải danh sách danh mục blog.", "error"),
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleEdit = (cat: any) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name || "",
      slug: cat.slug || "",
      parentId: cat.parent?.id || cat.parentId || "",
      description: cat.description || "",
      sortOrder: cat.sortOrder || 0,
    });
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showNotify("Vui lòng nhập tên danh mục.", "error");
      return;
    }

    setSaving(true);
    const payload = {
      ...form,
      parentId: form.parentId ? Number(form.parentId) : null,
      sortOrder: Number(form.sortOrder) || 0,
    };

    try {
      if (editingId) {
        await updateBlogCategory(editingId, payload);
        showNotify("Cập nhật danh mục thành công!");
      } else {
        await createBlogCategory(payload);
        showNotify("Tạo mới danh mục thành công!");
      }
      handleCancel();
      loadCategories();
    } catch (err: any) {
      const msg =
        err.response?.data?.message || "Có lỗi xảy ra khi lưu danh mục.";
      showNotify(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!categoryToDelete) return;
    setIsDeleting(true);
    try {
      await deleteBlogCategory(categoryToDelete.id);
      if (editingId === categoryToDelete.id) {
        handleCancel();
      }
      showNotify("Đã xóa danh mục thành công!");
      setCategoryToDelete(null);
      loadCategories();
    } catch (err: any) {
      const msg = err.response?.data?.message || "Không thể xóa danh mục.";
      showNotify(msg, "error");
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
            Danh mục bài viết
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-0">
            Quản lý phân loại và danh mục bài viết.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/blog" className="na-btn-outline">
            ← Quản lý Bài viết
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form thêm / sửa (bên trái) */}
        <div className="lg:col-span-4">
          <div className="na-card sticky" style={{ top: "80px" }}>
            <div className="px-6 py-4 border-b border-[#E6EBF1] dark:border-[#27303E]">
              <h5 className="text-base font-bold text-[#111928] dark:text-white mb-0">
                {editingId ? "Chỉnh sửa danh mục" : "Thêm danh mục mới"}
              </h5>
            </div>
            <div className="p-6">
              <form onSubmit={handleSubmit}>
                <div className="mb-4">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                    Tên danh mục <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500"
                    placeholder="VD: Tin tức công nghệ..."
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                    Đường dẫn tĩnh (Slug)
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500"
                    placeholder="Tự động tạo nếu để trống"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                    Danh mục cha
                  </label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm"
                    value={form.parentId}
                    onChange={(e) =>
                      setForm({ ...form, parentId: e.target.value })
                    }
                  >
                    <option value="">
                      -- Là danh mục gốc (không có cha) --
                    </option>
                    {categories
                      .filter((c) => !editingId || c.id !== editingId)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                    Thứ tự hiển thị
                  </label>
                  <input
                    type="number"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm"
                    value={form.sortOrder}
                    onChange={(e) =>
                      setForm({ ...form, sortOrder: e.target.value })
                    }
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                    Mô tả danh mục
                  </label>
                  <textarea
                    className="w-full px-3 py-2 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500"
                    rows={3}
                    placeholder="Mô tả ngắn gọn về chủ đề bài viết trong danh mục này..."
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                  ></textarea>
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

        {/* Danh sách danh mục (bên phải) */}
        <div className="lg:col-span-8">
          <div className="na-card overflow-hidden">
            {loading ? (
              <div className="py-12 text-center">
                <Loading message="Đang tải danh mục blog..." />
              </div>
            ) : categories.length === 0 ? (
              <div className="py-12 text-center text-gray-400 dark:text-gray-500">
                <h5 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                  Chưa có danh mục blog nào
                </h5>
                <p className="text-xs">
                  Vui lòng điền form bên trái để tạo danh mục đầu tiên.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto custom-brand-scrollbar">
                <table className="w-full min-w-[580px] text-sm text-left align-middle">
                  <thead className="bg-[#F7F9FC] dark:bg-[#1F2A37] text-gray-600 dark:text-gray-300 border-b border-[#E6EBF1] dark:border-[#27303E] whitespace-nowrap">
                    <tr>
                      <th
                        style={{ width: "45px" }}
                        className="px-3 py-3 text-center font-semibold"
                      >
                        #
                      </th>
                      <th className="px-3 py-3 font-semibold">Tên danh mục</th>
                      <th className="px-3 py-3 font-semibold">Slug</th>
                      <th className="px-3 py-3 font-semibold">Mô tả</th>
                      <th
                        style={{ width: "150px" }}
                        className="py-3 pl-2 pr-5 font-semibold text-right whitespace-nowrap sticky right-0 bg-[#F7F9FC] dark:bg-[#1F2A37] z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.06)] dark:shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.3)]"
                      >
                        Hành động
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-[#27303E]">
                    {categories.map((cat, idx) => (
                      <tr
                        key={cat.id}
                        className="hover:bg-[#F7F9FC] dark:hover:bg-[#182534] transition-colors group"
                      >
                        <td className="px-3 py-3 text-center text-gray-400 text-xs font-semibold whitespace-nowrap">
                          {idx + 1}
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-semibold text-gray-900 dark:text-white">
                            {cat.name}
                          </div>
                          {cat.parent && (
                            <div className="text-xs text-gray-400 dark:text-gray-400">
                              ↳ Danh mục cha: {cat.parent.name}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <span className="inline-block px-2 py-0.5 rounded-md text-xs font-medium bg-gray-100 dark:bg-[#1F2A37] text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-[#27303E]">
                            /{cat.slug}
                          </span>
                        </td>
                        <td
                          className="px-3 py-3 text-xs text-gray-500 dark:text-gray-400 max-w-[200px] truncate"
                          title={cat.description}
                        >
                          {cat.description || "—"}
                        </td>
                        <td className="py-3 pl-2 pr-5 text-right whitespace-nowrap sticky right-0 bg-white dark:bg-[#122031] group-hover:bg-[#F7F9FC] dark:group-hover:bg-[#182534] transition-colors z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.06)] dark:shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.3)]">
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              className="px-3 py-1.5 text-xs font-medium rounded-xl border border-primary text-primary hover:bg-primary hover:text-white transition-colors"
                              onClick={() => handleEdit(cat)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="px-3 py-1.5 text-xs font-medium rounded-xl border border-red-500 text-red-600 hover:bg-red-600 hover:text-white transition-colors"
                              onClick={() => setCategoryToDelete(cat)}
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
        isOpen={!!categoryToDelete}
        title="Xác nhận xóa danh mục blog"
        itemName={categoryToDelete?.name}
        confirmText="Xác nhận xóa"
        cancelText="Hủy"
        loading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => setCategoryToDelete(null)}
      />
    </div>
  );
}

export default AdminBlogCategories;
