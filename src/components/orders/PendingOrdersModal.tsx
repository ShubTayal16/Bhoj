"use client";

import React, { useState } from "react";
import { X, Eye, Trash2 } from "lucide-react";

interface PendingOrder {
  id: string;
  orderNumber: string;
  tableId: string;
  totalAmount: number;
  itemCount: number;
  createdAt: string;
  customerName?: string;
}

interface PendingOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  tableId: string;
  tableName: string;
  pendingOrders: PendingOrder[];
  onViewOrder: (orderId: string) => void;
  onDeleteOrder: (orderId: string) => Promise<void>;
}

export const PendingOrdersModal: React.FC<PendingOrdersModalProps> = ({
  isOpen,
  onClose,
  tableId,
  tableName,
  pendingOrders,
  onViewOrder,
  onDeleteOrder,
}) => {
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState("");

  const handleDeleteOrder = async (orderId: string) => {
    if (!window.confirm("Are you sure you want to delete this order?")) {
      return;
    }

    try {
      setError("");
      setDeleting(orderId);
      await onDeleteOrder(orderId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete order");
    } finally {
      setDeleting(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-h-[80vh] overflow-y-auto max-w-2xl w-full">
        {/* Header */}
        <div className="sticky top-0 bg-indigo-600 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold">Pending Orders</h3>
            <p className="text-sm text-indigo-100">{tableName}</p>
          </div>
          <button
            onClick={onClose}
            className="text-indigo-100 hover:text-white"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
              {error}
            </div>
          )}

          {pendingOrders.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600">No pending orders for this table</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingOrders.map((order) => (
                <div
                  key={order.id}
                  className="border border-indigo-200 rounded-lg p-4 hover:bg-indigo-50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="font-semibold text-indigo-950">
                        Order #{order.orderNumber}
                      </div>
                      {order.customerName && (
                        <div className="text-sm text-indigo-600">
                          Customer: {order.customerName}
                        </div>
                      )}
                      <div className="text-xs text-gray-600 mt-1">
                        {order.itemCount} items • ₹
                        {order.totalAmount.toFixed(2)}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {new Date(order.createdAt).toLocaleString()}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => onViewOrder(order.id)}
                        className="p-2 bg-indigo-100 text-indigo-600 rounded-lg hover:bg-indigo-200 transition-colors"
                        title="View and settle order"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteOrder(order.id)}
                        disabled={deleting === order.id}
                        className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors disabled:opacity-50"
                        title="Delete order"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-indigo-50 border-t border-indigo-200 px-6 py-4 flex gap-2 justify-end sticky bottom-0">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-indigo-200 text-indigo-900 rounded-lg hover:bg-indigo-300 transition-colors font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
