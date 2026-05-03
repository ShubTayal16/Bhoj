"use client";

import React from "react";
import { OrderItemDetail } from "@/types";
import { Clock } from "lucide-react";

interface KOTTemplateProps {
  restaurantName: string;
  tableNumber?: string;
  orderNumber: string;
  customerName?: string;
  items: OrderItemDetail[];
  specialInstructions?: string;
  printDate?: Date;
  isPrintMode?: boolean;
}

export const KOTTemplate: React.FC<KOTTemplateProps> = ({
  restaurantName,
  tableNumber,
  orderNumber,
  customerName,
  items,
  specialInstructions,
  printDate = new Date(),
  isPrintMode = false,
}) => {
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const formatDateTime = (date: Date) => {
    return date.toLocaleString("en-IN", {
      year: "2-digit",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div
      className={`${
        isPrintMode
          ? "w-full"
          : "bg-white rounded-lg border-2 border-amber-400 max-w-sm"
      } p-4 font-mono`}
      style={{ fontSize: isPrintMode ? "12pt" : "12px" }}
    >
      {/* Header */}
      <div className="text-center mb-3 border-b-2 border-amber-400 pb-2">
        <h1 className="text-lg font-bold text-amber-900">{restaurantName}</h1>
        <p className="text-xs font-bold text-amber-800">KITCHEN ORDER TICKET</p>
        <p className="text-xs text-amber-700">{formatDateTime(printDate)}</p>
      </div>

      {/* Order Header */}
      <div className="space-y-1 mb-3 pb-3 border-b-2 border-amber-400 text-xs text-amber-900">
        <div className="flex justify-between font-bold">
          <span>ORD: {orderNumber}</span>
          <span className="flex items-center gap-1">
            <Clock size={12} />
            {formatTime(printDate)}
          </span>
        </div>
        {tableNumber && (
          <div className="font-bold">
            TABLE: <span className="text-lg">{tableNumber}</span>
          </div>
        )}
        {customerName && (
          <div>
            NAME: <span className="font-bold">{customerName}</span>
          </div>
        )}
      </div>

      {/* Items */}
      <div className="mb-4 space-y-2">
        {items.map((item, index) => (
          <div
            key={`${item.menuItemId}-${index}`}
            className="border-b border-amber-200 pb-2 text-xs"
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <span className="font-bold text-amber-900">
                  {item.quantity}x
                </span>
                <span className="ml-2 font-bold text-amber-900">
                  {item.menuItemName}
                </span>
              </div>
            </div>
            {item.variations && item.variations.length > 0 && (
              <div className="text-amber-700 text-xs ml-4 mt-1">
                {item.variations.map((v, idx) => (
                  <div key={idx}>- {typeof v === "string" ? v : v.name}</div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Special Instructions */}
      {specialInstructions && (
        <div className="bg-yellow-50 border border-yellow-300 rounded p-2 mb-4 text-xs">
          <p className="font-bold text-yellow-900 mb-1">SPECIAL NOTES:</p>
          <p className="text-yellow-800">{specialInstructions}</p>
        </div>
      )}

      {/* Footer */}
      <div className="border-t-2 border-amber-400 pt-3 text-center">
        <p className="text-xs font-bold text-amber-900 mb-2">
          ITEMS: {items.reduce((sum, item) => sum + item.quantity, 0)}
        </p>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="text-2xl">👨‍🍳</div>
          <div className="text-2xl">⏱️</div>
          <div className="text-2xl">✓</div>
        </div>
        <p className="text-xs text-amber-700 mt-2">Please prepare items</p>
      </div>
    </div>
  );
};
