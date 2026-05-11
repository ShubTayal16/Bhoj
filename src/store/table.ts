import { create } from "zustand";
import apiClient from "@/lib/utils/apiClient";
import { TableInfo, TableStatus } from "@/types";

interface TableStore {
  tables: TableInfo[];
  selectedTableId: string | null;
  isLoading: boolean;
  error: string | null;
  setTables: (tables: TableInfo[]) => void;
  selectTable: (tableId: string) => void;
  updateTableStatus: (tableId: string, status: TableStatus) => void;
  fetchTables: (restaurantId: string, sectionId?: string) => Promise<void>;
  createTable: (
    restaurantId: string,
    sectionId: string,
    tableNumber: number,
    seatingCapacity: number,
  ) => Promise<TableInfo>;
  updateTable: (
    tableId: string,
    seatingCapacity?: number,
    notes?: string,
  ) => Promise<TableInfo>;
  deleteTable: (tableId: string) => Promise<void>;
  clearError: () => void;
}

export const useTableStore = create<TableStore>((set) => ({
  tables: [],
  selectedTableId: null,
  isLoading: false,
  error: null,

  setTables: (tables) => set({ tables }),

  selectTable: (tableId: string) => set({ selectedTableId: tableId }),

  updateTableStatus: (tableId: string, status: TableStatus) =>
    set((state) => ({
      tables: state.tables.map((table) =>
        table.id === tableId ? { ...table, status } : table,
      ),
    })),

  fetchTables: async (restaurantId: string, sectionId?: string) => {
    set({ isLoading: true, error: null });
    try {
      const params: any = { restaurantId };
      if (sectionId) params.sectionId = sectionId;
      const { data } = await apiClient.get("/api/tables", { params });
      set({ tables: data.data || [], isLoading: false });
    } catch (error) {
      set({
        error:
          error instanceof Error ? error.message : "Failed to fetch tables",
        isLoading: false,
      });
    }
  },

  clearError: () => set({ error: null }),

  createTable: async (
    restaurantId: string,
    sectionId: string,
    tableNumber: number,
    seatingCapacity: number,
  ) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await apiClient.post("/api/tables", {
        restaurantId,
        sectionId,
        tableNumber,
        seatingCapacity,
      });
      const newTable = data.data;
      set((state) => ({
        tables: [...state.tables, newTable],
        isLoading: false,
      }));
      return newTable;
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : "Failed to create table";
      set({ error: errorMsg, isLoading: false });
      throw error;
    }
  },

  updateTable: async (
    tableId: string,
    seatingCapacity?: number,
    notes?: string,
  ) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await apiClient.put("/api/tables", {
        tableId,
        ...(seatingCapacity !== undefined && { seatingCapacity }),
        ...(notes !== undefined && { notes }),
      });
      const updatedTable = data.data;
      set((state) => ({
        tables: state.tables.map((table) =>
          table.id === tableId ? updatedTable : table,
        ),
        isLoading: false,
      }));
      return updatedTable;
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : "Failed to update table";
      set({ error: errorMsg, isLoading: false });
      throw error;
    }
  },

  deleteTable: async (tableId: string) => {
    set({ isLoading: true, error: null });
    try {
      await apiClient.delete("/api/tables", { data: { tableId } });
      set((state) => ({
        tables: state.tables.filter((table) => table.id !== tableId),
        isLoading: false,
      }));
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : "Failed to delete table";
      set({ error: errorMsg, isLoading: false });
      throw error;
    }
  },
}));
