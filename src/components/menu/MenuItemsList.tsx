"use client";

import React from "react";
import { MenuItem, MenuCategory } from "@/types";
import { Edit2, Trash2, Plus, Leaf, Flame } from "lucide-react";

interface MenuItemsListProps {
  items: MenuItem[];
  categories: MenuCategory[];
  loading: boolean;
  onAdd: () => void;
  onEdit: (item: MenuItem) => void;
  onDelete: (item: MenuItem) => void;
}

export const MenuItemsList: React.FC<MenuItemsListProps> = ({
  items,
  categories,
  loading,
  onAdd,
  onEdit,
  onDelete,
}) => {
  // Helper to get category name by ID
  const getCategoryName = (categoryId?: string) => {
    if (!categoryId) return "-";

    // Check primary categories
    const primary = categories.find((c) => c.id === categoryId);
    if (primary) return primary.name;

    // Check secondary categories
    for (const cat of categories) {
      const secondary = cat.children?.find((c) => c.id === categoryId);
      if (secondary) return `${cat.name} > ${secondary.name}`;
    }

    return "-";
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-indigo-600">
        Loading menu items...
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Items Grid */}
      <div className="flex-1 overflow-y-auto mb-6">
        {items.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-indigo-600">
              No menu items found. Add one by clicking the button below.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            {/* Table Header */}
            <div className="hidden md:grid grid-cols-12 gap-4 bg-indigo-50 border-b p-4 font-semibold text-indigo-700 text-sm">
              <div className="col-span-2">Category</div>
              <div className="col-span-1">Code</div>
              <div className="col-span-2">Name</div>
              <div className="col-span-1">Price</div>
              <div className="col-span-1">Veg</div>
              <div className="col-span-1">Spicy</div>
              <div className="col-span-1">Time</div>
              <div className="col-span-2 text-right">Actions</div>
            </div>

            {/* Table Body */}
            <div className="divide-y">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="grid md:grid-cols-12 gap-4 p-4 hover:bg-indigo-50 transition-colors"
                >
                  {/* Category */}
                  <div className="md:col-span-2">
                    <p className="text-sm font-medium text-indigo-600 md:hidden">
                      Category:
                    </p>
                    <p className="text-sm text-indigo-950">
                      {getCategoryName(item.categoryId)}
                    </p>
                  </div>

                  {/* Code */}
                  <div className="md:col-span-1">
                    <p className="text-sm font-medium text-indigo-600 md:hidden">
                      Code:
                    </p>
                    <p className="text-sm font-mono text-indigo-950">
                      {item.code}
                    </p>
                  </div>

                  {/* Name */}
                  <div className="md:col-span-2">
                    <p className="text-sm font-medium text-indigo-600 md:hidden">
                      Name:
                    </p>
                    <p className="text-sm font-semibold text-indigo-950">
                      {item.name}
                    </p>
                  </div>

                  {/* Price */}
                  <div className="md:col-span-1">
                    <p className="text-sm font-medium text-indigo-600 md:hidden">
                      Price:
                    </p>
                    <p className="text-sm text-indigo-950">₹{item.price}</p>
                  </div>

                  {/* Vegetarian */}
                  <div className="md:col-span-1">
                    <p className="text-sm font-medium text-indigo-600 md:hidden">
                      Veg:
                    </p>
                    <div className="flex justify-center">
                      {item.isVegetarian ? (
                        <span className="inline-flex items-center gap-1 text-green-600">
                          <Leaf size={16} />
                          <span className="text-xs md:hidden">Yes</span>
                        </span>
                      ) : (
                        <span className="text-indigo-400 text-xs">No</span>
                      )}
                    </div>
                  </div>

                  {/* Spicy */}
                  <div className="md:col-span-1">
                    <p className="text-sm font-medium text-indigo-600 md:hidden">
                      Spicy:
                    </p>
                    <div className="flex justify-center">
                      {item.isSpicy ? (
                        <span className="inline-flex items-center gap-1 text-red-600">
                          <Flame size={16} />
                          <span className="text-xs md:hidden">Yes</span>
                        </span>
                      ) : (
                        <span className="text-indigo-400 text-xs">No</span>
                      )}
                    </div>
                  </div>

                  {/* Prep Time */}
                  <div className="md:col-span-1">
                    <p className="text-sm font-medium text-indigo-600 md:hidden">
                      Time:
                    </p>
                    <p className="text-sm text-indigo-950">
                      {item.preparationTime}m
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="md:col-span-2 flex gap-2 justify-end">
                    <button
                      onClick={() => onEdit(item)}
                      className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      title="Edit item"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={() => {
                        if (
                          confirm(
                            `Are you sure you want to delete "${item.name}"?`,
                          )
                        ) {
                          onDelete(item);
                        }
                      }}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete item"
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

      {/* Add Button */}
      <div className="border-t border-indigo-200 pt-6">
        <button
          onClick={onAdd}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium transition-colors"
        >
          <Plus size={20} /> Add New Menu Item
        </button>
      </div>
    </div>
  );
};
