## ADDED Requirements

### Requirement: Full-screen Manage Orders screen replaces modal

The system SHALL display a full-screen dedicated page for viewing and selecting tables to manage orders, no longer using modal overlays.

#### Scenario: User navigates to Manage Orders screen

- **WHEN** user clicks "Select Table & Take Orders" or "Manage Orders" button from Dashboard
- **THEN** system routes to `/orders/manage` page (full screen, not modal), showing all available tables

#### Scenario: Screen layout and navigation

- **WHEN** on Manage Orders screen
- **THEN** user sees: header with back button, restaurant name; section tabs/groups; table grid; tables grouped by section

#### Scenario: No modal styling or backdrop

- **WHEN** Manage Orders screen is active
- **THEN** no dark overlay/backdrop, no modal dialog container, full viewport available for table grid

### Requirement: Tables grouped by section

The system SHALL display tables organized by their assigned sections for easier browsing.

#### Scenario: Tables listed section-wise

- **WHEN** user views Manage Orders screen
- **THEN** tables are grouped by section (e.g., "Main Hall - 8 tables", "Patio - 6 tables", "Private Room - 4 tables")

#### Scenario: Section expansion/collapse

- **WHEN** user clicks on a section header
- **THEN** system expands or collapses that section's table list (optional expandable UI)

#### Scenario: Section filter tabs (optional)

- **WHEN** multiple sections exist
- **THEN** system may display section filter tabs for quick switching (not required, section grouping sufficient)

### Requirement: Table card display with all relevant information

The system SHALL display each table with number, capacity, status, and current customer count if occupied.

#### Scenario: Table card shows table number and capacity

- **WHEN** viewing table cards in any section
- **THEN** each card displays: table number (e.g., "T-5"), seating capacity (e.g., "Capacity: 4"), and current occupancy status

#### Scenario: Status color-coding on table cards

- **WHEN** viewing table in Manage Orders screen
- **THEN** card background or border shows status color: GREEN (VACANT), AMBER (OCCUPIED), RED (RESERVED), GREY (NON_FUNCTIONAL)

#### Scenario: Table card content updates reflect current state

- **WHEN** table status changes (e.g., VACANT to OCCUPIED)
- **THEN** card refreshes to show new status color and icon without requiring manual refresh

### Requirement: Table selection navigates to Order Details

The system SHALL navigate to the Order Details screen when user selects a table.

#### Scenario: Click table to start/manage order

- **WHEN** user clicks on an available (VACANT) table card
- **THEN** system navigates to `/orders?tableId={tableId}` showing Order Details screen

#### Scenario: Cannot select occupied table for new order

- **WHEN** table has status OCCUPIED
- **THEN** clicking table opens the existing order (not creates new order); if no order found, system shows error

#### Scenario: Cannot select non-functional table

- **WHEN** table has status NON_FUNCTIONAL
- **THEN** table card is disabled/greyed out; clicking does nothing; tooltip shows "Table not available"

### Requirement: Back navigation to Dashboard

The system SHALL provide a back button to return to Dashboard.

#### Scenario: Back button visible on screen

- **WHEN** on Manage Orders screen
- **THEN** back button is visible in header (← arrow or "Back" text)

#### Scenario: Back button returns to Dashboard

- **WHEN** user clicks back button
- **THEN** system navigates to `/dashboard`, clearing any session state

### Requirement: Display order total on table card

The system SHALL show the total price amount of active orders on each table card for quick visibility.

#### Scenario: Running order total displayed

- **WHEN** table has an active running order (status OCCUPIED)
- **THEN** table card displays order total in readable format (e.g., "₹450" or "$450") below table number

#### Scenario: Order total updates in real-time

- **WHEN** order items are added/removed and totals recalculated
- **THEN** table card total refreshes without requiring page reload

#### Scenario: No total shown for vacant tables

- **WHEN** table has status VACANT and no running order
- **THEN** order total is not displayed; only capacity and status shown

#### Scenario: Pending order total as fallback

- **WHEN** table is VACANT but has pending payment orders
- **THEN** table card shows oldest pending order total (e.g., "₹300") with counter badge

### Requirement: Counter badge for pending payment orders

The system SHALL display a counter badge showing the number of pending payment orders on each table.

#### Scenario: Counter badge visible for pending orders

- **WHEN** table has pending payment orders (one or more)
- **THEN** table card shows counter badge in top-right corner (e.g., "1", "2", "⏳ 3")

#### Scenario: Badge styling distinct from status

- **WHEN** counter badge displayed
- **THEN** badge has distinct styling (different color/shape from status indicator), clearly visible in top-right

#### Scenario: Badge hidden when no pending orders

- **WHEN** table has no pending payment orders
- **THEN** counter badge is not displayed

#### Scenario: Badge updates on order save

- **WHEN** user saves an order (changes to SAVED status)
- **THEN** counter badge on table card increments immediately

#### Scenario: Badge decrements on payment

- **WHEN** user pays a pending order (status changes to COMPLETED)
- **THEN** counter badge decrements; if 0, badge disappears

### Requirement: Click counter badge to access pending orders

The system SHALL open pending order selection when user clicks counter badge.

#### Scenario: Click counter with one pending order

- **WHEN** counter badge shows "1" and user clicks it
- **THEN** system navigates directly to that pending order details (bypassing selection modal)

#### Scenario: Click counter with multiple pending orders

- **WHEN** counter badge shows "2" or more and user clicks it
- **THEN** system opens modal/list showing all pending orders for that table with orderNumber, total, items count, timestamp

#### Scenario: Close pending orders modal

- **WHEN** user clicks outside modal or presses Escape
- **THEN** modal closes and user remains on Manage Orders screen

#### Scenario: New order option in modal

- **WHEN** pending orders modal is displayed
- **THEN** modal includes "New Order" button to start fresh order on same table
