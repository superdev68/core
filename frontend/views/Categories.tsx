import { useEffect, useState } from 'react';
import { Link } from '../lib/router';
import { getCategories } from '../services/api';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';

function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getCategories()
      .then((response) => setCategories(response.data))
      .catch(() => setError('Could not load categories.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="container py-10">
      <div className="flex flex-wrap justify-between items-center mb-6 gap-3">
        <div>
          <h1 className="section-title text-3xl mb-1">Categories</h1>
          <p className="text-gray-500 mb-0">Browse the SimpleShop catalog by category.</p>
        </div>
        <Link
          to="/admin/categories"
          className="px-4 py-2 rounded-xl font-medium bg-primary hover:bg-primary-hover text-white transition-colors"
        >
          ⚙️ Quản trị Category
        </Link>
      </div>
      <ErrorMessage message={error} />
      {loading ? (
        <Loading />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((category) => (
            <div key={category.id}>
              <div className="bg-white rounded-2xl h-full border-0 shadow-sm category-card">
                <div className="p-6 flex flex-col h-full">
                  <div className="text-4xl mb-3">
                    {category.name === 'Electronics'
                      ? '💻'
                      : category.name === 'Clothing'
                      ? '👕'
                      : category.name === 'Books'
                      ? '📚'
                      : '🎒'}
                  </div>
                  <h4 className="text-xl font-semibold mb-2">{category.name}</h4>
                  <p className="text-gray-500 mb-4 flex-grow">{category.description}</p>
                  <div>
                    <Link
                      className="inline-block px-4 py-2 rounded-xl text-sm font-medium border border-primary text-primary hover:bg-primary hover:text-white transition-colors"
                      to={`/products?category=${category.id}`}
                    >
                      View Products
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

export default Categories;
