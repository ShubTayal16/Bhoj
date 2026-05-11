"use client";

import { TableInfo, Section } from "@/types";
import { TableCard } from "./TableCard";
import apiClient from "@/lib/utils/apiClient";

interface TableListProps {
  section: Section;
  tables: TableInfo[];
  restaurantId: string;
  onTableSelect: (table: TableInfo) => void;
  onTablesUpdate: () => void;
}

export function TableList({
  section,
  tables,
  restaurantId,
  onTableSelect,
  onTablesUpdate,
}: TableListProps) {
  const sectionTables = tables.filter((t) => t.sectionId === section.id);

  const handleAddTable = async () => {
    try {
      // Find the maximum table number in this section
      const maxTableNumber =
        sectionTables.length > 0
          ? Math.max(...sectionTables.map((t) => t.tableNumber))
          : 0;

      await apiClient.post("/api/tables", {
        restaurantId,
        sectionId: section.id,
        tableNumber: maxTableNumber + 1,
        seatingCapacity: 6,
      });
      onTablesUpdate();
    } catch (error) {
      console.error("Failed to add table:", error);
      alert("Failed to add table. Please try again.");
    }
  };

  const handleDeleteTable = async (tableId: string) => {
    if (!confirm("Are you sure you want to delete this table?")) return;

    try {
      await apiClient.delete("/api/tables", {
        data: { tableId },
      });
      onTablesUpdate();
    } catch (error) {
      console.error("Failed to delete table:", error);
      alert("Failed to delete table. Please try again.");
    }
  };

  return (
    <div className="mb-8">
      <h3 className="text-lg font-semibold text-indigo-950 mb-4">
        {section.name}
      </h3>

      <div className="flex flex-wrap gap-4 bg-white p-4 rounded-lg border border-indigo-200">
        {/* Table Cards */}
        {sectionTables.length === 0 ? (
          <div className="w-full text-center py-8 text-indigo-500">
            <p>No tables yet. Click the + button to add tables.</p>
          </div>
        ) : (
          sectionTables.map((table) => (
            <TableCard
              key={table.id}
              table={table}
              onEdit={onTableSelect}
              onDelete={handleDeleteTable}
            />
          ))
        )}

        {/* Add Table Button */}
        <button
          onClick={handleAddTable}
          className="w-24 h-24 rounded-lg border-2 border-dashed border-indigo-400 hover:border-indigo-600 flex items-center justify-center cursor-pointer transition-all duration-200 hover:bg-indigo-50"
          title="Add new table"
        >
          +
        </button>
      </div>

      {/* Table Count */}
      <p className="text-sm text-indigo-600 mt-2">
        Total tables: {sectionTables.length}
      </p>
    </div>
  );
}
