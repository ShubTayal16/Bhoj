"use client";

import { useState } from "react";
import { ChevronDown, Edit2, Trash2, Plus } from "lucide-react";
import { MenuCategory, MenuItem } from "@/types";

interface CategoryAccordionProps {
  category: MenuCategory;
  items: MenuItem[];
  level: number;
  onEdit: (category: MenuCategory) => void;
  onDelete: (category: MenuCategory) => void;
  onAddSubCategory: (parentId: string) => void;
  onAddItem: (categoryId: string) => void;
  onEditItem: (item: MenuItem) => void;
  onDeleteItem: (item: MenuItem) => void;
}

export function CategoryAccordion({
  category,
  items,
  level,
  onEdit,
  onDelete,
  onAddSubCategory,
  onAddItem,
  onEditItem,
  onDeleteItem,
}: CategoryAccordionProps) {
  const [isExpanded, setIsExpanded] = useState(level === 0); // Primary categories expanded by default
  const categoryItems = items.filter((item) => item.categoryId === category.id);
  const subCategories = category.children || [];

  const hasChildren = subCategories.length > 0 || categoryItems.length > 0;

  return (
    <div className="border border-indigo-200 rounded-lg overflow-hidden mb-3">
      {/* Category Header */}
      <div
        className={`flex items-center gap-2 p-4 cursor-pointer transition-colors ${
          level === 0
            ? "bg-indigo-50 hover:bg-indigo-100"
            : "bg-white hover:bg-indigo-50"
        } ${!hasChildren ? "opacity-75" : ""}`}
      >
        {/* Expand Button */}
        {hasChildren && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 hover:bg-white rounded transition-colors"
          >
            <ChevronDown
              size={18}
              className={`transition-transform ${isExpanded ? "rotate-0" : "-rotate-90"}`}
            />
          </button>
        )}
        {!hasChildren && <div className="w-7" />}

        {/* Category Icon */}
        <span className="text-lg">{level === 0 ? "📂" : "📁"}</span>

        {/* Category Info */}
        <div className="flex-1 min-w-0">
          <h3
            className={`font-semibold text-indigo-950 ${level > 0 ? "text-sm" : ""}`}
          >
            {category.name}
          </h3>
          <p className={`text-indigo-600 ${level > 0 ? "text-xs" : "text-sm"}`}>
            {categoryItems.length} item{categoryItems.length !== 1 ? "s" : ""} •{" "}
            {subCategories.length} sub-categor
            {subCategories.length !== 1 ? "ies" : "y"}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {level === 0 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onAddSubCategory(category.id);
              }}
              className="p-2 hover:bg-white rounded transition-colors text-indigo-600 hover:text-indigo-800"
              title="Add sub-category"
            >
              <Plus size={16} />
            </button>
          )}

          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(category);
            }}
            className="p-2 hover:bg-white rounded transition-colors text-indigo-600 hover:text-indigo-800"
            title="Edit category"
          >
            <Edit2 size={16} />
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(category);
            }}
            className="p-2 hover:bg-white rounded transition-colors text-gray-600 hover:text-red-600"
            title="Delete category"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && hasChildren && (
        <div className="bg-white border-t border-gray-200">
          {/* Items at this level */}
          {categoryItems.length > 0 && (
            <div className={`${level > 0 ? "pl-8" : "pl-12"} pr-4 py-2`}>
              <h4 className="text-xs font-semibold text-gray-600 mb-2 uppercase">
                Items
              </h4>
              {categoryItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-2 mb-1 bg-gray-50 rounded hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="text-lg">🍽️</span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-gray-600">₹{item.price}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 ml-2">
                    <button
                      onClick={() => onEditItem(item)}
                      className="p-1 hover:bg-white rounded text-gray-600 hover:text-blue-600 transition-colors"
                      title="Edit item"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => onDeleteItem(item)}
                      className="p-1 hover:bg-white rounded text-gray-600 hover:text-red-600 transition-colors"
                      title="Delete item"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add Item Button */}
          <button
            onClick={() => onAddItem(category.id)}
            className={`flex items-center gap-2 p-2 m-2 text-sm font-medium text-blue-600 hover:bg-blue-50 rounded transition-colors border border-blue-200`}
          >
            <Plus size={16} /> Add Item to {category.name}
          </button>

          {/* Sub-categories */}
          {subCategories.length > 0 && (
            <div className={level === 0 ? "pl-8" : "pl-12"}>
              {subCategories.map((subCategory) => (
                <CategoryAccordion
                  key={subCategory.id}
                  category={subCategory}
                  items={items}
                  level={level + 1}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onAddSubCategory={onAddSubCategory}
                  onAddItem={onAddItem}
                  onEditItem={onEditItem}
                  onDeleteItem={onDeleteItem}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
