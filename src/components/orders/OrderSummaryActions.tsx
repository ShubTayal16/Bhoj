"use client";

import React, { useState } from "react";
import { Send, Save, Printer, CreditCard, X } from "lucide-react";
import { TaxBreakdown } from "@/store/order";
import { OrderItemDetail } from "@/types";

interface OrderSummaryActionsProps {
  items: OrderItemDetail[];
  taxBreakdown: TaxBreakdown;
  onSendKOT: () => void;
  onSaveOrder: () => void;
  onCancelOrder: () => Promise<void>;
  onPrintBill: () => void;
  onSettleBill: () => void;
  onServiceChargeChange: (amount: number) => void;
  onDiscountChange: (amount: number) => void;
}

export const OrderSummaryActions: React.FC<OrderSummaryActionsProps> = ({
  items,
  taxBreakdown,
  onSendKOT,
  onSaveOrder,
  onCancelOrder,
  onPrintBill,
  onSettleBill,
  onServiceChargeChange,
  onDiscountChange,
}) => {
  const [sendingKOT, setSendingKOT] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [showServiceCharge, setShowServiceCharge] = useState(false);
  const [localServiceCharge, setLocalServiceCharge] = useState(0);
  const [localDiscount, setLocalDiscount] = useState(0);

  const handleSendKOT = async () => {
    if (items.length === 0) {
      alert("Cart is empty");
      return;
    }
    setSendingKOT(true);
    try {
      await onSendKOT();
    } finally {
      setSendingKOT(false);
    }
  };

  const handleSaveOrder = async () => {
    if (items.length === 0) {
      alert("Cart is empty");
      return;
    }
    setSavingOrder(true);
    try {
      await onSaveOrder();
    } finally {
      setSavingOrder(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!window.confirm("Are you sure you want to cancel this order?")) {
      return;
    }
    setCancelling(true);
    try {
      await onCancelOrder();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Failed to cancel order");
    } finally {
      setCancelling(false);
    }
  };

  const handleServiceChargeSubmit = () => {
    onServiceChargeChange(localServiceCharge);
    setShowServiceCharge(false);
  };

  return (
    <div className="w-80 bg-indigo-50 border-l border-indigo-200 flex flex-col flex-1 h-full">
      {/* Header */}
      <div className="p-4 bg-white border-b border-indigo-200">
        <h2 className="text-lg font-bold text-indigo-950">Order Summary</h2>
        <p className="text-sm text-indigo-600">Charges & Payment</p>
      </div>

      {/* Service Charge Toggle */}
      <div className="bg-white border-t border-indigo-200 px-4 py-3 flex items-center justify-between">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={showServiceCharge}
            onChange={(e) => setShowServiceCharge(e.target.checked)}
            className="w-4 h-4 text-indigo-600 rounded"
          />
          <span className="text-sm font-medium text-indigo-950">
            Add Service Charge
          </span>
        </label>
      </div>

      {/* Service Charge Input */}
      {showServiceCharge && (
        <div className="bg-white border-t border-indigo-200 px-4 py-3 space-y-2">
          <input
            type="number"
            placeholder="Service charge amount"
            value={localServiceCharge}
            onChange={(e) =>
              setLocalServiceCharge(parseFloat(e.target.value) || 0)
            }
            className="w-full px-3 py-2 border border-indigo-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            onClick={handleServiceChargeSubmit}
            className="w-full px-3 py-1 bg-indigo-600 text-white text-sm rounded hover:bg-indigo-700 transition-colors"
          >
            Apply
          </button>
        </div>
      )}

      {/* Discount Input */}
      <div className="bg-white border-t border-indigo-200 px-4 py-3 space-y-2">
        <label className="text-xs font-medium text-indigo-950">
          Additional Discount
        </label>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder="Discount amount"
            value={localDiscount}
            onChange={(e) => {
              const val = parseFloat(e.target.value) || 0;
              setLocalDiscount(val);
              onDiscountChange(val);
            }}
            className="flex-1 px-3 py-2 border border-indigo-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <span className="text-xs text-indigo-600">₹</span>
        </div>
      </div>

      {/* Summary Section */}
      <div className="flex-1 overflow-y-auto bg-white border-t border-indigo-200 p-4 space-y-2 text-sm">
        {/* Subtotal */}
        <div className="flex justify-between">
          <span className="text-indigo-700">Subtotal</span>
          <span className="font-semibold text-indigo-950">
            ₹{taxBreakdown.subtotal.toFixed(2)}
          </span>
        </div>

        {/* CGST */}
        <div className="flex justify-between">
          <span className="text-indigo-700">CGST (2.5%)</span>
          <span className="font-semibold text-indigo-950">
            ₹{taxBreakdown.cgst.toFixed(2)}
          </span>
        </div>

        {/* SGST */}
        <div className="flex justify-between">
          <span className="text-indigo-700">SGST (2.5%)</span>
          <span className="font-semibold text-indigo-950">
            ₹{taxBreakdown.sgst.toFixed(2)}
          </span>
        </div>

        {/* Service Charge */}
        {taxBreakdown.serviceCharge > 0 && (
          <div className="flex justify-between">
            <span className="text-indigo-700">Service Charge</span>
            <span className="font-semibold text-indigo-950">
              ₹{taxBreakdown.serviceCharge.toFixed(2)}
            </span>
          </div>
        )}

        {/* Discount */}
        {taxBreakdown.discount > 0 && (
          <div className="flex justify-between text-red-600">
            <span>Discount</span>
            <span className="font-semibold">
              -₹{taxBreakdown.discount.toFixed(2)}
            </span>
          </div>
        )}

        {/* Divider */}
        <div className="border-t border-indigo-200 pt-2" />

        {/* Final Amount */}
        <div className="flex justify-between">
          <span className="font-bold text-indigo-950">Final Amount</span>
          <span
            className="font-bold text-lg"
            style={{ color: "var(--orange)" }}
          >
            ₹{taxBreakdown.finalAmount.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="bg-white border-t border-indigo-200 p-4 space-y-2">
        <button
          onClick={handleSendKOT}
          disabled={
            sendingKOT || savingOrder || cancelling || items.length === 0
          }
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-indigo-400 font-medium transition-colors text-sm"
        >
          <Send size={16} />
          {sendingKOT ? "Sending..." : "Send KOT"}
        </button>

        <button
          onClick={handleSaveOrder}
          disabled={
            savingOrder || sendingKOT || cancelling || items.length === 0
          }
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-indigo-200 text-indigo-900 rounded-lg hover:bg-indigo-300 disabled:bg-indigo-100 font-medium transition-colors text-sm"
        >
          <Save size={16} />
          {savingOrder ? "Saving..." : "Save Order"}
        </button>

        <button
          onClick={onPrintBill}
          disabled={items.length === 0}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-indigo-400 font-medium transition-colors text-sm"
        >
          <Printer size={16} />
          Print Bill
        </button>

        <button
          onClick={onSettleBill}
          disabled={items.length === 0}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-green-400 font-medium transition-colors text-sm"
        >
          <CreditCard size={16} />
          Settle Bill
        </button>

        <button
          onClick={handleCancelOrder}
          disabled={cancelling || sendingKOT || savingOrder}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-red-400 font-medium transition-colors text-sm"
        >
          <X size={16} />
          {cancelling ? "Cancelling..." : "Cancel Order"}
        </button>
      </div>
    </div>
  );
};
