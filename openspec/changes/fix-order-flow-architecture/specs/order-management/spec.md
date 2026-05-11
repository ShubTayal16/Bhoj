## ADDED Requirements

### Requirement: Order created on first item or customer details entry

The system SHALL create and persist orders to the database immediately when a user adds their first item or enters customer details, not waiting for KOT/settlement.

#### Scenario: Order persists before KOT is sent

- **WHEN** user adds items to an order and the app crashes before sending KOT
- **THEN** the order is already in the database and not lost; user can resume

#### Scenario: Order ID available for all subsequent operations

- **WHEN** order is created, an orderId is received
- **THEN** this orderId is used for all subsequent operations (auto-save, updates, etc.)

### Requirement: Auto-save integrates with on-demand order creation

The system SHALL automatically save order changes every 10 seconds after order is created, batching updates.

#### Scenario: Auto-save triggers after item addition

- **WHEN** user adds item to an order
- **THEN** auto-save is triggered (after 10-second debounce) to persist changes to database

#### Scenario: Auto-save batches multiple changes

- **WHEN** user adds 3 items rapidly within 5 seconds
- **THEN** all 3 items are saved in a single auto-save call at the 10-second mark, not 3 separate calls

#### Scenario: Auto-save respects pending state

- **WHEN** auto-save is in progress
- **THEN** subsequent changes queue for next save (no concurrent auto-save calls)

### Requirement: Order status flow supports creation → pending → confirmed → completed

The system SHALL track order status through its lifecycle from DRAFT to COMPLETED.

#### Scenario: Order created with DRAFT status

- **WHEN** order is first created via `POST /api/orders`
- **THEN** order status is set to DRAFT (editable, items can be added/removed)

#### Scenario: Order transitioned to PENDING after first changes

- **WHEN** user adds items to a DRAFT order
- **THEN** auto-save updates status to PENDING (items committed but not yet sent to kitchen)

#### Scenario: Order sent to kitchen as CONFIRMED

- **WHEN** user clicks "Send KOT" (send to kitchen)
- **THEN** order status updates to CONFIRMED (items sent to kitchen, may not be editable)

#### Scenario: Order completed on settlement

- **WHEN** user completes payment/settlement
- **THEN** order status updates to COMPLETED (final, archived)

### Requirement: Order data accessible after creation

The system SHALL make newly created order accessible for read/update operations via the orderId.

#### Scenario: Order retrieved by ID

- **WHEN** system has created orderId "ord_123"
- **THEN** `GET /api/orders/ord_123` returns the complete order with all items, customer details, totals

#### Scenario: Order updated with new items

- **WHEN** auto-save calls `PATCH /api/orders/ord_123` with new items
- **THEN** order items are persisted and retrievable

### Requirement: Save order without sending to kitchen

The system SHALL support saving orders with status SAVED, allowing users to pause orders before sending to kitchen.

#### Scenario: Order status changes to SAVED

- **WHEN** user clicks "Save Order" button (instead of "Send KOT")
- **THEN** system calls `PATCH /api/orders/{orderId}` with status=SAVED and persists order

#### Scenario: SAVED orders are pending payment

- **WHEN** order status is SAVED
- **THEN** order is considered "pending payment", table marked VACANT, order tracked separately

#### Scenario: SAVED orders remain editable

- **WHEN** user views a SAVED order
- **THEN** user can add/remove items, edit customer details, change service charge/discount

### Requirement: Retrieve all pending payment orders for a table

The system SHALL provide API to fetch all SAVED orders for a specific table.

#### Scenario: Query pending orders by table

- **WHEN** `GET /api/orders?tableId={tableId}&status=SAVED` called
- **THEN** system returns array of all SAVED orders for that table, sorted by creation date (oldest first)

#### Scenario: Pending orders include full details

- **WHEN** pending orders retrieved
- **THEN** each order includes orderNumber, total, items array, customerDetails, createdAt timestamp for display in selection modal
