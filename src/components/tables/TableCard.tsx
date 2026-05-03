"use client";

import { TableInfo, TableStatus } from "@/types";
import { useRouter } from "next/navigation";
import { ChefHat, X } from "lucide-react";
import { useOrderStore } from "@/store/order";

interface TableCardProps {
  table: TableInfo;
  onEdit: (table: TableInfo) => void;
  onDelete: (tableId: string) => void;
}

export function TableCard({ table, onEdit, onDelete }: TableCardProps) {
  const router = useRouter();

  const getStatusColor = (status: TableStatus) => {
    switch (status) {
      case "VACANT":
        return "bg-green-50 border-green-300 hover:bg-green-100";
      case "OCCUPIED":
        return "bg-blue-50 border-blue-300 hover:bg-blue-100";
      case "RESERVED":
        return "bg-amber-50 border-amber-300 hover:bg-amber-100";
      case "BROKEN":
        return "bg-red-50 border-red-300 hover:bg-red-100";
      default:
        return "bg-gray-50 border-gray-300 hover:bg-gray-100";
    }
  };

  const getStatusBadgeColor = (status: TableStatus) => {
    switch (status) {
      case "VACANT":
        return "bg-green-200 text-green-800";
      case "OCCUPIED":
        return "bg-blue-200 text-blue-800";
      case "RESERVED":
        return "bg-amber-200 text-amber-800";
      case "BROKEN":
        return "bg-red-200 text-red-800";
      default:
        return "bg-gray-200 text-gray-800";
    }
  };

  const handleTakeOrder = (e: React.MouseEvent) => {
    e.stopPropagation();
    router.push(`/orders?tableId=${table.id}`);
  };

  return (
    <div
      className={`relative w-24 h-24 rounded-lg border-2 cursor-pointer transition-all duration-200 flex items-center justify-center flex-col group ${getStatusColor(
        table.status,
      )}`}
      onClick={() => onEdit(table)}
    >
      {/* Delete Button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onDelete(table.id);
        }}
        className="absolute top-1 right-1 p-1 rounded-full bg-red-500 hover:bg-red-600 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200"
        title="Delete table"
      >
        <X size={12} />
      </button>

      {/* Order Button - Hidden by default, shown on hover */}
      <button
        onClick={handleTakeOrder}
        className="absolute bottom-1 right-1 p-1 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-indigo-600 hover:bg-indigo-700"
        title="Take order"
      >
        <ChefHat size={14} />
      </button>

      {/* Table Number */}
      <div className="text-lg font-bold text-indigo-950">
        T{table.tableNumber}
      </div>

      {/* Seating Capacity */}
      <div className="text-xs text-indigo-600 mt-1">
        Seats: {table.seatingCapacity}
      </div>

      {/* Status Badge */}
      <div
        className={`text-xs px-2 py-0.5 rounded-full mt-1 font-medium ${getStatusBadgeColor(table.status)}`}
      >
        {table.status}
      </div>
    </div>
  );
}
