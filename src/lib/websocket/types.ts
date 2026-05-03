/**
 * WebSocket Event Types for Restaurant Order Management
 */

export interface TableStatusChangedEvent {
  tableId: string;
  status: "VACANT" | "OCCUPIED" | "RESERVED" | "BROKEN";
  orderId?: string | null;
  timestamp: Date;
}

export interface OrderCreatedEvent {
  orderId: string;
  tableId: string;
  type: "DINE_IN" | "TAKEAWAY" | "DELIVERY";
  status: string;
  totalAmount: number;
  timestamp: Date;
}

export interface OrderUpdatedEvent {
  orderId: string;
  tableId?: string | null;
  items?: {
    menuItemId: string;
    quantity: number;
    basePrice: number;
  }[];
  totalAmount: number;
  status: string;
  timestamp: Date;
}

export interface OrderSettledEvent {
  orderId: string;
  tableId: string;
  paymentMode: string;
  finalAmount: number;
  timestamp: Date;
}

export interface WebSocketUser {
  sessionId: string;
  restaurantId: string;
  userId?: string;
}

export type WebSocketEventType =
  | "table:status-changed"
  | "order:created"
  | "order:updated"
  | "order:settled"
  | "connection:established";

export interface WebSocketMessage<T extends Record<string, unknown> = Record<string, unknown>> {
  type: WebSocketEventType;
  data: T;
  timestamp: Date;
}
