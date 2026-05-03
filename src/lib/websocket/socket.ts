import { Server as SocketIOServer, Socket } from "socket.io";
import {
  TableStatusChangedEvent,
  OrderCreatedEvent,
  OrderUpdatedEvent,
  OrderSettledEvent,
  WebSocketEventType,
} from "./types";

let io: SocketIOServer | null = null;

/**
 * Initialize Socket.io server
 * Should be called once when the server starts
 */
export function initializeSocket(httpServer: any): SocketIOServer {
  if (io) {
    return io;
  }

  io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      methods: ["GET", "POST"],
      credentials: true,
    },
    transports: ["websocket", "polling"],
  });

  // Middleware to authenticate and join restaurant namespaces
  io.use((socket, next) => {
    const restaurantId = socket.handshake.auth.restaurantId;
    const sessionId = socket.id;

    if (!restaurantId) {
      return next(new Error("restaurantId is required"));
    }

    // Store restaurant info in socket data
    socket.data.restaurantId = restaurantId;
    socket.data.sessionId = sessionId;

    next();
  });

  // Connection handler
  io.on("connection", (socket: Socket) => {
    const restaurantId = socket.data.restaurantId;

    console.log(
      `[WebSocket] Client connected: ${socket.id} for restaurant ${restaurantId}`,
    );

    // Join restaurant room
    socket.join(`restaurant:${restaurantId}`);

    // Emit connection established event
    socket.emit("connection:established", {
      sessionId: socket.id,
      restaurantId,
      timestamp: new Date(),
    });

    // Disconnect handler
    socket.on("disconnect", () => {
      console.log(
        `[WebSocket] Client disconnected: ${socket.id} from restaurant ${restaurantId}`,
      );
      socket.leave(`restaurant:${restaurantId}`);
    });

    // Error handler
    socket.on("error", (error: Error) => {
      console.error(`[WebSocket] Error for socket ${socket.id}:`, error);
    });
  });

  return io;
}

/**
 * Get Socket.io instance (must be initialized first)
 */
export function getSocket(): SocketIOServer {
  if (!io) {
    throw new Error("Socket.io not initialized. Call initializeSocket first.");
  }
  return io;
}

/**
 * Broadcast table status change to all clients in restaurant
 */
export function broadcastTableStatusChanged(
  restaurantId: string,
  event: TableStatusChangedEvent,
) {
  if (!io) return;

  io.to(`restaurant:${restaurantId}`).emit("table:status-changed", {
    ...event,
    timestamp: new Date(),
  });

  console.log(
    `[WebSocket] Broadcasted table:status-changed for table ${event.tableId} in restaurant ${restaurantId}`,
  );
}

/**
 * Broadcast order creation to all clients in restaurant
 */
export function broadcastOrderCreated(
  restaurantId: string,
  event: OrderCreatedEvent,
) {
  if (!io) return;

  io.to(`restaurant:${restaurantId}`).emit("order:created", {
    ...event,
    timestamp: new Date(),
  });

  console.log(
    `[WebSocket] Broadcasted order:created for order ${event.orderId} in restaurant ${restaurantId}`,
  );
}

/**
 * Broadcast order update to all clients in restaurant
 */
export function broadcastOrderUpdated(
  restaurantId: string,
  event: OrderUpdatedEvent,
) {
  if (!io) return;

  io.to(`restaurant:${restaurantId}`).emit("order:updated", {
    ...event,
    timestamp: new Date(),
  });

  console.log(
    `[WebSocket] Broadcasted order:updated for order ${event.orderId} in restaurant ${restaurantId}`,
  );
}

/**
 * Broadcast order settlement to all clients in restaurant
 */
export function broadcastOrderSettled(
  restaurantId: string,
  event: OrderSettledEvent,
) {
  if (!io) return;

  io.to(`restaurant:${restaurantId}`).emit("order:settled", {
    ...event,
    timestamp: new Date(),
  });

  console.log(
    `[WebSocket] Broadcasted order:settled for order ${event.orderId} in restaurant ${restaurantId}`,
  );
}

/**
 * Send direct message to a specific socket
 */
export function sendToSocket(
  socketId: string,
  event: WebSocketEventType,
  data: Record<string, unknown>,
) {
  if (!io) return;

  io.to(socketId).emit(event, {
    ...data,
    timestamp: new Date(),
  });
}

/**
 * Get active connections count for a restaurant
 */
export function getRestaurantConnectionCount(restaurantId: string): number {
  if (!io) return 0;

  const room = io.sockets.adapter.rooms.get(`restaurant:${restaurantId}`);
  return room ? room.size : 0;
}
