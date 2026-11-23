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
    <main className="container py-5">
      <div className="mb-4">
        <h1 className="section-title mb-1">Registered Users</h1>
        <p className="text-secondary mb-0">Quản lý và xem danh sách người dùng trong hệ thống.</p>
      </div>

      <ErrorMessage message={error} />

      {/* Bộ lọc tìm kiếm & Role */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-12 col-md-8">
              <label className="form-label small fw-medium text-secondary">Tìm kiếm người dùng</label>
              <input
                className="form-control"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tìm theo ID, họ tên, email hoặc vai trò..."
              />
            </div>
            <div className="col-12 col-md-4">
              <label className="form-label small fw-medium text-secondary">Lọc theo vai trò</label>
              <select
                className="form-select"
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
        <div className="bg-white rounded-4 shadow-sm overflow-hidden">
          <div className="table-responsive">
            <table className="table align-middle mb-0 table-hover">
              <thead className="table-light">
                <tr>
                  <th style={{ width: '60px' }} className="text-center">ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {paginatedUsers.map((user) => (
                  <tr key={user.id}>
                    <td className="text-center fw-medium text-secondary">#{user.id}</td>
                    <td className="fw-semibold">{user.name}</td>
                    <td>{user.email}</td>
                    <td>
                      <span className={`badge ${user.role === 'ADMIN' ? 'text-bg-dark' : 'text-bg-primary'}`}>
                        {user.role}
                      </span>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan="4" className="text-center py-4 text-secondary">
                      Không tìm thấy người dùng nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {filtered.length > 0 && (
            <div className="border-top p-3 bg-white">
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
