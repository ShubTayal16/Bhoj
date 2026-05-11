## ADDED Requirements

### Requirement: Table CRUD operations (existing, baseline)

The system SHALL support creating, reading, updating, and deleting tables with number, capacity, section assignment, and status.

#### Scenario: Create table

- **WHEN** manager creates a table via `POST /api/tables` with tableNumber=5, seatingCapacity=4, sectionId="sec_1"
- **THEN** system saves table and returns it with a unique ID and initial status=VACANT

#### Scenario: Read tables

- **WHEN** user calls `GET /api/tables?restaurantId=rest_123`
- **THEN** system returns all active tables for that restaurant with current status

#### Scenario: Update table

- **WHEN** manager updates table capacity or section
- **THEN** system persists changes and returns updated table

### Requirement: Table status transitions based on order lifecycle

The system SHALL update table status as orders are created, managed, and completed.

#### Scenario: Table transitions to OCCUPIED on order creation

- **WHEN** order is created for a VACANT table
- **THEN** system calls `PATCH /api/tables/{tableId}` with status=OCCUPIED

#### Scenario: Table transitions to VACANT on order cancellation

- **WHEN** order for an OCCUPIED table is cancelled
- **THEN** system calls `PATCH /api/tables/{tableId}` with status=VACANT

#### Scenario: Table transitions to VACANT on order settlement

- **WHEN** user completes payment and order is marked COMPLETED
- **THEN** system calls `PATCH /api/tables/{tableId}` with status=VACANT

### Requirement: Table status reflects current occupancy in real-time

The system SHALL ensure UI always shows current table status after changes.

#### Scenario: Table status updates in store after API call

- **WHEN** `PATCH /api/tables/{tableId}` succeeds on backend
- **THEN** `tableStore.updateTableStatus(tableId, VACANT)` is called, UI re-renders with new status

#### Scenario: Table refresh shows latest status

- **WHEN** user returns to Manage Orders screen after order settlement
- **THEN** table shows new status (VACANT) reflecting completion

### Requirement: Table status prevents invalid operations

The system SHALL prevent operations that conflict with current table state.

#### Scenario: Cannot place new order on occupied table

- **WHEN** user tries to click an OCCUPIED table
- **THEN** system either opens existing order or shows error "Table already has active order"

#### Scenario: Cannot order on non-functional table

- **WHEN** table has status NON_FUNCTIONAL
- **THEN** table card is disabled, clicking does nothing

### Requirement: Table status persists across sessions

The system SHALL maintain table status in database so reopening app shows accurate state.

#### Scenario: Status survives app refresh

- **WHEN** user places order (T-5 becomes OCCUPIED), refreshes browser
- **THEN** T-5 still shows OCCUPIED; user can resume order

#### Scenario: Multiple users see consistent status

- **WHEN** user A occupies T-5, user B views Manage Orders screen
- **THEN** user B sees T-5 as OCCUPIED (fetched fresh from database)
