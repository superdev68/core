import { Link } from '../lib/router';
import { resolveImageUrl } from '../services/api';

function ProductCard({ product }) {
  const outOfStock = product.stock <= 0;

  return (
    <div className="bg-white product-card h-full border-0 shadow-sm flex flex-col">
      <Link to={`/products/${product.id}`}>
        <img
          src={resolveImageUrl(product.imageUrl)}
          referrerPolicy="no-referrer"
          className="product-image"
          alt={product.name}
          onError={(event) => {
            event.currentTarget.src = 'https://placehold.co/900x650?text=SimpleShop';
          }}
        />
      </Link>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex justify-between items-start gap-2 mb-2">
          <h5 className="text-lg font-semibold text-gray-900 mb-0">{product.name}</h5>
          {product.category?.name && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-800 shrink-0">
              {product.category?.name}
            </span>
          )}
        </div>
        <p className="text-gray-500 text-sm flex-grow mb-3">
          {product.description?.length > 90
            ? `${product.description.slice(0, 90)}...`
            : product.description}
        </p>

        <div className="flex justify-between items-center mb-1">
          <div>
            {product.discount > 0 ? (() => {
              const p = Number(product.price) || 0;
              const d = Number(product.discount);
              const isPct = d <= 100;
              const amount = isPct ? Math.round((p * d) / 100) : d;
              const pct = isPct ? d : (p > 0 ? Math.round((d / p) * 100) : 0);
              const finalPrice = Math.max(0, p - amount);
              return (
                <div>
                  <div className="font-bold text-xl text-primary">
                    ₫{finalPrice.toLocaleString('vi-VN')}
                  </div>
                  <div className="text-xs text-gray-400 line-through">
                    ₫{p.toLocaleString('vi-VN')}
                  </div>
                  <div className="text-xs text-red-600 font-semibold">
                    -{pct}% (-₫{amount.toLocaleString('vi-VN')})
                  </div>
                </div>
              );
            })() : (
              <div className="font-bold text-xl text-primary">
                ₫{Number(product.price).toLocaleString('vi-VN')}
              </div>
            )}
          </div>
          <span className={`text-sm font-medium ${outOfStock ? 'text-red-600' : 'text-emerald-600'}`}>
            {outOfStock ? 'Out of Stock' : `${product.stock} left`}
          </span>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;
