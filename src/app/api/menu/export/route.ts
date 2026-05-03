import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { createErrorResponse } from "@/lib/utils/api";
import * as XLSX from "xlsx";

export async function GET(req: NextRequest) {
  try {
    const restaurantId = req.nextUrl.searchParams.get("restaurantId");

    if (!restaurantId) {
      return NextResponse.json(
        createErrorResponse(400, "restaurantId is required"),
        { status: 400 },
      );
    }

    // Fetch all categories and items for this restaurant
    const categories = await prisma.menuCategory.findMany({
      where: { restaurantId, parentId: null }, // Only primary categories
      include: {
        items: {
          include: {
            variations: {
              orderBy: { sortOrder: "asc" },
            },
          },
          orderBy: { id: "asc" },
        },
        children: {
          include: {
            items: {
              include: {
                variations: {
                  orderBy: { sortOrder: "asc" },
                },
              },
              orderBy: { id: "asc" },
            },
          },
        },
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });

    // Prepare data for Excel
    const menuData: any[] = [];

    // Helper function to flatten hierarchy
    const flattenCategories = (cats: any[], parentName = "") => {
      cats.forEach((category) => {
        // Add items at this category level
        if (category.items && category.items.length > 0) {
          category.items.forEach((item: any) => {
            menuData.push({
              primaryCategory: category.name,
              secondaryCategory: parentName,
              itemCode: item.code,
              itemName: item.name,
              description: item.description || "",
              price: item.price,
              isVegetarian: item.isVegetarian ? "Yes" : "No",
              isSpicy: item.isSpicy ? "Yes" : "No",
              preparationTime: item.preparationTime,
            });
          });
        }

        // Add sub-categories and their items
        if (category.children && category.children.length > 0) {
          category.children.forEach((subCategory: any) => {
            if (subCategory.items && subCategory.items.length > 0) {
              subCategory.items.forEach((item: any) => {
                menuData.push({
                  primaryCategory: category.name,
                  secondaryCategory: subCategory.name,
                  itemCode: item.code,
                  itemName: item.name,
                  description: item.description || "",
                  price: item.price,
                  isVegetarian: item.isVegetarian ? "Yes" : "No",
                  isSpicy: item.isSpicy ? "Yes" : "No",
                  preparationTime: item.preparationTime,
                });
              });
            }
          });
        }
      });
    };

    flattenCategories(categories);

    // Create workbook
    const workbook = XLSX.utils.book_new();

    // Add menu items sheet
    const menuSheet = XLSX.utils.json_to_sheet(menuData);
    XLSX.utils.book_append_sheet(workbook, menuSheet, "Menu Items");

    // Set column widths
    menuSheet["!cols"] = [
      { wch: 20 }, // primaryCategory
      { wch: 20 }, // secondaryCategory
      { wch: 15 }, // itemCode
      { wch: 25 }, // itemName
      { wch: 30 }, // description
      { wch: 10 }, // price
      { wch: 12 }, // isVegetarian
      { wch: 10 }, // isSpicy
      { wch: 15 }, // preparationTime
    ];

    // Add categories sheet
    const categoryData: Array<{
      categoryName: string;
      categoryType: "Primary" | "Secondary";
      parentCategory?: string;
      sortOrder: number;
    }> = [];

    categories.forEach((cat) => {
      categoryData.push({
        categoryName: cat.name,
        categoryType: "Primary",
        sortOrder: cat.sortOrder,
      });

      if (cat.children) {
        cat.children.forEach((subCat) => {
          categoryData.push({
            categoryName: subCat.name,
            categoryType: "Secondary",
            parentCategory: cat.name,
            sortOrder: subCat.sortOrder,
          });
        });
      }
    });

    const categorySheet = XLSX.utils.json_to_sheet(categoryData);
    XLSX.utils.book_append_sheet(workbook, categorySheet, "Categories");

    categorySheet["!cols"] = [
      { wch: 25 }, // categoryName
      { wch: 15 }, // categoryType
      { wch: 20 }, // parentCategory
      { wch: 10 }, // sortOrder
    ];

    // Convert to buffer
    const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });

    // Return as download
    return new NextResponse(buffer, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="menu_${restaurantId}_${new Date().toISOString().split("T")[0]}.xlsx"`,
      },
    });
  } catch (error) {
    console.error("Error exporting menu:", error);
    return NextResponse.json(
      createErrorResponse(500, "Failed to export menu"),
      { status: 500 },
    );
  }
}
