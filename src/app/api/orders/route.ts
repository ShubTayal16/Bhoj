import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { createSuccessResponse, createErrorResponse } from "@/lib/utils/api";

export async function GET(req: NextRequest) {
  try {
    const restaurantId = req.nextUrl.searchParams.get("restaurantId");
    const tableId = req.nextUrl.searchParams.get("tableId");
    const status = req.nextUrl.searchParams.get("status");
    const paymentPending = req.nextUrl.searchParams.get("paymentPending");

    if (!restaurantId) {
      return NextResponse.json(
        createErrorResponse(400, "restaurantId is required"),
        { status: 400 },
      );
    }

    const where: any = { restaurantId };
    if (tableId) where.tableId = tableId;
    if (status) where.status = status;
    
    // Filter for orders pending settlement (COMPLETED but payment not settled)
    if (paymentPending === "true") {
      where.status = "COMPLETED";
      where.paymentStatus = "PENDING";
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: {
          include: {
            variations: true,
          },
        },
        payments: true,
        table: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(createSuccessResponse(orders));
  } catch (error) {
    console.error("Get orders error:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to fetch orders"),
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      restaurantId,
      tableId,
      type = "DINE_IN",
      items = [],
      customerName,
      customerMobile,
      customerAddress,
      specialInstructions,
      notes,
      subtotal = 0,
      cgst = 0,
      sgst = 0,
      serviceCharge = 0,
      discountAmount = 0,
      totalAmount = 0,
      status = "INITIATED",
    } = body;

    if (!restaurantId || !items.length) {
      return NextResponse.json(
        createErrorResponse(400, "restaurantId and items are required"),
        { status: 400 },
      );
    }

    // Generate unique order ID
    const orderNumber = await generateOrderNumber(restaurantId);

    // Create order
    const order = await prisma.order.create({
      data: {
        restaurantId,
        orderId: orderNumber,
        tableId,
        type,
        status,
        customerName,
        customerMobile,
        customerAddress,
        specialInstructions,
        notes,
        totalAmount: subtotal,
        taxAmount: cgst + sgst,
        discountAmount,
        finalAmount: totalAmount,
        kotPrinted: false,
        startedAt: new Date(),

        // Create order items
        items: {
          create: items.map((item: any) => ({
            menuItemId: item.menuItemId,
            quantity: item.quantity,
            basePrice: item.basePrice,
            specialInstructions: item.specialInstructions,
            status: "PENDING",
          })),
        },
      },
      include: {
        items: {
          include: {
            variations: true,
          },
        },
      },
    });

    // Mark table as occupied if tableId provided
    if (tableId) {
      await prisma.restaurantTable.update({
        where: { id: tableId },
        data: {
          status: "OCCUPIED",
          currentOrderId: order.id,
        },
      });
    }

    return NextResponse.json(
      createSuccessResponse(order, "Order created successfully"),
      { status: 201 },
    );
  } catch (error) {
    console.error("Create order error:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to create order"),
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { orderId, status, items, specialInstructions, notes } = body;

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
        ...(specialInstructions && { specialInstructions }),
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

// Helper function to generate order number
async function generateOrderNumber(restaurantId: string): Promise<string> {
  const today = new Date().toISOString().split("T")[0].replace(/-/g, "");

  const lastOrder = await prisma.order.findFirst({
    where: {
      restaurantId,
      orderId: {
        startsWith: `ORD-${today}`,
      },
    },
    orderBy: { createdAt: "desc" },
  });

  let sequence = 1;
  if (lastOrder) {
    const lastSequence = parseInt(lastOrder.orderId.split("-")[2]);
    sequence = lastSequence + 1;
  }

  return `ORD-${today}-${String(sequence).padStart(4, "0")}`;
}
