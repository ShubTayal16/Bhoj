"use client";

import React, { useState, useEffect } from "react";
import apiClient from "@/lib/utils/apiClient";
import { Users, ChefHat } from "lucide-react";
import { useOrderStore } from "@/store/order"; // Phase 4: Import order store

interface Table {
  id: string;
  tableNumber: number;
  seatingCapacity: number;
  status: "VACANT" | "OCCUPIED";
  currentOrderId?: string;
}

interface TablesListProps {
  restaurantId: string;
  activeTableId?: string;
  onTableSelect: (tableId: string, tableNumber: number) => void;
  isOpen: boolean;
  onClose: () => void;
  isManageOrders?: boolean; // New prop to indicate order management mode
}

export const TablesList: React.FC<TablesListProps> = ({
  restaurantId,
  activeTableId,
  onTableSelect,
  isOpen,
  onClose,
  isManageOrders = false,
}) => {
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Phase 4: Get store actions
  const setActiveTable = useOrderStore((state) => state.setActiveTable);
  const persistedOrderIds = useOrderStore((state) => state.persistedOrderIds);

  useEffect(() => {
    if (!isOpen) return;

    const fetchTables = async () => {
      try {
        setLoading(true);
        setError(null);
        const { data } = await apiClient.get("/api/tables", {
          params: { restaurantId },
        });

        if (data.success && Array.isArray(data.data)) {
          setTables(data.data);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load tables");
      } finally {
        setLoading(false);
      }
    };

    fetchTables();
  }, [isOpen, restaurantId]);

  // Phase 4: Enhanced table selection with auto-save integration
  const handleTableSelect = (tableId: string, tableNumber: number) => {
    setActiveTable(tableId); // ✅ Triggers auto-save setup
    onTableSelect(tableId, tableNumber); // ✅ Callback to parent
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4">
        {/* Header */}
        <div className="bg-indigo-600 text-white p-6 flex items-center justify-between border-b-4 border-indigo-700">
          <div className="flex items-center gap-3">
            <ChefHat size={28} />
            <div>
              <h2 className="text-2xl font-bold">
                {isManageOrders ? "Manage Orders" : "Tables"}
              </h2>
              <p className="text-indigo-100 text-sm">
                {isManageOrders
                  ? "Select a table to continue with its orders"
                  : "Select a table to take orders"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-indigo-100 hover:text-white transition-colors"
          >
            <span className="text-3xl leading-none">×</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="text-center py-8 text-indigo-600">
              Loading tables...
            </div>
          ) : error ? (
            <div className="text-center py-8 text-red-600">{error}</div>
          ) : tables.length === 0 ? (
            <div className="text-center py-8 text-indigo-500">
              No tables found
            </div>
          ) : (
            <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {tables.map((table) => {
                // Phase 4: Show if table has persisted order
                const hasOrder = persistedOrderIds.has(table.id);
                return (
                  <button
                    key={table.id}
                    onClick={() =>
                      handleTableSelect(table.id, table.tableNumber)
                    }
                    className={`p-4 rounded-lg border-2 transition-all duration-200 relative ${
                      activeTableId === table.id
                        ? "border-indigo-600 bg-indigo-50 shadow-lg"
                        : table.status === "OCCUPIED" || hasOrder
                          ? "border-red-400 bg-red-50 hover:border-red-500"
                          : "border-green-400 bg-green-50 hover:border-green-500"
                    }`}
                  >
                    <div className="text-center">
                      <div className="text-3xl font-bold text-indigo-900 mb-1">
                        {table.tableNumber}
                      </div>
                      <div className="text-xs text-indigo-600 mb-2">Table</div>
                      <div className="flex items-center justify-center gap-1 text-xs mb-2">
                        <Users size={12} />
                        <span>{table.seatingCapacity}</span>
                      </div>
                      <div
                        className={`text-xs font-semibold px-2 py-1 rounded-full ${
                          table.status === "OCCUPIED" || hasOrder
                            ? "bg-red-200 text-red-800"
                            : "bg-green-200 text-green-800"
                        }`}
                      >
                        {table.status === "OCCUPIED" || hasOrder
                          ? "Occupied"
                          : "Vacant"}
                      </div>
                      {/* Phase 4: Show indicator if has persisted order */}
                      {hasOrder && (
                        <div className="text-xs text-red-600 mt-1 font-semibold">
                          ✓ Draft Order
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-indigo-50 border-t border-indigo-200 px-6 py-4 flex justify-between items-center">
          <p className="text-sm text-indigo-600">
            {tables.filter((t) => t.status === "OCCUPIED").length} occupied,{" "}
            {tables.filter((t) => t.status === "VACANT").length} vacant
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
