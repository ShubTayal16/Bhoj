## ADDED Requirements

### Requirement: Order created on first item addition

The system SHALL create an order in the database when the user adds their first menu item to an order for a table, if no order already exists for that table.

#### Scenario: User adds first item triggers order creation

- **WHEN** user adds their first menu item via `addItem()` store method with no existing `currentOrderId`
- **THEN** system calls `POST /api/orders` with tableId, restaurantId, type=DINE_IN, receives orderId in response, sets `currentOrderId` to returned orderId, and continues with item addition to the in-memory order

#### Scenario: Subsequent items use existing order

- **WHEN** user adds items and `currentOrderId` already exists
- **THEN** system skips order creation and directly adds item to existing order without database calls

### Requirement: Order created on customer details entry

The system SHALL create an order in the database when the user enters customer details (name/mobile/address), if no order exists.

#### Scenario: User enters customer details without items

- **WHEN** user calls `setCustomerDetails()` with name/mobile/address and no `currentOrderId` exists
- **THEN** system creates an order via `POST /api/orders` with tableId, restaurantId, receives orderId, sets `currentOrderId`, and stores customer details

#### Scenario: Customer details on existing order updates without new order

- **WHEN** user calls `setCustomerDetails()` and `currentOrderId` already exists
- **THEN** system updates customer details on existing order without creating a new order

### Requirement: Order creation API response handling

The system SHALL reliably extract and persist the returned orderId from the order creation API response.

#### Scenario: API returns valid order creation response

- **WHEN** `POST /api/orders` returns `{ success: true, data: { id: "ord_123", orderId: "ORD-20260505-001", ... } }`
- **THEN** system sets `currentOrderId = "ord_123"`, stores in `persistedOrderIds[tableId]`, and continues operation

#### Scenario: API returns error during order creation

- **WHEN** `POST /api/orders` returns `{ success: false, error: "Restaurant not found" }`
- **THEN** system shows error toast to user, does NOT set `currentOrderId`, allows user to retry or cancel

### Requirement: Idempotent order creation for same tableId

The system SHALL ensure that calling order creation multiple times for the same table does not create duplicate orders.

#### Scenario: Order already exists for table

- **WHEN** `addItem()` is called twice rapidly for same table before first response returns
- **THEN** system creates only one order (first call creates, second call sees existing `currentOrderId` and reuses it)
