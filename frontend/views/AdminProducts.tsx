import { useEffect, useState, useMemo } from 'react';
import { Link, useLocation } from '../lib/router';
import { deleteProduct, getProducts, resolveImageUrl } from '../services/api';
import Loading from '../components/Loading';
import ToastNotify, { useToast } from '../components/ToastNotify';
import Pagination from '../components/Pagination';
import ConfirmModal from '../components/ConfirmModal';

function AdminProducts() {
  const location = useLocation();
  const [products, setProducts] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [productToDelete, setProductToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { notify, showNotify, closeNotify } = useToast();

  const loadProducts = (silent = false) => {
    if (!silent) setLoading(true);
    getProducts()
      .then((response) => {
        const list = Array.isArray(response.data) ? response.data : [];
        list.sort((a, b) => {
          const dateA = new Date(a.createdDate || a.registerDate || 0).getTime();
          const dateB = new Date(b.createdDate || b.registerDate || 0).getTime();
          return dateB - dateA;
        });
        setProducts(list);
      })
      .catch(() => showNotify('Không thể tải danh sách sản phẩm.', 'error'))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    if (location.state?.notify) {
      showNotify(location.state.notify.message, location.state.notify.type || 'success');
      window.history.replaceState({}, document.title);
    }
  }, [location.state, showNotify]);

  const confirmDelete = async () => {
    if (!productToDelete) return;
    setIsDeleting(true);
    try {
      await deleteProduct(productToDelete.id);
      showNotify(`Đã xóa sản phẩm "${productToDelete.name}" thành công!`, 'success');
      setProductToDelete(null);
      loadProducts(true);
    } catch (err) {
      let msg = err.response?.data?.message || 'Không thể xóa sản phẩm.';
      if (typeof msg === 'string') {
        const lower = msg.toLowerCase();
        if (
          lower.includes('still used by another record') ||
          lower.includes('constraint') ||
          lower.includes('foreign key') ||
          lower.includes('bản ghi này đang được sử dụng') ||
          lower.includes('dữ liệu khác') ||
          lower.includes('đơn hàng')
        ) {
          msg = 'Sản phẩm này đang trong phần đơn hàng không thể xoá được.';
        }
      }
      showNotify(msg, 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    const kw = keyword.toLowerCase().trim();
    if (!kw) return products;
    return products.filter(
      (product) =>
        (product.name && product.name.toLowerCase().includes(kw)) ||
        (product.brand?.name && product.brand.name.toLowerCase().includes(kw)) ||
        (product.category?.name && product.category.name.toLowerCase().includes(kw))
    );
  }, [products, keyword]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const validCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (validCurrentPage - 1) * pageSize;
  const paginatedProducts = useMemo(() => {
    return filtered.slice(startIndex, startIndex + pageSize);
  }, [filtered, startIndex, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  return (
    <div className="space-y-6">
      {/* Page Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <nav className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
            <Link to="/admin" className="hover:text-primary">Tổng quan</Link>
            <span>/</span>
            <span className="text-primary font-semibold">Sản phẩm</span>
          </nav>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white">Quản lý sản phẩm</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/products" className="na-btn-outline">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            Xem cửa hàng
          </Link>
          <Link to="/admin/products/add" className="na-btn-primary">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Thêm sản phẩm
          </Link>
        </div>
      </div>

      <ToastNotify notify={notify} onClose={closeNotify} />

      {/* Main NextAdmin Card Container */}
      <div className="na-card overflow-hidden">
        {/* Card Header: Search & Counter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 md:px-6 border-b border-[#E6EBF1] dark:border-[#27303E]">
          <div>
            <h3 className="text-base font-bold text-[#111928] dark:text-white mb-0.5">
              Tất cả sản phẩm ({filtered.length})
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-0">
              Quản lý danh sách, giá bán, tồn kho và thông số kỹ thuật sản phẩm.
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <circle cx="11" cy="11" r="8" />
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.35-4.35" />
              </svg>
            </span>
            <input
              className="na-input pl-10 py-2"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Tìm tên sản phẩm, thương hiệu, danh mục..."
            />
          </div>
        </div>

        {loading ? (
          <Loading />
        ) : (
          <>
            <div className="overflow-x-auto custom-brand-scrollbar">
              <table className="w-full min-w-[900px] text-sm text-left align-middle border-collapse">
                <thead>
                  <tr>
                    <th style={{ width: '50px' }} className="na-table-th text-center">#</th>
                    <th className="na-table-th min-w-[240px]">Sản phẩm</th>
                    <th className="na-table-th">Thương hiệu</th>
                    <th className="na-table-th">Danh mục</th>
                    <th className="na-table-th">Giá bán / Giảm giá</th>
                    <th className="na-table-th">Tồn kho</th>
                    <th
                      style={{ width: '165px' }}
                      className="na-table-th text-right pr-6 sticky right-0 z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.04)]"
                    >
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E]">
                  {paginatedProducts.map((product, idx) => (
                    <tr
                      key={product.id}
                      className="hover:bg-[#F7F9FC] dark:hover:bg-[#182534] transition-colors group"
                    >
                      <td className="px-3 py-3.5 text-center text-gray-400 text-xs font-semibold whitespace-nowrap">
                        {startIndex + idx + 1}
                      </td>
                      <td className="px-4 py-3.5 min-w-[240px] max-w-[320px]">
                        <div className="flex items-center gap-3.5">
                          <img
                            className="admin-thumb border border-[#E6EBF1] dark:border-[#27303E] shrink-0 bg-white"
                            src={resolveImageUrl(product.imageUrl)}
                            referrerPolicy="no-referrer"
                            alt={product.name}
                            onError={(e: any) => {
                              e.target.onerror = null;
                              e.target.src = 'https://placehold.co/60x60?text=No+Img';
                            }}
                          />
                          <div className="min-w-0">
                            <div
                              className="font-semibold text-[#111928] dark:text-white line-clamp-1 break-words"
                              title={product.name}
                            >
                              {product.name}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5 text-xs text-gray-500 dark:text-gray-400 truncate">
                              <span className="truncate">/{product.slug || '—'}</span>
                              {product.isOffer && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F23030]/10 text-[#F23030] shrink-0">
                                  Ưu đãi nổi bật
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {product.brand?.name ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-[6px] text-xs font-semibold bg-[#F7F9FC] dark:bg-[#1F2A37] text-[#111928] dark:text-gray-200 border border-[#E6EBF1] dark:border-[#27303E]">
                            {product.brand.name}
                          </span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-gray-600 dark:text-gray-300 font-medium whitespace-nowrap">
                        {product.category?.name || '—'}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-bold text-[#111928] dark:text-white">
                          ₫{Number(product.price).toLocaleString('vi-VN')}
                        </div>
                        {product.discount > 0 && (() => {
                          const p = Number(product.price) || 0;
                          const d = Number(product.discount);
                          const isPct = d <= 100;
                          const amount = isPct ? Math.round((p * d) / 100) : d;
                          const pct = isPct ? d : (p > 0 ? Math.round((d / p) * 100) : 0);
                          const finalPrice = Math.max(0, p - amount);
                          return (
                            <div className="text-xs space-y-0.5 mt-0.5">
                              <span className="font-semibold text-[#F23030]">
                                -{pct}% (-₫{amount.toLocaleString('vi-VN')})
                              </span>
                              <div className="text-[11px] text-gray-500 dark:text-gray-400">
                                Bán: <strong>₫{finalPrice.toLocaleString('vi-VN')}</strong>
                              </div>
                            </div>
                          );
                        })()}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            product.stock <= 0
                              ? 'bg-[#F23030]/10 text-[#F23030]'
                              : product.stock <= 5
                              ? 'bg-amber-500/10 text-amber-600'
                              : 'bg-[#22AD5C]/10 text-[#22AD5C]'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              product.stock <= 0
                                ? 'bg-[#F23030]'
                                : product.stock <= 5
                                ? 'bg-amber-500'
                                : 'bg-[#22AD5C]'
                            }`}
                          />
                          {product.stock}
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap sticky right-0 bg-white dark:bg-[#122031] group-hover:bg-[#F7F9FC] dark:group-hover:bg-[#182534] transition-colors z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.04)]">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            className="p-2 rounded-[7px] text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-dark-3 hover:text-[#111928] dark:hover:text-white transition-colors"
                            to={`/products/${product.id}`}
                            title="Xem trên cửa hàng"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </Link>
                          <Link
                            className="p-2 rounded-[7px] text-primary hover:bg-primary/10 transition-colors"
                            to={`/admin/products/edit/${product.id}`}
                            title="Chỉnh sửa sản phẩm"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </Link>
                          <button
                            type="button"
                            className="p-2 rounded-[7px] text-[#F23030] hover:bg-[#F23030]/10 transition-colors"
                            onClick={() => setProductToDelete(product)}
                            title="Xóa sản phẩm"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-gray-500 dark:text-gray-400">
                        Không tìm thấy sản phẩm nào phù hợp.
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
                  itemLabel="sản phẩm"
                />
              </div>
            )}
          </>
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(productToDelete)}
        title="Xác nhận xóa sản phẩm"
        itemName={productToDelete?.name}
        confirmText="Xác nhận xóa"
        loading={isDeleting}
        onClose={() => setProductToDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export default AdminProducts;
