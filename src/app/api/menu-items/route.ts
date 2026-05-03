import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { createSuccessResponse, createErrorResponse } from "@/lib/utils/api";

export async function GET(req: NextRequest) {
  try {
    const restaurantId = req.nextUrl.searchParams.get("restaurantId");
    const categoryId = req.nextUrl.searchParams.get("categoryId");

    if (!restaurantId) {
      return NextResponse.json(
        createErrorResponse(400, "restaurantId is required"),
        { status: 400 },
      );
    }

    const where: any = { restaurantId };
    if (categoryId) {
      where.categoryId = categoryId;
    }

    const items = await prisma.menuItem.findMany({
      where,
      include: {
        variations: {
          orderBy: { sortOrder: "asc" },
        },
        category: true,
      },
      orderBy: [{ category: { sortOrder: "asc" } }, { id: "asc" }],
    });

    return NextResponse.json(
      createSuccessResponse(items, "Menu items fetched successfully"),
      { status: 200 },
    );
  } catch (error) {
    console.error("Error fetching menu items:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to fetch menu items"),
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      restaurantId,
      categoryId,
      code,
      name,
      description,
      price,
      image,
      isVegetarian,
      isSpicy,
      preparationTime,
      sortOrder,
    } = body;

    // Validation
    if (!restaurantId || !categoryId || !code || !name || price === undefined) {
      return NextResponse.json(
        createErrorResponse(
          400,
          "restaurantId, categoryId, code, name, and price are required",
        ),
        { status: 400 },
      );
    }

    // Verify category exists and belongs to restaurant
    const category = await prisma.menuCategory.findUnique({
      where: { id: categoryId },
    });

    if (!category || category.restaurantId !== restaurantId) {
      return NextResponse.json(createErrorResponse(400, "Invalid category"), {
        status: 400,
      });
    }

    // Check if item code already exists in this restaurant
    const existingItem = await prisma.menuItem.findFirst({
      where: {
        restaurantId,
        code,
      },
    });

    if (existingItem) {
      return NextResponse.json(
        createErrorResponse(400, "Item code must be unique"),
        { status: 400 },
      );
    }

    const item = await prisma.menuItem.create({
      data: {
        restaurantId,
        categoryId,
        code,
        name,
        description,
        price,
        image,
        isVegetarian: isVegetarian ?? false,
        isSpicy: isSpicy ?? false,
        preparationTime: preparationTime ?? 15,
      },
      include: {
        variations: true,
      },
    });

    return NextResponse.json(
      createSuccessResponse(item, "Menu item created successfully"),
      { status: 201 },
    );
  } catch (error) {
    console.error("Error creating menu item:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to create menu item"),
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      itemId,
      categoryId,
      code,
      name,
      description,
      price,
      image,
      isVegetarian,
      isSpicy,
      preparationTime,
      sortOrder,
    } = body;

    if (!itemId) {
      return NextResponse.json(createErrorResponse(400, "itemId is required"), {
        status: 400,
      });
    }

    const item = await prisma.menuItem.findUnique({
      where: { id: itemId },
    });

    if (!item) {
      return NextResponse.json(
        createErrorResponse(404, "Menu item not found"),
        { status: 404 },
      );
    }

    // If category is being changed, verify new category exists
    if (categoryId && categoryId !== item.categoryId) {
      const newCategory = await prisma.menuCategory.findUnique({
        where: { id: categoryId },
      });

      if (!newCategory || newCategory.restaurantId !== item.restaurantId) {
        return NextResponse.json(createErrorResponse(400, "Invalid category"), {
          status: 400,
        });
      }
    }

    // If code is being changed, check uniqueness
    if (code && code !== item.code) {
      const existingItem = await prisma.menuItem.findFirst({
        where: {
          restaurantId: item.restaurantId,
          code,
          NOT: { id: itemId },
        },
      });

      if (existingItem) {
        return NextResponse.json(
          createErrorResponse(400, "Item code must be unique"),
          { status: 400 },
        );
      }
    }

    const updated = await prisma.menuItem.update({
      where: { id: itemId },
      data: {
        ...(categoryId && { categoryId }),
        ...(code && { code }),
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(price !== undefined && { price }),
        ...(image !== undefined && { image }),
        ...(isVegetarian !== undefined && { isVegetarian }),
        ...(isSpicy !== undefined && { isSpicy }),
        ...(preparationTime !== undefined && { preparationTime }),
      },
      include: {
        variations: true,
      },
    });

    return NextResponse.json(
      createSuccessResponse(updated, "Menu item updated successfully"),
      { status: 200 },
    );
  } catch (error) {
    console.error("Error updating menu item:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to update menu item"),
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = await req.json();
    const { itemId } = body;

    if (!itemId) {
      return NextResponse.json(createErrorResponse(400, "itemId is required"), {
        status: 400,
      });
    }

    const item = await prisma.menuItem.findUnique({
      where: { id: itemId },
    });

    if (!item) {
      return NextResponse.json(
        createErrorResponse(404, "Menu item not found"),
        { status: 404 },
      );
    }

    await prisma.menuItem.delete({
      where: { id: itemId },
    });

    return NextResponse.json(
      createSuccessResponse(null, "Menu item deleted successfully"),
      { status: 200 },
    );
  } catch (error) {
    console.error("Error deleting menu item:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to delete menu item"),
      { status: 500 },
    );
  }
}
