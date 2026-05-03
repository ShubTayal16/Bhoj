import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { createSuccessResponse, createErrorResponse } from "@/lib/utils/api";

export async function GET(req: NextRequest) {
  try {
    const restaurantId = req.nextUrl.searchParams.get("restaurantId");
    const sectionId = req.nextUrl.searchParams.get("sectionId");
    const tableId = req.nextUrl.searchParams.get("tableId");

    if (!restaurantId) {
      return NextResponse.json(
        createErrorResponse(400, "restaurantId is required"),
        { status: 400 },
      );
    }

    const where: any = { restaurantId, isActive: true };
    if (sectionId) where.sectionId = sectionId;
    if (tableId) where.id = tableId;

    const tables = await prisma.restaurantTable.findMany({
      where,
      orderBy: [{ sectionId: "asc" }, { tableNumber: "asc" }],
      include: { section: true },
    });

    return NextResponse.json(createSuccessResponse(tables));
  } catch (error) {
    console.error("Get tables error:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to fetch tables"),
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { restaurantId, sectionId, count = 10, seatingCapacity = 6 } = body;

    if (!restaurantId || !sectionId) {
      return NextResponse.json(
        createErrorResponse(400, "restaurantId and sectionId are required"),
        { status: 400 },
      );
    }

    // Get the highest table number for this section
    const lastTable = await prisma.restaurantTable.findFirst({
      where: { restaurantId, sectionId },
      orderBy: { tableNumber: "desc" },
    });

    const startingTableNumber = (lastTable?.tableNumber || 0) + 1;

    // Create multiple tables
    const tables = await prisma.restaurantTable.createMany({
      data: Array.from({ length: count }, (_, i) => ({
        restaurantId,
        sectionId,
        tableNumber: startingTableNumber + i,
        seatingCapacity,
      })),
    });

    // Fetch and return created tables
    const createdTables = await prisma.restaurantTable.findMany({
      where: { restaurantId, sectionId },
      orderBy: { tableNumber: "asc" },
    });

    return NextResponse.json(
      createSuccessResponse(createdTables, "Tables created successfully"),
      { status: 201 },
    );
  } catch (error) {
    console.error("Create tables error:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to create tables"),
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { tableId, seatingCapacity, notes } = body;

    if (!tableId) {
      return NextResponse.json(
        createErrorResponse(400, "tableId is required"),
        { status: 400 },
      );
    }

    const table = await prisma.restaurantTable.update({
      where: { id: tableId },
      data: {
        ...(seatingCapacity && { seatingCapacity }),
        ...(notes !== undefined && { notes }),
      },
    });

    return NextResponse.json(
      createSuccessResponse(table, "Table updated successfully"),
    );
  } catch (error) {
    console.error("Update table error:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to update table"),
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = await req.json();
    const { tableId } = body;

    if (!tableId) {
      return NextResponse.json(
        createErrorResponse(400, "tableId is required"),
        { status: 400 },
      );
    }

    const table = await prisma.restaurantTable.update({
      where: { id: tableId },
      data: { isActive: false },
    });

    return NextResponse.json(
      createSuccessResponse(table, "Table deleted successfully"),
    );
  } catch (error) {
    console.error("Delete table error:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to delete table"),
      { status: 500 },
    );
  }
}
