import { useEffect, useState } from 'react';
import { Link, useNavigate } from '../lib/router';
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <nav className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
            <Link to="/admin" className="hover:text-primary">Tổng quan</Link>
            <span>/</span>
            <Link to="/admin/products" className="hover:text-primary">Sản phẩm</Link>
            <span>/</span>
            <span className="text-primary font-semibold">Thêm sản phẩm</span>
          </nav>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white">Thêm sản phẩm mới</h2>
        </div>

        <Link to="/admin/products" className="na-btn-outline self-start sm:self-auto">
          ← Quay lại danh sách
        </Link>
      </div>

      <ToastNotify notify={notify} onClose={closeNotify} />

      {loading ? (
        <Loading />
      ) : (
        <ProductForm
          categories={categories}
          brands={brands}
          onSubmit={handleSubmit}
          submitLabel="Tạo sản phẩm"
        />
      )}
    </div>
  );
}

export default AddProduct;
