## 1. Order Store Refactoring

- [ ] 1.1 Update order store interface: change root-level items/customerDetails to OrderDetails structure
- [ ] 1.2 Create OrderDetails type with tableId, orderId, items[], customerDetails, tax, serviceCharge, discountAmount
- [ ] 1.3 Refactor runningOrders to Map<string, OrderDetails> and implement getters for backward compatibility
- [ ] 1.4 Update setActiveTable() to track which table is being viewed
- [ ] 1.5 Implement setCurrentOrderId() to track which order is being edited
- [ ] 1.6 Refactor addItem() to check currentOrderId, create order if needed, add to correct OrderDetails
- [ ] 1.7 Refactor removeItem() to operate on current order's items array
- [ ] 1.8 Refactor updateItem() to operate on current order's items and recalculate tax for that order only
- [ ] 1.9 Refactor setCustomerDetails() to update current order's customerDetails
- [ ] 1.10 Refactor setServiceCharge() and setDiscount() to update current order's tax, not global
- [ ] 1.11 Implement persistedOrderIds Map<tableId, orderId> tracking
- [ ] 1.12 Refactor clearOrder() to remove from runningOrders Map and clear currentOrderId

## 2. API Endpoints for Order Creation and Management

- [ ] 2.1 Update POST /api/orders to support on-demand creation (accept minimal data: tableId, restaurantId)
- [ ] 2.2 Ensure POST /api/orders returns orderId in response for store sync
- [ ] 2.3 Ensure POST /api/orders is idempotent for same tableId (don't create duplicates)
- [ ] 2.4 Update PATCH /api/orders/{id} to support status updates (DRAFT → PENDING → CONFIRMED → COMPLETED)
- [ ] 2.5 Add DELETE /api/orders/{orderId} endpoint to soft-delete (mark status as DELETED, don't hard-delete)
- [ ] 2.6 Update GET /api/orders queries to filter out DELETED orders
- [ ] 2.7 Add PATCH /api/tables/{tableId} endpoint to update table status (VACANT/OCCUPIED/RESERVED/NON_FUNCTIONAL)
- [ ] 2.8 Ensure table status changes are transactional with order operations

## 3. Table Status Management

- [ ] 3.1 Update useTableStore to add updateTableStatus() method
- [ ] 3.2 Add database/API calls when order is created to mark table as OCCUPIED
- [ ] 3.3 Add database/API calls when order is cancelled to mark table as VACANT
- [ ] 3.4 Add database/API calls when order is settled/completed to mark table as VACANT
- [ ] 3.5 Add status checking in addItem() - if table is occupied and order exists, load that order
- [ ] 3.6 Ensure table status persists across page refreshes and sessions

## 4. Order Creation on First Action

- [ ] 4.1 Implement order creation call in addItem() when currentOrderId is null
- [ ] 4.2 Implement order creation call in setCustomerDetails() when currentOrderId is null
- [ ] 4.3 Add error handling and retry logic for order creation API failures
- [ ] 4.4 After successful order creation, set currentOrderId and persistedOrderIds[tableId]
- [ ] 4.5 Trigger auto-save after order creation to persist initial items
- [ ] 4.6 Show loading indicator during order creation to prevent duplicate clicks

## 5. Manage Orders Screen - Convert from Modal to Full Page

- [ ] 5.1 Update /orders/manage/page.tsx to be a full-screen page (not modal wrapper)
- [ ] 5.2 Remove modal styling (backdrop, position fixed, max-width constraints) from TablesList component
- [ ] 5.3 Add header with back button to Dashboard and restaurant name
- [ ] 5.4 Implement section-wise table grouping (render tables grouped by section)
- [ ] 5.5 Add table capacity display on each table card (e.g., "Capacity: 4")
- [ ] 5.6 Implement color-coded status badges: GREEN (VACANT), AMBER (OCCUPIED), RED (RESERVED), GREY (NON_FUNCTIONAL)
- [ ] 5.7 Disable/grey out RESERVED and NON_FUNCTIONAL tables for click interaction
- [ ] 5.8 Update onClick handler to navigate to /orders?tableId={tableId}
- [ ] 5.9 Add real-time status refresh (fetch latest table list periodically or via WebSocket)

## 6. Order Cancellation Flow

- [ ] 6.1 Add "Cancel Order" button to Order Details screen (visible only for DRAFT/PENDING orders)
- [ ] 6.2 Show confirmation dialog when cancel clicked: "Cancel this order? This cannot be undone."
- [ ] 6.3 On confirmation, call DELETE /api/orders/{orderId} to mark as DELETED
- [ ] 6.4 Call tableStore.updateTableStatus(tableId, VACANT) after successful deletion
- [ ] 6.5 Remove order from runningOrders store via clearOrder()
- [ ] 6.6 Redirect to /orders/manage after cancellation
- [ ] 6.7 Disable cancel button for COMPLETED/PAID orders and show message "Order already settled"

## 7. Auto-save Integration with Order Creation

- [ ] 7.1 Ensure triggerAutoSave() is called after successful order creation (after POST returns orderId)
- [ ] 7.2 Ensure auto-save includes first items added to the new order
- [ ] 7.3 Update auto-save endpoint (/api/orders/auto-save) to accept newly created orderId
- [ ] 7.4 Test auto-save debouncing works correctly with multiple rapid item additions
- [ ] 7.5 Verify no data loss if app crashes between item add and auto-save

## 8. Orders Page Integration

- [ ] 8.1 Update /orders page to call store.setCurrentOrderId() and store.setActiveTable() on load
- [ ] 8.2 Refactor OrderSummary component to read from store.getOrderDetails().items instead of store.items
- [ ] 8.3 Update OrderSummaryActions to use new store structure (fetch tax/totals from OrderDetails)
- [ ] 8.4 Remove modal-based table selection from orders page
- [ ] 8.5 Update handleSendKOT to mark order status as CONFIRMED, not just create
- [ ] 8.6 Update handleSettleBill to mark order status as COMPLETED, verify table marked VACANT
- [ ] 8.7 Ensure error handling shows user-friendly messages for order operations

## 9. Dashboard Navigation Updates

- [ ] 9.1 Update "Select Table & Take Orders" button to route to /orders/manage (not /tables)
- [ ] 9.2 Update "Manage Orders" button to route to /orders/manage
- [ ] 9.3 Verify dashboard still shows all setup status (sections, tables, menu)

## 10. Pending Payment Orders Management

- [ ] 10.1 Add SAVED status to Order model enum (in Prisma schema if using enum)
- [ ] 10.2 Create pendingOrderIds tracking in order store: Map<tableId, orderId[]>
- [ ] 10.3 Add "Save Order" button to Order Details screen (alongside "Send KOT" and "Settle Bill")
- [ ] 10.4 Implement handleSaveOrder() to call PATCH /api/orders/{id} with status=SAVED
- [ ] 10.5 After saving order, mark table as VACANT via updateTableStatus(tableId, VACANT)
- [ ] 10.6 Add order to pendingOrderIds[tableId] array in store
- [ ] 10.7 Clear current order state and redirect to /orders/manage after save
- [ ] 10.8 Create GET /api/orders?tableId={id}&status=SAVED endpoint to retrieve pending payment orders
- [ ] 10.9 Ensure pending orders query includes orderNumber, total, items count, createdAt for modal display
- [ ] 10.10 Create PendingOrdersModal component to display list of pending orders for table selection
- [ ] 10.11 Add logic: if 1 pending order and user clicks counter, open directly; if 2+, show modal
- [ ] 10.12 In pending modal, add "New Order" button to start fresh order on same table
- [ ] 10.13 Ensure users can edit pending orders (add/remove items, change customer details)
- [ ] 10.14 Ensure users can settle/pay pending orders (status=COMPLETED, remove from pending list)
- [ ] 10.15 Ensure users can cancel pending orders (status=DELETED, remove from pending list)

## 11. Order Total Display and Counter Badge

- [ ] 11.1 Add orderTotal field to table card component
- [ ] 11.2 Display order total for running orders: show total price (e.g., "₹450") on table card below table number
- [ ] 11.3 For VACANT tables with no running order, display oldest pending order total (e.g., "₹300")
- [ ] 11.4 Create counter badge component for top-right corner of table card
- [ ] 11.5 Show counter badge only when pending payment orders exist (e.g., "1", "2", "⏳ 3")
- [ ] 11.6 Style counter badge distinctly from status color (e.g., circle with number, positioned top-right)
- [ ] 11.7 Make counter badge clickable to open pending orders modal/selection
- [ ] 11.8 Implement direct navigation if counter shows 1 (open that pending order directly)
- [ ] 11.9 Update order total in real-time as items are added/removed in running order
- [ ] 11.10 Update counter badge and total when orders transition to SAVED status
- [ ] 11.11 Decrement counter badge and update display when pending orders are settled/deleted
- [ ] 11.12 Fetch and display pending order count on page load for all tables
- [ ] 11.13 Add refresh logic to update order totals and pending counts every 30 seconds or via WebSocket

## 12. Testing and Validation

- [ ] 12.1 Manual test: Add item → order created in database → can see orderId
- [ ] 12.2 Manual test: Enter customer details without items → order created → can add items
- [ ] 12.3 Manual test: Add items → table marked OCCUPIED in DB → navigate away and return, see OCCUPIED
- [ ] 12.4 Manual test: Save order (not KOT) → order status=SAVED → table marked VACANT → counter shows 1
- [ ] 12.5 Manual test: Click counter badge with 1 pending → opens that pending order directly
- [ ] 12.6 Manual test: Save multiple orders on same table → counter shows 2+ → click opens modal with list
- [ ] 12.7 Manual test: Select pending order from modal → navigate to order details → can view/edit
- [ ] 12.8 Manual test: Edit pending order (add items) → save → total updates → badge decrements on settle
- [ ] 12.9 Manual test: Click "New Order" in pending modal → clear pending list display → start fresh order
- [ ] 12.10 Manual test: Cancel order → order marked DELETED → table marked VACANT → can take new order
- [ ] 12.11 Manual test: Send KOT → order status changes to CONFIRMED
- [ ] 12.12 Manual test: Settle bill → order marked COMPLETED → table marked VACANT
- [ ] 12.13 Manual test: Rapid table switching → verify each order state independent
- [ ] 12.14 Manual test: App crash simulation → refresh → order persists with items
- [ ] 12.15 Manual test: Multiple users on different tables → both see correct status and pending counts
- [ ] 12.16 Manage Orders screen: Verify section grouping, color codes, capacities display correctly
- [ ] 12.17 Manage Orders screen: Verify order totals display for each table
- [ ] 12.18 Manage Orders screen: Verify counter badges show correct pending counts
- [ ] 12.19 Manage Orders screen: Click table with running order → navigates to that order details
- [ ] 12.20 Manage Orders screen: Click counter badge → pending orders modal/direct open works
- [ ] 12.21 Manage Orders screen: Back button returns to dashboard
