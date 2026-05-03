"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Trash2, ChefHat, Save } from "lucide-react";
import { useOrderStore } from "@/store/order"; // Phase 4: Import order store

export interface OrderSummaryItem {
  id: string;
  menuItemId: string;
  menuItemName: string;
  quantity: number;
  basePrice: number;
}

interface OrderSummaryProps {
  items: OrderSummaryItem[];
  onRemoveItem: (id: string) => void;
  onUpdateQuantity: (id: string, quantity: number) => void;
}

export const OrderSummary: React.FC<OrderSummaryProps> = ({
  items,
  onRemoveItem,
  onUpdateQuantity,
}) => {
  // Phase 4: Get auto-save status from store
  const activeTableId = useOrderStore((state) => state.activeTableId);
  const autoSaveInProgress = useOrderStore((state) => state.autoSaveInProgress);
  const persistedOrderIds = useOrderStore((state) => state.persistedOrderIds);

  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>("");
  const inputRef = useRef<HTMLInputElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const editingItemIdRef = useRef<string | null>(null);
  const editValueRef = useRef<string>("");

  // Update refs when state changes
  useEffect(() => {
    editingItemIdRef.current = editingItemId;
    editValueRef.current = editValue;
  }, [editingItemId, editValue]);

  const applyQuantityChange = useCallback(() => {
    if (editingItemIdRef.current && editValueRef.current) {
      const newQuantity = parseFloat(editValueRef.current);

      // Validate: must be positive number
      if (!isNaN(newQuantity) && newQuantity > 0) {
        onUpdateQuantity(editingItemIdRef.current, newQuantity);
      }
    }

    // Reset edit mode
    setEditingItemId(null);
    setEditValue("");

    // Clear timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, [onUpdateQuantity]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      applyQuantityChange();
    } else if (e.key === "Escape") {
      setEditingItemId(null);
      setEditValue("");
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;

    // Allow only numeric values with optional decimal point
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setEditValue(value);

      // Clear previous timeout and set new one
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        applyQuantityChange();
      }, 2000);
    }
  };

  const handleQuantityClick = (itemId: string, currentQuantity: number) => {
    setEditingItemId(itemId);
    setEditValue(currentQuantity.toString());
  };

  // Auto-apply after 2 seconds
  useEffect(() => {
    if (editingItemId && editValue) {
      timeoutRef.current = setTimeout(() => {
        applyQuantityChange();
      }, 2000);
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [editingItemId, editValue, applyQuantityChange]);

  // Focus input when entering edit mode
  useEffect(() => {
    if (editingItemId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingItemId]);
  return (
    <div className="flex-3 bg-indigo-50 border-l border-indigo-200 flex flex-col h-full">
      {/* Header - Phase 4: Add auto-save status */}
      <div className="p-4 bg-white border-b border-indigo-200">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-bold text-indigo-950">Current Order</h2>
          {/* Phase 4: Auto-save indicator */}
          {activeTableId && (
            <div className="flex items-center gap-2 text-xs">
              {autoSaveInProgress.get(activeTableId) ? (
                <div className="flex items-center gap-1 text-blue-600">
                  <Save size={14} className="animate-pulse" />
                  <span>Saving...</span>
                </div>
              ) : persistedOrderIds.has(activeTableId) ? (
                <div className="flex items-center gap-1 text-green-600">
                  <span>✓ {persistedOrderIds.get(activeTableId)}</span>
                </div>
              ) : null}
            </div>
          )}
        </div>
        <p className="text-sm text-indigo-600">
          {items.length} item{items.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Items List */}
      <div className="flex-1 overflow-y-auto">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-12">
            <div className="w-12 h-12 rounded-lg bg-indigo-200 flex items-center justify-center mb-3">
              <ChefHat size={30} className="text-indigo-600" />
            </div>
            <p className="text-indigo-600 font-medium">No items in order</p>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="bg-white p-3 rounded-lg border border-indigo-200 hover:shadow-sm transition-shadow"
              >
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-medium text-indigo-950 text-sm">
                    {item.menuItemName}
                  </h4>
                  <button
                    onClick={() => onRemoveItem(item.id)}
                    className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                    title="Remove item"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                {/* Quantity Selector */}
                <div className="flex items-center justify-between">
                  {editingItemId === item.id ? (
                    // Edit Mode - Text Input
                    <input
                      ref={inputRef}
                      type="text"
                      inputMode="decimal"
                      value={editValue}
                      onChange={handleInputChange}
                      onKeyDown={handleKeyDown}
                      onBlur={applyQuantityChange}
                      className="w-16 px-2 py-1 text-center font-semibold text-sm border-2 border-indigo-400 rounded focus:outline-none focus:border-indigo-600 bg-white text-indigo-950"
                      placeholder="0"
                    />
                  ) : (
                    // Display Mode - Clickable quantity
                    <div className="flex items-center gap-2 border border-indigo-100 rounded-sm">
                      <button
                        onClick={() =>
                          onUpdateQuantity(item.id, item.quantity - 1)
                        }
                        className="px-2 hover:bg-indigo-100 rounded text-sm font-medium"
                      >
                        −
                      </button>
                      <span
                        onClick={() =>
                          handleQuantityClick(item.id, item.quantity)
                        }
                        className="text-center font-semibold text-sm px-2 py-1 cursor-pointer hover:bg-indigo-100 rounded transition-colors min-w-[2rem]"
                        title="Click to edit quantity"
                      >
                        {item.quantity}
                      </span>
                      <button
                        onClick={() =>
                          onUpdateQuantity(item.id, item.quantity + 1)
                        }
                        className="px-2 hover:bg-indigo-100 rounded text-sm font-medium"
                      >
                        +
                      </button>
                    </div>
                  )}
                  <span className="text-xs text-indigo-600">
                    @₹{item.basePrice}
                  </span>
                  <div className="">
                    <p
                      className="font-semibold text-sm"
                      style={{ color: "var(--orange)" }}
                    >
                      ₹{(item.basePrice * item.quantity).toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
