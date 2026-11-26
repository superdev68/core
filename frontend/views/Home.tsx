import { useEffect, useState } from 'react';
import { Link } from '../lib/router';
import { getCategories, getProducts } from '../services/api';
import ProductCard from '../components/ProductCard';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';

function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([getProducts(), getCategories()])
      .then(([productResponse, categoryResponse]) => {
        setProducts(Array.isArray(productResponse.data) ? productResponse.data : []);
        setCategories(Array.isArray(categoryResponse.data) ? categoryResponse.data : []);
      })
      .catch(() => setError('Could not load the home page data. Make sure the backend is running.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <section className="hero-section">
        <div className="container">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6">
            <div className="lg:col-span-7">
              <span className="inline-block px-3 py-1 rounded-lg text-xs font-semibold bg-white text-primary mb-3">
                Simple. Useful. Beginner-friendly.
              </span>
              <h1 className="text-4xl md:text-5xl font-bold leading-tight">
                Everything you need, in one SimpleShop.
              </h1>
              <p className="text-lg md:text-xl text-white/90 mt-3 mb-6">
                Explore products, add them to your cart, place a demo order and manage the store from a simple admin dashboard.
              </p>
              <Link
                to="/products"
                className="inline-block px-6 py-3 rounded-xl font-medium bg-white text-gray-900 hover:bg-gray-100 transition-colors text-lg"
              >
                Shop Products
              </Link>
            </div>
            <div className="lg:col-span-5">
              <div className="hero-card border-0 shadow-lg">
                <div className="p-6">
                  <div className="flex justify-between mb-3">
                    <span>⚡ Fast browsing</span><span>✓</span>
                  </div>
                  <div className="flex justify-between mb-3">
                    <span>🛒 Easy cart</span><span>✓</span>
                  </div>
                  <div className="flex justify-between">
                    <span>📦 Simple order tracking</span><span>✓</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="container py-10">
        <ErrorMessage message={error} />
        {loading ? (
          <Loading message="Loading products..." />
        ) : (
          <>
            <section className="mb-10">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h2 className="section-title text-2xl mb-1">Shop by category</h2>
                  <p className="text-gray-500 mb-0">Start with what you need.</p>
                </div>
                <Link
                  to="/categories"
                  className="px-3 py-1.5 text-sm font-medium rounded-xl border border-primary text-primary hover:bg-primary hover:text-white transition-colors"
                >
                  View All
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {categories.map((category) => (
                  <div key={category.id}>
                    <Link to={`/products?category=${category.id}`} className="no-underline block h-full">
                      <div className="category-tile h-full p-6 bg-white rounded-2xl shadow-sm">
                        <div className="text-3xl mb-2">
                          {category.name === 'Electronics'
                            ? '💻'
                            : category.name === 'Clothing'
                            ? '👕'
                            : category.name === 'Books'
                            ? '📚'
                            : '🎒'}
                        </div>
                        <h5 className="text-lg font-semibold text-gray-900 mb-1">{category.name}</h5>
                        <p className="text-sm text-gray-500 mb-0">{category.description}</p>
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h2 className="section-title text-2xl mb-1">Featured products</h2>
                  <p className="text-gray-500 mb-0">A few popular demo products.</p>
                </div>
                <Link
                  to="/products"
                  className="px-3 py-1.5 text-sm font-medium rounded-xl border border-primary text-primary hover:bg-primary hover:text-white transition-colors"
                >
                  See All Products
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {products.slice(0, 4).map((product) => (
                  <div key={product.id}>
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </>
  );
}

export default Home;
