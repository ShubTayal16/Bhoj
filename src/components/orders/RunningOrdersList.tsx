"use client";

import React, { useState, useEffect } from "react";
import apiClient from "@/lib/utils/apiClient";
import { Clock, ChefHat, Check } from "lucide-react";

interface RunningOrder {
  id: string;
  orderNumber: string;
  tableNumber: number;
  totalAmount: number;
  status: "INITIATED" | "PENDING" | "CONFIRMED" | "COMPLETED";
  createdAt: Date;
  itemsCount: number;
}

interface RunningOrdersListProps {
  restaurantId: string;
  currentTableId?: string;
  onOrderClick?: (tableId: string) => void;
}

export const RunningOrdersList: React.FC<RunningOrdersListProps> = ({
  restaurantId,
  currentTableId,
  onOrderClick,
}) => {
  const [orders, setOrders] = useState<RunningOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRunningOrders = async () => {
      try {
        setLoading(true);
        setError(null);
        const { data } = await apiClient.get("/api/orders", {
          params: {
            restaurantId,
            status: ["INITIATED", "PENDING", "CONFIRMED"],
          },
        });

        if (data.success && Array.isArray(data.data)) {
          const mappedOrders: RunningOrder[] = data.data
            .filter((order: { status: string }) => order.status !== "COMPLETED")
            .map(
              (order: {
                id: string;
                orderNumber: string;
                table?: { tableNumber: number };
                finalAmount?: number;
                status: string;
                createdAt: string;
                items?: unknown[];
              }) => ({
                id: order.id,
                orderNumber: order.orderNumber,
                tableNumber: order.table?.tableNumber || 0,
                totalAmount: order.finalAmount || 0,
                status: order.status as
                  | "INITIATED"
                  | "PENDING"
                  | "CONFIRMED"
                  | "COMPLETED",
                createdAt: new Date(order.createdAt),
                itemsCount: order.items?.length || 0,
              }),
            );
          setOrders(mappedOrders);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load orders");
      } finally {
        setLoading(false);
      }
    };

    // Initial fetch
    fetchRunningOrders();

    // Refetch every 30 seconds
    const interval = setInterval(fetchRunningOrders, 30000);

    return () => clearInterval(interval);
  }, [restaurantId]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "INITIATED":
        return "bg-blue-100 text-blue-800 border-blue-300";
      case "PENDING":
        return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case "CONFIRMED":
        return "bg-purple-100 text-purple-800 border-purple-300";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "INITIATED":
        return <Clock size={14} />;
      case "PENDING":
        return <ChefHat size={14} />;
      case "CONFIRMED":
        return <Check size={14} />;
      default:
        return null;
    }
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return `${Math.floor(diff / 3600)}h ago`;
  };

  if (orders.length === 0) {
    return null;
  }

  return (
    <div className="bg-indigo-50 border-b-2 border-indigo-200 px-6 py-3">
      <div className="mb-3 flex items-center gap-2">
        <ChefHat size={18} className="text-indigo-600" />
        <h3 className="font-bold text-indigo-950">
          Running Orders ({orders.length})
        </h3>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {orders.map((order) => (
          <button
            key={order.id}
            onClick={() => onOrderClick && onOrderClick(order.id)}
            className={`flex-shrink-0 px-4 py-2 rounded-lg border-2 transition-all ${
              currentTableId === order.id
                ? "bg-indigo-600 text-white border-indigo-700"
                : "bg-white border-indigo-300 hover:border-indigo-400"
            }`}
          >
            <div className="flex items-center gap-2">
              <div>
                <div className="font-bold text-sm">{order.orderNumber}</div>
                <div
                  className={`text-xs flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full border ${getStatusColor(order.status)}`}
                >
                  {getStatusIcon(order.status)}
                  <span>{order.status}</span>
                </div>
              </div>
              <div className="text-right border-l border-current pl-2">
                <div className="text-xs font-semibold">
                  ₹{order.totalAmount.toFixed(2)}
                </div>
                <div className="text-xs opacity-75">
                  {order.itemsCount} items
                </div>
                <div className="text-xs opacity-50 mt-1">
                  {formatTime(order.createdAt)}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>

      {loading && <div className="text-xs text-indigo-500">Updating...</div>}
      {error && <div className="text-xs text-red-600">{error}</div>}
    </div>
  );
};
