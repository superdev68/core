import { useEffect, useState } from 'react';
import { Link, useParams } from '../lib/router';
import { getProduct, resolveImageUrl } from '../services/api';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';

function ProductDetails() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getProduct(id)
      .then((response) => setProduct(response.data))
      .catch(() => setError('Product could not be found.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <main className="container py-10"><Loading message="Loading product..." /></main>;
  if (error) return <main className="container py-10"><ErrorMessage message={error} /></main>;
  if (!product) return null;

  const outOfStock = product.stock <= 0;

  return (
    <main className="container py-10">
      <Link to="/products" className="text-primary hover:underline inline-block mb-4">
        ← Back to products
      </Link>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-1 items-center">
        <div className="lg:col-span-6">
          <img
            src={resolveImageUrl(product.imageUrl)}
            referrerPolicy="no-referrer"
            alt={product.name}
            className="max-w-full h-auto rounded-2xl shadow-sm details-image"
            onError={(event) => {
              event.currentTarget.src = 'https://placehold.co/900x650?text=SimpleShop';
            }}
          />
        </div>
        <div className="lg:col-span-6">
          {product.category?.name && (
            <span className="inline-block px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-800 mb-2">
              {product.category?.name}
            </span>
          )}
          <h1 className="text-3xl md:text-4xl font-bold mb-3">{product.name}</h1>
          <p className="text-gray-500 text-lg mb-4">{product.description}</p>
          {product.discount > 0 ? (() => {
            const p = Number(product.price) || 0;
            const d = Number(product.discount);
            const isPct = d <= 100;
            const amount = isPct ? Math.round((p * d) / 100) : d;
            const pct = isPct ? d : (p > 0 ? Math.round((d / p) * 100) : 0);
            const finalPrice = Math.max(0, p - amount);
            return (
              <div className="mb-3">
                <div className="text-3xl font-bold mb-1 text-primary">
                  ₫{finalPrice.toLocaleString('vi-VN')}
                </div>
                <div className="text-sm text-gray-400 line-through">
                  Giá gốc: ₫{p.toLocaleString('vi-VN')}
                </div>
                <div className="text-red-600 font-semibold text-sm">
                  Giảm: -{pct}% (-₫{amount.toLocaleString('vi-VN')})
                </div>
              </div>
            );
          })() : (
            <div className="text-3xl font-bold mb-3 text-primary">
              ₫{Number(product.price).toLocaleString('vi-VN')}
            </div>
          )}
          <p className={outOfStock ? 'text-red-600 font-semibold' : 'text-emerald-600 font-semibold'}>
            {outOfStock ? 'Out of Stock' : `${product.stock} items available`}
          </p>
        </div>
      </div>

      {product.details && Object.keys(product.details).length > 0 && (
        <div className="mt-10 bg-white border-0 shadow-sm rounded-2xl p-6">
          <h3 className="text-lg font-bold mb-4">⚙️ Thông số kỹ thuật (Specifications)</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <tbody className="divide-y divide-gray-200">
                {Object.entries(product.details).map(([key, val], idx) => (
                  <tr key={key} className={idx % 2 === 0 ? 'bg-gray-50/70 hover:bg-gray-100/70' : 'bg-white hover:bg-gray-50'}>
                    <td className="px-4 py-3 font-semibold text-gray-600" style={{ width: '30%' }}>
                      {key}
                    </td>
                    <td className="px-4 py-3 text-gray-800">
                      {typeof val === 'boolean' ? (val ? 'Có (True)' : 'Không (False)') : String(val)}
                    </td>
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
