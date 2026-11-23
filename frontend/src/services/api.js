import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? 'http://localhost:8181/api' : '/api');

export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

export const resolveImageUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const normalizedUrl = url.replace(/^\/public\/images\//, '/images/');
  if (normalizedUrl.startsWith('/api/')) {
    return `${BACKEND_ORIGIN}${normalizedUrl}`;
  }
  if (normalizedUrl.startsWith('/uploads/')) {
    return `${API_BASE_URL}${normalizedUrl}`;
  }
  if (normalizedUrl.startsWith('/public/') || normalizedUrl.startsWith('/images/')) {
    return `${BACKEND_ORIGIN}${normalizedUrl}`;
  }
  return normalizedUrl;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

export default api;

export const getProducts = (params = {}) => api.get('/products', { params });
export const getProduct = (id) => api.get(`/products/${id}`);
export const getProductBySlug = (slug) => api.get(`/products/slug/${slug}`);
export const createProduct = (data) =>
  api.post(
    '/products',
    data,
    data instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
  );
export const updateProduct = (id, data) =>
  api.put(
    `/products/${id}`,
    data,
    data instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
  );
export const deleteProduct = (id) => api.delete(`/products/${id}`);

export const getCategories = (params = {}) => api.get('/categories', { params });
export const getCategory = (id) => api.get(`/categories/${id}`);
export const getCategoryTree = () => api.get('/categories/tree');
export const getCategoryParents = (excludeId) => api.get('/categories/parents', { params: { excludeId } });
export const createCategory = (data) => api.post('/categories', data);
export const updateCategory = (id, data) => api.put(`/categories/${id}`, data);
export const deleteCategory = (id) => api.delete(`/categories/${id}`);

export const registerUser = (data) => api.post('/users/register', data);
export const loginUser = (data) => api.post('/users/login', data);
export const getUsers = () => api.get('/users');

export const getOrders = () => api.get('/orders');
export const getOrder = (id) => api.get(`/orders/${id}`);
export const getOrdersByUser = (userId) => api.get(`/orders/user/${userId}`);
export const createOrder = (data) => api.post('/orders', data);
export const updateOrderStatus = (id, status) => api.put(`/orders/${id}/status`, { status });

export const getDashboardCounts = () => api.get('/dashboard/counts');

export const getContacts = () => api.get('/contacts');
export const createContact = (data) => api.post('/contacts', data);
export const updateContactStatus = (id, status) => api.patch(`/contacts/${id}/status?status=${status}`);
export const deleteContact = (id) => api.delete(`/contacts/${id}`);

export const getBrands = (params = {}) => api.get('/brands', { params });
export const getBrand = (id) => api.get(`/brands/${id}`);
export const createBrand = (data) =>
  api.post(
    '/brands',
    data,
    data instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
  );
export const updateBrand = (id, data) =>
  api.put(
    `/brands/${id}`,
    data,
    data instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
  );
export const toggleBrandActive = (id) => api.patch(`/brands/${id}/toggle-active`);
export const deleteBrand = (id) => api.delete(`/brands/${id}`);
export const uploadBrandImage = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post('/brands/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
  return response.data;
};

export const uploadImage = async (file, folder = 'products') => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('folder', folder);

  const response = await api.post('/upload/image', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
  return response.data;
};
