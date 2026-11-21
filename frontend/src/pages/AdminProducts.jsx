import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { deleteProduct, getProducts, resolveImageUrl } from '../services/api';
import Loading from '../components/Loading';
import ToastNotify, { useToast } from '../components/ToastNotify';

function AdminProducts() {
  const location = useLocation();
  const [products, setProducts] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const { notify, showNotify, closeNotify } = useToast();

  const loadProducts = (silent = false) => {
    if (!silent) setLoading(true);
    getProducts()
      .then((response) => setProducts(Array.isArray(response.data) ? response.data : []))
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

  const handleDelete = async (product) => {
    if (!window.confirm(`Bạn có chắc muốn xóa sản phẩm "${product.name}"?`)) return;
    try {
      await deleteProduct(product.id);
      showNotify(`Đã xóa sản phẩm "${product.name}" thành công!`, 'success');
      loadProducts(true);
    } catch (err) {
      let msg = err.response?.data?.message || 'Không thể xóa sản phẩm.';
      if (typeof msg === 'string') {
        const lower = msg.toLowerCase();
        if (lower.includes('still used by another record') || lower.includes('constraint') || lower.includes('foreign key')) {
          msg = `Không thể xóa sản phẩm "${product.name}" vì đã có đơn hàng hoặc dữ liệu liên kết.`;
        }
      }
      showNotify(msg, 'error');
    }
  };

  const filtered = products.filter((product) => 
    product.name.toLowerCase().includes(keyword.toLowerCase()) ||
    (product.brand?.name && product.brand.name.toLowerCase().includes(keyword.toLowerCase())) ||
    (product.category?.name && product.category.name.toLowerCase().includes(keyword.toLowerCase()))
  );

  return (
    <main className="container py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="section-title mb-1">Product Management</h1>
          <p className="text-secondary mb-0">Quản lý danh sách và thông tin chi tiết sản phẩm.</p>
        </div>
        <Link to="/admin/products/add" className="btn btn-primary">+ Add Product</Link>
      </div>

      {/* Toast Notification góc trên phía bên phải (Giống Brand) */}
      <ToastNotify notify={notify} onClose={closeNotify} />

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <label className="form-label">Search products</label>
          <input 
            className="form-control" 
            value={keyword} 
            onChange={(e) => setKeyword(e.target.value)} 
            placeholder="Tìm theo tên sản phẩm, thương hiệu hoặc danh mục..." 
          />
        </div>
      </div>
      {loading ? <Loading /> : (
        <div className="table-responsive bg-white rounded-4 shadow-sm">
          <table className="table align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Image</th>
                <th>Product</th>
                <th>Brand</th>
                <th>Category</th>
                <th>Price / Discount</th>
                <th>Stock</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((product) => (
                <tr key={product.id}>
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
                  <td>
                    <div className="d-flex gap-2">
                      <Link className="btn btn-sm btn-outline-secondary" to={`/products/${product.id}`}>View</Link>
                      <Link className="btn btn-sm btn-outline-primary" to={`/admin/products/edit/${product.id}`}>Edit</Link>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(product)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="7" className="text-center py-4 text-secondary">
                    Không tìm thấy sản phẩm nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

export default AdminProducts;
