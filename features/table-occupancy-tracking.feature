Feature: Table Occupancy Tracking
  As a restaurant manager
  I want tables to automatically reflect their occupancy status
  So that I can quickly see which tables are available

  Background:
    Given the restaurant is set up with tables
    And the order management system is running
    And all tables are initially in VACANT status

  Scenario: Order creation marks table as occupied
    Given table "T-5" is currently VACANT
    When an order is created for table "T-5"
    Then the system calls PATCH /api/tables/T-5 with status = "OCCUPIED"
    And table "T-5" status is updated to OCCUPIED in database
    And tableStore is updated
    And the UI displays table "T-5" as occupied

  Scenario: Already occupied table remains occupied
    Given table "T-5" is currently OCCUPIED
    And an order already exists for this table
    When another order state change occurs
    Then the system does not change the table status
    And table remains OCCUPIED
    And no duplicate PATCH requests are made

  Scenario: Order cancellation marks table as vacant
    Given table "T-5" is OCCUPIED with order "ord_123"
    When the user cancels the order
    Then the system calls PATCH /api/tables/T-5 with status = "VACANT"
    And table "T-5" status is updated to VACANT in database
    And tableStore is updated
    And the table becomes available for new orders immediately

  Scenario: Final item settled marks table vacant
    Given table "T-5" is OCCUPIED with order "ord_123"
    And the order contains all items
    When the user settles/pays the order
    Then the system calls PATCH /api/tables/T-5 with status = "VACANT"
    And table "T-5" transitions to VACANT
    And the UI updates immediately
    And the table is ready for a new order

  Scenario: Table with no active orders is vacant
    Given table "T-5" previously had order "ord_123"
    And the order has been deleted or settled
    When checking table status
    Then the system confirms table "T-5" has no active orders
    And table status is VACANT
    And table can accept new orders

  Scenario: Reopen order after settlement keeps table vacant
    Given table "T-5" was settled and is now VACANT
    When a user clicks on table "T-5" to view previous order details
    Then table status remains VACANT
    And the system does not create a new order
    And user is viewing historical data
    And table is still available for new customers

  Scenario: Vacant table displayed in green in UI
    Given table "T-5" is in VACANT status
    When the Manage Orders screen is displayed
    Then the table card for "T-5" shows green background/border
    And a "VACANT" or "Available" label is visible
    And the visual indicator is clear to staff members

  Scenario: Occupied table displayed in amber in UI
    Given table "T-5" is in OCCUPIED status
    When the Manage Orders screen is displayed
    Then the table card for "T-5" shows amber/yellow background/border
    And a "OCCUPIED" or "In Use" label is visible
    And the visual indicator clearly distinguishes from vacant

  Scenario: Table status transitions update in real-time
    When a user updates a table status
    Then all connected clients see the change immediately
    And WebSocket broadcasts table:status-changed event
    And no UI refresh required
    And changes are persistent in database

  Scenario: Multiple tables can change status simultaneously
    Given 10 tables are in various states
    When orders are created/cancelled on multiple tables at once
    Then each table's status updates correctly
    And no conflicts occur
    And all updates are persisted consistently

  Scenario: Status remains consistent after network disconnection
    Given table "T-5" is OCCUPIED
    When network connection is lost briefly
    And connection resumes
    Then table "T-5" status is correctly synced to OCCUPIED
    And no stale state persists
    And consistency is maintained

  Scenario: Handle status update failures gracefully
    Given an attempt to update table status fails
    When PATCH /api/tables/T-5 returns an error
    Then the system retries the operation
    Or shows an error message to the user
    And the order remains in consistent state
    And user can manually retry if needed

  Scenario: Staff can manually override table status if needed
    Given table "T-5" shows incorrect status
    When an admin/manager manually updates the status
    Then the table status updates immediately
    And the change is persisted
    And all clients are notified

  Scenario: Table status affects order workflow
    Given a table is marked OCCUPIED
    When attempting to create another order for same table
    Then the system either:
      - Adds to existing order, or
      - Shows error that table is occupied
    And prevents duplicate table usage
    And maintains data integrity

  Scenario: Historical table status changes are logged
    When table status changes occur
    Then the system records:
      | Field     | Captured |
      | timestamp | yes      |
      | oldStatus | yes      |
      | newStatus | yes      |
      | orderId   | yes      |
      | userId    | yes      |
    And this history can be audited later
