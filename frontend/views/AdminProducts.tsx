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
        // Đảm bảo sản phẩm mới tạo luôn hiển thị ở đầu danh sách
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

  // Hiển thị thông báo điều hướng từ AddProduct hoặc EditProduct nếu có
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
          lower.includes('foreign key')
        ) {
          msg = `Không thể xóa sản phẩm "${productToDelete.name}" vì đã có đơn hàng hoặc dữ liệu liên kết.`;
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
    <main className="container py-10">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div>
          <h1 className="section-title text-3xl mb-1">Product Management</h1>
          <p className="text-gray-500 mb-0">Quản lý danh sách và thông tin chi tiết sản phẩm.</p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/products"
            className="px-4 py-2 rounded-xl font-medium border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors"
          >
            ← Danh sách Product
          </Link>
          <Link
            to="/admin/products/add"
            className="px-4 py-2 rounded-xl font-medium bg-primary hover:bg-primary-hover text-white transition-colors"
          >
            + Add Product
          </Link>
        </div>
      </div>

      <ToastNotify notify={notify} onClose={closeNotify} />

      <div className="bg-white rounded-2xl border-0 shadow-sm mb-6">
        <div className="p-5">
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Search products</label>
          <input
            className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Tìm theo tên sản phẩm, thương hiệu hoặc danh mục..."
          />
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : (
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto custom-brand-scrollbar">
            <table className="w-full min-w-[900px] text-sm text-left align-middle">
              <thead className="bg-gray-50 text-gray-700 border-b border-gray-200 whitespace-nowrap">
                <tr>
                  <th style={{ width: '45px' }} className="px-3 py-3 text-center font-semibold">#</th>
                  <th style={{ width: '68px' }} className="px-3 py-3 font-semibold">Image</th>
                  <th className="px-3 py-3 font-semibold min-w-[180px] max-w-[260px]">Product</th>
                  <th className="px-3 py-3 font-semibold">Brand</th>
                  <th className="px-3 py-3 font-semibold">Category</th>
                  <th className="px-3 py-3 font-semibold">Price / Discount</th>
                  <th className="px-3 py-3 font-semibold">Stock</th>
                  <th
                    style={{ width: '180px' }}
                    className="px-3 py-3 font-semibold text-right whitespace-nowrap sticky right-0 bg-gray-50 z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.06)]"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paginatedProducts.map((product, idx) => (
                  <tr key={product.id} className="hover:bg-gray-50/80 transition-colors group">
                    <td className="px-3 py-3 text-center text-gray-400 text-xs font-semibold whitespace-nowrap">
                      {startIndex + idx + 1}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <img
                        className="admin-thumb"
                        src={resolveImageUrl(product.imageUrl)}
                        alt={product.name}
                        onError={(e: any) => {
                          e.target.onerror = null;
                          e.target.src = 'https://placehold.co/60x60?text=No+Img';
                        }}
                      />
                    </td>
                    <td className="px-3 py-3 min-w-[180px] max-w-[260px]">
                      <div className="font-semibold text-gray-900 line-clamp-1 break-words" title={product.name}>
                        {product.name}
                      </div>
                      <div className="text-xs text-gray-500 truncate max-w-full" title={product.slug}>
                        Slug: {product.slug || '—'}{' '}
                        {product.isOffer && (
                          <span className="inline-block px-2 py-0.5 rounded-md text-xs font-medium bg-red-600 text-white ml-1">
                            Hot Deal
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {product.brand?.name ? (
                        <span className="inline-block px-2.5 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-800 border border-gray-200">
                          {product.brand.name}
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-gray-700 whitespace-nowrap">{product.category?.name || '—'}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <div className="font-semibold text-gray-900">
                        ₫{Number(product.price).toLocaleString('vi-VN')}
                      </div>
                      {product.discount > 0 && (
                        <div className="text-xs text-red-600">
                          Giảm: ₫{Number(product.discount).toLocaleString('vi-VN')}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className={product.stock <= 0 ? 'text-red-600 font-bold' : 'text-gray-800'}>
                        {product.stock}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap sticky right-0 bg-white group-hover:bg-[#f9fafb] z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.06)]">
                      <div className="inline-flex gap-2">
                        <Link
                          className="px-3 py-1.5 text-xs font-medium rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors"
                          to={`/products/${product.id}`}
                        >
                          View
                        </Link>
                        <Link
                          className="px-3 py-1.5 text-xs font-medium rounded-xl border border-primary text-primary hover:bg-primary hover:text-white transition-colors"
                          to={`/admin/products/edit/${product.id}`}
                        >
                          Edit
                        </Link>
                        <button
                          className="px-3 py-1.5 text-xs font-medium rounded-xl border border-red-500 text-red-600 hover:bg-red-600 hover:text-white transition-colors"
                          onClick={() => setProductToDelete(product)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-gray-500">
                      Không tìm thấy sản phẩm nào.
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
                itemLabel="sản phẩm"
              />
            </div>
          )}
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(productToDelete)}
        title="Xác nhận xóa sản phẩm"
        itemName={productToDelete?.name}
        confirmText="Xác nhận xóa"
        loading={isDeleting}
        onClose={() => setProductToDelete(null)}
        onConfirm={confirmDelete}
      />
    </main>
  );
}

export default AdminProducts;
