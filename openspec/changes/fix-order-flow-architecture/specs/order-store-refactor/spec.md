## ADDED Requirements

### Requirement: Store handles multiple concurrent running orders

The system's order store SHALL maintain multiple orders in a Map keyed by orderId, enabling multi-table workflows within a single session.

#### Scenario: Store structure supports multiple orders

- **WHEN** user works with multiple tables (switches between T-1 order and T-5 order)
- **THEN** store maintains `runningOrders: Map<string, OrderDetails>` where each orderId maps to its complete order state

#### Scenario: activeTableId tracks current UI context

- **WHEN** user selects a table in Manage Orders screen
- **THEN** store sets `activeTableId = "table_123"` to track which table is being viewed (independent of editing)

#### Scenario: currentOrderId tracks editing context

- **WHEN** user is adding items to an order
- **THEN** store sets `currentOrderId = "ord_456"` to track which specific order is being edited

### Requirement: OrderDetails structure contains all order state

The system SHALL organize order data in OrderDetails objects with clear ownership of items, customer details, and totals.

#### Scenario: OrderDetails has complete order data

- **WHEN** retrieving an order via `getOrderDetails()`
- **THEN** system returns: { tableId, orderId, items[], customerDetails, serviceCharge, discountAmount, tax: TaxBreakdown }

#### Scenario: Items array belongs to OrderDetails

- **WHEN** adding item via `addItem()`
- **THEN** item is added to `runningOrders[currentOrderId].items` (not root store.items)

### Requirement: setCurrentOrderId establishes editing context

The system SHALL use setCurrentOrderId() to switch which order the user is editing, enabling seamless table switching.

#### Scenario: Switch between orders

- **WHEN** user clicks on a different table's order
- **THEN** system calls `setCurrentOrderId("ord_789")`, subsequent `addItem()` calls modify that order

#### Scenario: getOrderDetails uses current context

- **WHEN** user calls `getOrderDetails()` after setting `currentOrderId`
- **THEN** system returns the correct OrderDetails for that orderId

### Requirement: persistedOrderIds tracks tableId to orderId mapping

The system SHALL maintain a Map of tableId → orderId for quick lookup and state persistence.

#### Scenario: Table maps to its order

- **WHEN** order is created for table "T-5"
- **THEN** store sets `persistedOrderIds["T-5"] = "ord_456"` to enable fast lookups

#### Scenario: Reopen order for table

- **WHEN** user selects a table that already has an order
- **THEN** system looks up orderId via `persistedOrderIds[tableId]`, loads that order for editing

### Requirement: Item operations modify correct OrderDetails

The system SHALL ensure all item mutations (add, remove, update) operate on the order specified by currentOrderId.

#### Scenario: addItem adds to current order only

- **WHEN** `addItem(item)` called with `currentOrderId = "ord_456"`
- **THEN** item added to `runningOrders["ord_456"].items`, not to other orders

#### Scenario: removeItem updates quantities correctly

- **WHEN** `removeItem(itemId)` called
- **THEN** system finds item in `runningOrders[currentOrderId].items`, removes it, recalculates totals

#### Scenario: updateItem modifies quantity for correct order

- **WHEN** `updateItem(itemId, quantity)` called with `currentOrderId = "ord_456"`
- **THEN** system updates quantity in that order's items, recalculates tax/totals for that order only

### Requirement: Customer details scoped to current order

The system SHALL store customer details (name, mobile, address) within OrderDetails, not at root level.

#### Scenario: setCustomerDetails updates current order

- **WHEN** `setCustomerDetails(name, mobile)` called with `currentOrderId` set
- **THEN** system updates `runningOrders[currentOrderId].customerDetails`

#### Scenario: Each order has independent customer details

- **WHEN** user switches tables and sets different customer details
- **THEN** first order retains its details, new order has new details (no cross-contamination)

### Requirement: Tax calculations scoped to current order

The system SHALL calculate tax/service charge/discount per order, not globally.

#### Scenario: Service charge per order

- **WHEN** `setServiceCharge(amount)` called for `currentOrderId = "ord_123"`
- **THEN** tax recalculated and stored in `runningOrders["ord_123"].tax`

#### Scenario: Discount per order

- **WHEN** `setDiscount(amount)` called
- **THEN** system updates `runningOrders[currentOrderId].discountAmount` and recalculates that order's tax

### Requirement: clearOrder removes order from store

The system SHALL remove an order from runningOrders Map when order is cancelled or settled.

#### Scenario: clearOrder on cancellation

- **WHEN** user cancels order `currentOrderId = "ord_456"`
- **THEN** system removes `runningOrders["ord_456"]`, clears `currentOrderId`, clears `persistedOrderIds[tableId]`

#### Scenario: New order after clearing

- **WHEN** user selects same table after cancellation
- **THEN** system creates new order (old one gone from store)
