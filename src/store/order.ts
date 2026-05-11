"use client";

import { create } from "zustand";
import { OrderItemDetail } from "@/types";
import { onOrderUpdated, offOrderUpdated } from "@/hooks/useSocket";

export interface CustomerDetails {
  name?: string;
  mobile?: string;
  address?: string;
}

export interface TaxBreakdown {
  subtotal: number;
  cgst: number; // 2.5%
  sgst: number; // 2.5%
  totalTax: number;
  serviceCharge: number;
  discount: number;
  finalAmount: number;
}

export interface OrderDetails {
  id: string;
  orderNumber?: string;
  tableId: string;
  restaurantId?: string;
  status?: string;
  items: OrderItemDetail[];
  customerDetails?: CustomerDetails;
  serviceCharge: number;
  discountAmount: number;
  tax: TaxBreakdown;
}

interface OrderUpdateItem {
  menuItemId: string;
  quantity: number;
  basePrice: number;
}

interface OrderUpdatePayload {
  orderId?: string;
  status?: string;
  items?: OrderUpdateItem[];
}

interface OrderStore {
  runningOrders: Map<string, OrderDetails>;
  activeTableId: string | null;
  restaurantId: string | null;
  persistedOrderIds: Map<string, string>;
  autoSaveInProgress: Map<string, boolean>;
  setActiveTable: (tableId: string) => void;
  setRestaurantId: (restaurantId: string) => void;
  setPersistedOrderId: (tableId: string, orderId: string) => void;
  removePersistedOrderId: (tableId: string) => void;
  setAutoSaveStatus: (tableId: string, inProgress: boolean) => void;
  setRunningOrder: (order: OrderDetails) => void;
  removeRunningOrder: (orderId: string) => void;
  initializeWebSocketListeners: (_restaurantId: string) => void;
  cleanupWebSocketListeners: () => void;
}

const TAX_RATE_CGST = 0.025;
const TAX_RATE_SGST = 0.025;

export const calculateTaxBreakdown = (
  subtotal: number,
  serviceCharge: number,
  discount: number,
): TaxBreakdown => {
  const cgst = subtotal * TAX_RATE_CGST;
  const sgst = subtotal * TAX_RATE_SGST;
  const totalTax = cgst + sgst;
  const finalAmount = subtotal + totalTax + serviceCharge - discount;

  return {
    subtotal,
    cgst,
    sgst,
    totalTax,
    serviceCharge,
    discount,
    finalAmount,
  };
};

let orderUpdateHandler: ((data: OrderUpdatePayload) => void) | null = null;

export const useOrderStore = create<OrderStore>((set, get) => ({
  runningOrders: new Map(),
  activeTableId: null,
  restaurantId: null,
  persistedOrderIds: new Map(),
  autoSaveInProgress: new Map(),

  setActiveTable: (tableId: string) => set({ activeTableId: tableId }),

  setRestaurantId: (restaurantId: string) => set({ restaurantId }),

  setPersistedOrderId: (tableId: string, orderId: string) =>
    set((state) => {
      const updated = new Map(state.persistedOrderIds);
      updated.set(tableId, orderId);
      return { persistedOrderIds: updated };
    }),

  removePersistedOrderId: (tableId: string) =>
    set((state) => {
      const updated = new Map(state.persistedOrderIds);
      updated.delete(tableId);
      return { persistedOrderIds: updated };
    }),

  setAutoSaveStatus: (tableId: string, inProgress: boolean) =>
    set((state) => {
      const updated = new Map(state.autoSaveInProgress);
      updated.set(tableId, inProgress);
      return { autoSaveInProgress: updated };
    }),

  setRunningOrder: (order: OrderDetails) =>
    set((state) => {
      const updated = new Map(state.runningOrders);
      updated.set(order.id, order);
      return { runningOrders: updated };
    }),

  removeRunningOrder: (orderId: string) =>
    set((state) => {
      const updated = new Map(state.runningOrders);
      updated.delete(orderId);
      return { runningOrders: updated };
    }),

  initializeWebSocketListeners: (_restaurantId: string) => {
    void _restaurantId;
    if (orderUpdateHandler) {
      offOrderUpdated(orderUpdateHandler);
    }

    orderUpdateHandler = (data: OrderUpdatePayload) => {
      const orderId = data?.orderId;
      if (!orderId) {
        return;
      }

      const currentOrder = get().runningOrders.get(orderId);
      if (!currentOrder) {
        return;
      }

      const updatedOrder: OrderDetails = {
        ...currentOrder,
        status: data.status || currentOrder.status,
        items: currentOrder.items.map((item) => {
          const updatedItem = data.items?.find(
            (updated) => updated.menuItemId === item.menuItemId,
          );
          if (!updatedItem) {
            return item;
          }
          return {
            ...item,
            quantity: updatedItem.quantity,
            totalPrice: updatedItem.basePrice * updatedItem.quantity,
          };
        }),
      };

      set((state) => {
        const updated = new Map(state.runningOrders);
        updated.set(orderId, updatedOrder);
        return { runningOrders: updated };
      });
    };

    onOrderUpdated(orderUpdateHandler);
  },

  cleanupWebSocketListeners: () => {
    if (orderUpdateHandler) {
      offOrderUpdated(orderUpdateHandler);
      orderUpdateHandler = null;
    }

    set({ autoSaveInProgress: new Map() });
  },
}));
