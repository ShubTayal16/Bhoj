"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  Suspense,
} from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { useRestaurantStore } from "@/store/restaurant";
import { useMenuStore } from "@/store/menu";
import {
  useOrderStore,
  calculateTaxBreakdown,
  CustomerDetails,
  OrderDetails,
} from "@/store/order";
import { MenuItem, OrderItemDetail } from "@/types";
import apiClient from "@/lib/utils/apiClient";

import { CategorySidebar } from "@/components/orders/CategorySidebar";
import { OrderSummary } from "@/components/orders/OrderSummary";
import { OrderSummaryActions } from "@/components/orders/OrderSummaryActions";
import {
  SettlementModal,
  SettlementData,
} from "@/components/orders/SettlementModal";
import { BillTemplate } from "@/components/orders/BillTemplate";
import { KOTTemplate } from "@/components/orders/KOTTemplate";
import { Phone, MapPin, X, ChefHat, Edit, ArrowLeft } from "lucide-react";

function OrdersPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const { restaurant } = useRestaurantStore();
  const { categories, items, fetchCategories, fetchItems } = useMenuStore();
  const {
    setPersistedOrderId,
    removePersistedOrderId,
    setRunningOrder,
    removeRunningOrder,
  } = useOrderStore();

  const tableId = searchParams?.get("tableId");
  const orderIdParam = searchParams?.get("orderId");

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [localOrderId, setLocalOrderId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tableName, setTableName] = useState<string>("");
  const [showCustomerDetails, setShowCustomerDetails] = useState(false);
  const [showSettlement, setShowSettlement] = useState(false);
  const [showBillModal, setShowBillModal] = useState(false);
  const [showKOTModal, setShowKOTModal] = useState(false);
  const [lastOrderNumber, setLastOrderNumber] = useState<string>("");
  const [formData, setFormData] = useState<CustomerDetails>({
    name: "",
    mobile: "",
    address: "",
  });
  const [customerDetails, setCustomerDetails] = useState<CustomerDetails>({});
  const [serviceCharge, setServiceCharge] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [, setIsSaving] = useState(false);

  const menuItemById = useMemo(
    () => new Map(items.map((item) => [item.id, item])),
    [items],
  );

  useEffect(() => {
    if (!tableId) {
      setError("No table selected");
      return;
    }
    setTableName(`Table ${tableId}`);

    if (categories.length === 0 && user?.restaurantId) {
      fetchCategories(user.restaurantId);
      fetchItems(user.restaurantId);
    }
  }, []);

  useEffect(() => {
    if (!orderIdParam) {
      return;
    }

    fetchOrder(orderIdParam);
  }, [orderIdParam]);

  const mapApiOrderToOrderDetails = useCallback(
    (apiOrder: any): OrderDetails => {
      const mappedItems: OrderItemDetail[] = (apiOrder.items || []).map(
        (item: any) => {
          const menuItem = menuItemById.get(item.menuItemId as string);
          const basePrice = (item.basePrice as number) || 0;
          const quantity = (item.quantity as number) || 0;
          const variationItems = item.variations || [];
          return {
            id: item.id,
            menuItemId: item.menuItemId as string,
            menuItemName: menuItem?.name as string,
            quantity,
            basePrice,
            totalPrice: basePrice * quantity,
            specialInstructions: (item.specialInstructions as string) || "",
            notes: (item.notes as string) || "",
            variations:
              variationItems.map((variation: any) => ({
                id: variation.variationId as string,
                name: variation.name as string,
                value: variation.value as string,
                additionalPrice: variation.additionalPrice as number,
              })) || [],
          };
        },
      );

      const subtotal = mappedItems.reduce(
        (sum, item) => sum + item.totalPrice,
        0,
      );

      const serviceChargeValue = apiOrder.serviceCharge || 0;
      const discountAmountValue = apiOrder.discountAmount || 0;
      const tax = calculateTaxBreakdown(
        subtotal,
        serviceChargeValue,
        discountAmountValue,
      );

      return {
        id: apiOrder.id,
        orderNumber: apiOrder.orderId,
        tableId: apiOrder.tableId,
        restaurantId: apiOrder.restaurantId,
        status: apiOrder.status,
        items: mappedItems,
        customerDetails: {
          name: apiOrder.customerName,
          mobile: apiOrder.customerMobile,
          address: apiOrder.customerAddress,
        },
        serviceCharge: serviceChargeValue,
        discountAmount: discountAmountValue,
        tax,
      };
    },
    [menuItemById],
  );

  const fetchOrder = useCallback(
    async (orderId: string) => {
      setError(null);

      try {
        const { data } = await apiClient.get(`/api/orders/${orderId}`);
        if (!data.success) {
          throw new Error(data.error || "Failed to load order");
        }

        const orderDetails = mapApiOrderToOrderDetails(data.data);
        setOrder(orderDetails);
        setLocalOrderId(orderDetails.id);
        setCustomerDetails(orderDetails.customerDetails || {});
        setServiceCharge(orderDetails.serviceCharge || 0);
        setDiscount(orderDetails.discountAmount || 0);
        setLastOrderNumber(orderDetails.orderNumber || "");
        setRunningOrder(orderDetails);
        if (tableId) {
          setPersistedOrderId(tableId, orderDetails.id);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load order");
      }
    },
    [mapApiOrderToOrderDetails, setPersistedOrderId, setRunningOrder, tableId],
  );

  const clearLocalOrder = () => {
    setOrder(null);
    setLocalOrderId(null);
    setCustomerDetails({});
    setFormData({ name: "", mobile: "", address: "" });
    setServiceCharge(0);
    setDiscount(0);
    setLastOrderNumber("");
  };

  const createDraftOrder = async (): Promise<OrderDetails> => {
    if (!user?.restaurantId || !tableId) {
      throw new Error("Missing restaurant or table details");
    }

    const { data } = await apiClient.post("/api/orders", {
      restaurantId: user.restaurantId,
      tableId,
      type: "DINE_IN",
      items: [],
      status: "DRAFT",
      customerName: customerDetails.name,
      customerMobile: customerDetails.mobile,
      customerAddress: customerDetails.address,
    });

    if (!data.success) {
      throw new Error(data.error || "Failed to create draft order");
    }

    const orderDetails = mapApiOrderToOrderDetails(data.data);
    setOrder(orderDetails);
    setLocalOrderId(orderDetails.id);
    setPersistedOrderId(tableId, orderDetails.id);
    setRunningOrder(orderDetails);
    return orderDetails;
  };

  const ensureOrderId = async () => {
    if (localOrderId) {
      return localOrderId;
    }

    const createdOrder = await createDraftOrder();
    return createdOrder.id;
  };

  const updateLocalOrder = (updatedOrder: OrderDetails) => {
    setOrder(updatedOrder);
    setRunningOrder(updatedOrder);
    if (tableId) {
      setPersistedOrderId(tableId, updatedOrder.id);
    }
  };

  const handleAddItem = async (menuItem: MenuItem) => {
    if (!tableId) {
      setError("No table selected");
      return;
    }

    try {
      setError(null);
      setIsSaving(true);
      const orderId = await ensureOrderId();

      const { data } = await apiClient.put(`/api/orders/${orderId}/items`, {
        action: "add",
        item: {
          menuItemId: menuItem.id,
          quantity: 1,
          basePrice: menuItem.price,
          specialInstructions: "",
          notes: "",
        },
      });

      if (!data.success) {
        throw new Error(data.error || "Failed to add item");
      }

      const updatedOrder = mapApiOrderToOrderDetails(data.data);
      updateLocalOrder(updatedOrder);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add item");
    } finally {
      setIsSaving(false);
    }
  };

  const findOrderItem = (orderItemId: string) =>
    order?.items.find((item) => item.id === orderItemId);

  const handleUpdateQuantity = async (
    orderItemId: string,
    quantity: number,
  ) => {
    if (!order || quantity <= 0) {
      return handleRemoveItem(orderItemId);
    }

    const existingItem = findOrderItem(orderItemId);
    if (!existingItem || !localOrderId) {
      return;
    }

    try {
      setError(null);
      setIsSaving(true);

      const { data } = await apiClient.put(
        `/api/orders/${localOrderId}/items`,
        {
          action: "update",
          itemId: existingItem.id,
          quantity,
        },
      );

      if (!data.success) {
        throw new Error(data.error || "Failed to update item quantity");
      }

      const updatedOrder = mapApiOrderToOrderDetails(data.data);
      updateLocalOrder(updatedOrder);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update item quantity",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveItem = async (orderItemId: string) => {
    if (!order || !localOrderId) {
      return;
    }

    const existingItem = findOrderItem(orderItemId);
    if (!existingItem) {
      return;
    }

    try {
      setError(null);
      setIsSaving(true);

      const { data } = await apiClient.put(
        `/api/orders/${localOrderId}/items`,
        {
          action: "remove",
          itemId: existingItem.id,
        },
      );

      if (!data.success) {
        throw new Error(data.error || "Failed to remove item");
      }

      const updatedOrder = mapApiOrderToOrderDetails(data.data);
      updateLocalOrder(updatedOrder);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove item");
    } finally {
      setIsSaving(false);
    }
  };

  const patchOrderStatus = async (status: string) => {
    if (!localOrderId) {
      throw new Error("No order exists to update");
    }

    const { data } = await apiClient.patch(`/api/orders/${localOrderId}`, {
      status,
      customerName: customerDetails.name,
      customerMobile: customerDetails.mobile,
      customerAddress: customerDetails.address,
    });

    if (!data.success) {
      throw new Error(data.error || "Failed to update order");
    }

    const orderDetails = mapApiOrderToOrderDetails(data.data);
    updateLocalOrder(orderDetails);
    return orderDetails;
  };

  const handleCustomerDetailsSubmit = () => {
    setCustomerDetails({
      name: formData.name,
      mobile: formData.mobile,
      address: formData.address,
    });
    setShowCustomerDetails(false);
  };

  const handleSaveOrder = async () => {
    if (!order?.items.length) {
      setError("Add at least one item before saving");
      return;
    }

    try {
      setError(null);
      setIsSaving(true);

      const updatedOrder = await patchOrderStatus("SAVED");
      setLastOrderNumber(updatedOrder.orderNumber || "");
      alert("Order saved successfully");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save order");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendKOT = async () => {
    if (!order?.items.length) {
      setError("Add at least one item before sending KOT");
      return;
    }

    try {
      setError(null);
      setIsSaving(true);

      const updatedOrder = await patchOrderStatus("PLACED");
      setLastOrderNumber(updatedOrder.orderNumber || "");
      setShowKOTModal(true);
      alert("KOT sent successfully");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send KOT");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!localOrderId) {
      clearLocalOrder();
      router.push("/orders/manage");
      return;
    }

    try {
      setError(null);
      const { data } = await apiClient.delete(`/api/orders/${localOrderId}`);
      if (!data.success) {
        throw new Error(data.error || "Failed to cancel order");
      }

      removeRunningOrder(localOrderId);
      if (tableId) {
        removePersistedOrderId(tableId);
      }
      clearLocalOrder();
      router.push("/orders/manage");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to cancel order");
    }
  };

  const handlePrintBillFromModal = () => {
    const printContent = document.getElementById("bill-print-content");
    if (!printContent) return;

    const printWindow = window.open("", "", "width=800,height=600");
    if (!printWindow) return;
    printWindow.document.write(printContent.innerHTML);
    printWindow.document.close();
    printWindow.print();
  };

  const handlePrintKOTFromModal = () => {
    const kotContent = document.getElementById("kot-print-content");
    if (!kotContent) return;

    const printWindow = window.open("", "", "width=600,height=800");
    if (!printWindow) return;
    printWindow.document.write(kotContent.innerHTML);
    printWindow.document.close();
    printWindow.print();
  };

  const handleSettleBill = async (settlementData: SettlementData) => {
    if (!order?.items.length) {
      setError("Add at least one item before settling the bill");
      return;
    }

    try {
      setError(null);
      setIsSaving(true);
      const orderId = await ensureOrderId();

      const { data } = await apiClient.patch(`/api/orders/${orderId}`, {
        status: "CONFIRMED",
        customerName: settlementData.customerName || customerDetails.name,
        customerMobile: settlementData.customerMobile || customerDetails.mobile,
        customerAddress: customerDetails.address,
      });

      if (!data.success) {
        throw new Error(data.error || "Failed to update order for settlement");
      }

      setLastOrderNumber(data.data.orderNumber || "");

      const { data: settlementResponse } = await apiClient.post(
        "/api/orders/settle",
        {
          orderId,
          paymentMode: settlementData.paymentMode,
          amount: settlementData.amount,
          transactionRef: settlementData.transactionRef,
          customerName: settlementData.customerName,
          customerMobile: settlementData.customerMobile,
          notes: settlementData.notes,
        },
      );

      if (!settlementResponse.success) {
        throw new Error(settlementResponse.error || "Failed to settle bill");
      }

      setShowBillModal(true);
      clearLocalOrder();
      setShowSettlement(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to settle bill");
    } finally {
      setIsSaving(false);
    }
  };

  const orderItems = order?.items || [];

  const taxBreakdown = order
    ? {
        ...order.tax,
        serviceCharge,
        discount,
        finalAmount:
          order.tax.subtotal + order.tax.totalTax + serviceCharge - discount,
      }
    : {
        subtotal: 0,
        cgst: 0,
        sgst: 0,
        totalTax: 0,
        serviceCharge,
        discount,
        finalAmount: 0,
      };

  if (!user) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-indigo-600">Please log in to continue</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-white">
      <div className="bg-white border-b border-indigo-200 px-6 py-2">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push("/orders/manage")}
            className="inline-flex items-center justify-center rounded-md border border-indigo-200 bg-indigo-50 p-2 text-indigo-700 hover:bg-indigo-100 transition-colors"
            title="Back to manage orders"
          >
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-xl font-bold text-indigo-950 flex items-center gap-2">
            <ChefHat size={20} className="text-indigo-600" />
            {restaurant?.name}
          </h1>
          <div className="bg-indigo-50 border border-indigo-200 rounded-lg px-2 py-2 flex flex-grow-1 mx-4 items-center justify-between">
            <div className="flex items-center gap-3 flex-1">
              {customerDetails.name ? (
                <div className="flex-1">
                  <div className="text-sm font-medium text-indigo-950">
                    {customerDetails.name}
                  </div>
                  <div className="flex gap-3 mt-1 text-xs text-indigo-600">
                    {customerDetails.mobile && (
                      <span className="flex items-center gap-1">
                        <Phone size={12} /> {customerDetails.mobile}
                      </span>
                    )}
                    {customerDetails.address && (
                      <span className="flex items-center gap-1">
                        <MapPin size={12} /> {customerDetails.address}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-indigo-600">
                  No customer details added (Optional)
                </p>
              )}
            </div>
            <button
              onClick={() => {
                setShowCustomerDetails(true);
                setFormData({
                  name: customerDetails.name || "",
                  mobile: customerDetails.mobile || "",
                  address: customerDetails.address || "",
                });
              }}
              className="px-2 py-1 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium"
            >
              <Edit size={14} />
            </button>
          </div>
          <div className="text-right">
            <p className="text-lg font-semibold text-indigo-950">{tableName}</p>
            <p className="text-sm text-indigo-600">{user.firstName}</p>
          </div>
        </div>
      </div>

      {showCustomerDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-indigo-950">
                Customer Details
              </h3>
              <button
                onClick={() => setShowCustomerDetails(false)}
                className="text-indigo-600 hover:text-indigo-950"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-indigo-950 mb-1">
                  Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Customer name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-indigo-950 mb-1">
                  Mobile (Optional)
                </label>
                <input
                  type="tel"
                  placeholder="Customer mobile"
                  value={formData.mobile}
                  onChange={(e) =>
                    setFormData({ ...formData, mobile: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-indigo-950 mb-1">
                  Address (Optional)
                </label>
                <textarea
                  placeholder="Customer address"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  rows={2}
                />
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  onClick={handleCustomerDetailsSubmit}
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium"
                >
                  Save Details
                </button>
                <button
                  onClick={() => setShowCustomerDetails(false)}
                  className="flex-1 px-4 py-2 bg-indigo-100 text-indigo-900 rounded-lg hover:bg-indigo-200 font-medium"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <SettlementModal
        isOpen={showSettlement}
        onClose={() => setShowSettlement(false)}
        onSubmit={handleSettleBill}
        finalAmount={taxBreakdown.finalAmount}
      />

      {error && (
        <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
          {error}
        </div>
      )}

      {showBillModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-h-[90vh] overflow-y-auto max-w-md">
            <div className="sticky top-0 bg-indigo-600 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">Bill Preview</h3>
              <button
                onClick={() => setShowBillModal(false)}
                className="text-indigo-100 hover:text-white"
              >
                <X size={24} />
              </button>
            </div>
            <div id="bill-print-content" className="p-6">
              <BillTemplate
                restaurantName={restaurant?.name || "Restaurant"}
                tableNumber={tableName}
                orderNumber={lastOrderNumber}
                customerName={customerDetails.name}
                customerMobile={customerDetails.mobile}
                items={orderItems}
                taxBreakdown={taxBreakdown}
              />
            </div>
            <div className="bg-indigo-50 border-t border-indigo-200 px-6 py-4 flex gap-2 justify-end sticky bottom-0">
              <button
                onClick={() => setShowBillModal(false)}
                className="px-4 py-2 bg-indigo-200 text-indigo-900 rounded-lg hover:bg-indigo-300 transition-colors font-medium"
              >
                Close
              </button>
              <button
                onClick={handlePrintBillFromModal}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
              >
                Print
              </button>
            </div>
          </div>
        </div>
      )}

      {showKOTModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-h-[90vh] overflow-y-auto max-w-sm">
            <div className="sticky top-0 bg-amber-600 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">Kitchen Order Ticket</h3>
              <button
                onClick={() => setShowKOTModal(false)}
                className="text-amber-100 hover:text-white"
              >
                <X size={24} />
              </button>
            </div>
            <div id="kot-print-content" className="p-6">
              <KOTTemplate
                restaurantName={restaurant?.name || "Restaurant"}
                tableNumber={tableName}
                orderNumber={lastOrderNumber}
                customerName={customerDetails.name}
                items={orderItems}
              />
            </div>
            <div className="bg-amber-50 border-t border-amber-200 px-6 py-4 flex gap-2 justify-end sticky bottom-0">
              <button
                onClick={() => setShowKOTModal(false)}
                className="px-4 py-2 bg-amber-200 text-amber-900 rounded-lg hover:bg-amber-300 transition-colors font-medium"
              >
                Close
              </button>
              <button
                onClick={handlePrintKOTFromModal}
                className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors font-medium"
              >
                Print KOT
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden gap-0">
        <CategorySidebar
          categories={categories}
          items={items}
          selectedCategory={selectedCategory}
          onCategorySelect={setSelectedCategory}
          onAddItem={handleAddItem}
        />

        <OrderSummary
          items={orderItems.map((item) => ({
            id: item.id,
            menuItemId: item.menuItemId,
            menuItemName: item.menuItemName,
            quantity: item.quantity,
            basePrice: item.basePrice,
          }))}
          onRemoveItem={handleRemoveItem}
          onUpdateQuantity={handleUpdateQuantity}
        />

        <OrderSummaryActions
          items={orderItems}
          taxBreakdown={taxBreakdown}
          onSendKOT={handleSendKOT}
          onSaveOrder={handleSaveOrder}
          onCancelOrder={handleCancelOrder}
          onPrintBill={() => setShowBillModal(true)}
          onSettleBill={() => setShowSettlement(true)}
          onServiceChargeChange={setServiceCharge}
          onDiscountChange={setDiscount}
        />
      </div>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-screen">
          Loading...
        </div>
      }
    >
      <OrdersPageContent />
    </Suspense>
  );
}
