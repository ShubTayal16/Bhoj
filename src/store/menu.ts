import { create } from "zustand";
import apiClient from "@/lib/utils/apiClient";
import { MenuCategory, MenuItem } from "@/types";

interface MenuStore {
  categories: MenuCategory[];
  items: MenuItem[];
  loading: boolean;
  error: string | null;
  selectedCategoryId: string | null;

  // Category operations
  fetchCategories: (restaurantId: string) => Promise<void>;
  createCategory: (
    restaurantId: string,
    name: string,
    parentId?: string,
    description?: string,
  ) => Promise<MenuCategory>;
  updateCategory: (categoryId: string, name: string) => Promise<MenuCategory>;
  deleteCategory: (categoryId: string) => Promise<void>;

  // Item operations
  fetchItems: (restaurantId: string, categoryId?: string) => Promise<void>;
  createItem: (
    restaurantId: string,
    categoryId: string,
    itemData: any,
  ) => Promise<MenuItem>;
  updateItem: (itemId: string, itemData: any) => Promise<MenuItem>;
  deleteItem: (itemId: string) => Promise<void>;

  // UI state
  selectCategory: (categoryId: string | null) => void;
  clearError: () => void;
}

export const useMenuStore = create<MenuStore>((set, get) => ({
  categories: [],
  items: [],
  loading: false,
  error: null,
  selectedCategoryId: null,

  fetchCategories: async (restaurantId: string) => {
    set({ loading: true, error: null });
    try {
      const { data } = await apiClient.get("/api/menu-categories", {
        params: { restaurantId },
      });
      set({ categories: data.data || [], loading: false });
    } catch (error) {
      set({
        error:
          error instanceof Error ? error.message : "Failed to fetch categories",
        loading: false,
      });
    }
  },

  createCategory: async (
    restaurantId: string,
    name: string,
    parentId?: string,
    description?: string,
  ) => {
    set({ loading: true, error: null });
    try {
      const { data } = await apiClient.post("/api/menu-categories", {
        restaurantId,
        name,
        parentId,
        description,
      });
      const newCategory = data.data;
      set((state) => ({
        categories: [...state.categories, newCategory],
        loading: false,
      }));
      return newCategory;
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : "Failed to create category";
      set({ error: errorMsg, loading: false });
      throw error;
    }
  },

  updateCategory: async (categoryId: string, name: string) => {
    set({ loading: true, error: null });
    try {
      const { data } = await apiClient.put("/api/menu-categories", {
        categoryId,
        name,
      });
      const updated = data.data;
      set((state) => ({
        categories: state.categories.map((cat) =>
          cat.id === categoryId ? updated : cat,
        ),
        loading: false,
      }));
      return updated;
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : "Failed to update category";
      set({ error: errorMsg, loading: false });
      throw error;
    }
  },

  deleteCategory: async (categoryId: string) => {
    set({ loading: true, error: null });
    try {
      await apiClient.delete("/api/menu-categories", {
        data: { categoryId },
      });
      set((state) => ({
        categories: state.categories.filter((cat) => cat.id !== categoryId),
        loading: false,
      }));
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : "Failed to delete category";
      set({ error: errorMsg, loading: false });
      throw error;
    }
  },

  fetchItems: async (restaurantId: string, categoryId?: string) => {
    set({ loading: true, error: null });
    try {
      const params: any = { restaurantId };
      if (categoryId) params.categoryId = categoryId;
      const { data } = await apiClient.get("/api/menu-items", { params });
      set({ items: data.data || [], loading: false });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "Failed to fetch items",
        loading: false,
      });
    }
  },

  createItem: async (
    restaurantId: string,
    categoryId: string,
    itemData: any,
  ) => {
    set({ loading: true, error: null });
    try {
      const { data } = await apiClient.post("/api/menu-items", {
        restaurantId,
        categoryId,
        ...itemData,
      });
      const newItem = data.data;
      set((state) => ({
        items: [...state.items, newItem],
        loading: false,
      }));
      return newItem;
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : "Failed to create item";
      set({ error: errorMsg, loading: false });
      throw error;
    }
  },

  updateItem: async (itemId: string, itemData: any) => {
    set({ loading: true, error: null });
    try {
      const { data } = await apiClient.put("/api/menu-items", {
        itemId,
        ...itemData,
      });
      const updated = data.data;
      set((state) => ({
        items: state.items.map((item) => (item.id === itemId ? updated : item)),
        loading: false,
      }));
      return updated;
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : "Failed to update item";
      set({ error: errorMsg, loading: false });
      throw error;
    }
  },

  deleteItem: async (itemId: string) => {
    set({ loading: true, error: null });
    try {
      await apiClient.delete("/api/menu-items", {
        data: { itemId },
      });
      set((state) => ({
        items: state.items.filter((item) => item.id !== itemId),
        loading: false,
      }));
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : "Failed to delete item";
      set({ error: errorMsg, loading: false });
      throw error;
    }
  },

  selectCategory: (categoryId: string | null) =>
    set({ selectedCategoryId: categoryId }),
  clearError: () => set({ error: null }),
}));
