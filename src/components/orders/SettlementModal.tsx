"use client";

import React, { useState } from "react";
import { X } from "lucide-react";

interface SettlementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: SettlementData) => Promise<void>;
  finalAmount: number;
}

export interface SettlementData {
  paymentMode: "CASH" | "CARD" | "UPI" | "CREDIT";
  amount: number;
  transactionRef?: string;
  customerName?: string;
  customerMobile?: string;
  customerDetails?: {
    name?: string;
    mobile?: string;
  };
  notes?: string;
}

export const SettlementModal: React.FC<SettlementModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  finalAmount,
}) => {
  const [paymentMode, setPaymentMode] = useState<
    "CASH" | "CARD" | "UPI" | "CREDIT"
  >("CASH");
  const [amount, setAmount] = useState(finalAmount);
  const [transactionRef, setTransactionRef] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerMobile, setCustomerMobile] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    try {
      setError("");
      setLoading(true);

      // Validate CREDIT order requirements
      if (paymentMode === "CREDIT") {
        if (!customerName || !customerMobile) {
          setError("Customer details are mandatory for CREDIT orders");
          return;
        }
      }

      // Validate amount
      if (amount <= 0) {
        setError("Amount must be greater than 0");
        return;
      }

      await onSubmit({
        paymentMode,
        amount,
        transactionRef: transactionRef || undefined,
        customerName: customerName || undefined,
        customerMobile: customerMobile || undefined,
        notes: notes || undefined,
      });

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to settle order");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-md max-h-96 overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-indigo-200">
          <h2 className="text-xl font-bold text-indigo-950">Settle Bill</h2>
          <button
            onClick={onClose}
            className="text-indigo-600 hover:text-indigo-950"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Amount Display */}
          <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
            <p className="text-sm text-indigo-600 mb-1">Total Amount</p>
            <p className="text-3xl font-bold text-indigo-950">
              ₹{finalAmount.toFixed(2)}
            </p>
          </div>

          {/* Payment Mode */}
          <div>
            <label className="block text-sm font-medium text-indigo-950 mb-2">
              Payment Mode
            </label>
            <select
              value={paymentMode}
              onChange={(e) =>
                setPaymentMode(
                  e.target.value as "CASH" | "CARD" | "UPI" | "CREDIT",
                )
              }
              className="w-full px-4 py-2 border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="CASH">Cash</option>
              <option value="CARD">Card</option>
              <option value="UPI">UPI</option>
              <option value="CREDIT">Credit</option>
            </select>
          </div>

          {/* Amount Input */}
          <div>
            <label className="block text-sm font-medium text-indigo-950 mb-2">
              Settlement Amount (₹)
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
              className="w-full px-4 py-2 border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              min="0"
              step="0.01"
            />
            {amount < finalAmount && (
              <p className="text-xs text-red-600 mt-1">
                Amount is less than final amount
              </p>
            )}
          </div>

          {/* Transaction Reference (for CARD/UPI) */}
          {(paymentMode === "CARD" || paymentMode === "UPI") && (
            <div>
              <label className="block text-sm font-medium text-indigo-950 mb-2">
                Transaction Reference
              </label>
              <input
                type="text"
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                placeholder="Transaction ID or reference"
                className="w-full px-4 py-2 border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          {/* Customer Details (for CREDIT) */}
          {paymentMode === "CREDIT" && (
            <>
              <div>
                <label className="block text-sm font-medium text-indigo-950 mb-2">
                  Customer Name *
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Customer name (required for credit)"
                  className="w-full px-4 py-2 border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-indigo-950 mb-2">
                  Customer Mobile *
                </label>
                <input
                  type="tel"
                  value={customerMobile}
                  onChange={(e) => setCustomerMobile(e.target.value)}
                  placeholder="Customer mobile (required for credit)"
                  className="w-full px-4 py-2 border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </>
          )}

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-indigo-950 mb-2">
              Notes (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any additional notes..."
              className="w-full px-4 py-2 border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              rows={2}
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-6 border-t border-indigo-200 bg-indigo-50">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-indigo-100 text-indigo-900 rounded-lg hover:bg-indigo-200 font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-green-400 font-medium transition-colors"
          >
            {loading ? "Settling..." : "Settle Bill"}
          </button>
        </div>
      </div>
    </div>
  );
};
