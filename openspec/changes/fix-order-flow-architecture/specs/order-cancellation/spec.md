## ADDED Requirements

### Requirement: User can cancel order before settlement

The system SHALL allow users to cancel a draft or pending order and remove it completely.

#### Scenario: User clicks cancel on pending order

- **WHEN** user clicks "Cancel Order" button on Order Details screen with a PENDING order
- **THEN** system shows confirmation dialog asking "Cancel this order? This cannot be undone."

#### Scenario: User confirms cancellation

- **WHEN** user confirms the cancellation dialog
- **THEN** system calls `DELETE /api/orders/{orderId}` to mark order as DELETED in database, removes order from `runningOrders` store, calls `tableStore.updateTableStatus(tableId, VACANT)`, and redirects user to Manage Orders screen

#### Scenario: User aborts cancellation

- **WHEN** user dismisses the cancellation confirmation dialog
- **THEN** system returns to Order Details screen without making any changes

### Requirement: Cancelled orders marked as DELETED in database

The system SHALL soft-delete cancelled orders by marking their status as DELETED rather than hard-deleting.

#### Scenario: Order status marked DELETED

- **WHEN** order cancellation is confirmed
- **THEN** `DELETE /api/orders/{orderId}` updates order status to DELETED (not removed from database), maintaining audit trail

#### Scenario: DELETED orders excluded from queries

- **WHEN** fetching orders for a restaurant or table
- **THEN** system filters out orders with status=DELETED from API responses

### Requirement: Cancelled order removed from store

The system SHALL remove a cancelled order from the in-memory store immediately.

#### Scenario: Order removed from runningOrders map

- **WHEN** user confirms order cancellation
- **THEN** system deletes order from `runningOrders` Map and clears `currentOrderId` if it was the active order

#### Scenario: Next order selection after cancel

- **WHEN** user is redirected to Manage Orders after cancel
- **THEN** `currentOrderId` is cleared, `activeTableId` is null, next table selection starts fresh

### Requirement: Table reverted to VACANT after order cancellation

The system SHALL revert table status to VACANT immediately after order cancellation.

#### Scenario: Occupied table reverts to vacant

- **WHEN** user cancels an order for an OCCUPIED table
- **THEN** table status is updated to VACANT via `tableStore.updateTableStatus(tableId, VACANT)` and reflected in UI

### Requirement: Cannot cancel settled order

The system SHALL prevent cancellation of orders with COMPLETED or PAID status.

#### Scenario: Cancel button disabled for settled order

- **WHEN** viewing an order with status=COMPLETED or PAID
- **THEN** Cancel Order button is disabled/hidden, show message "Order already settled"

#### Scenario: User attempts cancel on paid order

- **WHEN** user navigates to an old settled order and tries to cancel (via URL/back navigation)
- **THEN** system shows error "Cannot cancel settled orders" and prevents deletion
