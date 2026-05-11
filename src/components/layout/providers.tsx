"use client";

import React, { useEffect } from "react";
import { SocketProvider } from "./SocketProvider";
import { useAuthStore } from "@/store/auth";
import { useOrderStore } from "@/store/order";

function AppProviders({ children }: { children: React.ReactNode }) {
  const restaurantId = useAuthStore((state) => state.user?.restaurantId);
  const setRestaurantId = useOrderStore((state) => state.setRestaurantId);
  const initializeWebSocketListeners = useOrderStore(
    (state) => state.initializeWebSocketListeners,
  );

  // Phase 4: Initialize restaurant ID and WebSocket listeners on mount
  // Only depend on restaurantId - Zustand functions are stable references
  useEffect(() => {
    if (restaurantId) {
      setRestaurantId(restaurantId);
      initializeWebSocketListeners(restaurantId);
    }
  }, [restaurantId]);

  if (!restaurantId) {
    // If no restaurant ID, just render children (handles login page case)
    return <>{children}</>;
  }

  return (
    <SocketProvider restaurantId={restaurantId}>{children}</SocketProvider>
  );
}

export default function Providers({ children }: { children: React.ReactNode }) {
  return <AppProviders>{children}</AppProviders>;
}
