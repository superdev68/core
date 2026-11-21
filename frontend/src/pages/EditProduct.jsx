import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getBrands, getCategories, getProduct, updateProduct } from '../services/api';
import ProductForm from '../components/ProductForm';
import Loading from '../components/Loading';
import ToastNotify, { useToast } from '../components/ToastNotify';

function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const { notify, showNotify, closeNotify } = useToast();

  useEffect(() => {
    Promise.all([getProduct(id), getCategories(), getBrands()])
      .then(([productResponse, categoryResponse, brandResponse]) => {
        setProduct(productResponse.data);
        setCategories(Array.isArray(categoryResponse.data) ? categoryResponse.data : []);
        setBrands(Array.isArray(brandResponse.data) ? brandResponse.data : []);
      })
      .catch(() => showNotify('Không thể tải dữ liệu sản phẩm.', 'error'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (data) => {
    try {
      await updateProduct(id, data);
      navigate('/admin/products', {
        state: {
          notify: {
            message: `Đã cập nhật sản phẩm "${data.name}" thành công!`,
            type: 'success'
          }
        }
      });
    } catch (err) {
      let msg = err.response?.data?.message || 'Không thể cập nhật sản phẩm.';
      showNotify(msg, 'error');
    }
  };

  return (
    <main className="container py-5">
      <Link to="/admin/products" className="text-decoration-none">← Back to products</Link>
      <h1 className="section-title mt-3 mb-4">Edit Product</h1>

      {/* Toast Notification góc trên phía bên phải (Giống Brand) */}
      <ToastNotify notify={notify} onClose={closeNotify} />

      {loading ? (
        <Loading />
      ) : product ? (
        <ProductForm 
          categories={categories} 
          brands={brands} 
          initialProduct={product} 
          onSubmit={handleSubmit} 
          submitLabel="Update Product" 
        />
      ) : null}
    </main>
  );
}

export default EditProduct;
