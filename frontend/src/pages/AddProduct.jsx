import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createProduct, getBrands, getCategories } from '../services/api';
import ProductForm from '../components/ProductForm';
import Loading from '../components/Loading';
import ToastNotify, { useToast } from '../components/ToastNotify';

function AddProduct() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const { notify, showNotify, closeNotify } = useToast();

  useEffect(() => {
    Promise.all([getCategories(), getBrands({ active: true })])
      .then(([categoryRes, brandRes]) => {
        setCategories(Array.isArray(categoryRes.data) ? categoryRes.data : []);
        setBrands(Array.isArray(brandRes.data) ? brandRes.data : []);
      })
      .catch(() => showNotify('Không thể tải danh mục hoặc thương hiệu.', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (data) => {
    try {
      await createProduct(data);
      navigate('/admin/products', {
        state: {
          notify: {
            message: `Đã thêm sản phẩm "${data.name}" thành công!`,
            type: 'success'
          }
        }
      });
    } catch (err) {
      let msg = err.response?.data?.message || 'Không thể tạo sản phẩm.';
      showNotify(msg, 'error');
    }
  };

  return (
    <main className="container py-5">
      <Link to="/admin/products" className="text-decoration-none">← Back to products</Link>
      <h1 className="section-title mt-3 mb-4">Add Product</h1>

      {/* Toast Notification góc trên phía bên phải (Giống Brand) */}
      <ToastNotify notify={notify} onClose={closeNotify} />

      {loading ? (
        <Loading />
      ) : (
        <ProductForm 
          categories={categories} 
          brands={brands} 
          onSubmit={handleSubmit} 
          submitLabel="Create Product" 
        />
      )}
    </main>
  );
}

export default AddProduct;
