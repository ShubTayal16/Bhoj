## ADDED Requirements

### Requirement: Table marked OCCUPIED when order created

The system SHALL transition a table status from VACANT to OCCUPIED when an order is created for that table.

#### Scenario: Order creation marks table as occupied

- **WHEN** an order is created via `POST /api/orders` for a table with status VACANT
- **THEN** system calls `PATCH /api/tables/{tableId}` to update status to OCCUPIED, updates `tableStore`, and reflects change in UI

#### Scenario: Already occupied table remains occupied

- **WHEN** an order is created for a table already in OCCUPIED state
- **THEN** system does not change the table status (idempotent)

### Requirement: Table marked VACANT when order cancelled

The system SHALL transition a table status from OCCUPIED to VACANT when its order is cancelled.

#### Scenario: Order cancellation marks table as vacant

- **WHEN** user cancels an order for an OCCUPIED table
- **THEN** system calls `PATCH /api/tables/{tableId}` to update status to VACANT, updates `tableStore`, and table becomes available for new orders

### Requirement: Table marked VACANT when no active orders

The system SHALL ensure a table is marked VACANT when it has no active orders after settlement or cancellation.

#### Scenario: Final item settled - table becomes vacant

- **WHEN** user settles/pays an order (last item), marking order as COMPLETED
- **THEN** system calls `PATCH /api/tables/{tableId}` to VACANT, updates UI immediately

#### Scenario: Reopen order after settlement

- **WHEN** user clicks on a previously settled order to reopen it
- **THEN** table status remains VACANT until explicitly placing new order (requires new order creation)

### Requirement: Color-coded table status in UI

The system SHALL display table status with visual color codes in the Manage Orders screen.

#### Scenario: Vacant table displayed in green

- **WHEN** table has status VACANT
- **THEN** table card shows green color code background/border for visual identification

#### Scenario: Occupied table displayed in amber

- **WHEN** table has status OCCUPIED
- **THEN** table card shows amber/yellow color code for visual identification

#### Scenario: Reserved table displayed in red

- **WHEN** table has status RESERVED
- **THEN** table card shows red color code to indicate unavailable for walk-ins

#### Scenario: Non-functional table displayed in grey

- **WHEN** table has status NON_FUNCTIONAL
- **THEN** table card shows grey color code, disabled for selection

### Requirement: Table capacity displayed

The system SHALL display each table's seating capacity in the Manage Orders screen.

#### Scenario: Capacity shown on table card

- **WHEN** displaying table list in Manage Orders screen
- **THEN** each table card shows capacity (e.g., "Capacity: 4", "4 Seats") with table number and status
