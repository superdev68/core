import { useEffect, useState, useMemo } from 'react';
import { getUsers } from '../services/api';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';
import Pagination from '../components/Pagination';

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const loadUsers = () => {
    setLoading(true);
    getUsers()
      .then((response) => {
        const list = Array.isArray(response.data) ? response.data : [];
        setUsers(list);
      })
      .catch(() => setError('Could not load users.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filtered = useMemo(() => {
    const kw = keyword.toLowerCase().trim();
    return users.filter((user) => {
      const matchKeyword =
        !kw ||
        String(user.id).includes(kw) ||
        (user.name && user.name.toLowerCase().includes(kw)) ||
        (user.email && user.email.toLowerCase().includes(kw)) ||
        (user.role && user.role.toLowerCase().includes(kw));
      const matchRole = roleFilter === 'ALL' || user.role === roleFilter;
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
    <main className="container py-10">
      <div className="mb-6">
        <h1 className="section-title text-3xl mb-1">Registered Users</h1>
        <p className="text-gray-500 mb-0">Quản lý và xem danh sách người dùng trong hệ thống.</p>
      </div>

      <ErrorMessage message={error} />

      {/* Bộ lọc tìm kiếm & Role */}
      <div className="bg-white rounded-2xl border-0 shadow-sm mb-6">
        <div className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8">
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Tìm kiếm người dùng</label>
              <input
                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tìm theo ID, họ tên, email hoặc vai trò..."
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Lọc theo vai trò</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">Tất cả vai trò</option>
                <option value="ADMIN">ADMIN</option>
                <option value="CUSTOMER">CUSTOMER / USER</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : (
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left align-middle">
              <thead className="bg-gray-50 text-gray-700 border-b border-gray-200">
                <tr>
                  <th style={{ width: '60px' }} className="px-4 py-3 text-center font-semibold">ID</th>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paginatedUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="px-4 py-3 text-center font-medium text-gray-500">#{user.id}</td>
                    <td className="px-4 py-3 font-semibold text-gray-900">{user.name}</td>
                    <td className="px-4 py-3 text-gray-700">{user.email}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                          user.role === 'ADMIN'
                            ? 'bg-gray-900 text-white'
                            : 'bg-primary text-white'
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={4} className="text-center py-8 text-gray-500">
                      Không tìm thấy người dùng nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {filtered.length > 0 && (
            <div className="border-t border-gray-100 p-4 bg-white">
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
        </div>
      )}
    </main>
  );
}

export default AdminUsers;
