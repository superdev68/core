import React from 'react';

/**
 * Pagination Component
 * Chuẩn UI đồng bộ theo phong cách Customer (Bo góc squircle, màu thương hiệu #1dbfaf, nền trắng sáng sạch sẽ)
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

  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 ${className}`}
    >
      {/* Phía trái: Chọn PageSize & Thông tin bản ghi */}
      {onPageSizeChange && (
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-gray-500 text-xs sm:text-sm">
          <div className="flex items-center gap-1.5">
            <label htmlFor="pageSizeSelect" className="whitespace-nowrap mb-0 font-medium text-gray-500">
              Hiển thị:
            </label>
            <select
              id="pageSizeSelect"
              className="border border-gray-200 rounded-xl px-2.5 py-1.5 text-xs sm:text-sm bg-white text-gray-700 font-medium focus:outline-none focus:ring-2 focus:ring-[#1dbfaf]/20 focus:border-[#1dbfaf] cursor-pointer transition-colors shadow-none"
              style={{ width: 'auto', minWidth: '65px' }}
              value={pageSize}
              onChange={handlePageSizeChange}
              aria-label="Chọn số mục hiển thị trên mỗi trang"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt} className="bg-white text-gray-700">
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
                Đang xem <strong className="text-gray-800 font-semibold">{startItem}</strong> -{' '}
                <strong className="text-gray-800 font-semibold">{endItem}</strong> trong tổng{' '}
                <strong className="text-gray-800 font-semibold">{totalItems}</strong> {itemLabel}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Phía phải: Điều khiển phân trang (Nút bấm chuyển trang chuẩn Customer) */}
      {totalPages > 1 && (
        <nav aria-label="Điều hướng trang" className="ml-auto sm:ml-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Nút Trước */}
            <button
              type="button"
              disabled={safeCurrentPage <= 1}
              onClick={() => handlePageClick(safeCurrentPage - 1)}
              className={`px-3.5 py-1.5 h-9 rounded-2xl border text-xs sm:text-sm transition-colors flex items-center justify-center bg-white ${
                safeCurrentPage <= 1
                  ? 'border-gray-200 text-gray-400 opacity-40 cursor-not-allowed font-medium'
                  : 'border-gray-200 text-gray-700 hover:bg-gray-50 font-bold cursor-pointer'
              }`}
              title="Trang trước"
              aria-label="Trang trước"
            >
              Trước
            </button>

            {/* Các số trang */}
            {pageNumbers.map((item, idx) => (
              <React.Fragment key={idx}>
                {item === '...' ? (
                  <span className="w-9 h-9 flex items-center justify-center text-xs sm:text-sm text-gray-400 font-medium">
                    ...
                  </span>
                ) : (
                  <button
                    type="button"
                    style={
                      item === safeCurrentPage
                        ? { backgroundColor: '#1dbfaf', borderColor: '#1dbfaf', color: '#ffffff' }
                        : { backgroundColor: '#ffffff' }
                    }
                    className={`w-9 h-9 min-w-[36px] rounded-2xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center ${
                      item === safeCurrentPage
                        ? 'text-white shadow-sm'
                        : 'border border-gray-200 text-gray-700 hover:bg-gray-50 cursor-pointer'
                    }`}
                    onClick={() => handlePageClick(item)}
                    aria-current={item === safeCurrentPage ? 'page' : undefined}
                  >
                    {item}
                  </button>
                )}
              </React.Fragment>
            ))}

            {/* Nút Sau */}
            <button
              type="button"
              disabled={safeCurrentPage >= totalPages}
              onClick={() => handlePageClick(safeCurrentPage + 1)}
              className={`px-3.5 py-1.5 h-9 rounded-2xl border text-xs sm:text-sm transition-colors flex items-center justify-center bg-white ${
                safeCurrentPage >= totalPages
                  ? 'border-gray-200 text-gray-400 opacity-40 cursor-not-allowed font-medium'
                  : 'border-gray-200 text-gray-700 hover:bg-gray-50 font-bold cursor-pointer'
              }`}
              title="Trang sau"
              aria-label="Trang sau"
            >
              Sau
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}

export default Pagination;
