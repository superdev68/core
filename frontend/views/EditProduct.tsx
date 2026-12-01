import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from '../lib/router';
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <nav className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
            <Link to="/admin" className="hover:text-primary">Tổng quan</Link>
            <span>/</span>
            <Link to="/admin/products" className="hover:text-primary">Sản phẩm</Link>
            <span>/</span>
            <span className="text-primary font-semibold">Chỉnh sửa sản phẩm</span>
          </nav>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white">Chỉnh sửa sản phẩm</h2>
        </div>

        <Link to="/admin/products" className="na-btn-outline self-start sm:self-auto">
          ← Quay lại danh sách
        </Link>
      </div>

      <ToastNotify notify={notify} onClose={closeNotify} />

      {loading ? (
        <Loading />
      ) : product ? (
        <ProductForm
          categories={categories}
          brands={brands}
          initialProduct={product}
          onSubmit={handleSubmit}
          submitLabel="Cập nhật sản phẩm"
        />
      ) : null}
    </div>
  );
}

export default EditProduct;
