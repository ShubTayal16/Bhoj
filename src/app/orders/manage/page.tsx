"use client";

import { useEffect, useState } from "react";
import { useAuthStore } from "@/store/auth";
import { useRestaurantStore } from "@/store/restaurant";
import { useTableStore } from "@/store/table";
import { useOrderStore } from "@/store/order";
import { Section, TableInfo } from "@/types";

import apiClient from "@/lib/utils/apiClient";
import { ArrowLeft, ChefHat } from "lucide-react";
import Link from "next/link";
import { PendingOrdersModal } from "@/components/orders/PendingOrdersModal";
import { useRouter } from "next/navigation";

interface TableWithOrders extends TableInfo {
  orders?: PendingOrderData[];
  pendingOrderCount?: number;
}

interface PendingOrderData {
  id: string;
  orderNumber: string;
  tableId: string;
  totalAmount: number;
  itemCount: number;
  createdAt: string;
  customerName?: string;
  status: string;
}

export default function ManageOrdersPage() {
  const { user } = useAuthStore();
  const { restaurant } = useRestaurantStore();

  const router = useRouter();
  const { tables, fetchTables } = useTableStore();
  const { getPendingOrdersForTable } = useOrderStore();
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tablesWithOrders, setTablesWithOrders] = useState<TableWithOrders[]>(
    [],
  );
  const [showPendingModal, setShowPendingModal] = useState(false);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [selectedTableName, setSelectedTableName] = useState<string>("");
  const [pendingOrders, setPendingOrders] = useState<PendingOrderData[]>([]);
  const [allPendingOrders, setAllPendingOrders] = useState<
    Map<string, PendingOrderData[]>
  >(new Map());

  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        // Fetch sections
        const sectionsRes = await apiClient.get("/api/sections", {
          params: { restaurantId: user.restaurantId },
        });
        setSections(sectionsRes.data.data || []);

        // Fetch tables
        await fetchTables(user.restaurantId);

        // Load pending orders data
        await loadPendingOrdersData();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
        console.error("Error loading manage orders data:", err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const loadPendingOrdersData = async () => {
    if (!user) return;

    try {
      // Fetch pending orders (DRAFT, SAVED, PLACED) - exclude settled orders
      const pendingOrdersRes = await apiClient.get("/api/orders", {
        params: {
          restaurantId: user.restaurantId,
          status: ["DRAFT", "SAVED", "PLACED"],
        },
      });

      const pendingOrdersList = pendingOrdersRes?.data?.data || [];
      console.log("Pending orders:", pendingOrdersList);

      // Group pending orders by table
      const pendingByTable = new Map<string, PendingOrderData[]>();

      pendingOrdersList.forEach((order: any) => {
        const tableId = order.tableId;
        if (!pendingByTable.has(tableId)) {
          pendingByTable.set(tableId, []);
        }

        pendingByTable.get(tableId)!.push({
          id: order.id,
          orderNumber: order.orderNumber,
          tableId: order.tableId,
          totalAmount: order.totalAmount,
          itemCount: order.items?.length || 0,
          createdAt: order.createdAt,
          customerName: order.customerName,
          status: order.status,
        });
      });

      // Store all pending orders for later reference
      setAllPendingOrders(pendingByTable);

      // Update tables with order data
      const updatedTables = tables.map((table) => {
        const tableOrders = pendingByTable.get(table.id) || [];

        return {
          ...table,
          orders: tableOrders,
          pendingOrderCount: tableOrders.length,
        };
      });

      setTablesWithOrders(updatedTables);
    } catch (err) {
      console.error("Error loading pending orders:", err);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "VACANT":
        return "bg-green-100 border-green-300 text-green-800";
      case "OCCUPIED":
        return "bg-amber-100 border-amber-300 text-amber-800";
      case "RESERVED":
        return "bg-red-100 border-red-300 text-red-800";
      case "BROKEN":
        return "bg-gray-100 border-gray-300 text-gray-800";
      default:
        return "bg-gray-100 border-gray-300 text-gray-800";
    }
  };

  const handleTableClick = (table: TableWithOrders) => {
    // Check if table has any pending orders
    const tableOrders = table.orders || [];

    if (tableOrders.length === 0) {
      // No pending orders - navigate with only tableId
      router.push(`/orders?tableId=${table.id}`);
    } else if (tableOrders.length === 1) {
      // Single pending order - navigate with both tableId and orderId
      router.push(`/orders?tableId=${table.id}&orderId=${tableOrders[0].id}`);
    } else {
      // Multiple pending orders - show modal for selection
      setSelectedTableId(table.id);
      setSelectedTableName(`Table ${table.tableNumber}`);
      setPendingOrders(tableOrders);
      setShowPendingModal(true);
    }
  };

  const handlePendingBadgeClick = (
    table: TableWithOrders,
    event: React.MouseEvent,
  ) => {
    event.stopPropagation();

    try {
      setSelectedTableId(table.id);
      setSelectedTableName(`Table ${table.tableNumber}`);

      // Get all pending orders for this table from the stored data
      const tableOrders = table.orders || [];
      setPendingOrders(tableOrders);
      setShowPendingModal(true);
    } catch (err) {
      console.error("Error opening pending orders modal:", err);
      setError("Failed to load pending orders");
    }
  };

  const handleViewPendingOrder = (orderId: string) => {
    // Navigate to order screen with both tableId and orderId
    if (selectedTableId) {
      router.push(`/orders?tableId=${selectedTableId}&orderId=${orderId}`);
      setShowPendingModal(false);
    }
  };

  const handleDeletePendingOrder = async (orderId: string) => {
    try {
      await apiClient.delete(`/api/orders/${orderId}`);

      // Reload pending orders data
      await loadPendingOrdersData();

      // Close modal if no more orders for this table
      if (selectedTableId) {
        const updatedOrders = allPendingOrders.get(selectedTableId) || [];
        const filteredOrders = updatedOrders.filter(
          (order) => order.id !== orderId,
        );

        if (filteredOrders.length === 0) {
          setShowPendingModal(false);
        } else {
          setPendingOrders(filteredOrders);
        }
      }
    } catch (err) {
      throw err;
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-indigo-600">Please log in to continue</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-indigo-600">Loading tables...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-red-600">Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Pending Orders Modal */}
      <PendingOrdersModal
        isOpen={showPendingModal}
        onClose={() => {
          setShowPendingModal(false);
          setSelectedTableId(null);
        }}
        tableId={selectedTableId || ""}
        tableName={selectedTableName}
        pendingOrders={pendingOrders}
        onViewOrder={handleViewPendingOrder}
        onDeleteOrder={handleDeletePendingOrder}
      />

      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link
                href="/dashboard"
                className="flex items-center gap-2 text-indigo-600 hover:text-indigo-700"
              >
                <ArrowLeft size={20} />
                <span className="font-medium">Back to Dashboard</span>
              </Link>
              <div className="h-6 w-px bg-gray-300"></div>
              <div className="flex items-center gap-2">
                <ChefHat size={24} className="text-indigo-600" />
                <h1 className="text-2xl font-bold text-gray-900">
                  {restaurant?.name}
                </h1>
              </div>
            </div>
            <div className="text-sm text-gray-600">Manage Orders</div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {sections.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600 mb-4">
              No sections found. Please create sections first.
            </p>
            <Link
              href="/sections"
              className="text-indigo-600 hover:text-indigo-700 font-medium"
            >
              Go to Section Management
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {sections.map((section) => {
              const sectionTables = tablesWithOrders.filter(
                (table) => table.sectionId === section.id,
              );

              if (sectionTables.length === 0) return null;

              return (
                <div key={section.id} className="space-y-4">
                  <h2 className="text-xl font-semibold text-gray-900 border-b border-gray-200 pb-2">
                    {section.name}
                  </h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                    {sectionTables.map((table) => (
                      <div
                        key={table.id}
                        onClick={() => handleTableClick(table)}
                        className={`
                          relative bg-white rounded-lg border-2 p-4 cursor-pointer
                          transition-all duration-200 hover:shadow-md
                          ${getStatusColor(table.status)}
                          ${
                            table.status === "RESERVED" ||
                            table.status === "BROKEN"
                              ? "opacity-60 cursor-not-allowed"
                              : "hover:scale-105"
                          }
                        `}
                      >
                        {/* Table Number */}
                        <div className="text-center">
                          <div className="text-2xl font-bold mb-1">
                            {table.tableNumber}
                          </div>
                          <div className="text-sm opacity-75 mb-2">
                            Capacity: {table.seatingCapacity}
                          </div>
                        </div>

                        {/* Pending Orders Badge */}
                        {table.pendingOrderCount &&
                          table.pendingOrderCount > 0 && (
                            <div
                              onClick={(e) => handlePendingBadgeClick(table, e)}
                              className="absolute -top-2 -right-2 bg-blue-500 text-white text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center cursor-pointer hover:bg-blue-600"
                            >
                              {table.pendingOrderCount}
                            </div>
                          )}

                        {/* Status Indicator */}
                        <div className="absolute bottom-2 right-2">
                          <div
                            className={`w-3 h-3 rounded-full ${
                              table.status === "VACANT"
                                ? "bg-green-500"
                                : table.status === "OCCUPIED"
                                  ? "bg-amber-500"
                                  : table.status === "RESERVED"
                                    ? "bg-red-500"
                                    : "bg-gray-500"
                            }`}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
