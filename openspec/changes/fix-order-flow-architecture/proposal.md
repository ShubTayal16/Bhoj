## Why

The current order flow has critical architectural issues preventing proper restaurant operations. Orders are only created when settling bills or sending KOTs (instead of on first item add), table status transitions are not tracked, and users encounter modals instead of clean full-screen navigation. This causes incomplete order tracking, loss of data, and poor UX. The fix establishes a proper order lifecycle with immediate persistence and table state management.

## What Changes

- **Order Creation Trigger**: Orders are now created in the database immediately when a user adds their first item or customer details (instead of waiting for KOT/settlement)
- **Table Status Management**: Tables transition from VACANT → OCCUPIED when order is created, and back to VACANT when order is cancelled or settled
- **Manage Orders Screen**: Replace modal-based table listing with a full-screen "Manage Orders" page (section-wise layout with table capacity, color-coded status, order total price displayed on card)
- **Order Totals Display**: Show total price amount of running order on table card in Manage Orders screen for quick visibility
- **Pending Payment Orders**: Users can save orders (without sending to kitchen) which marks table as VACANT; pending orders tracked separately with counter badge on table card; click counter to view/edit/pay pending orders
- **Order Cancellation Flow**: Users can cancel orders, which deletes them from database and removes from store; table reverts to VACANT
- **Store Architecture**: Restructure order store to handle multiple running orders per session and track pending payment orders per table
- **BREAKING**: Order store interface changes - items/customer details now nested under OrderDetails; activeTableId/currentOrderId relationship clarified; new pendingOrderIds tracking

## Capabilities

### New Capabilities

- `order-creation-on-demand`: Create order in database when user adds first item or customer details; sync orderId to store
- `table-occupancy-tracking`: Track and update table VACANT/OCCUPIED/RESERVED/NON_FUNCTIONAL states; mark occupied when order created, vacant when no active orders
- `order-cancellation`: Allow users to cancel draft/pending orders; delete from database and store; redirect to manage orders screen
- `manage-orders-screen`: Full-screen page (not modal) listing all restaurant tables section-wise with capacity, status badges, click-to-order; display running order total price; show counter badge for pending payment orders
- `pending-payment-orders`: Track saved/unsent orders per table separately; mark table as VACANT with counter badge; allow viewing, editing, and paying pending orders via modal/list selection
- `order-store-refactor`: Restructure Zustand store to handle multiple concurrent running orders with proper itemId tracking, order lifecycle, and pending order tracking per table

### Modified Capabilities

- `order-management`: Order creation now triggers on first item add (not on KOT/settle); introduce SAVED status for orders not sent to kitchen; auto-save integrates with order creation flow; pending payment order tracking
- `table-management`: Add occupancy state transitions in addition to CRUD operations; support multiple pending orders per table without affecting VACANT status

## Impact

**Affected Code**:

- `src/store/order.ts` - Complete restructure for multiple running orders and pending order tracking per table
- `src/store/table.ts` - Add occupancy tracking methods and pending order count tracking
- `src/app/orders/page.tsx` - Integration with new order creation flow and order total display
- `src/app/orders/manage/page.tsx` - Convert to full-screen page (not modal wrapper); add order totals and pending order counter badge
- `src/components/orders/TablesList.tsx` - Remove modal styling, adapt for full-screen, add total price display and counter badge UI
- `src/app/api/orders/route.ts` - Add on-demand creation endpoint, add pending orders retrieval
- `src/app/api/tables/route.ts` - Add status update methods, add pending order count tracking

**APIs**:

- POST `/api/orders` - Called on first item add (returns orderId)
- PATCH `/api/orders/{id}` - Called to update status (e.g., SAVED, CANCELLED, DELETED)
- GET `/api/orders?tableId={id}&status=SAVED` - Retrieve pending payment orders for a table
- PATCH `/api/tables/{id}` - Update table status (OCCUPIED/VACANT) and pending order count
- POST `/api/orders/{id}/pay` - Process payment for saved order

**Database**:

- Order.status needs SAVED status support (in addition to DRAFT, PENDING, CONFIRMED, COMPLETED, DELETED)
- Order.pendingPaymentPosition or similar field to track position in pending queue (optional)
- Table.pendingOrderCount denormalized field for quick display (or query-based)

**Breaking Changes**:

- Order store `addItem()` now creates order in database
- Order store structure changes (currentOrderId required for all operations)
- New pendingOrderIds tracking per table in store
