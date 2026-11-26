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
