## ADDED Requirements

### Requirement: Save order without sending to kitchen

The system SHALL allow users to save an order with status SAVED without sending it to the kitchen, marking the table as VACANT immediately.

#### Scenario: User clicks Save Order on draft

- **WHEN** user clicks "Save Order" button on Order Details screen with a DRAFT order
- **THEN** system calls `PATCH /api/orders/{orderId}` with status=SAVED, marks table as VACANT, adds order to pending payment orders, and returns to Manage Orders screen

#### Scenario: SAVED order remains editable

- **WHEN** user views a SAVED order from pending orders list
- **THEN** user can add/remove items, change customer details, update service charge/discount just like a DRAFT order

### Requirement: Pending payment orders tracked per table

The system SHALL maintain a list of SAVED orders (pending payment) for each table separately from running orders.

#### Scenario: SAVED orders retrieved by table

- **WHEN** cashier clicks counter badge on table card
- **THEN** system calls `GET /api/orders?tableId={tableId}&status=SAVED` to retrieve all pending payment orders for that table

#### Scenario: Pending orders stored in order store

- **WHEN** order status changes to SAVED
- **THEN** order is added to `pendingOrderIds[tableId]` array in store for tracking

### Requirement: Table shows total of running order

The system SHALL display the total price amount of the running order on the table card in Manage Orders screen.

#### Scenario: Running order total displayed

- **WHEN** table has an active DRAFT/PENDING order
- **THEN** table card displays order total (e.g., "₹450") in readable format

#### Scenario: Running order takes priority in display

- **WHEN** table has both running and pending orders
- **THEN** only running order total is shown on card; pending orders accessed via counter badge

### Requirement: No running order - show pending total

The system SHALL display the total of oldest/first pending payment order when no running order exists.

#### Scenario: Pending order total shown when no running order

- **WHEN** table has VACANT status but has pending payment orders
- **THEN** table card displays oldest pending order total (e.g., "₹300 | ⏳1" or "₹300 | 1")

#### Scenario: Multiple pending orders fallback

- **WHEN** multiple pending orders exist and no running order
- **THEN** display oldest pending order total + counter badge with remaining count

### Requirement: Counter badge on table card

The system SHALL display a counter badge on table cards showing number of pending payment orders.

#### Scenario: Counter badge visible for pending orders

- **WHEN** table has pending payment orders (status=SAVED)
- **THEN** top-right corner of table card shows badge with count (e.g., "2" or "⏳ 2")

#### Scenario: Counter badge hidden when no pending

- **WHEN** table has no pending payment orders
- **THEN** counter badge is not displayed

#### Scenario: Counter badge positioned for visibility

- **WHEN** displaying table card
- **THEN** counter badge is positioned in top-right corner, clearly visible, distinct from table status color

### Requirement: Click counter to view pending orders

The system SHALL allow clicking counter badge to access pending payment orders selection.

#### Scenario: Click counter with single pending order

- **WHEN** counter badge shows "1" and user clicks it
- **THEN** system directly navigates to that pending order details screen (no selection modal needed)

#### Scenario: Click counter with multiple pending orders

- **WHEN** counter badge shows "2" or more and user clicks it
- **THEN** system opens modal/list showing all pending orders with orderNumber, total, item count, creation timestamp

#### Scenario: Select pending order from modal

- **WHEN** user clicks a pending order in the modal list
- **THEN** system navigates to order details for that order, allowing view/edit/pay

#### Scenario: New order button in pending modal

- **WHEN** pending orders modal is open
- **THEN** modal includes "New Order" or "Place New Order" button to bypass pending and start fresh on same table

### Requirement: Pending orders show full details for editing

The system SHALL allow full editing capabilities on pending payment orders (add/remove items, change customer details, etc.).

#### Scenario: Edit items in pending order

- **WHEN** user views a pending payment order
- **THEN** user can add new items, remove existing items, and modify quantities like a draft order

#### Scenario: Update customer details in pending order

- **WHEN** user views pending order details
- **THEN** user can edit customer name, mobile, address, and other customer details

#### Scenario: Change pricing on pending order

- **WHEN** user on pending order screen
- **THEN** user can update service charge and discount like a running order

### Requirement: Pay or save further changes to pending order

The system SHALL require explicit action to pay or update a pending order.

#### Scenario: Save changes to pending order

- **WHEN** user modifies items/details on pending order and clicks Save
- **THEN** system calls auto-save or explicit save, persisting changes without changing status (remains SAVED)

#### Scenario: Settle/pay pending order

- **WHEN** user on pending order screen clicks "Settle Bill"
- **THEN** system processes payment, marks order as COMPLETED, table remains VACANT, order removed from pending list

#### Scenario: Cancel pending order

- **WHEN** user clicks "Cancel Order" on pending order details
- **THEN** system deletes order (soft-delete with status=DELETED), removes from pending list, shows success message
