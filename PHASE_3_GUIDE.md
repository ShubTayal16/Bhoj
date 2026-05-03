/\*\*

- Phase 3 Implementation Guide: Order Store Auto-save & WebSocket Integration
-
- WHAT'S NEW:
- ✅ 10-second debounced auto-save (batches changes, skips if no pending changes)
- ✅ Pending changes tracking per table
- ✅ WebSocket event listeners for real-time synchronization
- ✅ Silent operation (no UI indicators despite real-time updates)
- ✅ Persisted order ID tracking (links local state to database)
-
- HOW THE AUTO-SAVE WORKS:
-
- 1.  Add Item → triggerAutoSave() → 10s debounce starts
- 2.  Remove Item → triggerAutoSave() → resets 10s timer
- 3.  Update Item → triggerAutoSave() → resets 10s timer
- 4.  Change Discount → triggerAutoSave() → resets 10s timer
- 5.  Change Service Charge → triggerAutoSave() → resets 10s timer
- 6.  10s passes without changes → POST /api/orders/auto-save
- 7.  Broadcast emitted to all staff in restaurant (< 100ms)
- 8.  Remote clients receive update via WebSocket event
-
- KEY FEATURES:
- ✨ Batched saves: Multiple changes within 10s = single API call
- ✨ Smart skipping: Unchanged orders don't trigger saves
- ✨ Per-table tracking: Each table has independent debounce timer
- ✨ Silent sync: WebSocket updates don't show spinners/indicators
- ✨ Multi-staff support: Resume existing DRAFT orders when reopening tables
-
- USAGE IN COMPONENTS:
  \*/

// Example 1: Menu Grid - Add items to order
import { useOrderStore } from "@/store/order";

export function MenuGrid() {
const { addItem, activeTableId } = useOrderStore();

const handleAddItem = (menuItem) => {
// ✅ Auto-save triggered automatically!
addItem({
menuItemId: menuItem.id,
quantity: 1,
basePrice: menuItem.price,
totalPrice: menuItem.price,
});

    // Behind the scenes:
    // 1. Item added to state
    // 2. triggerAutoSave(tableId) called
    // 3. 10s debounce timer starts
    // 4. If no changes for 10s → POST to /api/orders/auto-save
    // 5. All staff see update < 100ms via WebSocket
    // ← No UI loading spinner!

};

return <div>{/_ Your menu UI _/}</div>;
}

// Example 2: Table Selection - Initialize Socket listeners
import { useEffect } from "react";
import { useOrderStore } from "@/store/order";
import { useSocket } from "@/components/layout/SocketProvider";

export function TablesList({ restaurantId }) {
const {
setActiveTable,
initializeWebSocketListeners,
cleanupWebSocketListeners,
} = useOrderStore();
const socket = useSocket();

useEffect(() => {
// Initialize WebSocket listeners once on mount
initializeWebSocketListeners(restaurantId);

    return () => {
      // Cleanup on unmount
      cleanupWebSocketListeners();
    };

}, [restaurantId, initializeWebSocketListeners, cleanupWebSocketListeners]);

const handleTableClick = (tableId) => {
setActiveTable(tableId);
// ✅ If table has existing DRAFT order, it resumes!
};

return <div>{/_ Your tables UI _/}</div>;
}

// Example 3: Order Summary - Display auto-save status
import { useOrderStore } from "@/store/order";

export function OrderSummary() {
const {
activeTableId,
items,
taxBreakdown,
autoSaveInProgress,
persistedOrderIds,
} = useOrderStore();

// Get auto-save status for current table
const saveInProgress = activeTableId
? autoSaveInProgress.get(activeTableId)
: false;
const orderId = activeTableId
? persistedOrderIds.get(activeTableId)
: null;

return (
<div className="order-summary">
<div className="items-list">
{items.map((item) => (
<div key={item.menuItemId}>
{item.quantity}x {item.name} - ₹{item.totalPrice}
</div>
))}
</div>

      <div className="totals">
        <div>Subtotal: ₹{taxBreakdown.subtotal}</div>
        <div>CGST (2.5%): ₹{taxBreakdown.cgst}</div>
        <div>SGST (2.5%): ₹{taxBreakdown.sgst}</div>
        <div className="font-bold">Total: ₹{taxBreakdown.finalAmount}</div>
      </div>

      {/* Optional: Show subtle save status */}
      {saveInProgress && (
        <div className="text-xs text-gray-500">💾 Saving...</div>
      )}
      {orderId && <div className="text-xs text-green-600">✓ {orderId}</div>}
    </div>

);
}

// Example 4: Discount Input - Change discount (also triggers auto-save)
import { useOrderStore } from "@/store/order";

export function DiscountInput() {
const { setDiscount, discountAmount } = useOrderStore();

return (
<input
type="number"
value={discountAmount}
onChange={(e) => setDiscount(Number(e.target.value))}
placeholder="Discount amount"
// ✅ Auto-save triggered on input change!
// ✅ 10s debounce handles rapid changes
/>
);
}

// Example 5: ROOT LAYOUT - Wrap with SocketProvider
"use client";

import { SocketProvider } from "@/components/layout/SocketProvider";
import { useAuthStore } from "@/store/auth"; // or get from session

export default function RootLayout({ children }) {
const { restaurantId } = useAuthStore(); // Get logged-in user's restaurant

return (
<html>
<body>
<SocketProvider restaurantId={restaurantId}>
{children}
</SocketProvider>
</body>
</html>
);
}

/\*\*

- CRITICAL: Restaurant ID Handling
-
- The auto-save API needs restaurantId, but the store doesn't have it directly.
- You have two options:
-
- Option A: Use auth context to get restaurantId in store
- → Modify triggerAutoSave() to read from auth store
-
- Option B: Pass restaurantId to store on mount
- → useOrderStore.setState({ restaurantId: ... })
-
- RECOMMENDATION: Option A is cleaner. Update the store like:
-
- triggerAutoSave: (tableId: string) => {
- const state = get();
- const { restaurantId } = useAuthStore.getState(); // Add this line
-
- // Then use restaurantId in the fetch call
- const response = await fetch("/api/orders/auto-save", {
-     method: "POST",
-     body: JSON.stringify({
-       restaurantId, // ← Now it has the restaurant!
-       tableId,
-       ...
-     })
- });
- }
  \*/

/\*\*

- AUTO-SAVE FLOW DIAGRAM:
-
- Staff adds item to Table 1
-          ↓
- addItem() → state updated
-          ↓
- triggerAutoSave("table:1") called
-          ↓
- pendingChanges["table:1"] = true
-          ↓
- Clear old 10s timer if exists
-          ↓
- Start new 10s timer
-          ↓
- [10 SECONDS PASS WITHOUT CHANGES]
-          ↓
- POST /api/orders/auto-save
- {
-     restaurantId: "...",
-     tableId: "table:1",
-     items: [...],
-     customerDetails: {...},
-     serviceCharge: 0,
-     discountAmount: 0
- }
-          ↓
- API stores to database + broadcasts
-          ↓
- broadcastOrderUpdated() emits to restaurant room
-          ↓
- All connected clients receive "order:updated" event
-          ↓
- syncRemoteOrderUpdate() updates local state
-          ↓
- UI re-renders with same values (invisible to user)
-
- [MULTIPLE CHANGES SCENARIO]
- Add item → timer starts (10s)
- Add item → timer reset (10s)
- Add item → timer reset (10s)
- Remove item → timer reset (10s)
- [WAIT 10s]
- ← Still ONE API call! Not four!
  \*/

/\*\*

- WebSocket Events Received:
-
- "order:updated" → {
- orderId: "ORD-20260414-001",
- tableId: "table:5",
- items: [...],
- totalAmount: 850,
- status: "DRAFT",
- timestamp: "2026-04-14T10:30:45.123Z"
- }
-
- The store automatically:
- 1.  Finds which local table has this orderId
- 2.  If it's the active table → updates current order state
- 3.  If it's not active → updates running orders map
- 4.  Skips sync if auto-save in progress (avoids conflicts)
      \*/
