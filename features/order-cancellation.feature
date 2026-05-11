Feature: Order Cancellation Flow
  As a restaurant staff
  I want to cancel orders before they are settled
  So that I can free up tables and manage mistakes

  Background:
    Given the order management system is running
    And I have an active order with orderId "ord_456"
    And the order is associated with table "table_123"
    And the order contains items

  Scenario: Cancel button visible in order sidebar
    Given I am on the orders page with an active order
    When the order sidebar is displayed
    Then I see a red "Cancel Order" button
    And the button is clearly visible and accessible
    And button text indicates dangerous action

  Scenario: Confirmation dialog prevents accidental cancellation
    Given I can see the cancel button
    When I click the "Cancel Order" button
    Then a confirmation dialog appears with message
    And the dialog shows:
      | Element | Content |
      | Title | "Cancel Order?" |
      | Message | "Are you sure you want to cancel this order?" |
      | CancelBtn | "No, Keep Order" |
      | ConfirmBtn | "Yes, Cancel" |
    And dialog requires explicit confirmation

  Scenario: User can dismiss cancel without action
    Given the confirmation dialog is displayed
    When I click "No, Keep Order" or press Escape
    Then the dialog closes
    And the order remains intact
    And no deletion occurs

  Scenario: Order deletion via API
    Given I confirmed order cancellation in dialog
    When the system calls DELETE /api/orders/ord_456
    Then the API removes the order from database
    And all order items are deleted
    And the response includes success message

  Scenario: Order removed from all state maps
    Given the order "ord_456" exists in store
    When the cancellation completes successfully
    Then the order is removed from runningOrders Map
    And the entry is removed from persistedOrderIds Map
    And the currentOrderId is cleared
    And runningOrders.size decreases by 1

  Scenario: Table status updated to VACANT
    Given table "table_123" was OCCUPIED
    When the order "ord_456" is cancelled
    Then the system calls PATCH /api/tables/table_123 with status VACANT
    And table status is updated in database
    And tableStore reflects the change
    And UI shows table as available

  Scenario: User is navigated after cancellation
    Given cancellation is complete
    When the action finishes
    Then the application redirects to /orders/manage
    And user sees the table grid view
    And the table now shows as VACANT
    And no error messages are displayed

  Scenario: Error handling for non-existent order
    Given I attempt to cancel order "nonexistent_order"
    When DELETE /api/orders/nonexistent_order returns 404
    Then the system displays error:
      | Field | Value |
      | Title | "Order Not Found" |
      | Message | "This order no longer exists" |
    And user is offered option to navigate to orders
    And no state corruption occurs

  Scenario: Concurrent cancellation attempt
    Given I clicked cancel and dialog appeared
    When another user cancels the same order before I confirm
    Then first user's cancel attempt finds order already deleted
    And error message: "Order was already cancelled"
    And user is navigated to /orders/manage
    And state remains consistent

  Scenario: Cancelling order with multiple items
    Given order "ord_456" contains:
      | Item | Qty |
      | Chai | 2 |
      | Samosa | 3 |
      | Dosa | 1 |
    When I cancel the order
    Then all 3 items are deleted
    And database shows 0 items for this order
    And no orphaned items remain

  Scenario: Cancellation preserves audit trail
    Given an order is cancelled
    When checking the audit logs
    Then the system records:
      | Field | Captured |
      | orderId | ord_456 |
      | cancelledAt | timestamp |
      | cancelledBy | userId |
      | previousStatus | DRAFT |
    And historical data is available for reporting

  Scenario: Cannot cancel already settled order
    Given an order has status SETTLED
    When I attempt to cancel
    Then the system prevents the action
    And shows message: "Cannot cancel settled order"
    And user must create adjustment/refund instead

  Scenario: Cancellation button disabled during operation
    Given I clicked "Yes, Cancel"
    When the API call is in progress
    Then the cancel button is disabled
    And a loading indicator shows
    And user cannot click again
    And after completion, button returns to normal state

  Scenario: Cancellation with unsaved changes
    Given I added items to order and didn't save
    When I cancel the order
    Then all unsaved items are deleted
    And no separate save is attempted
    And order is completely removed

  Scenario: Undo cancellation (if supported)
    Given an order was cancelled
    When user settings allow undo
    Then a brief notification with "Undo" link appears
    And clicking Undo restores the order
    Or user can manually recreate order

  Scenario: Cancellation affects related data
    Given order "ord_456" has:
      - KOT printed (kitchen notification)
      - Pending payment status
    When order is cancelled
    Then KOT is marked as cancelled
    And any pending payment is cleared
    And kitchen is notified of cancellation
    And no payment attempt is made
