import { prisma } from "@/lib/db/prisma";
import { broadcastOrderUpdated } from "@/lib/websocket/socket";
import { createSuccessResponse } from "@/lib/utils/api";
import { NextRequest, NextResponse } from "next/server";

interface UpdateItemRequest {
  action: "add" | "remove" | "update";
  item?: {
    menuItemId: string;
    quantity: number;
    basePrice: number;
    specialInstructions?: string;
  };
  itemId?: string;
  quantity?: number;
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await params;
    const body: UpdateItemRequest = await req.json();

    // Get the order
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Only allow modifications on DRAFT or PLACED orders
    if (order.status !== "DRAFT" && order.status !== "PLACED") {
      return NextResponse.json(
        { error: `Cannot modify order with status: ${order.status}` },
        { status: 400 },
      );
    }

    if (body.action === "add" && body.item) {
      // Add or update item
      const existingItem = order.items.find(
        (i) => i.menuItemId === body.item!.menuItemId,
      );

      if (existingItem) {
        // Update quantity
        await prisma.orderItem.update({
          where: { id: existingItem.id },
          data: {
            quantity: existingItem.quantity + body.item.quantity,
            updatedAt: new Date(),
          },
        });
      } else {
        // Create new item
        await prisma.orderItem.create({
          data: {
            orderId,
            menuItemId: body.item.menuItemId,
            quantity: body.item.quantity,
            basePrice: body.item.basePrice,
            specialInstructions: body.item.specialInstructions,
          },
        });
      }
    } else if (
      body.action === "update" &&
      body.itemId &&
      body.quantity !== undefined
    ) {
      // Update item quantity
      const item = order.items.find((i) => i.id === body.itemId);
      if (!item) {
        return NextResponse.json({ error: "Item not found" }, { status: 404 });
      }

      if (body.quantity <= 0) {
        // Delete item if quantity is 0 or less
        await prisma.orderItem.delete({
          where: { id: body.itemId },
        });
      } else {
        await prisma.orderItem.update({
          where: { id: body.itemId },
          data: { quantity: body.quantity },
        });
      }
    } else if (body.action === "remove" && body.itemId) {
      // Remove item
      const item = order.items.find((i) => i.id === body.itemId);
      if (!item) {
        return NextResponse.json({ error: "Item not found" }, { status: 404 });
      }

      await prisma.orderItem.delete({
        where: { id: body.itemId },
      });
    }

    // Recalculate totals
    const updatedItems = await prisma.orderItem.findMany({
      where: { orderId },
    });

    const subtotal = updatedItems.reduce(
      (sum, item) => sum + item.basePrice * item.quantity,
      0,
    );
    const cgst = subtotal * 0.025;
    const sgst = subtotal * 0.025;
    const totalTax = cgst + sgst;
    const finalAmount = subtotal + totalTax + order.discountAmount;

    // Update order totals
    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        totalAmount: subtotal,
        taxAmount: totalTax,
        finalAmount,
        lastAutoSavedAt: new Date(),
        updatedAt: new Date(),
      },
      include: { items: true },
    });

    // Broadcast order update to all clients in restaurant
    const items = updatedOrder.items.map((item) => ({
      menuItemId: item.menuItemId,
      quantity: item.quantity,
      basePrice: item.basePrice,
    }));

    broadcastOrderUpdated(order.restaurantId, {
      orderId: updatedOrder.id,
      tableId: updatedOrder.tableId || undefined,
      items,
      totalAmount: updatedOrder.finalAmount,
      status: updatedOrder.status,
      timestamp: new Date(),
    });

    return NextResponse.json(
      createSuccessResponse(updatedOrder, "Order items updated"),
    );
  } catch (error) {
    console.error("[UPDATE_ITEMS_ERROR]", error);
    return NextResponse.json(
      { error: "Failed to update order items" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ orderId: string }> },
) {
  try {
    const { orderId } = await params;
    const { searchParams } = new URL(req.url);
    const itemId = searchParams.get("itemId");

    if (!itemId) {
      return NextResponse.json(
        { error: "itemId query parameter is required" },
        { status: 400 },
      );
    }

    // Get the order
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Only allow modifications on DRAFT or PLACED orders
    if (order.status !== "DRAFT" && order.status !== "PLACED") {
      return NextResponse.json(
        { error: `Cannot modify order with status: ${order.status}` },
        { status: 400 },
      );
    }

    const item = order.items.find((i) => i.id === itemId);
    if (!item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    // Delete the item (cascades to variations)
    await prisma.orderItem.delete({
      where: { id: itemId },
    });

    // Recalculate totals
    const updatedItems = await prisma.orderItem.findMany({
      where: { orderId },
    });

    const subtotal = updatedItems.reduce(
      (sum, item) => sum + item.basePrice * item.quantity,
      0,
    );
    const cgst = subtotal * 0.025;
    const sgst = subtotal * 0.025;
    const totalTax = cgst + sgst;
    const finalAmount = subtotal + totalTax + order.discountAmount;

    // Update order totals
    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        totalAmount: subtotal,
        taxAmount: totalTax,
        finalAmount,
        lastAutoSavedAt: new Date(),
        updatedAt: new Date(),
      },
      include: { items: true },
    });

    // Broadcast order update to all clients in restaurant
    const items = updatedOrder.items.map((item) => ({
      menuItemId: item.menuItemId,
      quantity: item.quantity,
      basePrice: item.basePrice,
    }));

    broadcastOrderUpdated(order.restaurantId, {
      orderId: updatedOrder.id,
      tableId: updatedOrder.tableId || undefined,
      items,
      totalAmount: updatedOrder.finalAmount,
      status: updatedOrder.status,
      timestamp: new Date(),
    });

    return NextResponse.json(
      createSuccessResponse(updatedOrder, "Item deleted successfully"),
    );
  } catch (error) {
    console.error("[DELETE_ITEM_ERROR]", error);
    return NextResponse.json(
      { error: "Failed to delete item" },
      { status: 500 },
    );
  }
}
