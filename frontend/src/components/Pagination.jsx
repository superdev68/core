import React from 'react';

/**
 * Pagination Component
 * Tái sử dụng cho các trang quản trị (Admin) và người dùng
 * Hỗ trợ chọn pageSize (kích thước trang), nhảy trang, hiển thị tổng số bản ghi
 */
function Pagination({
  currentPage = 1,
  totalItems = 0,
  pageSize = 10,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 20, 50, 100],
  itemLabel = 'mục',
  className = ''
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  // Tính vị trí hiển thị "Hiển thị X - Y trong tổng Z"
  const startItem = totalItems === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1;
  const endItem = Math.min(safeCurrentPage * pageSize, totalItems);

  // Tạo dải số trang hiển thị thông minh (1, 2, ..., n)
  const getPageNumbers = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (safeCurrentPage <= 4) {
      return [1, 2, 3, 4, 5, '...', totalPages];
    }
    if (safeCurrentPage >= totalPages - 3) {
      return [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    return [1, '...', safeCurrentPage - 1, safeCurrentPage, safeCurrentPage + 1, '...', totalPages];
  };

  const pageNumbers = getPageNumbers();

  const handlePageClick = (page) => {
    if (typeof page === 'number' && page >= 1 && page <= totalPages && page !== safeCurrentPage) {
      onPageChange(page);
    }
  };

  const handlePageSizeChange = (e) => {
    const newSize = Number(e.target.value);
    if (onPageSizeChange && newSize !== pageSize) {
      onPageSizeChange(newSize);
    }
  };

  return (
    <div
      className={`d-flex flex-wrap align-items-center justify-content-between gap-3 ${className}`}
    >
      {/* Phía trái: Chọn PageSize & Thông tin bản ghi */}
      <div className="d-flex flex-wrap align-items-center gap-2 gap-sm-3 text-secondary small">
        <div className="d-flex align-items-center gap-1">
          <label htmlFor="pageSizeSelect" className="text-nowrap mb-0 fw-medium">
            Hiển thị:
          </label>
          <select
            id="pageSizeSelect"
            className="form-select form-select-sm"
            style={{ width: 'auto', minWidth: '65px' }}
            value={pageSize}
            onChange={handlePageSizeChange}
            aria-label="Chọn số mục hiển thị trên mỗi trang"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          <span className="text-nowrap">{itemLabel}/trang</span>
        </div>

        <span className="text-muted d-none d-sm-inline">|</span>

        <div>
          {totalItems === 0 ? (
            <span>Không có {itemLabel} nào</span>
          ) : (
            <span>
              Đang xem <strong className="text-dark">{startItem}</strong> -{' '}
              <strong className="text-dark">{endItem}</strong> trong tổng{' '}
              <strong className="text-dark">{totalItems}</strong> {itemLabel}
            </span>
          )}
        </div>
      </div>

      {/* Phía phải: Điều khiển phân trang (Nút bấm chuyển trang) */}
      {totalPages > 1 && (
        <nav aria-label="Điều hướng trang" className="ms-auto ms-sm-0">
          <ul className="pagination pagination-sm mb-0">
            {/* Nút Về trang đầu */}
            <li className={`page-item ${safeCurrentPage === 1 ? 'disabled' : ''}`}>
              <button
                type="button"
                className="page-link"
                onClick={() => handlePageClick(1)}
                disabled={safeCurrentPage === 1}
                title="Trang đầu"
                aria-label="Trang đầu"
              >
                &laquo;
              </button>
            </li>

            {/* Nút Trang trước */}
            <li className={`page-item ${safeCurrentPage === 1 ? 'disabled' : ''}`}>
              <button
                type="button"
                className="page-link"
                onClick={() => handlePageClick(safeCurrentPage - 1)}
                disabled={safeCurrentPage === 1}
                title="Trang trước"
                aria-label="Trang trước"
              >
                &lsaquo;
              </button>
            </li>

            {/* Các số trang */}
            {pageNumbers.map((item, idx) => (
              <li
                key={idx}
                className={`page-item ${item === safeCurrentPage ? 'active' : ''} ${
                  item === '...' ? 'disabled' : ''
                }`}
              >
                {item === '...' ? (
                  <span className="page-link border-0">...</span>
                ) : (
                  <button
                    type="button"
                    className="page-link"
                    onClick={() => handlePageClick(item)}
                    aria-current={item === safeCurrentPage ? 'page' : undefined}
                  >
                    {item}
                  </button>
                )}
              </li>
            ))}

            {/* Nút Trang sau */}
            <li className={`page-item ${safeCurrentPage === totalPages ? 'disabled' : ''}`}>
              <button
                type="button"
                className="page-link"
                onClick={() => handlePageClick(safeCurrentPage + 1)}
                disabled={safeCurrentPage === totalPages}
                title="Trang sau"
                aria-label="Trang sau"
              >
                &rsaquo;
              </button>
            </li>

            {/* Nút Đến trang cuối */}
            <li className={`page-item ${safeCurrentPage === totalPages ? 'disabled' : ''}`}>
              <button
                type="button"
                className="page-link"
                onClick={() => handlePageClick(totalPages)}
                disabled={safeCurrentPage === totalPages}
                title="Trang cuối"
                aria-label="Trang cuối"
              >
                &raquo;
              </button>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}

export default Pagination;
