import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { createSuccessResponse, createErrorResponse } from "@/lib/utils/api";

export async function GET(req: NextRequest) {
  try {
    const restaurantId = req.nextUrl.searchParams.get("restaurantId");

    if (!restaurantId) {
      return NextResponse.json(
        createErrorResponse(400, "restaurantId is required"),
        { status: 400 },
      );
    }

    // Fetch all categories (both primary and secondary)
    const categories = await prisma.menuCategory.findMany({
      where: { restaurantId },
      include: {
        children: {
          include: {
            children: true,
          },
        },
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });

    // Filter to get only top-level (primary) categories
    const primaryCategories = categories.filter((cat) => !cat.parentId);

    return NextResponse.json(
      createSuccessResponse(
        primaryCategories,
        "Categories fetched successfully",
      ),
      { status: 200 },
    );
  } catch (error) {
    console.error("Error fetching categories:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to fetch categories"),
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { restaurantId, name, parentId, sortOrder } = body;

    if (!restaurantId || !name) {
      return NextResponse.json(
        createErrorResponse(400, "restaurantId and name are required"),
        { status: 400 },
      );
    }

    // Check if category with same name already exists at this level
    const existingCategory = await prisma.menuCategory.findFirst({
      where: {
        restaurantId,
        name,
        parentId: parentId || null,
      },
    });

    if (existingCategory) {
      return NextResponse.json(
        createErrorResponse(
          400,
          "Category with this name already exists at this level",
        ),
        {
          status: 400,
        },
      );
    }

    // If parentId is provided, verify it exists and belongs to same restaurant
    if (parentId) {
      const parentCategory = await prisma.menuCategory.findUnique({
        where: { id: parentId },
      });

      if (!parentCategory || parentCategory.restaurantId !== restaurantId) {
        return NextResponse.json(
          createErrorResponse(400, "Invalid parent category"),
          { status: 400 },
        );
      }

      // Verify parent is a primary category (no grandchildren allowed)
      if (parentCategory.parentId) {
        return NextResponse.json(
          createErrorResponse(
            400,
            "Cannot create sub-categories under secondary categories",
          ),
          { status: 400 },
        );
      }
    }

    const category = await prisma.menuCategory.create({
      data: {
        restaurantId,
        name,
        parentId: parentId || null,
        sortOrder: sortOrder ?? 0,
      },
    });

    return NextResponse.json(
      createSuccessResponse(category, "Category created successfully"),
      { status: 201 },
    );
  } catch (error) {
    console.error("Error creating category:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to create category"),
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { categoryId, name, sortOrder } = body;

    if (!categoryId || !name) {
      return NextResponse.json(
        createErrorResponse(400, "categoryId and name are required"),
        { status: 400 },
      );
    }

    const category = await prisma.menuCategory.findUnique({
      where: { id: categoryId },
    });

    if (!category) {
      return NextResponse.json(createErrorResponse(404, "Category not found"), {
        status: 404,
      });
    }

    // Check if new name already exists at this level
    const existingCategory = await prisma.menuCategory.findFirst({
      where: {
        restaurantId: category.restaurantId,
        name,
        parentId: category.parentId,
        NOT: { id: categoryId },
      },
    });

    if (existingCategory) {
      return NextResponse.json(
        createErrorResponse(
          400,
          "Another category with this name already exists at this level",
        ),
        {
          status: 400,
        },
      );
    }

    const updated = await prisma.menuCategory.update({
      where: { id: categoryId },
      data: {
        name,
        ...(sortOrder !== undefined && { sortOrder }),
      },
    });

    return NextResponse.json(
      createSuccessResponse(updated, "Category updated successfully"),
      { status: 200 },
    );
  } catch (error) {
    console.error("Error updating category:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to update category"),
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = await req.json();
    const { categoryId } = body;

    if (!categoryId) {
      return NextResponse.json(
        createErrorResponse(400, "categoryId is required"),
        { status: 400 },
      );
    }

    const category = await prisma.menuCategory.findUnique({
      where: { id: categoryId },
      include: {
        children: true,
        items: true,
      },
    });

    if (!category) {
      return NextResponse.json(createErrorResponse(404, "Category not found"), {
        status: 404,
      });
    }

    // Check if category has items or sub-categories
    if (category.items.length > 0 || category.children.length > 0) {
      return NextResponse.json(
        createErrorResponse(
          400,
          "Cannot delete category with items or sub-categories. Please move or delete them first.",
        ),
        { status: 400 },
      );
    }

    await prisma.menuCategory.delete({
      where: { id: categoryId },
    });

    return NextResponse.json(
      createSuccessResponse(null, "Category deleted successfully"),
      { status: 200 },
    );
  } catch (error) {
    console.error("Error deleting category:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to delete category"),
      { status: 500 },
    );
  }
}
