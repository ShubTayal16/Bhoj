import {
  UserRole,
  OrderType,
  OrderStatus,
  TableStatus,
  ReservationStatus,
} from "../generated/client";

// ==================== User Types ====================
export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  restaurantId: string;
  phoneNumber?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
  restaurantId: string;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

// ==================== Restaurant Types ====================
export interface RestaurantSetup {
  name: string;
  description?: string;
  phoneNumber: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  timezone: string;
  currency: string;
  logoUrl?: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  licenseNumber?: string;
  gstin?: string;
}

export interface RestaurantInfo {
  id: string;
  name: string;
  logoUrl?: string;
  description?: string;
  phoneNumber: string;
  address: string;
  city: string;
}

// ==================== Table Types ====================
export interface TableInfo {
  id: string;
  tableNumber: number;
  sectionId: string;
  sectionName: string;
  status: TableStatus;
  seatingCapacity: number;
  currentOrderId?: string;
}

export interface TableStatusUpdate {
  tableId: string;
  status: TableStatus;
  notes?: string;
}

// ==================== Menu Types ====================
export interface MenuCategory {
  id: string;
  name: string;
  description?: string;
  parentId?: string;
  children?: MenuCategory[];
  items?: MenuItem[];
  sortOrder: number;
}

export interface MenuItem {
  id: string;
  code: string;
  name: string;
  description?: string;
  price: number;
  image?: string;
  isVegetarian: boolean;
  isSpicy: boolean;
  preparationTime: number;
  categoryId?: string;
  category?: MenuCategory;
  variations?: MenuItemVariation[];
}

export interface MenuItemVariation {
  id: string;
  name: string;
  additionalPrice: number;
  sortOrder: number;
}

// ==================== Order Types ====================
export interface OrderItemDetail {
  id: string; // Unique identifier for this order item (can be a UUID or database ID)
  menuItemId: string;
  menuItemName: string;
  quantity: number;
  basePrice: number;
  variations?: {
    id: string;
    name: string;
    value?: string;
    additionalPrice: number;
  }[];
  specialInstructions?: string;
  totalPrice: number;
}

export interface OrderCreateRequest {
  type: OrderType;
  tableId?: string;
  customerId?: string;
  customerName?: string;
  customerMobile?: string;
  customerAddress?: string;
  items: OrderItemDetail[];
  specialInstructions?: string;
  notes?: string;
}

export interface OrderUpdateRequest {
  status?: OrderStatus;
  items?: OrderItemDetail[];
  specialInstructions?: string;
  notes?: string;
}

export interface OrderResponse {
  id: string;
  orderId: string;
  type: OrderType;
  status: OrderStatus;
  totalAmount: number;
  discountAmount: number;
  taxAmount: number;
  finalAmount: number;
  items: OrderItemDetail[];
  createdAt: Date;
  updatedAt: Date;
}

// ==================== Payment Types ====================
export enum PaymentMode {
  CASH = "CASH",
  CARD = "CARD",
  UPI = "UPI",
  ONLINE = "ONLINE",
}

export interface PaymentRecord {
  id: string;
  amount: number;
  mode: PaymentMode;
  transactionRef?: string;
  createdAt: Date;
}

// ==================== Bill Types ====================
export interface BillResponse {
  id: string;
  billNumber: string;
  orderId: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  paymentStatus: string;
  items: OrderItemDetail[];
  payments: PaymentRecord[];
  issuedAt: Date;
}

// ==================== Reservation Types ====================
export interface ReservationRequest {
  tableId?: string;
  sectionId?: string;
  customerName: string;
  customerEmail?: string;
  customerMobile: string;
  numberOfGuests: number;
  reservationDate: Date;
  reservationTime: Date;
  duration?: number;
  notes?: string;
}

export interface ReservationResponse {
  id: string;
  customerName: string;
  numberOfGuests: number;
  reservationDate: Date;
  reservationTime: Date;
  status: ReservationStatus;
  table?: {
    id: string;
    tableNumber: number;
    sectionName: string;
  };
}

// ==================== Delivery Types ====================
export interface DeliveryOrderRequest {
  customerName: string;
  customerMobile: string;
  customerAddress: string;
  items: OrderItemDetail[];
  specialInstructions?: string;
  deliveryNotes?: string;
}

// ==================== API Request/Response Types ====================
export interface ApiPaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface ApiListResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Section {
  id: string;
  name: string;
  restaurantId: string;
  createdAt: string;
}

// ==================== Exported Enums ====================
export { UserRole, OrderType, OrderStatus, TableStatus, ReservationStatus };
