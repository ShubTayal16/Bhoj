import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { createSuccessResponse, createErrorResponse } from "@/lib/utils/api";

export async function PUT(
  req: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const { orderId } = params;

    if (!orderId) {
      return NextResponse.json(
        createErrorResponse(400, "orderId is required"),
        { status: 400 }
      );
    }

    // Get the order
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { table: true },
    });

    if (!order) {
      return NextResponse.json(
        createErrorResponse(404, "Order not found"),
        { status: 404 }
      );
    }

    // Mark order as CANCELLED
    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: "CANCELLED",
      },
      include: {
        items: {
          include: {
            variations: true,
          },
        },
        table: true,
      },
    });

    // If this order was for a table, check table status
    if (order.tableId) {
      // Check if there are other active (non-cancelled, non-completed) orders for this table
      const otherActiveOrders = await prisma.order.findMany({
        where: {
          tableId: order.tableId,
          status: {
            notIn: ["CANCELLED", "COMPLETED"],
          },
        },
      });

      if (otherActiveOrders.length === 0) {
        // No other active orders, check if there are completed orders (pending settlement)
        const completedOrders = await prisma.order.findMany({
          where: {
            tableId: order.tableId,
            status: "COMPLETED",
          },
          orderBy: { createdAt: "desc" },
          take: 1,
        });

        // If no completed orders either, mark table as VACANT
        if (completedOrders.length === 0) {
          await prisma.restaurantTable.update({
            where: { id: order.tableId },
            data: {
              status: "VACANT",
            },
          });
        }
        // If there are completed orders, leave table as OCCUPIED (pending settlement)
      }
    }

    return NextResponse.json(
      createSuccessResponse(updatedOrder, "Order cancelled successfully"),
      { status: 200 }
    );
  } catch (error) {
    console.error("Cancel order error:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to cancel order"),
      { status: 500 }
    );
  }
}
