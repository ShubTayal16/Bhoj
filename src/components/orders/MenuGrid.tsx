"use client";

import React from "react";
import { MenuItem } from "@/types";
import { Plus, Leaf, Flame } from "lucide-react";

interface MenuGridProps {
  items: MenuItem[];
  onAddItem: (item: MenuItem) => void;
  loading?: boolean;
}

export const MenuGrid: React.FC<MenuGridProps> = ({
  items,
  onAddItem,
  loading,
}) => {
  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-indigo-500">Loading menu items...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <p className="text-indigo-500 text-lg">No items available</p>
          <p className="text-indigo-400 text-sm mt-1">
            Select a category to view items
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {/* List View */}
      <div className="space-y-0 divide-y">
        {items.map((item) => (
          <div
            key={item.id}
            className="p-4 hover:bg-indigo-50 transition-colors flex items-start justify-between"
          >
            {/* Item Info */}
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-indigo-950">{item.name}</h3>
                <div className="flex gap-1">
                  {item.isVegetarian && (
                    <span className="inline-flex items-center text-green-600">
                      <Leaf size={16} />
                    </span>
                  )}
                  {item.isSpicy && (
                    <span className="inline-flex items-center text-red-600">
                      <Flame size={16} />
                    </span>
                  )}
                </div>
              </div>
              {item.description && (
                <p className="text-sm text-indigo-600 mt-1">
                  {item.description}
                </p>
              )}
              <p
                className="font-bold text-lg mt-2"
                style={{ color: "var(--orange)" }}
              >
                ₹{item.price}
              </p>
            </div>

            {/* Add Button */}
            <button
              onClick={() => onAddItem(item)}
              className="ml-4 p-2 hover:opacity-80 rounded-lg transition-colors flex-shrink-0"
              style={{
                backgroundColor: "var(--orange-light)",
                color: "var(--orange)",
              }}
              title="Add to order"
            >
              <Plus size={20} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
