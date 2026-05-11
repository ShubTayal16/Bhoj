"use client";

import { useState } from "react";
import { TableInfo } from "@/types";
import apiClient from "@/lib/utils/apiClient";

interface TableFormProps {
  table: TableInfo;
  onSuccess: () => void;
  onCancel: () => void;
}

export function TableForm({ table, onSuccess, onCancel }: TableFormProps) {
  const [seatingCapacity, setSeatingCapacity] = useState(table.seatingCapacity);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await apiClient.put("/api/tables", {
        tableId: table.id,
        seatingCapacity: parseInt(seatingCapacity.toString()),
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update table");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-indigo-700 mb-1">
          Table Number
        </label>
        <input
          type="text"
          value={`T${table.tableNumber}`}
          disabled
          className="w-full px-3 py-2 border rounded-lg bg-indigo-100 text-indigo-600 cursor-not-allowed"
        />
        <p className="text-xs text-indigo-500 mt-1">
          Table number cannot be changed
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-indigo-700 mb-1">
          Seating Capacity
        </label>
        <input
          type="number"
          min="1"
          max="20"
          value={seatingCapacity}
          onChange={(e) => setSeatingCapacity(parseInt(e.target.value))}
          required
          className="w-full px-3 py-2 border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {error && (
        <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
          {error}
        </div>
      )}

      <div className="flex gap-2 pt-4">
        <button
          type="submit"
          disabled={loading}
          className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 font-medium"
        >
          {loading ? "Saving..." : "Save Changes"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="flex-1 px-4 py-2 bg-indigo-300 text-indigo-700 rounded-lg hover:bg-indigo-400 disabled:opacity-50 font-medium"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
