"use client";

import React, { useState } from "react";
import { MenuCategory } from "@/types";
import { Edit2, Trash2, Plus } from "lucide-react";

interface CategoriesListProps {
  categories: MenuCategory[];
  loading: boolean;
  onAdd: (name: string, description?: string) => Promise<void>;
  onEdit: (category: MenuCategory) => void;
  onDelete: (category: MenuCategory) => void;
}

export const CategoriesList: React.FC<CategoriesListProps> = ({
  categories,
  loading,
  onAdd,
  onEdit,
  onDelete,
}) => {
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDesc, setNewCategoryDesc] = useState("");
  const [adding, setAdding] = useState(false);

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      alert("Category name is required");
      return;
    }

    try {
      setAdding(true);
      await onAdd(newCategoryName.trim(), newCategoryDesc.trim() || undefined);
      setNewCategoryName("");
      setNewCategoryDesc("");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to add category");
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-indigo-600">
        Loading categories...
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Categories Grid */}
      <div className="flex-1 overflow-y-auto mb-6">
        {categories.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-indigo-600">
              No categories found. Add one below to get started.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            {/* Grid Header */}
            <div className="hidden md:grid grid-cols-12 gap-4 bg-indigo-50 border-b p-4 font-semibold text-indigo-700 text-sm">
              <div className="col-span-5">Primary Category</div>
              <div className="col-span-5">Secondary Categories</div>
              <div className="col-span-2 text-right">Actions</div>
            </div>

            {/* Grid Body */}
            <div className="divide-y">
              {categories.map((category) => (
                <div
                  key={category.id}
                  className="grid md:grid-cols-12 gap-4 p-4 hover:bg-indigo-50 transition-colors"
                >
                  {/* Primary Category */}
                  <div className="md:col-span-5">
                    <p className="text-sm font-medium text-indigo-600 md:hidden">
                      Primary Category:
                    </p>
                    <div>
                      <p className="text-sm font-semibold text-indigo-950">
                        {category.name}
                      </p>
                      {category.description && (
                        <p className="text-xs text-indigo-600 mt-1">
                          {category.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Secondary Categories */}
                  <div className="md:col-span-5">
                    <p className="text-sm font-medium text-indigo-600 md:hidden">
                      Secondary Categories:
                    </p>
                    {category.children && category.children.length > 0 ? (
                      <div>
                        <p className="text-sm text-indigo-950 font-medium">
                          {category.children.length} subcategory
                          {category.children.length !== 1 ? "ies" : ""}
                        </p>
                        <div className="text-xs text-indigo-600 mt-1 space-y-1">
                          {category.children.slice(0, 3).map((child) => (
                            <p key={child.id}>• {child.name}</p>
                          ))}
                          {category.children.length > 3 && (
                            <p>+ {category.children.length - 3} more</p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-indigo-500">None</p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="md:col-span-2 flex gap-2 justify-end">
                    <button
                      onClick={() => onEdit(category)}
                      className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      title="Edit category"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={() => {
                        if (
                          confirm(
                            `Are you sure you want to delete "${category.name}"?`,
                          )
                        ) {
                          onDelete(category);
                        }
                      }}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete category"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Add New Category Section */}
      <div className="border-t border-indigo-200 pt-6">
        <h3 className="text-lg font-semibold text-indigo-950 mb-4">
          Add New Category
        </h3>
        <div className="space-y-3">
          <input
            type="text"
            placeholder="Category name *"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            disabled={adding}
            className="w-full px-4 py-2 border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-indigo-50"
          />
          <textarea
            placeholder="Description (optional)"
            value={newCategoryDesc}
            onChange={(e) => setNewCategoryDesc(e.target.value)}
            disabled={adding}
            rows={2}
            className="w-full px-4 py-2 border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-indigo-50 resize-none"
          />
          <button
            onClick={handleAddCategory}
            disabled={adding || !newCategoryName.trim()}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-indigo-400 font-medium transition-colors"
          >
            <Plus size={18} /> {adding ? "Adding..." : "Add Category"}
          </button>
        </div>
      </div>
    </div>
  );
};
