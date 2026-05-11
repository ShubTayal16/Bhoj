import { NextRequest } from "next/server";
import { initializeSocket } from "@/lib/websocket/socket";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    // Socket.io integration disabled for now
    // TODO: Implement proper Socket.io integration for Next.js 13+
    return new Response("Socket endpoint disabled", { status: 200 });
  } catch (error) {
    console.error("Socket error:", error);
    return new Response("Socket error", { status: 500 });
  }
}
