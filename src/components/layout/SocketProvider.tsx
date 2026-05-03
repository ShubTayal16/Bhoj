"use client";

import { createContext, useContext, ReactNode } from "react";
import { useSocketInitialize } from "@/hooks/useSocket";
import { Socket } from "socket.io-client";

type SocketContextType = Socket | null;

const SocketContext = createContext<SocketContextType>(null);

export function SocketProvider({
  children,
  restaurantId,
}: {
  children: ReactNode;
  restaurantId: string;
}) {
  const socket = useSocketInitialize(restaurantId);

  return (
    <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>
  );
}

export function useSocket(): Socket | null {
  return useContext(SocketContext);
}
