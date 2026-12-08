export type Role = 'CUSTOMER' | 'ADMIN';
export type DiscountType = 'PERCENTAGE' | 'FIXED';
export type OrderStatus = 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
  isActive?: boolean;
  createdAt?: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  isActive: boolean;
  _count?: { products: number };
}

export interface VariationAttribute {
  id: number;
  name: string;
  values: string[];
}

export interface ProductVariant {
  id: number;
  productId: number;
  name: string;
  attributes?: Record<string, string> | null;
  sku: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  imageUrl?: string | null;
  gallery?: string[] | null;
  isActive: boolean;
}

export interface Review {
  id: number;
  rating: number;
  comment?: string | null;
  images?: string[] | null;
  createdAt: string;
  user: { id: number; name: string };
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  sku: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  imageUrl: string;
  gallery?: string[] | null;
  brand?: string | null;
  isFeatured: boolean;
  isActive: boolean;
  categoryId: number;
  category?: { id: number; name: string; slug: string };
  variants?: ProductVariant[];
  avgRating?: number;
  reviewCount?: number;
  reviews?: Review[];
  createdAt?: string;
}

export interface CartSelectedOption {
  key: string;
  value: string;
  variantId?: number | null;
}

export interface CartItem {
  id?: number;
  productId: number;
  variantId?: number | null;
  variantKey?: string;
  selectedOptions?: CartSelectedOption[] | null;
  variant?: ProductVariant | null;
  quantity: number;
  product: Product;
}

export interface Coupon {
  id: number;
  code: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxUses?: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt?: string | null;
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  variantId?: number | null;
  variantName?: string | null;
  productName: string;
  productImage: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  taxAmount: number;
  total: number;
  couponCode?: string | null;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingPostal: string;
  shippingCountry: string;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  user?: { id: number; name: string; email: string };
  _count?: { items: number };
}

export interface StoreSetting {
  id: number;
  storeName: string;
  storeTagline: string;
  supportEmail: string;
  currencySymbol: string;
  taxRatePercent: number;
  flatShippingFee: number;
  freeShippingThreshold: number;
}
