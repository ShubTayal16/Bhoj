import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { createSuccessResponse, createErrorResponse } from "@/lib/utils/api";
import { OrderStatus, OrderType } from "@/generated/edge";

export async function GET(req: NextRequest) {
  try {
    const restaurantId = req.nextUrl.searchParams.get("restaurantId");
    const tableId = req.nextUrl.searchParams.get("tableId");
    const status = req.nextUrl.searchParams.get("status");

    if (!restaurantId) {
      return NextResponse.json(
        createErrorResponse(400, "restaurantId is required"),
        { status: 400 },
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = { restaurantId };
    if (tableId) where.tableId = tableId;
    if (status) {
      const statusArray = Array.isArray(status) ? status : status.split(",");
      where.status = { in: statusArray };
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
    const body = (await req.json()) as Record<string, unknown>;
    const restaurantId = body.restaurantId as string | undefined;
    const tableId = body.tableId as string | undefined;
    const type = (body.type as OrderType) ?? ("DINE_IN" as OrderType);
    const items =
      (body.items as Array<Record<string, unknown>> | undefined) ?? [];
    const customerName = body.customerName as string | undefined;
    const customerMobile = body.customerMobile as string | undefined;
    const customerAddress = body.customerAddress as string | undefined;
    const specialInstructions = body.specialInstructions as string | undefined;
    const notes = body.notes as string | undefined;
    const subtotal = (body.subtotal as number) ?? 0;
    const cgst = (body.cgst as number) ?? 0;
    const sgst = (body.sgst as number) ?? 0;
    const discountAmount = (body.discountAmount as number) ?? 0;
    const totalAmount = (body.totalAmount as number) ?? 0;
    const status = (body.status as OrderStatus) ?? "DRAFT";

    if (!restaurantId) {
      return NextResponse.json(
        createErrorResponse(400, "restaurantId is required"),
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
          create: items.map((item) => {
            const orderItem = item as Record<string, unknown>;
            return {
              menuItemId: orderItem.menuItemId as string,
              quantity: (orderItem.quantity as number) || 0,
              basePrice: (orderItem.basePrice as number) || 0,
              specialInstructions: orderItem.specialInstructions as string,
              status: "PENDING",
            };
          }),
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
    const { orderId, status, specialInstructions, notes } = body;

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
