"use client";

import { TableInfo } from "@/types";
import { TableForm } from "./TableForm";
import { X } from "lucide-react";

interface TableModalProps {
  table: TableInfo | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function TableModal({
  table,
  isOpen,
  onClose,
  onSuccess,
}: TableModalProps) {
  if (!isOpen || !table) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-indigo-200">
          <h2 className="text-xl font-bold text-indigo-950">
            Edit Table T{table.tableNumber}
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-indigo-100 rounded-full transition-colors"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <div className="p-6">
          <TableForm
            table={table}
            onSuccess={() => {
              onSuccess();
              onClose();
            }}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  );
}
