"use client";

import React from "react";
import { LayoutList, Package } from "lucide-react";

interface MenuSidebarProps {
  activeView: "categories" | "items";
  onViewChange: (view: "categories" | "items") => void;
}

export const MenuSidebar: React.FC<MenuSidebarProps> = ({
  activeView,
  onViewChange,
}) => {
  return (
    <div className="w-48 bg-indigo-950 text-white h-full fixed left-0 top-0 pt-20 shadow-lg">
      {/* Menu Options */}
      <nav className="space-y-2 px-4">
        {/* Categories Option */}
        <button
          onClick={() => onViewChange("categories")}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
            activeView === "categories"
              ? "bg-indigo-600 text-white"
              : "text-indigo-300 hover:bg-indigo-900"
          }`}
        >
          <LayoutList size={20} />
          <span className="font-medium">Categories</span>
        </button>

        {/* Menu Items Option */}
        <button
          onClick={() => onViewChange("items")}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
            activeView === "items"
              ? "bg-indigo-600 text-white"
              : "text-indigo-300 hover:bg-indigo-900"
          }`}
        >
          <Package size={20} />
          <span className="font-medium">Menu Setup</span>
        </button>
      </nav>
    </div>
  );
};
