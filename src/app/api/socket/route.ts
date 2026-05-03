import { NextRequest } from "next/server";
import { initializeSocket } from "@/lib/websocket/socket";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const res = new Response("Socket initialized", { status: 200 });

    // @ts-ignore (Next internals)
    if (!res.socket?.server.io) {
      console.log("Initializing Socket.io...");

      const io = initializeSocket(res.socket.server);

      // @ts-ignore
      res.socket.server.io = io;
    }

    return res;
  } catch (error) {
    console.error("Socket initialization error:", error);
    return new Response("Socket initialization failed", { status: 500 });
  }
}
