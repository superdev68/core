import React from "react";

function Pagination({
  currentPage = 1,
  totalItems = 0,
  totalPages: propTotalPages,
  pageSize = 10,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 20, 50, 100],
  itemLabel = "mục",
  className = "",
}: any) {
  const totalPages =
    propTotalPages ?? Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const startItem = totalItems === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1;
  const endItem = Math.min(safeCurrentPage * pageSize, totalItems);

  const getPageNumbers = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (safeCurrentPage <= 4) {
      return [1, 2, 3, 4, 5, "...", totalPages];
    }
    if (safeCurrentPage >= totalPages - 3) {
      return [
        1,
        "...",
        totalPages - 4,
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ];
    }
    return [
      1,
      "...",
      safeCurrentPage - 1,
      safeCurrentPage,
      safeCurrentPage + 1,
      "...",
      totalPages,
    ];
  };

  const pageNumbers = getPageNumbers();

  const handlePageClick = (page) => {
    if (
      typeof page === "number" &&
      page >= 1 &&
      page <= totalPages &&
      page !== safeCurrentPage
    ) {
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
      {/* Left: PageSize & Record Summary */}
      {onPageSizeChange && (
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-gray-500 dark:text-gray-400 text-xs sm:text-sm">
          <div className="flex items-center gap-1.5">
            <label
              htmlFor="pageSizeSelect"
              className="whitespace-nowrap mb-0 font-medium text-gray-500 dark:text-gray-400"
            >
              Hiển thị
            </label>
            <select
              id="pageSizeSelect"
              className="border border-[#E6EBF1] dark:border-[#27303E] rounded-[7px] px-2.5 py-1.5 text-xs sm:text-sm bg-white dark:bg-[#1F2A37] text-[#111928] dark:text-white font-medium focus:outline-none focus:border-primary cursor-pointer transition-colors"
              style={{ width: "auto", minWidth: "62px" }}
              value={pageSize}
              onChange={handlePageSizeChange}
              aria-label="Chọn số mục hiển thị trên mỗi trang"
            >
              {pageSizeOptions.map((opt) => (
                <option
                  key={opt}
                  value={opt}
                  className="bg-white dark:bg-[#122031] text-[#111928] dark:text-white"
                >
                  {opt}
                </option>
              ))}
            </select>
            <span className="whitespace-nowrap">{itemLabel}/trang</span>
          </div>

          <span className="text-gray-300 dark:text-gray-600 hidden sm:inline">
            |
          </span>

          <div>
            {totalItems === 0 ? (
              <span>Không có {itemLabel} nào</span>
            ) : (
              <span>
                Đang xem{" "}
                <strong className="text-[#111928] dark:text-white font-semibold">
                  {startItem}
                </strong>{" "}
                -{" "}
                <strong className="text-[#111928] dark:text-white font-semibold">
                  {endItem}
                </strong>{" "}
                trên{" "}
                <strong className="text-[#111928] dark:text-white font-semibold">
                  {totalItems}
                </strong>{" "}
                {itemLabel}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Right: Page Buttons (NextAdmin Style) */}
      {totalPages > 1 && (
        <nav aria-label="Điều hướng trang" className="ml-auto sm:ml-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safeCurrentPage <= 1}
              onClick={() => handlePageClick(safeCurrentPage - 1)}
              className={`px-3 py-1.5 h-9 rounded-[7px] border text-xs sm:text-sm transition-colors flex items-center justify-center ${
                safeCurrentPage <= 1
                  ? "border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] text-gray-400 opacity-50 cursor-not-allowed font-medium"
                  : "border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] text-[#111928] dark:text-gray-200 hover:bg-[#F7F9FC] dark:hover:bg-[#1F2A37] hover:text-primary font-semibold cursor-pointer"
              }`}
              title="Trang trước"
              aria-label="Trang trước"
            >
              Prev
            </button>

            {pageNumbers.map((item, idx) => (
              <React.Fragment key={idx}>
                {item === "..." ? (
                  <span className="w-9 h-9 flex items-center justify-center text-xs sm:text-sm text-gray-400 font-medium">
                    ...
                  </span>
                ) : (
                  <button
                    type="button"
                    className={`w-9 h-9 min-w-[36px] rounded-[7px] text-xs sm:text-sm font-semibold transition-all flex items-center justify-center ${
                      item === safeCurrentPage
                        ? "bg-primary text-white border border-primary shadow-xs"
                        : "border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] text-[#111928] dark:text-gray-200 hover:bg-[#F7F9FC] dark:hover:bg-[#1F2A37] hover:text-primary cursor-pointer"
                    }`}
                    onClick={() => handlePageClick(item)}
                    aria-current={item === safeCurrentPage ? "page" : undefined}
                  >
                    {item}
                  </button>
                )}
              </React.Fragment>
            ))}

            <button
              type="button"
              disabled={safeCurrentPage >= totalPages}
              onClick={() => handlePageClick(safeCurrentPage + 1)}
              className={`px-3 py-1.5 h-9 rounded-[7px] border text-xs sm:text-sm transition-colors flex items-center justify-center ${
                safeCurrentPage >= totalPages
                  ? "border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] text-gray-400 opacity-50 cursor-not-allowed font-medium"
                  : "border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] text-[#111928] dark:text-gray-200 hover:bg-[#F7F9FC] dark:hover:bg-[#1F2A37] hover:text-primary font-semibold cursor-pointer"
              }`}
              title="Trang sau"
              aria-label="Trang sau"
            >
              Next
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}

export default Pagination;
