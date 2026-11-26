import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from '../lib/router';
import { getCategories, getProducts } from '../services/api';
import ProductCard from '../components/ProductCard';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';

function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || '';
  const [searchText, setSearchText] = useState('');
  const [categoryId, setCategoryId] = useState(initialCategory);

  useEffect(() => {
    Promise.all([getProducts(), getCategories()])
      .then(([productResponse, categoryResponse]) => {
        setProducts(productResponse.data);
        setCategories(categoryResponse.data);
      })
      .catch(() => setError('Could not load products. Make sure the backend is running.'))
      .finally(() => setLoading(false));
  }, []);

  const filteredProducts = useMemo(() => {
    const search = searchText.trim().toLowerCase();
    return products.filter((product) => {
      const matchesSearch =
        !search ||
        product.name.toLowerCase().includes(search) ||
        product.description?.toLowerCase().includes(search);
      const matchesCategory = !categoryId || String(product.category?.id) === String(categoryId);
      return matchesSearch && matchesCategory;
    });
  }, [products, searchText, categoryId]);

  const handleCategoryChange = (value) => {
    setCategoryId(value);
    if (value) setSearchParams({ category: value });
    else setSearchParams({});
  };

  return (
    <main className="container py-10">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div>
          <h1 className="section-title text-3xl mb-1">All Products</h1>
          <p className="text-gray-500 mb-0">Search and filter products easily.</p>
        </div>
        <Link
          to="/admin/products"
          className="px-4 py-2 rounded-xl font-medium bg-primary hover:bg-primary-hover text-white transition-colors"
        >
          ⚙️ Quản trị Product
        </Link>
      </div>

      <div className="bg-white rounded-2xl border-0 shadow-sm mb-6">
        <div className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Search</label>
              <input
                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                placeholder="Search by product name or description"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Category</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                value={categoryId}
                onChange={(e) => handleCategoryChange(e.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <ErrorMessage message={error} />
      {loading ? (
        <Loading message="Loading products..." />
      ) : (
        <>
          <div className="mb-3 text-gray-500">{filteredProducts.length} product(s) found</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <div key={product.id}>
                <ProductCard product={product} />
              </div>
            ))}
          </div>
          {filteredProducts.length === 0 && (
            <div className="p-4 mt-6 text-sm text-amber-800 rounded-xl bg-amber-50 border border-amber-200">
              No products match your search.
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default Products;
