import { useEffect, useState, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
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
        if (lower.includes('still used by another record') || lower.includes('constraint') || lower.includes('foreign key')) {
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
    return products.filter((product) => 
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
    <main className="container py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="section-title mb-1">Product Management</h1>
          <p className="text-secondary mb-0">Quản lý danh sách và thông tin chi tiết sản phẩm.</p>
        </div>
        <div className="d-flex gap-2">
          <Link to="/products" className="btn btn-outline-secondary">
            ← Danh sách Product
          </Link>
          <Link to="/admin/products/add" className="btn btn-primary">+ Add Product</Link>
        </div>
      </div>

      {/* Toast Notification góc trên phía bên phải (Giống Brand) */}
      <ToastNotify notify={notify} onClose={closeNotify} />

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <label className="form-label">Search products</label>
          <input 
            className="form-control" 
            value={keyword} 
            onChange={(e) => {
              setKeyword(e.target.value);
              setCurrentPage(1);
            }} 
            placeholder="Tìm theo tên sản phẩm, thương hiệu hoặc danh mục..." 
          />
        </div>
      </div>
      {loading ? <Loading /> : (
        <div className="bg-white rounded-4 shadow-sm overflow-hidden">
          <div className="table-responsive">
            <table className="table align-middle mb-0 table-hover">
              <thead className="table-light">
                <tr>
                  <th style={{ width: '45px' }} className="text-center">#</th>
                  <th>Image</th>
                  <th>Product</th>
                  <th>Brand</th>
                  <th>Category</th>
                  <th>Price / Discount</th>
                  <th>Stock</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedProducts.map((product, idx) => (
                  <tr key={product.id}>
                    <td className="text-center text-muted small fw-semibold">
                      {startIndex + idx + 1}
                    </td>
                    <td>
                      <img 
                        className="admin-thumb" 
                        src={resolveImageUrl(product.imageUrl)} 
                        alt={product.name} 
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'https://placehold.co/60x60?text=No+Img';
                        }}
                      />
                    </td>
                    <td>
                      <div className="fw-semibold">{product.name}</div>
                      <div className="small text-secondary">
                        Slug: {product.slug || '—'} {product.isOffer && <span className="badge text-bg-danger ms-1">Hot Deal</span>}
                      </div>
                    </td>
                    <td>
                      {product.brand?.name ? (
                        <span className="badge text-bg-light border">{product.brand.name}</span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td>{product.category?.name || '—'}</td>
                    <td>
                      <div className="fw-semibold">₫{Number(product.price).toLocaleString('vi-VN')}</div>
                      {product.discount > 0 && (
                        <div className="small text-danger">Giảm: ₫{Number(product.discount).toLocaleString('vi-VN')}</div>
                      )}
                    </td>
                    <td>
                      <span className={product.stock <= 0 ? 'text-danger fw-bold' : ''}>
                        {product.stock}
                      </span>
                    </td>
                    <td className="text-end">
                      <div className="d-inline-flex gap-2">
                        <Link className="btn btn-sm btn-outline-secondary" to={`/products/${product.id}`}>View</Link>
                        <Link className="btn btn-sm btn-outline-primary" to={`/admin/products/edit/${product.id}`}>Edit</Link>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => setProductToDelete(product)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan="8" className="text-center py-4 text-secondary">
                      Không tìm thấy sản phẩm nào.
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
                itemLabel="sản phẩm"
              />
            </div>
          )}
        </div>
      )}

      {/* Modal xác nhận xóa ở giữa trang */}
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
