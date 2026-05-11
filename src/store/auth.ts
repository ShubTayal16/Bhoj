import { create } from "zustand";
import { persist } from "zustand/middleware";
import { AuthUser } from "@/types";
import apiClient from "@/lib/utils/apiClient";

interface AuthStore {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  login: (
    username: string,
    password: string,
    restaurantId: string,
  ) => Promise<void>;
  logout: () => void;
  setUser: (user: AuthUser | null) => void;
  setToken: (token: string | null) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isLoading: false,
      error: null,

      login: async (email: string, password: string, restaurantId: string) => {
        set({ isLoading: true, error: null });
        try {
          const { data } = await apiClient.post("/api/auth/login", {
            email,
            password,
            restaurantId,
          });

          set({
            user: data.data.user,
            token: data.data.token,
            isLoading: false,
          });
          localStorage.setItem("token", data.data.token);
          localStorage.setItem("user", JSON.stringify(data.data.user));
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : "Login failed",
            isLoading: false,
          });
          throw error;
        }
      },

      logout: () => {
        set({ user: null, token: null, error: null });
      },

      setUser: (user) => set({ user }),
      setToken: (token) => set({ token }),
      clearError: () => set({ error: null }),
    }),
    {
      name: "auth-store",
    },
  ),
);
