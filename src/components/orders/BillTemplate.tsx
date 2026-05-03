"use client";

import React from "react";
import { TaxBreakdown } from "@/store/order";
import { OrderItemDetail } from "@/types";

interface BillTemplateProps {
  restaurantName: string;
  tableNumber?: string;
  orderNumber: string;
  customerName?: string;
  customerMobile?: string;
  items: OrderItemDetail[];
  taxBreakdown: TaxBreakdown;
  paymentMode?: string;
  transactionRef?: string;
  printDate?: Date;
  isPrintMode?: boolean;
}

export const BillTemplate: React.FC<BillTemplateProps> = ({
  restaurantName,
  tableNumber,
  orderNumber,
  customerName,
  customerMobile,
  items,
  taxBreakdown,
  paymentMode,
  transactionRef,
  printDate = new Date(),
  isPrintMode = false,
}) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    })
      .format(amount)
      .replace("₹", "₹ ");
  };

  const formatTime = (date: Date) => {
    return date.toLocaleString("en-IN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  return (
    <div
      className={`${
        isPrintMode
          ? "w-full"
          : "bg-white rounded-lg border border-indigo-200 max-w-md"
      } p-6`}
    >
      {/* Header */}
      <div className="text-center mb-6 border-b-2 border-indigo-200 pb-4">
        <h1 className="text-2xl font-bold text-indigo-950">{restaurantName}</h1>
        <p className="text-sm text-indigo-600">BILL INVOICE</p>
        <p className="text-xs text-indigo-500 mt-1">{formatTime(printDate)}</p>
      </div>

      {/* Order Info */}
      <div className="space-y-2 mb-6 text-sm border-b border-indigo-100 pb-4">
        <div className="flex justify-between">
          <span className="font-medium text-indigo-950">Order #:</span>
          <span className="text-indigo-900 font-semibold">{orderNumber}</span>
        </div>
        {tableNumber && (
          <div className="flex justify-between">
            <span className="font-medium text-indigo-950">Table:</span>
            <span className="text-indigo-900">{tableNumber}</span>
          </div>
        )}
        {customerName && (
          <div className="flex justify-between">
            <span className="font-medium text-indigo-950">Customer:</span>
            <span className="text-indigo-900">{customerName}</span>
          </div>
        )}
        {customerMobile && (
          <div className="flex justify-between">
            <span className="font-medium text-indigo-950">Mobile:</span>
            <span className="text-indigo-900">{customerMobile}</span>
          </div>
        )}
      </div>

      {/* Items */}
      <div className="mb-6">
        <div className="flex justify-between text-xs font-semibold text-indigo-950 mb-3 pb-2 border-b border-indigo-100">
          <span className="flex-1">Item</span>
          <span className="w-12 text-right">Qty</span>
          <span className="w-16 text-right">Rate</span>
          <span className="w-16 text-right">Amount</span>
        </div>

        <div className="space-y-2">
          {items.map((item) => (
            <div key={item.menuItemId} className="flex text-xs text-indigo-900">
              <span className="flex-1 break-words">{item.menuItemName}</span>
              <span className="w-12 text-right">{item.quantity}</span>
              <span className="w-16 text-right">
                {formatCurrency(item.basePrice)}
              </span>
              <span className="w-16 text-right font-medium">
                {formatCurrency(item.totalPrice)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Totals Section */}
      <div className="space-y-2 border-t-2 border-b border-indigo-200 py-3 mb-4">
        <div className="flex justify-between text-sm text-indigo-900">
          <span>Subtotal:</span>
          <span className="font-medium">
            {formatCurrency(taxBreakdown.subtotal)}
          </span>
        </div>

        <div className="flex justify-between text-sm text-indigo-900">
          <span>CGST (2.5%):</span>
          <span className="font-medium">
            {formatCurrency(taxBreakdown.cgst)}
          </span>
        </div>

        <div className="flex justify-between text-sm text-indigo-900">
          <span>SGST (2.5%):</span>
          <span className="font-medium">
            {formatCurrency(taxBreakdown.sgst)}
          </span>
        </div>

        {taxBreakdown.serviceCharge > 0 && (
          <div className="flex justify-between text-sm text-indigo-900">
            <span>Service Charge:</span>
            <span className="font-medium">
              {formatCurrency(taxBreakdown.serviceCharge)}
            </span>
          </div>
        )}

        {taxBreakdown.discount > 0 && (
          <div className="flex justify-between text-sm text-green-700">
            <span>Discount:</span>
            <span className="font-medium">
              -{formatCurrency(taxBreakdown.discount)}
            </span>
          </div>
        )}
      </div>

      {/* Final Total */}
      <div className="bg-indigo-50 rounded-lg p-3 mb-6 border border-indigo-200">
        <div className="flex justify-between items-center">
          <span className="font-bold text-indigo-950">Total Amount:</span>
          <span className="text-2xl font-bold text-indigo-600">
            {formatCurrency(taxBreakdown.finalAmount)}
          </span>
        </div>
      </div>

      {/* Payment Info */}
      {paymentMode && (
        <div className="bg-green-50 rounded-lg p-3 mb-6 border border-green-200 text-sm">
          <div className="flex justify-between mb-1">
            <span className="font-medium text-green-950">Payment Mode:</span>
            <span className="text-green-900 font-semibold">{paymentMode}</span>
          </div>
          {transactionRef && (
            <div className="flex justify-between">
              <span className="font-medium text-green-950">Ref:</span>
              <span className="text-green-900 text-xs">{transactionRef}</span>
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="text-center border-t border-indigo-100 pt-4 text-xs text-indigo-600">
        <p className="mb-2">Thank you for your order!</p>
        <p className="text-indigo-500">Please visit again</p>
      </div>
    </div>
  );
};
