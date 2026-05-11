import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { createSuccessResponse, createErrorResponse } from "@/lib/utils/api";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      orderId,
      paymentMode, // CASH, CARD, UPI, CREDIT
      amount,
      transactionRef,
      customerName,
      customerMobile,
      customerAddress,
      notes,
    } = body;

    if (!orderId || !paymentMode) {
      return NextResponse.json(
        createErrorResponse(400, "orderId and paymentMode are required"),
        { status: 400 },
      );
    }

    // For CREDIT orders, customer details are mandatory
    if (paymentMode === "CREDIT") {
      if (!customerName || !customerMobile) {
        return NextResponse.json(
          createErrorResponse(
            400,
            "Customer details (name and mobile) are mandatory for CREDIT orders",
          ),
          { status: 400 },
        );
      }
    }

    // Get the order
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { table: true },
    });

    if (!order) {
      return NextResponse.json(createErrorResponse(404, "Order not found"), {
        status: 404,
      });
    }

    // Create bill first
    const bill = await prisma.bill.create({
      data: {
        restaurantId: order.restaurantId,
        orderId: order.id,
        billNumber: `BILL-${Date.now()}`,
        subtotal: order.totalAmount - order.taxAmount - order.discountAmount,
        discountAmount: order.discountAmount,
        taxAmount: order.taxAmount,
        totalAmount: order.finalAmount,
        paymentStatus: "PAID",
        paidAmount: amount,
      },
    });

    // Create payment record
    const payment = await prisma.payment.create({
      data: {
        restaurantId: order.restaurantId,
        orderId,
        billId: bill.id,
        amount,
        mode: paymentMode,
        transactionRef,
        notes,
      },
    });

    // Determine final payment status and update order
    const paymentStatus = paymentMode === "CREDIT" ? "PARTIAL" : "PAID";

    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: "COMPLETED",
        paymentStatus,
        completedAt: new Date(),
        customerName: customerName || order.customerName,
        customerMobile: customerMobile || order.customerMobile,
        customerAddress: customerAddress || order.customerAddress,
        finalAmount: amount,
      },
      include: {
        items: {
          include: {
            variations: true,
          },
        },
        payments: true,
        table: true,
      },
    });

    // Mark table as VACANT
    if (order.tableId) {
      await prisma.restaurantTable.update({
        where: { id: order.tableId },
        data: {
          status: "VACANT",
        },
      });
    }

    return NextResponse.json(
      createSuccessResponse(updatedOrder, "Order settled successfully"),
      { status: 201 },
    );
  } catch (error) {
    console.error("Settle order error:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to settle order"),
      { status: 500 },
    );
  }
}
