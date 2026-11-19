import { useEffect, useState } from 'react';
import { resolveImageUrl, uploadImage } from '../services/api';

const emptyForm = {
  name: '',
  description: '',
  price: '',
  stock: '',
  imageUrl: '',
  categoryId: ''
};

function ProductForm({ categories, initialProduct, onSubmit, submitLabel }) {
  const [form, setForm] = useState(emptyForm);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    if (initialProduct) {
      setForm({
        name: initialProduct.name || '',
        description: initialProduct.description || '',
        price: initialProduct.price ?? '',
        stock: initialProduct.stock ?? '',
        imageUrl: initialProduct.imageUrl || '',
        categoryId: initialProduct.category?.id || ''
      });
    }
  }, [initialProduct]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setUploading(true);
      setUploadError('');
      const data = await uploadImage(file, 'products');
      if (data?.url) {
        setForm((current) => ({ ...current, imageUrl: data.url }));
      }
    } catch (err) {
      setUploadError(err.response?.data?.message || 'Tải ảnh lên thất bại. Vui lòng thử lại.');
    } finally {
      setUploading(false);
      // Reset input file value để có thể chọn lại cùng một file nếu muốn
      event.target.value = '';
    }
  };

  const handleRemoveImage = () => {
    setForm((current) => ({ ...current, imageUrl: '' }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit({
      ...form,
      price: Number(form.price),
      stock: Number(form.stock),
      categoryId: form.categoryId 
    });
  };

  return (
    <form onSubmit={handleSubmit} className="card card-body shadow-sm">
      <div className="row g-3">
        <div className="col-md-6">
          <label className="form-label">Product Name</label>
          <input className="form-control" name="name" value={form.name} onChange={handleChange} required />
        </div>
        <div className="col-md-3">
          <label className="form-label">Price (₫)</label>
          <input className="form-control" type="number" min="0" step="0.01" name="price" value={form.price} onChange={handleChange} required />
        </div>
        <div className="col-md-3">
          <label className="form-label">Stock</label>
          <input className="form-control" type="number" min="0" name="stock" value={form.stock} onChange={handleChange} required />
        </div>
        <div className="col-md-6">
          <label className="form-label">Category</label>
          <select className="form-select" name="categoryId" value={form.categoryId} onChange={handleChange} required>
            <option value="">Select category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </div>

        {/* PHẦN UPLOAD VÀ XEM TRƯỚC ẢNH */}
        <div className="col-md-6">
          <label className="form-label">Product Image</label>
          <div className="input-group mb-2">
            <input 
              type="file" 
              className="form-control" 
              accept="image/*" 
              onChange={handleFileChange} 
              disabled={uploading}
            />
          </div>
          {uploading && (
            <div className="text-primary small mb-2">
              <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
              Đang tải ảnh lên máy chủ...
            </div>
          )}
          {uploadError && (
            <div className="text-danger small mb-2">{uploadError}</div>
          )}

          {/* Đường dẫn URL (vẫn cho phép nhập hoặc chỉnh sửa trực tiếp) */}
          <input 
            className="form-control form-control-sm" 
            name="imageUrl" 
            value={form.imageUrl} 
            onChange={handleChange} 
            placeholder="Hoặc nhập đường dẫn ảnh (URL)..." 
          />

          {/* Xem trước ảnh preview */}
          {form.imageUrl && (
            <div className="mt-2 position-relative d-inline-block">
              <img 
                src={resolveImageUrl(form.imageUrl)} 
                alt="Product preview" 
                className="img-thumbnail"
                style={{ width: '130px', height: '130px', objectFit: 'cover' }}
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = 'https://placehold.co/130x130?text=No+Image';
                }}
              />
              <button
                type="button"
                className="btn btn-sm btn-danger position-absolute top-0 end-0 m-1"
                style={{ padding: '0.15rem 0.4rem', fontSize: '0.75rem', lineHeight: 1 }}
                onClick={handleRemoveImage}
                title="Xóa ảnh"
              >
                ✕
              </button>
            </div>
          )}
        </div>

        <div className="col-12">
          <label className="form-label">Description</label>
          <textarea className="form-control" rows="4" name="description" value={form.description} onChange={handleChange}></textarea>
        </div>
      </div>
      <div className="mt-4 d-flex gap-2">
        <button className="btn btn-primary" type="submit" disabled={uploading}>
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

export default ProductForm;
