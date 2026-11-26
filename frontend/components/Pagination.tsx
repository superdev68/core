import React from 'react';

/**
 * Pagination Component
 * Tái sử dụng cho các trang quản trị (Admin) và người dùng
 * Hỗ trợ chọn pageSize (kích thước trang), nhảy trang, hiển thị tổng số bản ghi
 */
function Pagination({
  currentPage = 1,
  totalItems = 0,
  totalPages: propTotalPages,
  pageSize = 10,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 20, 50, 100],
  itemLabel = 'mục',
  className = ''
}: any) {
  const totalPages = propTotalPages ?? Math.max(1, Math.ceil(totalItems / pageSize));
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

  const pageBtnBase =
    'inline-flex items-center justify-center rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all focus:outline-none';
  const pageBtnNormal =
    'border-gray-300 bg-white text-gray-700 hover:bg-gray-100 hover:text-primary hover:border-gray-400';
  const pageBtnActive =
    'border-primary bg-primary text-white font-semibold shadow-sm';
  const pageBtnDisabled =
    'border-gray-200 bg-slate-50 text-gray-400 cursor-not-allowed';

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 ${className}`}
    >
      {/* Phía trái: Chọn PageSize & Thông tin bản ghi */}
      {onPageSizeChange && (
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-gray-500 text-sm">
          <div className="flex items-center gap-1.5">
            <label htmlFor="pageSizeSelect" className="whitespace-nowrap mb-0 font-medium">
              Hiển thị:
            </label>
            <select
              id="pageSizeSelect"
              className="border border-gray-300 rounded-xl px-2.5 py-1 text-sm bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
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
            <span className="whitespace-nowrap">{itemLabel}/trang</span>
          </div>

          <span className="text-gray-300 hidden sm:inline">|</span>

          <div>
            {totalItems === 0 ? (
              <span>Không có {itemLabel} nào</span>
            ) : (
              <span>
                Đang xem <strong className="text-gray-900">{startItem}</strong> -{' '}
                <strong className="text-gray-900">{endItem}</strong> trong tổng{' '}
                <strong className="text-gray-900">{totalItems}</strong> {itemLabel}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Phía phải: Điều khiển phân trang (Nút bấm chuyển trang) */}
      {totalPages > 1 && (
        <nav aria-label="Điều hướng trang" className="ml-auto sm:ml-0">
          <ul className="flex items-center gap-1 mb-0 list-none p-0">
            {/* Nút Về trang đầu */}
            <li>
              <button
                type="button"
                className={`${pageBtnBase} ${safeCurrentPage === 1 ? pageBtnDisabled : pageBtnNormal}`}
                onClick={() => handlePageClick(1)}
                disabled={safeCurrentPage === 1}
                title="Trang đầu"
                aria-label="Trang đầu"
              >
                &laquo;
              </button>
            </li>

            {/* Nút Trang trước */}
            <li>
              <button
                type="button"
                className={`${pageBtnBase} ${safeCurrentPage === 1 ? pageBtnDisabled : pageBtnNormal}`}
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
              <li key={idx}>
                {item === '...' ? (
                  <span className="inline-flex items-center justify-center px-2 py-1 text-xs text-gray-400">
                    ...
                  </span>
                ) : (
                  <button
                    type="button"
                    className={`${pageBtnBase} ${
                      item === safeCurrentPage ? pageBtnActive : pageBtnNormal
                    }`}
                    onClick={() => handlePageClick(item)}
                    aria-current={item === safeCurrentPage ? 'page' : undefined}
                  >
                    {item}
                  </button>
                )}
              </li>
            ))}

            {/* Nút Trang sau */}
            <li>
              <button
                type="button"
                className={`${pageBtnBase} ${
                  safeCurrentPage === totalPages ? pageBtnDisabled : pageBtnNormal
                }`}
                onClick={() => handlePageClick(safeCurrentPage + 1)}
                disabled={safeCurrentPage === totalPages}
                title="Trang sau"
                aria-label="Trang sau"
              >
                &rsaquo;
              </button>
            </li>

            {/* Nút Đến trang cuối */}
            <li>
              <button
                type="button"
                className={`${pageBtnBase} ${
                  safeCurrentPage === totalPages ? pageBtnDisabled : pageBtnNormal
                }`}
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
