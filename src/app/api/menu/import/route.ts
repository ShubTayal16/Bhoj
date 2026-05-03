import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { createSuccessResponse, createErrorResponse } from "@/lib/utils/api";
import * as XLSX from "xlsx";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const restaurantId = formData.get("restaurantId") as string;

    if (!file) {
      return NextResponse.json(createErrorResponse(400, "File is required"), {
        status: 400,
      });
    }

    if (!restaurantId) {
      return NextResponse.json(
        createErrorResponse(400, "restaurantId is required"),
        { status: 400 },
      );
    }

    // Read file
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "buffer" });

    // Get the menu items sheet
    const menuSheet = workbook.Sheets["Menu Items"];
    if (!menuSheet) {
      return NextResponse.json(
        createErrorResponse(400, "Menu Items sheet not found in Excel file"),
        { status: 400 },
      );
    }

    const menuData = XLSX.utils.sheet_to_json(menuSheet);

    if (menuData.length === 0) {
      return NextResponse.json(
        createErrorResponse(400, "No data found in Menu Items sheet"),
        { status: 400 },
      );
    }

    // Get existing categories for the restaurant (for validation if needed)
    await prisma.menuCategory.findMany({
      where: { restaurantId },
    });

    // Map category names to IDs (create if not exists)
    const categoryMap: { [key: string]: string } = {};

    // Helper to get or create category
    const getOrCreateCategory = async (
      name: string,
      parentId?: string,
    ): Promise<string> => {
      const key = parentId ? `${parentId}:${name}` : `primary:${name}`;
      if (categoryMap[key]) {
        return categoryMap[key];
      }

      // Check if exists
      let category = await prisma.menuCategory.findFirst({
        where: {
          restaurantId,
          name,
          parentId: parentId || null,
        },
      });

      if (!category) {
        // Create new category
        category = await prisma.menuCategory.create({
          data: {
            restaurantId,
            name,
            parentId: parentId || null,
            sortOrder: 0,
          },
        });
      }

      categoryMap[key] = category.id;
      return category.id;
    };

    // Import items
    const importedItems = [];
    const errors = [];

    for (let i = 0; i < menuData.length; i++) {
      try {
        const row: any = menuData[i];
        const rowNum = i + 2; // +2 because Excel is 1-indexed and has header

        // Validate required fields
        if (!row.primaryCategory || !row.itemCode || !row.itemName) {
          errors.push(
            `Row ${rowNum}: Missing required fields (primaryCategory, itemCode, itemName)`,
          );
          continue;
        }

        // Get or create primary category
        const primaryCategoryId = await getOrCreateCategory(
          row.primaryCategory,
        );

        // Get or create secondary category if provided
        let categoryId = primaryCategoryId;
        if (row.secondaryCategory && row.secondaryCategory.trim()) {
          categoryId = await getOrCreateCategory(
            row.secondaryCategory,
            primaryCategoryId,
          );
        }

        // Check if item code already exists
        const existingItem = await prisma.menuItem.findFirst({
          where: {
            restaurantId,
            code: row.itemCode,
          },
        });

        if (existingItem) {
          // Update existing item
          await prisma.menuItem.update({
            where: { id: existingItem.id },
            data: {
              categoryId,
              name: row.itemName,
              description: row.description || null,
              price: parseFloat(row.price) || 0,
              isVegetarian:
                row.isVegetarian === "Yes" || row.isVegetarian === "yes",
              isSpicy: row.isSpicy === "Yes" || row.isSpicy === "yes",
              preparationTime: parseInt(row.preparationTime) || 15,
            },
          });
          importedItems.push({ code: row.itemCode, status: "updated" });
        } else {
          // Create new item
          await prisma.menuItem.create({
            data: {
              restaurantId,
              categoryId,
              code: row.itemCode,
              name: row.itemName,
              description: row.description || null,
              price: parseFloat(row.price) || 0,
              isVegetarian:
                row.isVegetarian === "Yes" || row.isVegetarian === "yes",
              isSpicy: row.isSpicy === "Yes" || row.isSpicy === "yes",
              preparationTime: parseInt(row.preparationTime) || 15,
            },
          });
          importedItems.push({ code: row.itemCode, status: "created" });
        }
      } catch (error) {
        const rowNum = i + 2;
        errors.push(
          `Row ${rowNum}: ${error instanceof Error ? error.message : "Unknown error"}`,
        );
      }
    }

    return NextResponse.json(
      createSuccessResponse(
        {
          totalRows: menuData.length,
          importedItems: importedItems.length,
          createdCount: importedItems.filter((x) => x.status === "created")
            .length,
          updatedCount: importedItems.filter((x) => x.status === "updated")
            .length,
          errors,
          success: errors.length === 0,
        },
        "Menu imported successfully",
      ),
      { status: 200 },
    );
  } catch (error) {
    console.error("Error importing menu:", error);
    return NextResponse.json(
      createErrorResponse(
        500,
        error instanceof Error ? error.message : "Failed to import menu",
      ),
      { status: 500 },
    );
  }
}
