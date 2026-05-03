"use client";

import React, { useState } from "react";
import { MenuCategory, MenuItem } from "@/types";
import { Search, Plus } from "lucide-react";

interface CategorySidebarProps {
  categories: MenuCategory[];
  items: MenuItem[];
  selectedCategory: string | null;
  onCategorySelect: (categoryId: string | null) => void;
  onAddItem: (item: MenuItem) => void;
}

export const CategorySidebar: React.FC<CategorySidebarProps> = ({
  categories,
  items,
  selectedCategory,
  onCategorySelect,
  onAddItem,
}) => {
  const [searchTerm, setSearchTerm] = useState("");

  // Get special items (items that appear in SPECIALS section)
  const specialItems = items.filter((item) =>
    ["special", "popular", "bestseller"].includes(item.name.toLowerCase()),
  );

  return (
    <div className="flex-1 bg-white border-r border-indigo-200 flex flex-col h-full overflow-hidden">
      {/* Search Box */}
      <div className="p-2 border-b border-indigo-200">
        <div className="relative">
          <Search
            size={13}
            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-indigo-400"
          />
          <input
            type="text"
            placeholder="Search menu..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-2 py-1 border border-indigo-300 rounded-lg focus:outline-none focus:ring-2"
            style={
              { "--tw-ring-color": "var(--orange)" } as React.CSSProperties
            }
          />
        </div>
      </div>

      {/* Category Tabs */}
      <div className="px-4 py-3 border-b border-indigo-200 flex flex-wrap gap-2">
        <button
          onClick={() => onCategorySelect(null)}
          className={`px-3 py-1 rounded-full whitespace-nowrap font-medium transition-colors ${
            selectedCategory === null
              ? "text-white"
              : "bg-indigo-100 text-indigo-700 hover:bg-indigo-200"
          }`}
          style={
            selectedCategory === null
              ? { backgroundColor: "var(--orange)" }
              : {}
          }
        >
          All Items
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => onCategorySelect(cat.id)}
            className={`px-3 py-1 rounded-full whitespace-nowrap font-medium transition-colors ${
              selectedCategory === cat.id
                ? "text-white"
                : "bg-indigo-100 text-indigo-700 hover:bg-indigo-200"
            }`}
            style={
              selectedCategory === cat.id
                ? { backgroundColor: "var(--orange)" }
                : {}
            }
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Specials Section */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <h3 className="text-xs font-bold text-indigo-500 uppercase tracking-wide mb-4">
          Specials
        </h3>

        <div className="space-y-3">
          {specialItems.length > 0 ? (
            specialItems.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between p-3 border border-indigo-200 rounded-lg hover:bg-indigo-50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-indigo-950 text-sm">
                    {item.name}
                  </h4>
                  <p
                    className="font-bold text-sm mt-1"
                    style={{ color: "var(--orange)" }}
                  >
                    ₹{item.price}
                  </p>
                </div>
                <button
                  onClick={() => onAddItem(item)}
                  className="ml-2 p-1.5 hover:opacity-80 rounded-lg transition-colors flex-shrink-0"
                  style={{
                    backgroundColor: "var(--orange-light)",
                    color: "var(--orange)",
                  }}
                  title="Add to order"
                >
                  <Plus size={16} />
                </button>
              </div>
            ))
          ) : (
            <div className="text-center py-8">
              <p className="text-indigo-500 text-sm">
                No special items available
              </p>
            </div>
          )}
        </div>

        {/* All Items List (scrollable) */}
        {selectedCategory && (
          <div className="mt-6">
            <h3 className="text-xs font-bold text-indigo-500 uppercase tracking-wide mb-3">
              {categories.find((c) => c.id === selectedCategory)?.name ||
                "Items"}
            </h3>

            <div className="space-y-2">
              {items
                .filter((item) => item.categoryId === selectedCategory)
                .map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-2 border border-indigo-200 rounded hover:bg-indigo-50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-gray-900 text-xs truncate">
                        {item.name}
                      </h4>
                      <p
                        className="font-semibold text-xs"
                        style={{ color: "var(--orange)" }}
                      >
                        ₹{item.price}
                      </p>
                    </div>
                    <button
                      onClick={() => onAddItem(item)}
                      className="ml-1 p-1 hover:opacity-80 rounded transition-colors"
                      style={{
                        backgroundColor: "var(--orange-light)",
                        color: "var(--orange)",
                      }}
                      title="Add to order"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
