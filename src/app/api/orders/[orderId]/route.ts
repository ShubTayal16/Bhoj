import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { createSuccessResponse, createErrorResponse } from "@/lib/utils/api";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await params;

    if (!orderId) {
      return NextResponse.json(
        createErrorResponse(400, "orderId is required"),
        { status: 400 },
      );
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      return NextResponse.json(createErrorResponse(404, "Order not found"), {
        status: 404,
      });
    }

    // Delete order items first
    await prisma.orderItem.deleteMany({
      where: { orderId },
    });

    // Delete the order
    const deletedOrder = await prisma.order.delete({
      where: { id: orderId },
    });

    // Update table status back to VACANT if no other orders exist
    if (order.tableId) {
      const otherOrders = await prisma.order.findFirst({
        where: {
          tableId: order.tableId,
          id: { not: orderId },
        },
      });

      if (!otherOrders) {
        await prisma.restaurantTable.update({
          where: { id: order.tableId },
          data: { status: "VACANT" },
        });
      }
    }

    return NextResponse.json(
      createSuccessResponse(deletedOrder, "Order deleted successfully"),
    );
  } catch (error) {
    console.error("Delete order error:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to delete order"),
      { status: 500 },
    );
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await params;

    if (!orderId) {
      return NextResponse.json(
        createErrorResponse(400, "orderId is required"),
        { status: 400 },
      );
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            variations: true,
          },
        },
        payments: true,
      },
    });

    if (!order) {
      return NextResponse.json(createErrorResponse(404, "Order not found"), {
        status: 404,
      });
    }

    return NextResponse.json(createSuccessResponse(order));
  } catch (error) {
    console.error("Get order error:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to fetch order"),
      { status: 500 },
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await params;
    const body = await req.json();
    const { status, customerName, customerMobile, customerAddress, notes } =
      body;

    if (!orderId) {
      return NextResponse.json(
        createErrorResponse(400, "orderId is required"),
        { status: 400 },
      );
    }

    const order = await prisma.order.update({
      where: { id: orderId },
      data: {
        ...(status && { status }),
        ...(customerName && { customerName }),
        ...(customerMobile && { customerMobile }),
        ...(customerAddress && { customerAddress }),
        ...(notes && { notes }),
      },
      include: {
        items: {
          include: {
            variations: true,
          },
        },
      },
    });

    return NextResponse.json(
      createSuccessResponse(order, "Order updated successfully"),
    );
  } catch (error) {
    console.error("Update order error:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to update order"),
      { status: 500 },
    );
  }
}
