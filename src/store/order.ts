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

interface OrderDetails {
  tableId: string;
  orderId: string;
  items: OrderItemDetail[];
  customerDetails?: CustomerDetails;
  serviceCharge: number;
  discountAmount: number;
  tax: TaxBreakdown;
}

interface OrderStore {
  runningOrders: Map<string, OrderDetails>; // key OrderId
  activeTableId: string | null; // the table currently on which the order is being placed
  currentOrderId: string | null; //the order currently being edited or displayed on screen
  restaurantId: string | null; // Phase 4: Store restaurant ID
  activeOrderStatus: Map<
    string,
    "INITIATED" | "PENDING" | "CONFIRMED" | "CANCELLED"
  >; // orderId -> status
  // Auto-save tracking (Phase 3)
  persistedOrderIds: Map<string, string>; // tableId -> orderId
  pendingChanges: Map<string, boolean>; // orderId -> hasPendingChanges
  autoSaveInProgress: Map<string, boolean>; // orderId -> saveInProgress
  autoSaveDebouncers: Map<string, NodeJS.Timeout | null>; // orderId -> debounceTimeout
  autoSaveDebounceMs: number; // 10 seconds

  // Actions
  setActiveTable: (tableId: string) => void;
  setRestaurantId: (restaurantId: string) => void; // Phase 4: Set restaurant ID
  setCurrentOrderId: (orderId: string) => void;
  getOrderDetails: () => OrderDetails | undefined;
  createOrderInStore: (
    tableId: string,
    restaurantId: string,
  ) => Promise<string>; // Returns orderId
  linkBackendOrderId: (localOrderId: string, backendOrderId: string) => void; // Link local order to backend ID

  addItem: (item: OrderItemDetail) => void;
  removeItem: (itemId: string) => void;
  updateItem: (itemId: string, quantity: number) => void;

  setCustomerDetails: (details: CustomerDetails) => void;
  setServiceCharge: (amount: number) => void;
  setDiscount: (amount: number) => void;

  calculateTotals: () => void;
  clearOrder: (orderId: string) => void;
  cancelOrder: (orderId: string) => void;
  saveOrder: () => void;

  // Phase 3: Auto-save actions
  triggerAutoSave: (orderId: string) => void;
  setPersistedOrderId: (tableId: string, orderId: string) => void;
  syncRemoteOrderUpdate: (
    orderId: string,
    items: OrderItemDetail[],
    totalAmount: number,
  ) => void;
  initializeWebSocketListeners: (restaurantId: string) => void;
  cleanupWebSocketListeners: () => void;
}

const TAX_RATE_CGST = 0.025; // 2.5%
const TAX_RATE_SGST = 0.025; // 2.5%

const calculateTaxBreakdown = (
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

export const useOrderStore = create<OrderStore>((set, get) => ({
  runningOrders: new Map(),
  activeTableId: null,
  currentOrderId: null,
  restaurantId: null,
  activeOrderStatus: new Map(),

  // Phase 3: Auto-save tracking initialization
  persistedOrderIds: new Map(),
  pendingChanges: new Map(),
  autoSaveInProgress: new Map(),
  autoSaveDebouncers: new Map(),
  autoSaveDebounceMs: 10000, // 10 seconds

  setRestaurantId: (restaurantId: string) => set({ restaurantId }),

  setActiveTable: (tableId: string) => set({ activeTableId: tableId }),

  setCurrentOrderId: (orderId: string) => set({ currentOrderId: orderId }),

  getOrderDetails: () => {
    const state = get();
    if (!state.currentOrderId) return undefined;
    return state.runningOrders.get(state.currentOrderId);
  },

  // Create a new order in the store with initial structure
  createOrderInStore: async (tableId: string, restaurantId: string) => {
    return new Promise((resolve) => {
      set((state) => {
        const newOrderId = `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        const newOrder: OrderDetails = {
          tableId,
          orderId: newOrderId,
          items: [],
          customerDetails: {},
          serviceCharge: 0,
          discountAmount: 0,
          tax: calculateTaxBreakdown(0, 0, 0),
        };

        const updatedOrders = new Map(state.runningOrders);
        updatedOrders.set(newOrderId, newOrder);

        const updatedStatus = new Map(state.activeOrderStatus);
        updatedStatus.set(newOrderId, "INITIATED");

        const updatedPersisted = new Map(state.persistedOrderIds);
        updatedPersisted.set(tableId, newOrderId);

        resolve(newOrderId);

        return {
          runningOrders: updatedOrders,
          currentOrderId: newOrderId,
          activeTableId: tableId,
          activeOrderStatus: updatedStatus,
          persistedOrderIds: updatedPersisted,
        };
      });
    });
  },

  // Link a local order to a backend order ID (called after order is created in DB)
  linkBackendOrderId: (localOrderId: string, backendOrderId: string) => {
    set((state) => {
      const order = state.runningOrders.get(localOrderId);
      if (!order) return {};

      // Update the order with new backend ID
      const updatedOrder: OrderDetails = {
        ...order,
        orderId: backendOrderId,
      };

      const updatedOrders = new Map(state.runningOrders);
      updatedOrders.delete(localOrderId);
      updatedOrders.set(backendOrderId, updatedOrder);

      // Update status map
      const updatedStatus = new Map(state.activeOrderStatus);
      const status = updatedStatus.get(localOrderId);
      if (status) {
        updatedStatus.delete(localOrderId);
        updatedStatus.set(backendOrderId, status);
      }

      // Update current order ID if it was the active one
      const currentOrderId =
        state.currentOrderId === localOrderId
          ? backendOrderId
          : state.currentOrderId;

      return {
        runningOrders: updatedOrders,
        activeOrderStatus: updatedStatus,
        currentOrderId,
      };
    });
  },

  addItem: (item: OrderItemDetail) =>
    set((state) => {
      if (!state.currentOrderId) {
        console.error("No current order ID set");
        return {};
      }

      const currentOrder = state.runningOrders.get(state.currentOrderId);
      if (!currentOrder) {
        console.error("Current order not found in store");
        return {};
      }

      const existingItem = currentOrder.items.find(
        (i) => i.menuItemId === item.menuItemId,
      );

      let newItems: OrderItemDetail[];

      if (existingItem) {
        newItems = currentOrder.items.map((i) =>
          i.menuItemId === item.menuItemId
            ? {
                ...i,
                quantity: i.quantity + item.quantity,
                totalPrice: (i.quantity + item.quantity) * i.basePrice,
              }
            : i,
        );
      } else {
        newItems = [...currentOrder.items, item];
      }

      const subtotal = newItems.reduce((sum, item) => sum + item.totalPrice, 0);
      const taxBreakdown = calculateTaxBreakdown(
        subtotal,
        currentOrder.serviceCharge,
        currentOrder.discountAmount,
      );

      const updatedOrder: OrderDetails = {
        ...currentOrder,
        items: newItems,
        tax: taxBreakdown,
      };

      const updatedOrders = new Map(state.runningOrders);
      updatedOrders.set(state.currentOrderId, updatedOrder);

      // Phase 3: Trigger auto-save
      setTimeout(() => get().triggerAutoSave(state.currentOrderId!));

      return {
        runningOrders: updatedOrders,
      };
    }),

  removeItem: (itemId: string) =>
    set((state) => {
      if (!state.currentOrderId) {
        console.error("No current order ID set");
        return {};
      }

      const currentOrder = state.runningOrders.get(state.currentOrderId);
      if (!currentOrder) {
        console.error("Current order not found in store");
        return {};
      }

      const newItems = currentOrder.items.filter(
        (i) => i.menuItemId !== itemId,
      );
      const subtotal = newItems.reduce((sum, item) => sum + item.totalPrice, 0);
      const taxBreakdown = calculateTaxBreakdown(
        subtotal,
        currentOrder.serviceCharge,
        currentOrder.discountAmount,
      );

      const updatedOrder: OrderDetails = {
        ...currentOrder,
        items: newItems,
        tax: taxBreakdown,
      };

      const updatedOrders = new Map(state.runningOrders);
      updatedOrders.set(state.currentOrderId, updatedOrder);

      // Phase 3: Trigger auto-save
      if (state.currentOrderId) {
        setTimeout(() => get().triggerAutoSave(state.currentOrderId!), 0);
      }

      return {
        runningOrders: updatedOrders,
      };
    }),

  updateItem: (itemId: string, quantity: number) =>
    set((state) => {
      if (!state.currentOrderId) {
        console.error("No current order ID set");
        return {};
      }

      const currentOrder = state.runningOrders.get(state.currentOrderId);
      if (!currentOrder) {
        console.error("Current order not found in store");
        return {};
      }

      const newItems = currentOrder.items
        .map((i) => {
          if (i.menuItemId === itemId) {
            const newQty = Math.max(0, quantity);
            return { ...i, quantity: newQty, totalPrice: newQty * i.basePrice };
          }
          return i;
        })
        .filter((i) => i.quantity > 0);

      const subtotal = newItems.reduce((sum, item) => sum + item.totalPrice, 0);
      const taxBreakdown = calculateTaxBreakdown(
        subtotal,
        currentOrder.serviceCharge,
        currentOrder.discountAmount,
      );

      const updatedOrder: OrderDetails = {
        ...currentOrder,
        items: newItems,
        tax: taxBreakdown,
      };

      const updatedOrders = new Map(state.runningOrders);
      updatedOrders.set(state.currentOrderId, updatedOrder);

      // Phase 3: Trigger auto-save
      if (state.currentOrderId) {
        setTimeout(() => get().triggerAutoSave(state.currentOrderId!), 0);
      }

      return {
        runningOrders: updatedOrders,
      };
    }),

  setCustomerDetails: (details: CustomerDetails) =>
    set((state) => {
      if (!state.currentOrderId) {
        console.error("No current order ID set");
        return {};
      }

      const currentOrder = state.runningOrders.get(state.currentOrderId);
      if (!currentOrder) {
        console.error("Current order not found in store");
        return {};
      }

      const updatedOrder: OrderDetails = {
        ...currentOrder,
        customerDetails: details,
      };

      const updatedOrders = new Map(state.runningOrders);
      updatedOrders.set(state.currentOrderId, updatedOrder);

      // Phase 3: Trigger auto-save
      if (state.currentOrderId) {
        setTimeout(() => get().triggerAutoSave(state.currentOrderId!));
      }

      return { runningOrders: updatedOrders };
    }),

  setServiceCharge: (amount: number) =>
    set((state) => {
      if (!state.currentOrderId) {
        console.error("No current order ID set");
        return {};
      }

      const currentOrder = state.runningOrders.get(state.currentOrderId);
      if (!currentOrder) {
        console.error("Current order not found in store");
        return {};
      }

      const subtotal = currentOrder.items.reduce(
        (sum, item) => sum + item.totalPrice,
        0,
      );
      const taxBreakdown = calculateTaxBreakdown(
        subtotal,
        amount,
        currentOrder.discountAmount,
      );

      const updatedOrder: OrderDetails = {
        ...currentOrder,
        serviceCharge: amount,
        tax: taxBreakdown,
      };

      const updatedOrders = new Map(state.runningOrders);
      updatedOrders.set(state.currentOrderId, updatedOrder);

      // Phase 3: Trigger auto-save
      if (state.currentOrderId) {
        setTimeout(() => get().triggerAutoSave(state.currentOrderId!), 0);
      }

      return { runningOrders: updatedOrders };
    }),

  setDiscount: (amount: number) =>
    set((state) => {
      if (!state.currentOrderId) {
        console.error("No current order ID set");
        return {};
      }

      const currentOrder = state.runningOrders.get(state.currentOrderId);
      if (!currentOrder) {
        console.error("Current order not found in store");
        return {};
      }

      const subtotal = currentOrder.items.reduce(
        (sum, item) => sum + item.totalPrice,
        0,
      );
      const taxBreakdown = calculateTaxBreakdown(
        subtotal,
        currentOrder.serviceCharge,
        amount,
      );

      const updatedOrder: OrderDetails = {
        ...currentOrder,
        discountAmount: amount,
        tax: taxBreakdown,
      };

      const updatedOrders = new Map(state.runningOrders);
      updatedOrders.set(state.currentOrderId, updatedOrder);

      // Phase 3: Trigger auto-save
      if (state.currentOrderId) {
        setTimeout(() => get().triggerAutoSave(state.currentOrderId!), 0);
      }

      return { runningOrders: updatedOrders };
    }),

  calculateTotals: () =>
    set((state) => {
      if (!state.currentOrderId) {
        console.error("No current order ID set");
        return {};
      }

      const currentOrder = state.runningOrders.get(state.currentOrderId);
      if (!currentOrder) {
        console.error("Current order not found in store");
        return {};
      }

      const subtotal = currentOrder.items.reduce(
        (sum, item) => sum + item.totalPrice,
        0,
      );
      const taxBreakdown = calculateTaxBreakdown(
        subtotal,
        currentOrder.serviceCharge,
        currentOrder.discountAmount,
      );

      const updatedOrder: OrderDetails = {
        ...currentOrder,
        tax: taxBreakdown,
      };

      const updatedOrders = new Map(state.runningOrders);
      updatedOrders.set(state.currentOrderId, updatedOrder);

      return { runningOrders: updatedOrders };
    }),

  clearOrder: (orderId: string) =>
    set((state) => {
      const updatedOrders = new Map(state.runningOrders);
      updatedOrders.delete(orderId);

      const updatedStatus = new Map(state.activeOrderStatus);
      updatedStatus.delete(orderId);

      const updatedPersisted = new Map(state.persistedOrderIds);

      // Find and remove the tableId -> orderId mapping
      let tableIdToRemove: string | null = null;
      updatedPersisted.forEach((id, tableId) => {
        if (id === orderId) {
          tableIdToRemove = tableId;
        }
      });

      if (tableIdToRemove) {
        updatedPersisted.delete(tableIdToRemove);
      }

      return {
        runningOrders: updatedOrders,
        activeOrderStatus: updatedStatus,
        persistedOrderIds: updatedPersisted,
        currentOrderId:
          state.currentOrderId === orderId ? null : state.currentOrderId,
      };
    }),

  cancelOrder: (orderId: string) =>
    set((state) => {
      const updatedStatus = new Map(state.activeOrderStatus);
      updatedStatus.set(orderId, "CANCELLED");

      return {
        activeOrderStatus: updatedStatus,
      };
    }),

  saveOrder: () => {
    // No-op, auto-save handles persistence
    console.log(
      "[Order Store] saveOrder called - auto-save handles persistence",
    );
  },

  // Phase 3: Auto-save with debounce (10 seconds, batched)
  triggerAutoSave: (orderId: string) => {
    const state = get();

    // Mark this order as having pending changes
    const updatedPendingChanges = new Map(state.pendingChanges);
    updatedPendingChanges.set(orderId, true);

    set({ pendingChanges: updatedPendingChanges });

    // Clear existing debounce timer for this order
    const existingTimer = state.autoSaveDebouncers.get(orderId);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    // Set new debounce timer (10 seconds)
    const newTimer = setTimeout(async () => {
      const currentState = get();
      const hasPendingChanges = currentState.pendingChanges.get(orderId);

      // Only save if there are pending changes
      if (!hasPendingChanges) {
        return;
      }

      const order = currentState.runningOrders.get(orderId);

      if (!order) {
        return;
      }

      try {
        set((s) => {
          const updated = new Map(s.autoSaveInProgress);
          updated.set(orderId, true);
          return { autoSaveInProgress: updated };
        });

        // Call auto-save API
        const response = await fetch("/api/orders/auto-save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            restaurantId: currentState.restaurantId,
            tableId: order.tableId,
            orderId: orderId,
            items: order.items.map((item) => ({
              menuItemId: item.menuItemId,
              quantity: item.quantity,
              basePrice: item.basePrice,
              totalPrice: item.totalPrice,
            })),
            customerDetails: order.customerDetails,
            serviceCharge: order.serviceCharge,
            discountAmount: order.discountAmount,
          }),
        });

        if (response.ok) {
          const data = await response.json();

          // Clear pending changes after successful save
          set((s) => {
            const updated = new Map(s.pendingChanges);
            updated.set(orderId, false);
            return { pendingChanges: updated };
          });

          console.log(`[Auto-save] Order ${orderId} saved successfully`);
        }
      } catch (error) {
        console.error(`[Auto-save] Failed to save order ${orderId}:`, error);
      } finally {
        set((s) => {
          const updated = new Map(s.autoSaveInProgress);
          updated.set(orderId, false);
          return { autoSaveInProgress: updated };
        });
      }
    }, state.autoSaveDebounceMs);

    // Store the new timer
    const updatedDebouncers = new Map(state.autoSaveDebouncers);
    updatedDebouncers.set(orderId, newTimer);
    set({ autoSaveDebouncers: updatedDebouncers });
  },

  // Phase 3: Sync remote order updates from WebSocket
  syncRemoteOrderUpdate: (
    orderId: string,
    items: OrderItemDetail[],
    totalAmount: number,
  ) => {
    const state = get();
    const order = state.runningOrders.get(orderId);

    if (!order) {
      return; // Order not found locally
    }

    // If this is the active order, update it
    if (orderId === state.currentOrderId) {
      const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
      const taxBreakdown = calculateTaxBreakdown(
        subtotal,
        order.serviceCharge,
        order.discountAmount,
      );

      const updatedOrder: OrderDetails = {
        ...order,
        items,
        tax: taxBreakdown,
      };

      set((s) => {
        const updated = new Map(s.runningOrders);
        updated.set(orderId, updatedOrder);
        return { runningOrders: updated };
      });

      console.log(`[WebSocket] Synced order ${orderId}`);
    } else {
      // Update in running orders (passive update)
      const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
      const taxBreakdown = calculateTaxBreakdown(
        subtotal,
        order.serviceCharge,
        order.discountAmount,
      );

      const updatedOrder: OrderDetails = {
        ...order,
        items,
        tax: taxBreakdown,
      };

      set((s) => {
        const updated = new Map(s.runningOrders);
        updated.set(orderId, updatedOrder);
        return { runningOrders: updated };
      });
    }
  },

  // Phase 3: Store persisted order ID (called after backend creates order)
  setPersistedOrderId: (tableId: string, orderId: string) =>
    set((state) => {
      const updated = new Map(state.persistedOrderIds);
      updated.set(tableId, orderId);
      return { persistedOrderIds: updated };
    }),

  // Phase 3: Initialize WebSocket listeners
  initializeWebSocketListeners: (restaurantId: string) => {
    const handleOrderUpdate = (data: any) => {
      const { orderId, items, totalAmount } = data;
      get().syncRemoteOrderUpdate(orderId, items, totalAmount);
    };

    onOrderUpdated(handleOrderUpdate);

    // Store cleanup function for later
    const cleanup = () => {
      offOrderUpdated(handleOrderUpdate);
    };

    // You could store this cleanup function in the state if needed
    console.log(
      `[WebSocket] Order listeners initialized for restaurant ${restaurantId}`,
    );
  },

  // Phase 3: Cleanup WebSocket listeners
  cleanupWebSocketListeners: () => {
    const state = get();

    // Clear all debounce timers
    state.autoSaveDebouncers.forEach((timer) => {
      if (timer) {
        clearTimeout(timer);
      }
    });

    set({
      autoSaveDebouncers: new Map(),
      pendingChanges: new Map(),
      autoSaveInProgress: new Map(),
    });

    console.log("[WebSocket] Cleanup completed");
  },
}));
