## Context

Currently, orders are only persisted to the database when a cashier sends a KOT or settles the bill. This creates data loss risks if the app crashes mid-order, makes it impossible to track partial orders, and prevents proper table occupancy management. The order store exists but is incompletely structured with TODOs in critical methods like `addItem()`. TablesList is a modal component that should be a full-screen page for better UX.

The restaurant workflow is: Dashboard → Select Table (section-wise view) → Order Details (add items/customer details) → Send KOT/Settle Bill. Orders must be created at the earliest point (first item or customer details), not at the end.

## Goals / Non-Goals

**Goals:**

- Create orders in database immediately when user adds first item or customer details
- Track table state transitions (VACANT → OCCUPIED → VACANT) in sync with order lifecycle
- Provide full-screen "Manage Orders" page (not modal) with section-wise table listing
- Enable order cancellation with database cleanup and table reset
- Restructure order store to support multiple concurrent orders with clear activeTableId/currentOrderId mapping
- Maintain auto-save functionality integrated with on-demand order creation

**Non-Goals:**

- Real-time multi-user conflict resolution (first-come-first-served for table locks)
- Order modification after settlement (only before)
- Table reservation beyond DINE_IN orders (separate feature)
- Async order processing (orders sync immediately)

## Decisions

### 1. Order Creation Trigger

**Decision**: Create order in database on first `addItem()` or `setCustomerDetails()` call in order store.
**Rationale**: Earliest point of user intent. Prevents data loss and enables proper order tracking.
**How**:

- `addItem()` checks if `currentOrderId` exists
- If not, calls `POST /api/orders` with tableId, restaurantId, type (DINE_IN)
- Receives orderId in response, sets `currentOrderId`, continues with item addition
- Subsequent calls use existing orderId
  **Alternatives considered**:
- Create on table select: Too early, user may abandon without ordering
- Create on explicit "Start Order" button: Extra friction, bad UX
- Chosen: On first action (item/customer) best balances intent + persistence

### 2. Store Architecture for Multiple Orders

**Decision**: Maintain `runningOrders` Map<string, OrderDetails> keyed by orderId; activeTableId/currentOrderId track current session context.
**Rationale**: User can switch between tables, store must support multiple concurrent drafts.
**How**:

- `activeTableId`: Currently selected table in UI
- `currentOrderId`: Order being edited (may differ from `activeTableId` if editing different table)
- `persistedOrderIds`: Map<tableId, orderId> for quick lookup
- All mutations use `currentOrderId` to access correct OrderDetails
  **Alternatives considered**:
- Single order: Can't support multi-table workflow
- keyed by tableId: Can't handle reopened orders
- Chosen: orderId primary key allows reopening/resuming orders

### 3. Table Status Management

**Decision**: Update table status in database via `PATCH /api/tables/{id}` when order is created/cancelled.
**Rationale**: Single source of truth; UI can rely on cached status until sync.
**How**:

- Order created → `updateTableStatus(tableId, OCCUPIED)`
- Order cancelled → `updateTableStatus(tableId, VACANT)`
- Order settled/completed → `updateTableStatus(tableId, VACANT)`
  **Alternatives considered**:
- Store table status in order store: Sync issues with multiple sessions
- Automatic via order webhook: Adds complexity
- Chosen: Explicit API calls keep it simple and debuggable

### 4. Manage Orders Screen - Full Page vs Modal

**Decision**: Convert to full-screen page at `/orders/manage`, not modal overlay.
**Rationale**: User mental model: "I'm in Orders Management mode", not "overlay on dashboard".
**How**:

- TablesList becomes `ManageOrdersScreen` component (reuse table list logic)
- Remove modal styling (position, backdrop)
- Show section tabs/groups, tables in grid
- Click table → navigate to `/orders?tableId={tableId}`
- Add back button to return to dashboard
  **Alternatives considered**:
- Keep modal: Feels like a dialog, not primary workflow
- Drawer: Still overlay-ish
- Chosen: Full page aligns with app architecture (separate routes)

### 5. Order Cancellation Flow

**Decision**: Mark order as DELETED in database; remove from store; redirect to manage orders.
**Rationale**: Audit trail (don't hard-delete), clean up store, return to table selection.
**How**:

- `DELETE /api/orders/{orderId}` marks order as status=DELETED
- `clearOrder()` removes from `runningOrders` Map
- `updateTableStatus(tableId, VACANT)`
- Navigate to `/orders/manage`
  **Alternatives considered**:
- Hard delete: Lose audit trail
- Keep in store: Confuses UI
- Chosen: Soft delete + store cleanup + redirect

### 6. Order Store - Item Management with OrderDetails

**Decision**: Move items/customerDetails/tax/serviceCharge inside `OrderDetails` object; `addItem()` operates on correct OrderDetails by currentOrderId.
**Rationale**: Support multiple concurrent orders; avoid state collision.
**How**:

- Store structure: `runningOrders: Map<string, OrderDetails>`
- `OrderDetails`: { tableId, orderId, items[], customerDetails, tax, serviceCharge, discountAmount }
- `addItem()`: Get current OrderDetails by `currentOrderId`, modify items array, persist back
- `getOrderDetails()`: Returns `runningOrders.get(currentOrderId)`
  **Alternatives considered**:
- Keep flat store: Single order only, can't multi-table
- Chosen: Nested structure enables concurrent order management

### 7. Auto-save Integration

**Decision**: Reuse existing auto-save infrastructure; trigger after order creation and any item change.
**Rationale**: Backend already has `/api/orders/auto-save` endpoint with debouncing.
**How**:

- After `POST /api/orders` (order created), don't re-trigger immediately (already persisted)
- After `addItem()`, `updateItem()`, etc., call `triggerAutoSave(currentOrderId)`
- Auto-save debouncer (10s) batches changes
- No need for new UI elements; automatic
  **Alternatives considered**:
- Skip auto-save for initial order: Loses items added before user notices order ID
- Chosen: Auto-save ensures items don't get dropped if app crashes

### 8. Pending Payment Orders - Save Without Send

**Decision**: Introduce SAVED status for orders that are saved but not sent to kitchen; these become pending payment orders tracked separately per table.
**Rationale**: Users need to save an order without committing it to kitchen (to free up the table for new orders); pending orders stay editable and can be paid later.
**How**:

- When user clicks "Save Order" (not "Send KOT"), order status = SAVED (instead of CONFIRMED)
- Table marked VACANT immediately (allows new orders to be placed)
- Order added to `pendingOrderIds[tableId]` array in store
- Order remains editable; can add/remove items before payment
- Separate API: `GET /api/orders?tableId={id}&status=SAVED` retrieves all pending payment orders
  **Alternatives considered**:
- Hard-delete saved orders: Lose track of amounts owed
- Keep table OCCUPIED: Blocks new orders on same table
- Chosen: SAVED status + VACANT table + pending tracking allows flexibility

### 9. Display Order Totals on Table Cards

**Decision**: Show running order total price on Manage Orders table card; show pending orders via counter badge.
**Rationale**: Managers need quick visibility of order amounts and pending payment status.
**How**:

- Running order (if any): Display total price in card (e.g., "$450")
- No running order but pending orders: Display total of oldest pending order + counter badge (e.g., "$300 | 2")
- Counter badge shows count of pending payment orders in top-right corner
- Click counter to open modal/list of pending orders
  **Alternatives considered**:
- Show both running + pending totals: Too cluttered
- Only show running: Lose visibility of pending amounts
- Chosen: Prioritize running; fallback to pending; use counter for quick access

### 10. Pending Orders Modal / Selection

**Decision**: When user clicks counter badge with multiple pending orders, show modal/list; if only 1 pending, open it directly.
**Rationale**: Quick access for single pending order; selection UI for multiple.
**How**:

- If 1 pending order: Click counter → opens order details for that order
- If 2+ pending orders: Click counter → modal shows list (orderNumber, total, items count, timestamp)
- User selects pending order → navigates to order details for viewing/editing/payment
- Modal includes "New Order" button to bypass pending orders and place new order
  **Alternatives considered**:
- Always show list: Extra clicks for single order case
- Always open last added: User may not find older pending orders
- Chosen: Smart default + explicit list for multiple

## Risks / Trade-offs

**Risk**: Multiple users selecting same table simultaneously

- **Mitigation**: First user to create order locks table. Second user sees OCCUPIED in dashboard, refresh prevents race condition. (Future: implement optimistic locking.)

**Risk**: Order created but customer cancels before leaving table

- **Mitigation**: User must explicitly cancel order in UI; no auto-timeout. Store keeps draft until settled or deleted.

**Risk**: Network failure between item add and order creation API call

- **Mitigation**: Retry logic in addItem() catch block; show error toast. User can retry or cancel.

**Risk**: Pending orders accumulate and clutter history

- **Mitigation**: Soft-delete old pending orders (> 7 days) via cleanup job; users notified if order archived.

**Risk**: User clicks counter badge expecting to see running order, sees pending instead

- **Mitigation**: UI shows clear distinction: running order in main area, counter badge explicitly labeled "Pending Orders".

**Trade-off**: Store in memory vs database

- **Decision**: Store items in memory (runningOrders Map); database is source of truth for persistence. UI sync issue if multiple tabs open → user sees stale data. Acceptable for single-cashier-per-browser use case.

**Trade-off**: Immediate order creation vs deferred

- **Decision**: Immediate (on first item). Means phantom orders if user changes mind, but easier to debug and track. Cost: Soft-delete orders in cleanup job.

**Trade-off**: Pending orders per table - one or many?

- **Decision**: Many (array of SAVED orders). Allows flexibility but adds complexity. Alternative: only 1 pending per table (simpler but limits workflow).
- **Chosen**: Many, with modal selection UI for clarity.

## Migration Plan

1. **Database**: Add SAVED status to Order model enum (no schema migration needed if using enum)
2. **Store Refactor**: Deploy new store structure with backward-compatible reads (old items prop still works via getter); add pendingOrderIds tracking
3. **API**: Ensure `POST /api/orders` idempotent for tableId (don't create duplicate orders if called twice); add SAVED status handling to PATCH /api/orders/{id}
4. **Pending Orders API**: Add `GET /api/orders?tableId={id}&status=SAVED` endpoint for retrieving pending payment orders
5. **Components**: Update pages to use new manage orders flow; add table card totals and counter badges
6. **UI**: Add pending orders modal component for multi-select
7. **Testing**: Manual test full workflow on staging (running order + pending orders flow)
8. **Rollback**: Revert API responses to not expect orderId immediately; remove SAVED status; remove pending orders UI

## Open Questions

1. Should we implement a soft-delete cleanup job for abandoned DELETED orders and old SAVED orders (e.g., > 7 days)?
2. Do we need optimistic updates (show order as created before API response) or is the brief delay acceptable?
3. Should cancelled orders show in a history, or be immediately invisible?
4. How should we handle order reopening (user wants to edit settled order)? Out of scope for now?
5. Should pending orders be categorized by age/amount for better sorting in the selection modal?
6. What's the retention policy for SAVED orders? Should old unsettled orders auto-archive or archive manually?
