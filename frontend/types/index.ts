export interface User {
  id: number;
  name: string;
  email: string;
  role: 'ADMIN' | 'USER' | string;
  token?: string;
  phone?: string;
  address?: string;
}

export interface Category {
  id: number;
  name: string;
  slug?: string;
  description?: string;
  parentId?: number | null;
  parent?: Category | null;
  children?: Category[];
  displayOrder?: number;
  active?: boolean;
}

export interface Brand {
  id: number;
  name: string;
  slug: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  website?: string;
  active: boolean;
  featured?: boolean;
  displayOrder?: number;
}

export interface Product {
  id: number;
  name: string;
  slug?: string;
  description?: string;
  shortDescription?: string;
  price: number;
  discountPrice?: number;
  originalPrice?: number;
  costPrice?: number;
  stock: number;
  sku?: string;
  active?: boolean;
  featured?: boolean;
  imageUrl?: string;
  images?: string[];
  categoryId?: number;
  category?: Category;
  brandId?: number;
  brand?: Brand;
  createdDate?: string;
  registerDate?: string;
  [key: string]: any;
}

export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  productImage?: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface Order {
  id: number;
  orderNumber?: string;
  userId?: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  totalAmount: number;
  status: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  notes?: string;
  createdDate?: string;
  createdAt?: string;
  items?: OrderItem[];
}

export interface Contact {
  id: number;
  name: string;
  phone?: string;
  email?: string;
  message?: string;
  status?: string;
  note?: string;
  createdDate?: string;
  createdAt?: string;
}

export interface BlogPost {
  id: number;
  title: string;
  slug: string;
  summary?: string;
  content: string;
  thumbnailUrl?: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  categoryId?: number;
  category?: BlogCategory;
  authorId?: number;
  author?: BlogAuthor;
  tags?: BlogTag[];
  viewCount?: number;
  createdDate?: string;
  updatedDate?: string;
}

export interface BlogCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
  parentId?: number | null;
  parent?: BlogCategory | null;
  children?: BlogCategory[];
  postCount?: number;
}

export interface BlogAuthor {
  id: number;
  name: string;
  slug?: string;
  avatarUrl?: string;
  bio?: string;
  email?: string;
  role?: string;
  postCount?: number;
}

export interface BlogTag {
  id: number;
  name: string;
  slug: string;
}

export interface DashboardSummary {
  deliveredRevenue: number;
  grossRevenue: number;
  totalOrders: number;
  deliveredOrders: number;
  pendingOrders: number;
  cancelledOrders: number;
  totalCustomers: number;
  totalUsers: number;
  totalProducts: number;
  totalStock: number;
  outOfStockProducts: number;
  lowStockProducts: number;
  totalInventoryValue: number;
  categories: number;
  brands: number;
  contacts: number;
  blogPosts: number;
}

export interface OrderStatusStat {
  status: 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | string;
  count: number;
  totalAmount: number;
  percentage: number;
}

export interface ProductSalesStat {
  productId: string;
  name: string;
  imageUrl?: string | null;
  categoryName?: string | null;
  brandName?: string | null;
  price: number;
  stock: number;
  soldQuantity: number;
  revenue: number;
}

export interface InventoryProductItem {
  productId: string;
  name: string;
  imageUrl?: string | null;
  categoryName?: string | null;
  brandName?: string | null;
  price: number;
  stock: number;
  stockValue: number;
  stockStatus: 'OUT_OF_STOCK' | 'LOW_STOCK' | 'IN_STOCK' | string;
}

export interface InventoryStats {
  totalProducts: number;
  totalStockQuantity: number;
  totalInventoryValue: number;
  outOfStockCount: number;
  lowStockCount: number;
  inStockCount: number;
  lowStockThreshold: number;
  items: InventoryProductItem[];
}

export type RevenueGranularity = 'day' | 'month' | 'quarter' | 'year';

export interface RevenuePoint {
  key: string;
  label: string;
  deliveredRevenue: number;
  grossRevenue: number;
  orderCount: number;
}

export interface RevenueChartData {
  granularity: RevenueGranularity | string;
  year: number;
  month?: number | null;
  totalDeliveredRevenue: number;
  totalGrossRevenue: number;
  totalOrders: number;
  points: RevenuePoint[];
}
