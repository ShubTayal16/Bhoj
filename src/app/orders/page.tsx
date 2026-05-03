"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useAuthStore } from "@/store/auth";
import { useRestaurantStore } from "@/store/restaurant";
import { useMenuStore } from "@/store/menu";
import { useOrderStore } from "@/store/order";
import { MenuItem } from "@/types";
import { useSearchParams } from "next/navigation";
import axios from "axios";
import { CategorySidebar } from "@/components/orders/CategorySidebar";
import { OrderSummary } from "@/components/orders/OrderSummary";
import { OrderSummaryActions } from "@/components/orders/OrderSummaryActions";
import {
  SettlementModal,
  SettlementData,
} from "@/components/orders/SettlementModal";
import { BillTemplate } from "@/components/orders/BillTemplate";
import { KOTTemplate } from "@/components/orders/KOTTemplate";
import { RunningOrdersList } from "@/components/orders/RunningOrdersList";
import { Phone, MapPin, X, ChefHat, Edit } from "lucide-react";

function OrdersPageContent() {
  const searchParams = useSearchParams();
  const { user } = useAuthStore();
  const { restaurant } = useRestaurantStore();
  const { categories, items, fetchCategories, fetchItems } = useMenuStore();
  const {
    currentOrderId,
    addItem,
    updateItem,
    removeItem,
    setCustomerDetails,
    setServiceCharge,
    setDiscount,
    getOrderDetails,
    createOrderInStore,
    linkBackendOrderId,
    setCurrentOrderId,
    cancelOrder,
  } = useOrderStore();

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const tableId = searchParams?.get("tableId") as string | null;
  const [tableName, setTableName] = useState<string>("");
  const [showCustomerDetails, setShowCustomerDetails] = useState(false);
  const [showSettlement, setShowSettlement] = useState(false);
  const [showBillModal, setShowBillModal] = useState(false);
  const [showKOTModal, setShowKOTModal] = useState(false);
  const [lastOrderNumber, setLastOrderNumber] = useState<string>("");
  const [backendOrderId, setBackendOrderId] = useState<string | null>(null); // Track backend order ID
  const [formData, setFormData] = useState({
    name: "",
    mobile: "",
    address: "",
  });

  // Load menu data
  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      try {
        setError(null);
        await Promise.all([
          fetchCategories(user.restaurantId),
          fetchItems(user.restaurantId),
        ]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load menu");
      }
    };

    loadData();
  }, [user, fetchCategories, fetchItems]);

  // Load table info and initialize local order
  useEffect(() => {
    if (!tableId || !user) return;

    const initializeOrder = async () => {
      try {
        // Load table info
        const { data } = await axios.get("/api/tables", {
          params: { restaurantId: user.restaurantId, tableId },
        });

        if (data.data && Array.isArray(data.data) && data.data.length > 0) {
          setTableName(`Table #${data.data[0].tableNumber}`);
        }

        // Initialize local order if not already exists
        if (!currentOrderId) {
          const localOrderId = await createOrderInStore(
            tableId,
            user.restaurantId,
          );
          setCurrentOrderId(localOrderId);
        }
      } catch (err) {
        console.error("Failed to initialize order:", err);
        setError(
          err instanceof Error ? err.message : "Failed to initialize order",
        );
      }
    };

    initializeOrder();
  }, [tableId, user, currentOrderId, createOrderInStore, setCurrentOrderId]);

  const handleAddItem = (item: MenuItem) => {
    addItem({
      menuItemId: item.id,
      menuItemName: item.name,
      quantity: 1,
      basePrice: item.price,
      totalPrice: item.price,
      variations: [],
    });
  };

  // Helper: Ensure order exists in backend. Call before any backend operations.
  const ensureOrderInBackend = async (): Promise<string> => {
    if (backendOrderId) {
      return backendOrderId; // Already created in backend
    }

    try {
      if (!user || !tableId || !currentOrderId) {
        throw new Error("Missing required information");
      }

      const orderDetails = getOrderDetails();
      if (!orderDetails) {
        throw new Error("Order not found in store");
      }

      // Create order in backend
      const { data } = await axios.post("/api/orders", {
        restaurantId: user?.restaurantId,
        tableId,
        type: "DINE_IN",
        items: orderDetails.items,
        customerName: orderDetails.customerDetails?.name,
        customerMobile: orderDetails.customerDetails?.mobile,
        customerAddress: orderDetails.customerDetails?.address,
        subtotal: orderDetails.tax.subtotal,
        cgst: orderDetails.tax.cgst,
        sgst: orderDetails.tax.sgst,
        serviceCharge: orderDetails.serviceCharge,
        discountAmount: orderDetails.discountAmount,
        totalAmount: orderDetails.tax.finalAmount,
        status: "INITIATED",
      });

      if (!data.success) {
        throw new Error(data.error || "Failed to create order");
      }

      const newBackendOrderId = data.data.id;
      setBackendOrderId(newBackendOrderId);
      linkBackendOrderId(currentOrderId, newBackendOrderId);

      return newBackendOrderId;
    } catch (err) {
      const errorMsg =
        err instanceof Error
          ? err.message
          : "Failed to create order in backend";
      setError(errorMsg);
      throw err;
    }
  };

  const handleCustomerDetailsSubmit = () => {
    setCustomerDetails({
      name: formData.name,
      mobile: formData.mobile,
      address: formData.address,
    });
    setShowCustomerDetails(false);

    // Trigger backend order creation if not already created
    if (!backendOrderId) {
      ensureOrderInBackend().catch((err) => {
        console.error("Failed to create backend order:", err);
      });
    }
  };

  const handleSendKOT = async () => {
    try {
      await ensureOrderInBackend();
      const orderDetails = getOrderDetails();

      if (!orderDetails) {
        setError("Order details not found");
        return;
      }

      // Order already exists, just fetch it to display
      if (!user) {
        setError("User not logged in");
        return;
      }

      const { data } = await axios.get("/api/orders", {
        params: { restaurantId: user.restaurantId, tableId },
      });

      if (
        data.success &&
        data.data &&
        Array.isArray(data.data) &&
        data.data.length > 0
      ) {
        setLastOrderNumber(data.data[0].orderId);
        setShowKOTModal(true);
      } else {
        setError("Failed to fetch order");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send KOT");
    }
  };

  const handleSaveOrder = async () => {
    try {
      const orderId = await ensureOrderInBackend();

      // Update order status to PENDING
      const { data } = await axios.put("/api/orders", {
        orderId,
        status: "PENDING",
      });

      if (data.success) {
        setLastOrderNumber(data.data.orderId);
        alert("Order saved!");
      } else {
        setError(data.error || "Failed to save order");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save order");
    }
  };

  const handlePrintBill = () => {
    setShowBillModal(true);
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
    try {
      const orderId = await ensureOrderInBackend();
      const orderDetails = getOrderDetails();

      if (!orderDetails) {
        setError("Order details not found");
        return;
      }

      // Update order status to CONFIRMED before settling
      await axios.put("/api/orders", {
        orderId,
        status: "CONFIRMED",
      });

      // Settle the order
      const { data: settlementResponse } = await axios.post(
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

      if (settlementResponse.success) {
        setLastOrderNumber(settlementResponse.data.orderId);
        setShowBillModal(true);
        setShowSettlement(false);
        // Clear the order from store after settlement
        cancelOrder(orderId);
        setBackendOrderId(null);
      } else {
        setError(settlementResponse.error || "Failed to settle bill");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to settle bill");
    }
  };

  // Compute current order details
  const orderDetails = getOrderDetails();
  const orderItems = orderDetails?.items || [];
  const taxBreakdown = orderDetails?.tax || {
    subtotal: 0,
    cgst: 0,
    sgst: 0,
    totalTax: 0,
    serviceCharge: 0,
    discount: 0,
    finalAmount: 0,
  };
  const customerDetails = orderDetails?.customerDetails || {};

  if (!user) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-indigo-600">Please log in to continue</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-white">
      {/* Header */}
      <div className="bg-white border-b border-indigo-200 px-6 py-2">
        <div className="flex items-center">
          <h1 className="text-xl font-bold text-indigo-950 flex items-center gap-2">
            <ChefHat size={20} className="text-indigo-600" />
            {restaurant?.name}
          </h1>
          {/* Customer Details Section */}
          <div className="bg-indigo-50 border border-indigo-200 rounded-lg px-2  py-2 flex flex-grow-1 mx-4 items-center justify-between">
            <div className="flex items-center gap-3 flex-1">
              {customerDetails.name ? (
                <>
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
                </>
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

      {/* Customer Details Modal */}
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

      {/* Settlement Modal */}
      <SettlementModal
        isOpen={showSettlement}
        onClose={() => setShowSettlement(false)}
        onSubmit={handleSettleBill}
        finalAmount={taxBreakdown.finalAmount}
      />

      {/* Running Orders List */}
      {user && user.restaurantId && (
        <RunningOrdersList
          restaurantId={user.restaurantId}
          currentTableId={tableId || undefined}
        />
      )}

      {/* Error Message */}
      {error && (
        <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
          {error}
        </div>
      )}

      {/* Bill Modal */}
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

      {/* KOT Modal */}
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

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden gap-0">
        {/* Left Sidebar - Categories */}
        <CategorySidebar
          categories={categories}
          items={items}
          selectedCategory={selectedCategory}
          onCategorySelect={setSelectedCategory}
          onAddItem={handleAddItem}
        />

        {/* Center - Menu Items */}
        {/* <div className="flex-1 flex flex-col min-w-0 border-r border-indigo-200">
          <div className="px-6 py-4 border-b border-indigo-200">
            <h2 className="text-xl font-bold text-indigo-950">
              {selectedCategory === null
                ? "Popular Items"
                : categories.find((c) => c.id === selectedCategory)?.name ||
                  "Menu Items"}
            </h2>
          </div>

          <MenuGrid
            items={filteredItems}
            onAddItem={handleAddItem}
            loading={loading}
          />
        </div> */}

        {/* Right Sidebar 1 - Current Order Items */}
        <OrderSummary
          items={orderItems.map((item) => ({
            id: item.menuItemId,
            menuItemId: item.menuItemId,
            menuItemName: item.menuItemName,
            quantity: item.quantity,
            basePrice: item.basePrice,
          }))}
          onRemoveItem={removeItem}
          onUpdateQuantity={updateItem}
        />

        {/* Right Sidebar 2 - Order Summary & Actions */}
        <OrderSummaryActions
          items={orderItems}
          taxBreakdown={taxBreakdown}
          onSendKOT={handleSendKOT}
          onSaveOrder={handleSaveOrder}
          onPrintBill={handlePrintBill}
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
