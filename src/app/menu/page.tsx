"use client";

import React, { useEffect, useState } from "react";
import { useAuthStore } from "@/store/auth";
import { useRestaurantStore } from "@/store/restaurant";
import { useMenuStore } from "@/store/menu";
import { MenuCategory, MenuItem } from "@/types";
import { MenuSidebar } from "@/components/menu/MenuSidebar";
import { CategoriesList } from "@/components/menu/CategoriesList";
import { MenuItemsList } from "@/components/menu/MenuItemsList";
import { CategoryModal } from "@/components/menu/CategoryModal";
import { ItemModal } from "@/components/menu/ItemModal";
import apiClient from "@/lib/utils/apiClient";
import { Download, Upload } from "lucide-react";

export default function MenuPage() {
  const { user } = useAuthStore();
  const { restaurant } = useRestaurantStore();
  const {
    categories,
    items,
    fetchCategories,
    fetchItems,
    createCategory,
    updateCategory,
    deleteCategory,
    createItem,
    updateItem,
    deleteItem,
  } = useMenuStore();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeView, setActiveView] = useState<"categories" | "items">(
    "categories",
  );

  // Modal states
  const [categoryModal, setCategoryModal] = useState<{
    isOpen: boolean;
    category?: MenuCategory;
  }>({ isOpen: false });

  const [itemModal, setItemModal] = useState<{
    isOpen: boolean;
    item?: MenuItem;
  }>({ isOpen: false });

  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Initialize menu with default categories
  const initializeDefaultCategories = async () => {
    if (!user) return;

    try {
      const defaultCategories = ["Starters", "Main Course", "Desserts"];

      for (const catName of defaultCategories) {
        // Check if category already exists
        const exists = categories.some((c) => c.name === catName);
        if (!exists) {
          await createCategory(user.restaurantId, catName);
        }
      }
    } catch (err) {
      console.error("Error initializing default categories:", err);
    }
  };

  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      try {
        setLoading(true);
        setError("");
        await Promise.all([
          fetchCategories(user.restaurantId),
          fetchItems(user.restaurantId),
        ]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load menu");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user, fetchCategories, fetchItems]);

  useEffect(() => {
    if (categories.length === 0 && !loading) {
      initializeDefaultCategories();
    }
  }, [categories, loading]);

  // Category handlers
  const handleAddCategory = async (name: string, description?: string) => {
    try {
      if (!user) return;
      await createCategory(user.restaurantId, name, undefined, description);
    } catch (err) {
      throw err;
    }
  };

  const handleEditCategory = (category: MenuCategory) => {
    setCategoryModal({ isOpen: true, category });
  };

  const handleDeleteCategory = (category: MenuCategory) => {
    deleteCategory(category.id).catch((err) => {
      alert(err.response?.data?.error || "Failed to delete category");
    });
  };

  const handleSaveCategory = async (name: string) => {
    try {
      if (categoryModal.category) {
        await updateCategory(categoryModal.category.id, name);
      }
      setCategoryModal({ isOpen: false });
    } catch (err) {
      throw err;
    }
  };

  // Item handlers
  const handleAddItem = () => {
    setItemModal({ isOpen: true });
  };

  const handleEditItem = (item: MenuItem) => {
    setItemModal({ isOpen: true, item });
  };

  const handleDeleteItem = (item: MenuItem) => {
    deleteItem(item.id).catch((err) => {
      alert(err.response?.data?.error || "Failed to delete item");
    });
  };

  const handleSaveItem = async (data: any) => {
    try {
      if (!user) return;

      if (itemModal.item) {
        await updateItem(itemModal.item.id, data);
      } else {
        await createItem(user.restaurantId, data.categoryId, data);
      }
      setItemModal({ isOpen: false });
    } catch (err) {
      throw err;
    }
  };

  // Export/Import handlers
  const handleExportMenu = async () => {
    try {
      setExporting(true);
      setError("");

      if (!user) {
        setError("User information not found");
        return;
      }

      const response = await apiClient.get("/api/menu/export", {
        params: { restaurantId: user.restaurantId },
        responseType: "blob",
      });

      // Create download link
      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `menu_${user.restaurantId}_${new Date().toISOString().split("T")[0]}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : "Failed to export menu";
      setError(errorMsg);
      console.error("Export error:", err);
    } finally {
      setExporting(false);
    }
  };

  const handleImportMenu = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    try {
      setImporting(true);
      setError("");

      const file = event.target.files?.[0];
      if (!file) return;

      if (!user) {
        setError("User information not found");
        return;
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("restaurantId", user.restaurantId);

      const response = await apiClient.post("/api/menu/import", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const result = response.data.data;

      if (result.success) {
        alert(
          `Import successful!\nCreated: ${result.createdCount}\nUpdated: ${result.updatedCount}`,
        );
        // Reload data
        await Promise.all([
          fetchCategories(user.restaurantId),
          fetchItems(user.restaurantId),
        ]);
      } else if (result.errors && result.errors.length > 0) {
        setError(
          `Import completed with errors:\n${result.errors.slice(0, 5).join("\n")}${result.errors.length > 5 ? `\n... and ${result.errors.length - 5} more errors` : ""}`,
        );
      }

      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : "Failed to import menu";
      setError(errorMsg);
      console.error("Import error:", err);
    } finally {
      setImporting(false);
    }
  };

  if (!user) {
    return (
      <div className="p-8 text-center text-gray-600">
        Please log in to continue.
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <MenuSidebar activeView={activeView} onViewChange={setActiveView} />

      {/* Main Content */}
      <div className="flex-1 flex flex-col ml-48">
        {/* Header */}
        <div className="bg-white shadow">
          <div className="px-8 py-6 flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Menu Setup</h1>
              <p className="text-gray-600 mt-2">
                {activeView === "categories"
                  ? "Manage your menu categories"
                  : "Manage your menu items"}
              </p>
            </div>

            {/* Export/Import Buttons */}
            <div className="flex gap-2">
              <button
                onClick={handleExportMenu}
                disabled={exporting}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium transition-colors disabled:opacity-50"
              >
                <Download size={18} /> {exporting ? "Exporting..." : "Export"}
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={importing}
                className="flex items-center gap-2 px-4 py-2 text-white rounded-lg hover:opacity-90 font-medium transition-colors disabled:opacity-50"
                style={{ backgroundColor: "var(--orange)" }}
              >
                <Upload size={18} /> {importing ? "Importing..." : "Import"}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleImportMenu}
                style={{ display: "none" }}
              />
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mx-8 mt-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
            {error}
          </div>
        )}

        {/* Content Area */}
        <div className="flex-1 overflow-hidden px-8 py-6">
          {activeView === "categories" ? (
            <CategoriesList
              categories={categories}
              loading={loading}
              onAdd={handleAddCategory}
              onEdit={handleEditCategory}
              onDelete={handleDeleteCategory}
            />
          ) : (
            <MenuItemsList
              items={items}
              categories={categories}
              loading={loading}
              onAdd={handleAddItem}
              onEdit={handleEditItem}
              onDelete={handleDeleteItem}
            />
          )}
        </div>
      </div>

      {/* Category Modal */}
      <CategoryModal
        isOpen={categoryModal.isOpen}
        category={categoryModal.category}
        onClose={() => setCategoryModal({ isOpen: false })}
        onSave={handleSaveCategory}
      />

      {/* Item Modal */}
      <ItemModal
        isOpen={itemModal.isOpen}
        item={itemModal.item}
        categories={categories}
        onClose={() => setItemModal({ isOpen: false })}
        onSave={handleSaveItem}
      />
    </div>
  );
}
