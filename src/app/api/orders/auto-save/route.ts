import { prisma } from "@/lib/db/prisma";
import { broadcastOrderUpdated } from "@/lib/websocket/socket";
import { NextRequest, NextResponse } from "next/server";

interface AutoSaveRequest {
  restaurantId: string;
  tableId: string;
  items: {
    menuItemId: string;
    quantity: number;
    basePrice: number;
    totalPrice: number;
  }[];
  customerDetails?: {
    name?: string;
    mobile?: string;
    address?: string;
  };
  serviceCharge: number;
  discountAmount: number;
}

// POST /api/orders/auto-save
export async function POST(req: NextRequest) {
  try {
    const body: AutoSaveRequest = await req.json();
    const {
      restaurantId,
      tableId,
      items,
      customerDetails,
      serviceCharge,
      discountAmount,
    } = body;

    // Validate required fields
    if (!restaurantId || !tableId) {
      return NextResponse.json(
        { error: "restaurantId and tableId are required" },
        { status: 400 }
      );
    }

    // Check if DRAFT order already exists for this table
    const existingDraftOrder = await prisma.order.findFirst({
      where: {
        restaurantId,
        tableId,
        status: "DRAFT",
      },
    });

    // Calculate totals
    const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
    const cgst = subtotal * 0.025; // 2.5%
    const sgst = subtotal * 0.025; // 2.5%
    const totalTax = cgst + sgst;
    const finalAmount = subtotal + totalTax + serviceCharge - discountAmount;

    if (existingDraftOrder) {
      // Update existing DRAFT order
      const updatedOrder = await prisma.order.update({
        where: { id: existingDraftOrder.id },
        data: {
          totalAmount: subtotal,
          taxAmount: totalTax,
          discountAmount,
          finalAmount,
          lastAutoSavedAt: new Date(),
          autoSavedItems: items,
          customerName: customerDetails?.name,
          customerMobile: customerDetails?.mobile,
          customerAddress: customerDetails?.address,
          updatedAt: new Date(),
        },
        include: { items: true },
      });

      // Broadcast order update to all clients in restaurant
      broadcastOrderUpdated(restaurantId, {
        orderId: updatedOrder.id,
        tableId: updatedOrder.tableId || undefined,
        items: items,
        totalAmount: updatedOrder.finalAmount,
        status: updatedOrder.status,
        timestamp: new Date(),
      });

      return NextResponse.json({
        orderId: updatedOrder.id,
        status: updatedOrder.status,
        lastAutoSavedAt: updatedOrder.lastAutoSavedAt,
        message: "Order updated",
      });
    } else {
      // Create new DRAFT order
      // Generate order ID: ORD-YYYYMMDD-###
      const today = new Date();
      const dateStr = today.toISOString().split("T")[0].replace(/-/g, "");

      const orderCount = await prisma.order.count({
        where: {
          restaurantId,
          createdAt: {
            gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
            lt: new Date(
              today.getFullYear(),
              today.getMonth(),
              today.getDate() + 1
            ),
          },
        },
      });

      const orderNumber = String(orderCount + 1).padStart(3, "0");
      const orderId = `ORD-${dateStr}-${orderNumber}`;

      const newOrder = await prisma.order.create({
        data: {
          restaurantId,
          orderId,
          tableId,
          type: "DINE_IN",
          status: "DRAFT",
          totalAmount: subtotal,
          taxAmount: totalTax,
          discountAmount,
          finalAmount,
          lastAutoSavedAt: new Date(),
          autoSavedItems: items,
          customerName: customerDetails?.name,
          customerMobile: customerDetails?.mobile,
          customerAddress: customerDetails?.address,
        },
      });

      // Broadcast order creation to all clients in restaurant
      broadcastOrderUpdated(restaurantId, {
        orderId: newOrder.id,
        tableId: newOrder.tableId || undefined,
        items: items,
        totalAmount: newOrder.finalAmount,
        status: newOrder.status,
        timestamp: new Date(),
      });

      return NextResponse.json({
        orderId: newOrder.id,
        status: newOrder.status,
        lastAutoSavedAt: newOrder.lastAutoSavedAt,
        message: "Order created",
      });
    }
  } catch (error) {
    console.error("[AUTO_SAVE_ERROR]", error);
    return NextResponse.json(
      { error: "Failed to auto-save order" },
      { status: 500 }
    );
  }
}
