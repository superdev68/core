import axios from 'axios';

// ================= CONFIGURATION =================
export const MEDUSA_URL =
  process.env.NEXT_PUBLIC_MEDUSA_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'https://api-v2.banmacbook.com';

export const MEDUSA_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ||
  'pk_bb4cf8d907cafa1e59d3bf71caa961643b642ceffbb3eb17e995dfc018bbe75f';

export const DEFAULT_REGION_ID =
  process.env.NEXT_PUBLIC_DEFAULT_REGION ||
  'reg_01M8KG7FGMWR2DW1ZG0R8PGVTB';

export const API_BASE_URL = MEDUSA_URL;
export const BACKEND_ORIGIN = MEDUSA_URL;

// ================= IMAGE RESOLVER =================
export const resolveImageUrl = (url?: string): string => {
  if (!url) return '';
  const trimmed = url.trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed;
  }
  const cleanUrl = trimmed.replace(/^\/public\/images\//, '/images/');
  if (cleanUrl.startsWith('/uploads/') || cleanUrl.startsWith('/images/')) {
    return `${MEDUSA_URL}${cleanUrl}`;
  }
  return `${MEDUSA_URL}/${cleanUrl.replace(/^\/+/, '')}`;
};

// ================= AXIOS INSTANCE =================
const api = axios.create({
  baseURL: MEDUSA_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Attach token or publishable key automatically
api.interceptors.request.use((config) => {
  const url = config.url || '';
  if (url.startsWith('/store/')) {
    config.headers = config.headers || {};
    config.headers['x-publishable-api-key'] = MEDUSA_PUBLISHABLE_KEY;
  } else if (url.startsWith('/admin/') || url.startsWith('/auth/')) {
    if (typeof window !== 'undefined') {
      try {
        const storedUser = JSON.parse(localStorage.getItem('simpleshopUser') || '{}');
        const token = storedUser?.token || localStorage.getItem('medusa_token');
        if (token) {
          config.headers = config.headers || {};
          config.headers['Authorization'] = `Bearer ${token}`;
        }
      } catch {}
    }
  }
  return config;
});

export default api;

// ================= NORMALIZERS (Keep 100% UI Interface) =================
export const normalizeProduct = (item: any) => {
  if (!item) return null;
  const variant = item.variants?.[0];
  const calculatedPrice =
    variant?.calculated_price?.calculated_amount ??
    variant?.prices?.[0]?.amount ??
    0;
  const originalPrice =
    variant?.calculated_price?.original_amount ?? calculatedPrice;
  const discount =
    originalPrice > calculatedPrice ? originalPrice - calculatedPrice : 0;

  // Extract specs details from metadata or product options (Size, Material, Specs)
  let details: Record<string, any> = item.metadata?.details || {};
  if (Object.keys(details).length === 0 && Array.isArray(item.options) && item.options.length > 0) {
    details = {};
    item.options.forEach((opt: any) => {
      if (opt.title && opt.values) {
        details[opt.title] = opt.values.map((v: any) => v.value).join(', ');
      }
    });
  }

  const category = item.categories?.[0]
    ? {
        id: item.categories[0].id,
        name: item.categories[0].name,
        slug: item.categories[0].handle,
        description: item.categories[0].description
      }
    : null;

  const brand = item.collection
    ? {
        id: item.collection.id,
        name: item.collection.title,
        slug: item.collection.handle,
        active: true
      }
    : null;

  return {
    ...item,
    id: item.id,
    name: item.title,
    slug: item.handle,
    description: item.description || '',
    shortDescription: item.subtitle || '',
    price: calculatedPrice,
    originalPrice: originalPrice,
    discountPrice: calculatedPrice,
    discount: discount,
    stock:
      item.variants?.reduce(
        (sum: number, v: any) => sum + (v.inventory_quantity ?? 10),
        0
      ) ?? 10,
    imageUrl: item.thumbnail || item.images?.[0]?.url || '',
    images:
      item.images?.map((img: any, idx: number) => ({
        url: typeof img === 'string' ? img : img.url,
        sortOrder: img.rank ?? idx
      })) || [],
    category,
    categoryId: category?.id,
    brand,
    brandId: brand?.id || item.collection_id,
    details,
    createdDate: item.created_at,
    registerDate: item.created_at,
    active: item.status !== 'draft',
    featured: Boolean(item.metadata?.featured)
  };
};

export const normalizeCategory = (cat: any) => {
  if (!cat) return null;
  return {
    ...cat,
    id: cat.id,
    name: cat.name,
    slug: cat.handle,
    description: cat.description || '',
    parentId: cat.parent_category_id || null,
    parent: cat.parent_category ? normalizeCategory(cat.parent_category) : null,
    children: Array.isArray(cat.category_children)
      ? cat.category_children.map(normalizeCategory)
      : [],
    active: true,
    displayOrder: cat.rank ?? 0
  };
};

export const normalizeBrand = (col: any) => {
  if (!col) return null;
  return {
    ...col,
    id: col.id,
    name: col.title,
    slug: col.handle,
    description: col.metadata?.description || '',
    logoUrl: col.metadata?.logoUrl || '',
    bannerUrl: col.metadata?.bannerUrl || '',
    website: col.metadata?.website || '',
    active: col.metadata?.active ?? true,
    displayOrder: 0
  };
};

export const normalizeOrder = (ord: any) => {
  if (!ord) return null;
  const customerName = ord.shipping_address
    ? `${ord.shipping_address.first_name || ''} ${ord.shipping_address.last_name || ''}`.trim()
    : ord.email || 'Khách hàng';

  const shippingAddress = ord.shipping_address
    ? [
        ord.shipping_address.address_1,
        ord.shipping_address.city,
        ord.shipping_address.country_code
      ]
        .filter(Boolean)
        .join(', ')
    : '';

  return {
    ...ord,
    id: ord.id,
    orderNumber: ord.display_id ? `#${ord.display_id}` : ord.id,
    customerName: customerName || 'Khách hàng',
    customerEmail: ord.email || '',
    customerPhone: ord.shipping_address?.phone || '',
    shippingAddress,
    totalAmount: ord.total ?? 0,
    status: (ord.metadata?.customStatus || ord.status || 'PENDING').toUpperCase(),
    orderDate: ord.created_at,
    createdAt: ord.created_at,
    items: (ord.items || []).map((it: any) => ({
      id: it.id,
      productId: it.product_id,
      productName: it.title,
      productImage: it.thumbnail,
      price: it.unit_price ?? 0,
      quantity: it.quantity ?? 1,
      subtotal: it.total ?? (it.unit_price * it.quantity)
    }))
  };
};

// ================= STOREFRONT & ADMIN PRODUCT APIS =================
export const getProducts = async (params: any = {}) => {
  const queryParams: any = {
    limit: params.limit || 50,
    offset: params.offset || 0,
    region_id: DEFAULT_REGION_ID,
    fields: '*variants.calculated_price,*categories,*images'
  };

  if (params.categoryId) {
    queryParams['category_id[]'] = params.categoryId;
  }
  if (params.keyword || params.q) {
    queryParams.q = params.keyword || params.q;
  }

  const response = await api.get('/store/products', { params: queryParams });
  const rawList = response.data?.products || [];
  const normalized = rawList.map(normalizeProduct);
  return { data: normalized, count: response.data?.count || normalized.length };
};

export const getProduct = async (id: string | number) => {
  const response = await api.get(`/store/products/${id}`, {
    params: {
      region_id: DEFAULT_REGION_ID,
      fields: '*variants.calculated_price,*categories,*images'
    }
  });
  return { data: normalizeProduct(response.data?.product) };
};

export const getProductBySlug = async (slug: string) => {
  const response = await api.get('/store/products', {
    params: {
      handle: slug,
      region_id: DEFAULT_REGION_ID,
      fields: '*variants.calculated_price,*categories,*images'
    }
  });
  const product = response.data?.products?.[0];
  return { data: normalizeProduct(product) };
};

export const createProduct = async (data: any) => {
  const payload = {
    title: data.name,
    description: data.description || '',
    thumbnail: data.imageUrl || (data.images?.[0]?.url || data.images?.[0]) || '',
    images: Array.isArray(data.images)
      ? data.images.map((img: any) => ({ url: typeof img === 'string' ? img : img.url }))
      : [],
    options: [{ title: 'Default', values: ['Default'] }],
    variants: [
      {
        title: 'Default',
        prices: [{ currency_code: 'vnd', amount: Number(data.price) || 0 }],
        manage_inventory: true,
        inventory_quantity: Number(data.stock) || 0
      }
    ],
    categories: data.categoryId ? [{ id: String(data.categoryId) }] : [],
    collection_id: data.brandId ? String(data.brandId) : undefined,
    metadata: {
      details: data.details || {},
      discount: data.discount || 0,
      starRating: data.starRating,
      isOffer: data.isOffer
    }
  };

  const response = await api.post('/admin/products', payload);
  return { data: normalizeProduct(response.data?.product || response.data) };
};

export const updateProduct = async (id: string | number, data: any) => {
  const payload: any = {
    title: data.name,
    description: data.description,
    thumbnail: data.imageUrl,
    metadata: {
      details: data.details || {},
      discount: data.discount || 0,
      starRating: data.starRating,
      isOffer: data.isOffer
    }
  };
  if (data.categoryId) {
    payload.categories = [{ id: String(data.categoryId) }];
  }
  if (data.brandId) {
    payload.collection_id = String(data.brandId);
  }

  const response = await api.post(`/admin/products/${id}`, payload);
  return { data: normalizeProduct(response.data?.product || response.data) };
};

export const deleteProduct = async (id: string | number) => {
  return api.delete(`/admin/products/${id}`);
};

// ================= CATEGORY APIS =================
export const getCategories = async (params: any = {}) => {
  const response = await api.get('/store/product-categories', {
    params: {
      limit: params.limit || 50,
      offset: params.offset || 0,
      fields: 'id,name,handle,description,parent_category_id,category_children'
    }
  });
  const list = response.data?.product_categories || [];
  return { data: list.map(normalizeCategory) };
};

export const getCategory = async (id: string | number) => {
  const response = await api.get(`/store/product-categories/${id}`);
  return { data: normalizeCategory(response.data?.product_category) };
};

export const getCategoryTree = () => getCategories();

export const getCategoryParents = async (excludeId?: string | number) => {
  const res = await getCategories();
  const list = (res.data || []).filter((c: any) => !excludeId || String(c.id) !== String(excludeId));
  return { data: list };
};

export const createCategory = async (data: any) => {
  const payload: any = {
    name: data.name,
    description: data.description || ''
  };
  if (data.parentId) {
    payload.parent_category_id = String(data.parentId);
  }
  const response = await api.post('/admin/product-categories', payload);
  return { data: normalizeCategory(response.data?.product_category || response.data) };
};

export const updateCategory = async (id: string | number, data: any) => {
  const payload: any = {
    name: data.name,
    description: data.description || ''
  };
  if (data.parentId !== undefined) {
    payload.parent_category_id = data.parentId ? String(data.parentId) : null;
  }
  const response = await api.post(`/admin/product-categories/${id}`, payload);
  return { data: normalizeCategory(response.data?.product_category || response.data) };
};

export const deleteCategory = (id: string | number) =>
  api.delete(`/admin/product-categories/${id}`);

// ================= BRANDS (COLLECTIONS) APIS =================
export const getBrands = async (params: any = {}) => {
  const response = await api.get('/store/collections', {
    params: { limit: params.limit || 50, offset: params.offset || 0 }
  });
  const list = response.data?.collections || [];
  return { data: list.map(normalizeBrand) };
};

export const getBrand = async (id: string | number) => {
  const response = await api.get(`/store/collections/${id}`);
  return { data: normalizeBrand(response.data?.collection) };
};

export const createBrand = async (data: any) => {
  const payload = {
    title: data.name,
    handle: data.slug || data.name.toLowerCase().replace(/\s+/g, '-'),
    metadata: {
      description: data.description || '',
      logoUrl: data.logoUrl || '',
      bannerUrl: data.bannerUrl || '',
      website: data.website || '',
      active: data.active ?? true
    }
  };
  const response = await api.post('/admin/collections', payload);
  return { data: normalizeBrand(response.data?.collection || response.data) };
};

export const updateBrand = async (id: string | number, data: any) => {
  const payload = {
    title: data.name,
    handle: data.slug,
    metadata: {
      description: data.description,
      logoUrl: data.logoUrl,
      bannerUrl: data.bannerUrl,
      website: data.website,
      active: data.active ?? true
    }
  };
  const response = await api.post(`/admin/collections/${id}`, payload);
  return { data: normalizeBrand(response.data?.collection || response.data) };
};

export const toggleBrandActive = async (id: string | number) => {
  const current = await getBrand(id);
  const nextActive = !current.data?.active;
  return updateBrand(id, { ...current.data, active: nextActive });
};

export const deleteBrand = (id: string | number) =>
  api.delete(`/admin/collections/${id}`);

export const uploadBrandImage = async (file: File) => {
  return uploadImage(file, 'brands');
};

// ================= FILE UPLOAD =================
export const uploadImage = async (file: File, folder = 'products') => {
  const formData = new FormData();
  formData.append('files', file);

  const response = await api.post('/admin/uploads', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });

  const fileObj = response.data?.files?.[0];
  const url = fileObj?.url || response.data?.url || '';
  return { url };
};

// ================= AUTH & USER APIS =================
export const loginUser = async (data: any) => {
  try {
    // 1. Try Admin Login first
    const response = await axios.post(`${MEDUSA_URL}/auth/user/emailpass`, data, {
      headers: { 'Content-Type': 'application/json' }
    });
    const token = response.data?.token;
    if (token) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('medusa_token', token);
      }
      return {
        data: {
          id: 'admin',
          name: data.email.split('@')[0],
          email: data.email,
          role: 'ADMIN',
          token
        }
      };
    }
    return response;
  } catch (adminErr: any) {
    // 2. Fallback to Customer Login
    try {
      const custRes = await axios.post(`${MEDUSA_URL}/auth/customer/emailpass`, data, {
        headers: { 'Content-Type': 'application/json' }
      });
      const token = custRes.data?.token;
      if (token && typeof window !== 'undefined') {
        localStorage.setItem('medusa_token', token);
      }
      return {
        data: {
          id: 'customer',
          name: data.email.split('@')[0],
          email: data.email,
          role: 'USER',
          token
        }
      };
    } catch {
      throw adminErr;
    }
  }
};

export const registerUser = async (data: any) => {
  return api.post('/auth/customer/emailpass', data);
};

export const getUsers = async () => {
  try {
    const response = await api.get('/admin/users');
    return { data: response.data?.users || [] };
  } catch {
    return { data: [] };
  }
};

// ================= ORDER APIS =================
export const getOrders = async () => {
  try {
    const response = await api.get('/admin/orders', {
      params: { limit: 50, fields: '*customer,*items,*shipping_address' }
    });
    const list = response.data?.orders || [];
    return { data: list.map(normalizeOrder) };
  } catch {
    return { data: [] };
  }
};

export const getOrder = async (id: string | number) => {
  const response = await api.get(`/admin/orders/${id}`, {
    params: { fields: '*customer,*items,*shipping_address' }
  });
  return { data: normalizeOrder(response.data?.order) };
};

export const getOrdersByUser = async (userId: string | number) => {
  try {
    const response = await api.get('/admin/orders', {
      params: { customer_id: userId, fields: '*customer,*items,*shipping_address' }
    });
    return { data: (response.data?.orders || []).map(normalizeOrder) };
  } catch {
    return { data: [] };
  }
};

export const createOrder = async (data: any) => {
  return api.post('/store/carts', data);
};

export const updateOrderStatus = async (id: string | number, status: string) => {
  if (status === 'CANCELLED') {
    const res = await api.post(`/admin/orders/${id}/cancel`);
    return { data: normalizeOrder(res.data?.order) };
  }
  const res = await api.post(`/admin/orders/${id}`, {
    metadata: { customStatus: status }
  });
  return { data: normalizeOrder(res.data?.order) };
};

// ================= DASHBOARD APIS =================
export const getDashboardCounts = async () => {
  try {
    const [prodRes, catRes, colRes] = await Promise.allSettled([
      api.get('/store/products', { params: { limit: 1 } }),
      api.get('/store/product-categories', { params: { limit: 1 } }),
      api.get('/store/collections', { params: { limit: 1 } })
    ]);

    const products = prodRes.status === 'fulfilled' ? prodRes.value.data?.count ?? 0 : 0;
    const categories = catRes.status === 'fulfilled' ? catRes.value.data?.count ?? 0 : 0;
    const brands = colRes.status === 'fulfilled' ? colRes.value.data?.count ?? 0 : 0;

    let orders = 0;
    let users = 0;
    try {
      const ordRes = await api.get('/admin/orders', { params: { limit: 1 } });
      orders = ordRes.data?.count ?? 0;
    } catch {}

    return {
      data: {
        products,
        categories,
        brands,
        orders,
        users,
        contacts: 0,
        blogPosts: 0
      }
    };
  } catch {
    return {
      data: { products: 0, categories: 0, brands: 0, orders: 0, users: 0, contacts: 0, blogPosts: 0 }
    };
  }
};

// ================= CONTACTS APIS (Fallback / Graceful Handling) =================
export const getContacts = async () => {
  try {
    const res = await api.get('/contacts');
    return { data: Array.isArray(res.data) ? res.data : [] };
  } catch {
    return { data: [] };
  }
};

export const createContact = async (data: any) => {
  return api.post('/contacts', data).catch(() => ({ data: { success: true } }));
};

export const updateContactStatus = async (id: string | number, status: string) => {
  return api.patch(`/contacts/${id}/status?status=${status}`).catch(() => ({ data: { id, status } }));
};

export const deleteContact = async (id: string | number) => {
  return api.delete(`/contacts/${id}`).catch(() => ({ data: { success: true } }));
};

// ================= BLOG APIS (Fallback / Graceful Handling) =================
export const getAdminBlogPosts = async (params = {}) => {
  try {
    const res = await api.get('/admin/blog/posts', { params });
    return { data: Array.isArray(res.data) ? res.data : [] };
  } catch {
    return { data: [] };
  }
};

export const getAdminBlogPost = async (id: string | number) => {
  return api.get(`/admin/blog/posts/${id}`).catch(() => ({ data: null }));
};

export const createBlogPost = (data: any) => api.post('/admin/blog/posts', data);
export const updateBlogPost = (id: string | number, data: any) => api.put(`/admin/blog/posts/${id}`, data);
export const deleteBlogPost = (id: string | number) => api.delete(`/admin/blog/posts/${id}`);
export const updateBlogPostStatus = (id: string | number, status: string) =>
  api.patch(`/admin/blog/posts/${id}/status`, null, { params: { status } });

export const getAdminBlogCategories = async () => {
  try {
    const res = await api.get('/admin/blog/categories');
    return { data: Array.isArray(res.data) ? res.data : [] };
  } catch {
    return { data: [] };
  }
};

export const getAdminBlogCategoryTree = () => getAdminBlogCategories();
export const createBlogCategory = (data: any) => api.post('/admin/blog/categories', data);
export const updateBlogCategory = (id: string | number, data: any) => api.put(`/admin/blog/categories/${id}`, data);
export const deleteBlogCategory = (id: string | number) => api.delete(`/admin/blog/categories/${id}`);

export const getAdminBlogAuthors = async () => {
  try {
    const res = await api.get('/admin/blog/authors');
    return { data: Array.isArray(res.data) ? res.data : [] };
  } catch {
    return { data: [] };
  }
};

export const createBlogAuthor = (data: any) => api.post('/admin/blog/authors', data);
export const updateBlogAuthor = (id: string | number, data: any) => api.put(`/admin/blog/authors/${id}`, data);
export const deleteBlogAuthor = (id: string | number) => api.delete(`/admin/blog/authors/${id}`);

export const getAdminBlogTags = async () => {
  try {
    const res = await api.get('/admin/blog/tags');
    return { data: Array.isArray(res.data) ? res.data : [] };
  } catch {
    return { data: [] };
  }
};

export const createBlogTag = (name: string, slug: string) =>
  api.post('/admin/blog/tags', null, { params: { name, slug } });
export const deleteBlogTag = (id: string | number) => api.delete(`/admin/blog/tags/${id}`);
export const getAdminBlogStats = async () => ({
  data: { totalPosts: 0, publishedPosts: 0, draftPosts: 0, totalViews: 0 }
});
export const uploadBlogImage = (file: File) => uploadImage(file, 'blog');
