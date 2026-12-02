import { useEffect, useState, useMemo } from "react";
import { Link } from "../lib/router";
import { getUsers } from "../services/api";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import Pagination from "../components/Pagination";

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const loadUsers = () => {
    setLoading(true);
    getUsers()
      .then((response) => {
        const list = Array.isArray(response.data) ? response.data : [];
        setUsers(list);
      })
      .catch(() => setError("Không thể tải danh sách người dùng."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filtered = useMemo(() => {
    const kw = keyword.toLowerCase().trim();
    return users.filter((user: any) => {
      const matchKeyword =
        !kw ||
        String(user.id).includes(kw) ||
        (user.name && user.name.toLowerCase().includes(kw)) ||
        (user.email && user.email.toLowerCase().includes(kw)) ||
        (user.role && user.role.toLowerCase().includes(kw));
      const matchRole = roleFilter === "ALL" || user.role === roleFilter;
      return matchKeyword && matchRole;
    });
  }, [users, keyword, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const validCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (validCurrentPage - 1) * pageSize;
  const paginatedUsers = useMemo(() => {
    return filtered.slice(startIndex, startIndex + pageSize);
  }, [filtered, startIndex, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <nav className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
            <Link to="/admin" className="hover:text-primary">
              Trang quản trị
            </Link>
            <span>/</span>
            <span className="text-primary font-semibold">Người dùng</span>
          </nav>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white">
            Người dùng đã đăng ký
          </h2>
        </div>
      </div>

      <ErrorMessage message={error} />

      <div className="na-card overflow-hidden">
        <div className="p-5 md:px-6 border-b border-[#E6EBF1] dark:border-[#27303E]">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8">
              <label className="na-label text-xs text-gray-500 dark:text-gray-400">
                Tìm kiếm người dùng
              </label>
              <input
                className="na-input py-2"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tìm theo ID, họ tên, email hoặc vai trò..."
              />
            </div>
            <div className="md:col-span-4">
              <label className="na-label text-xs text-gray-500 dark:text-gray-400">
                Lọc theo vai trò
              </label>
              <select
                className="na-select py-2"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Tất cả vai trò ({users.length})</option>
                <option value="ADMIN">Quản trị</option>
                <option value="USER">Người dùng</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <Loading />
        ) : (
          <>
            <div className="overflow-x-auto custom-brand-scrollbar">
              <table className="w-full text-sm text-left align-middle border-collapse">
                <thead>
                  <tr>
                    <th
                      style={{ width: "75px" }}
                      className="na-table-th text-center"
                    >
                      ID
                    </th>
                    <th className="na-table-th">Họ tên</th>
                    <th className="na-table-th">Email</th>
                    <th className="na-table-th">Vai trò</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E]">
                  {paginatedUsers.map((user: any) => (
                    <tr
                      key={user.id}
                      className="hover:bg-[#F7F9FC] dark:hover:bg-[#182534] transition-colors"
                    >
                      <td className="px-4 py-3.5 text-center font-semibold text-gray-400">
                        #{user.id}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                            {user.name
                              ? user.name.charAt(0).toUpperCase()
                              : "U"}
                          </div>
                          <span className="font-semibold text-[#111928] dark:text-white">
                            {user.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-gray-600 dark:text-gray-300">
                        {user.email}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-semibold min-w-24 text-center ${
                            user.role === "ADMIN"
                              ? "bg-primary text-white"
                              : "bg-[#22AD5C]/10 text-[#22AD5C]"
                          }`}
                        >
                          {user.role === "ADMIN" ? "Quản trị" : "Người dùng"}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="text-center py-12 text-gray-500 dark:text-gray-400"
                      >
                        Không tìm thấy người dùng nào.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {filtered.length > 0 && (
              <div className="border-t border-[#E6EBF1] dark:border-[#27303E] p-4 md:px-6 bg-white dark:bg-[#122031]">
                <Pagination
                  currentPage={validCurrentPage}
                  totalItems={filtered.length}
                  pageSize={pageSize}
                  onPageChange={(p) => setCurrentPage(p)}
                  onPageSizeChange={(newSize) => {
                    setPageSize(newSize);
                    setCurrentPage(1);
                  }}
                  pageSizeOptions={[5, 10, 20, 50, 100]}
                  itemLabel="người dùng"
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default AdminUsers;
