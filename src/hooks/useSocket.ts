import { useEffect } from "react";
import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

/**
 * Initialize Socket.io on the client side
 * Call this once when the app loads (in a layout provider)
 */
export function useSocketInitialize(restaurantId: string) {
  useEffect(() => {
    if (!restaurantId) {
      console.warn("[Socket] restaurantId is required to initialize socket");
      return;
    }

    // Initialize socket if not already done
    if (!socket) {
      console.log("[Socket] Connecting to server...");

      socket = io({
        auth: {
          restaurantId,
        },
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5,
      });

      socket.on("connection:established", (data) => {
        console.log("[Socket] Connection established:", data);
      });

      socket.on("disconnect", () => {
        console.log("[Socket] Disconnected from server");
      });

      socket.on("error", (error) => {
        console.error("[Socket] Error:", error);
      });
    }

    // Avoid cleanup that would disconnect and reconnect unnecessarily
    return () => {
      // Only disconnect if restaurantId changed (unmounting or switching restaurant)
      // Don't disconnect on every effect re-run in Strict Mode
    };
  }, [restaurantId]);

  return socket;
}

/**
 * Get the Socket instance (make sure useSocketInitialize was called first)
 */
export function getSocket(): Socket | null {
  return socket;
}

/**
 * Listen to order updates in real-time
 */
export function onOrderUpdated(
  callback: (data: Record<string, unknown>) => void,
) {
  if (socket) {
    socket.on("order:updated", callback);
  }
}

/**
 * Listen to table status changes in real-time
 */
export function onTableStatusChanged(
  callback: (data: Record<string, unknown>) => void,
) {
  if (socket) {
    socket.on("table:status-changed", callback);
  }
}

/**
 * Listen to order creation in real-time
 */
export function onOrderCreated(
  callback: (data: Record<string, unknown>) => void,
) {
  if (socket) {
    socket.on("order:created", callback);
  }
}

/**
 * Listen to order settlement in real-time
 */
export function onOrderSettled(
  callback: (data: Record<string, unknown>) => void,
) {
  if (socket) {
    socket.on("order:settled", callback);
  }
}

/**
 * Remove event listener
 */
export function offOrderUpdated(
  callback: (data: Record<string, unknown>) => void,
) {
  if (socket) {
    socket.off("order:updated", callback);
  }
}

export function offTableStatusChanged(
  callback: (data: Record<string, unknown>) => void,
) {
  if (socket) {
    socket.off("table:status-changed", callback);
  }
}

export function offOrderCreated(
  callback: (data: Record<string, unknown>) => void,
) {
  if (socket) {
    socket.off("order:created", callback);
  }
}

export function offOrderSettled(
  callback: (data: Record<string, unknown>) => void,
) {
  if (socket) {
    socket.off("order:settled", callback);
  }
}
