import axios from 'axios';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  (process.env.NODE_ENV === 'development' ? 'http://localhost:8181/api' : '/api');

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

const getStoredAdminToken = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('simpleshopUser');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return typeof parsed?.token === 'string' && parsed.token.trim()
      ? parsed.token.trim()
      : null;
  } catch {
    return null;
  }
};

api.interceptors.request.use((config) => {
  const token = getStoredAdminToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== 'undefined' && error?.response?.status === 401) {
      const requestUrl = error?.config?.url || '';
      if (!requestUrl.includes('/users/login') && !requestUrl.includes('/users/register')) {
        localStorage.removeItem('simpleshopUser');
        if (window.location.pathname.startsWith('/admin')) {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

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
export const getContactServices = (includeInactive = false) =>
  api.get('/contacts/services', { params: { includeInactive } });
export const createContactService = (data) => api.post('/contacts/services', data);
export const updateContactService = (id, data) => api.put(`/contacts/services/${id}`, data);
export const deleteContactService = (id) => api.delete(`/contacts/services/${id}`);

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

export const getBanners = (params = {}) => api.get('/banners', { params });
export const getBanner = (id) => api.get(`/banners/${id}`);
export const createBanner = (data) =>
  api.post(
    '/banners',
    data,
    data instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
  );
export const updateBanner = (id, data) =>
  api.put(
    `/banners/${id}`,
    data,
    data instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
  );
export const toggleBannerActive = (id) => api.patch(`/banners/${id}/toggle-active`);
export const deleteBanner = (id) => api.delete(`/banners/${id}`);
export const uploadBannerImage = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post('/banners/upload', formData, {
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

export const uploadImageFromUrl = async (url, folder = 'products') => {
  const response = await api.post('/upload/from-url', { url }, { params: { folder } });
  return response.data;
};

// ================= BLOG APIS =================
export const getAdminBlogPosts = (params = {}) => api.get('/admin/blog/posts', { params });
export const getAdminBlogPost = (id) => api.get(`/admin/blog/posts/${id}`);
export const createBlogPost = (data) => api.post('/admin/blog/posts', data);
export const updateBlogPost = (id, data) => api.put(`/admin/blog/posts/${id}`, data);
export const deleteBlogPost = (id) => api.delete(`/admin/blog/posts/${id}`);
export const updateBlogPostStatus = (id, status) => api.patch(`/admin/blog/posts/${id}/status`, null, { params: { status } });

export const getAdminBlogCategories = () => api.get('/admin/blog/categories');
export const getAdminBlogCategoryTree = () => api.get('/admin/blog/categories/tree');
export const createBlogCategory = (data) => api.post('/admin/blog/categories', data);
export const updateBlogCategory = (id, data) => api.put(`/admin/blog/categories/${id}`, data);
export const deleteBlogCategory = (id) => api.delete(`/admin/blog/categories/${id}`);

export const getAdminBlogAuthors = () => api.get('/admin/blog/authors');
export const createBlogAuthor = (data) => api.post('/admin/blog/authors', data);
export const updateBlogAuthor = (id, data) => api.put(`/admin/blog/authors/${id}`, data);
export const deleteBlogAuthor = (id) => api.delete(`/admin/blog/authors/${id}`);

export const getAdminBlogTags = () => api.get('/admin/blog/tags');
export const createBlogTag = (name, slug) => api.post('/admin/blog/tags', null, { params: { name, slug } });
export const deleteBlogTag = (id) => api.delete(`/admin/blog/tags/${id}`);

export const getAdminBlogStats = () => api.get('/admin/blog/stats');
export const uploadBlogImage = (file) => uploadImage(file, 'blog');

// ================= PRICING APIS =================
export const getAdminPricingTables = (params = {}) => api.get('/admin/pricing/tables', { params });
export const getAdminPricingTableDetail = (id) => api.get(`/admin/pricing/tables/${id}`);
export const createPricingTable = (data) => api.post('/admin/pricing/tables', data);
export const updatePricingTable = (id, data) => api.put(`/admin/pricing/tables/${id}`, data);
export const deletePricingTable = (id) => api.delete(`/admin/pricing/tables/${id}`);

export const getAdminPricingPlans = (tableId) => api.get(`/admin/pricing/tables/${tableId}/plans`);
export const createPricingPlan = (data) => api.post('/admin/pricing/plans', data);
export const updatePricingPlan = (id, data) => api.put(`/admin/pricing/plans/${id}`, data);
export const deletePricingPlan = (id) => api.delete(`/admin/pricing/plans/${id}`);

// ================= TEMPLATE APIS =================
export const getAdminTemplates = (params = {}) => api.get('/admin/templates', { params });
export const getAdminTemplate = (id) => api.get(`/admin/templates/${id}`);
export const createTemplate = (data) => api.post('/admin/templates', data);
export const updateTemplate = (id, data) => api.put(`/admin/templates/${id}`, data);
export const updateTemplateStatus = (id, status) =>
  api.patch(`/admin/templates/${id}/status`, null, { params: { status } });
export const deleteTemplate = (id) => api.delete(`/admin/templates/${id}`);

export const getAdminTemplateCreators = () => api.get('/admin/templates/creators');
export const createTemplateCreator = (data) => api.post('/admin/templates/creators', data);
export const updateTemplateCreator = (id, data) => api.put(`/admin/templates/creators/${id}`, data);
export const deleteTemplateCreator = (id) => api.delete(`/admin/templates/creators/${id}`);

export const getAdminTemplateTags = () => api.get('/admin/templates/tags');
export const createTemplateTag = (data) => api.post('/admin/templates/tags', data);
export const updateTemplateTag = (id, data) => api.put(`/admin/templates/tags/${id}`, data);
export const deleteTemplateTag = (id) => api.delete(`/admin/templates/tags/${id}`);
export const uploadTemplateImage = (file) => uploadImage(file, 'templates');
export const uploadTemplateImageFromUrl = (url) => uploadImageFromUrl(url, 'templates');

export const getAdminTemplateOrders = (params = {}) => api.get('/admin/templates/orders', { params });
export const getAdminTemplateOrder = (id) => api.get(`/admin/templates/orders/${id}`);
export const updateTemplateOrderStatus = (id, status) =>
  api.patch(`/admin/templates/orders/${id}/status`, null, { params: { status } });
export const deleteTemplateOrder = (id) => api.delete(`/admin/templates/orders/${id}`);

// Admin Wallet Management
export const getAdminWalletSummary = () => api.get('/admin/wallets/summary');
export const getAdminWallets = (params = {}) => api.get('/admin/wallets', { params });
export const adjustAdminWalletBalance = (userId, data) =>
  api.post(`/admin/wallets/${userId}/adjust`, data);
export const getAdminWalletTopups = (params = {}) => api.get('/admin/wallets/topups', { params });
export const syncAdminWalletTopup = (id) => api.post(`/admin/wallets/topups/${id}/sync`);
export const getAdminWalletTransactions = (params = {}) =>
  api.get('/admin/wallets/transactions', { params });



