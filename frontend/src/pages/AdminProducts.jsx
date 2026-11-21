import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteProduct, getProducts, resolveImageUrl } from '../services/api';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';

function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProducts = () => {
    setLoading(true);
    getProducts()
      .then((response) => setProducts(response.data))
      .catch(() => setError('Could not load products.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadProducts(); }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      await deleteProduct(id);
      loadProducts();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete product.');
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
      <ErrorMessage message={error} />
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
                      <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(product.id)}>Delete</button>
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
