import { create } from "zustand";
import apiClient from "@/lib/utils/apiClient";
import { RestaurantInfo } from "@/types";

interface RestaurantStore {
  restaurant: RestaurantInfo | null;
  isLoading: boolean;
  error: string | null;
  setRestaurant: (restaurant: RestaurantInfo | null) => void;
  fetchRestaurant: (restaurantId: string) => Promise<void>;
  clearError: () => void;
}

export const useRestaurantStore = create<RestaurantStore>((set) => ({
  restaurant: null,
  isLoading: false,
  error: null,

  setRestaurant: (restaurant) => set({ restaurant }),

  fetchRestaurant: async (restaurantId: string) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await apiClient.get("/api/restaurants", {
        params: { id: restaurantId },
      });
      set({ restaurant: data.data, isLoading: false });
    } catch (error) {
      set({
        error:
          error instanceof Error ? error.message : "Failed to fetch restaurant",
        isLoading: false,
      });
    }
  },

  clearError: () => set({ error: null }),
}));
