import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getProduct, resolveImageUrl } from '../services/api';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';

function ProductDetails({ onAddToCart }) {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getProduct(id)
      .then((response) => setProduct(response.data))
      .catch(() => setError('Product could not be found.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <main className="container py-5"><Loading message="Loading product..." /></main>;
  if (error) return <main className="container py-5"><ErrorMessage message={error} /></main>;
  if (!product) return null;

  const outOfStock = product.stock <= 0;

  return (
    <main className="container py-5">
      <Link to="/products" className="text-decoration-none">← Back to products</Link>
      <div className="row g-5 mt-1 align-items-center">
        <div className="col-lg-6">
          <img src={resolveImageUrl(product.imageUrl)} alt={product.name} className="img-fluid rounded-4 shadow-sm details-image" onError={(event) => { event.currentTarget.src = 'https://placehold.co/900x650?text=SimpleShop'; }} />
        </div>
        <div className="col-lg-6">
          <span className="badge text-bg-light mb-2">{product.category?.name}</span>
          <h1 className="display-6 fw-bold">{product.name}</h1>
          <p className="text-secondary fs-5">{product.description}</p>
          <div className="fs-2 fw-bold mb-1 text-primary">₫{Number(product.price).toLocaleString('vi-VN')}</div>
          {product.discount > 0 && (
            <div className="text-danger fw-semibold mb-2">Giảm: ₫{Number(product.discount).toLocaleString('vi-VN')}</div>
          )}
          <p className={outOfStock ? 'text-danger fw-semibold' : 'text-success fw-semibold'}>
            {outOfStock ? 'Out of Stock' : `${product.stock} items available`}
          </p>

          {!outOfStock && (
            <div className="row g-2 align-items-end mt-3">
              <div className="col-sm-4">
                <label className="form-label">Quantity</label>
                <input
                  type="number"
                  className="form-control"
                  min="1"
                  max={product.stock}
                  value={quantity}
                  onChange={(event) => setQuantity(Math.max(1, Math.min(product.stock, Number(event.target.value))))}
                />
              </div>
              <div className="col-sm-8">
                <button className="btn btn-primary btn-lg w-100" onClick={() => onAddToCart(product, quantity)}>
                  Add {quantity} to Cart
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {product.details && Object.keys(product.details).length > 0 && (
        <div className="mt-5 card border-0 shadow-sm rounded-4 p-4">
          <h3 className="h5 fw-bold mb-3">⚙️ Thông số kỹ thuật (Specifications)</h3>
          <div className="table-responsive">
            <table className="table table-striped table-hover mb-0">
              <tbody>
                {Object.entries(product.details).map(([key, val]) => (
                  <tr key={key}>
                    <td className="fw-semibold text-secondary" style={{ width: '30%' }}>{key}</td>
                    <td>{typeof val === 'boolean' ? (val ? 'Có (True)' : 'Không (False)') : String(val)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}

export default ProductDetails;
