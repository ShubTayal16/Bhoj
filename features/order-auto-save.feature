Feature: Auto-Save Integration
  As a restaurant staff
  I want order changes to be automatically saved every 10 seconds
  So that I never lose data if something goes wrong

  Background:
    Given the order management system is running
    And I have an active order with orderId "ord_123"
    And the auto-save debounce is set to 10 seconds

  Scenario: Auto-save triggers after item addition
    Given the order "ord_123" exists
    When I add an item to the order
    Then the system marks pendingChanges["ord_123"] = true
    And a debounce timer of 10 seconds is started
    After 10 seconds without further changes:
    Then POST /api/orders/auto-save is called with the order
    And the system receives successful response
    And pendingChanges["ord_123"] is set to false

  Scenario: Auto-save batches multiple changes
    Given the order "ord_123" exists
    When I add 3 items within 5 seconds:
      | Item | Time |
      | Chai | 0s   |
      | Samosa | 2s |
      | Dosa | 4s   |
    Then 3 separate change triggers occur
    And only one auto-save call is made at the 10-second mark
    And all 3 items are saved in a single API request
    And no redundant saves occur

  Scenario: Auto-save respects pending state
    Given the order "ord_123" exists
    When auto-save is currently in progress
    And I make additional changes
    Then the system queues the changes
    And does not make concurrent auto-save calls
    And changes are saved in the next auto-save cycle

  Scenario: Auto-save maintains order state consistency
    Given the order "ord_123" with items [A, B, C]
    When I add item D
    And auto-save completes
    Then the database order contains all 4 items [A, B, C, D]
    And runningOrders["ord_123"].items contains [A, B, C, D]
    And state is synchronized

  Scenario: Auto-save updates order if it exists
    Given the order "ord_123" exists in DRAFT status
    When auto-save is triggered with updated items
    Then POST /api/orders/auto-save checks for existing DRAFT order
    And updates the existing order instead of creating new one
    And only one order exists in database for this table

  Scenario: Auto-save creates new order if doesn't exist
    Given no order exists yet
    When I add the first item (triggering order creation and auto-save)
    Then POST /api/orders creates the order
    Then subsequent auto-save calls update the same order

  Scenario: Auto-save includes all necessary fields
    Given the order "ord_123" with:
      | Field | Value |
      | items | [item1, item2] |
      | customerName | John |
      | serviceCharge | 50 |
      | discountAmount | 10 |
    When auto-save is triggered
    Then POST /api/orders/auto-save includes all fields:
      | Field | Present |
      | restaurantId | yes |
      | tableId | yes |
      | items | yes |
      | customerDetails | yes |
      | serviceCharge | yes |
      | discountAmount | yes |

  Scenario: Auto-save calculates correct totals
    Given the order has:
      | Item | Price | Qty | Total |
      | Chai | 50 | 2 | 100 |
      | Samosa | 20 | 3 | 60 |
    When auto-save is triggered
    Then subtotal = 160
    And CGST (2.5%) = 4
    And SGST (2.5%) = 4
    And finalAmount = 168
    And these totals are sent to API and stored

  Scenario: Auto-save debounce resets on new changes
    Given auto-save debounce timer is at 7 seconds
    When I add another item
    Then the debounce timer resets to 0 seconds
    And the system waits another 10 seconds before auto-save
    And total delay between last change and save is 10 seconds

  Scenario: Auto-save handles API errors gracefully
    Given auto-save is triggered
    When POST /api/orders/auto-save returns 500 error
    Then the system logs the error
    And pendingChanges["ord_123"] remains true
    And user sees error notification
    And next change triggers retry of auto-save

  Scenario: Auto-save works with WebSocket broadcasting
    Given auto-save completes successfully
    When the API response includes data
    Then the system broadcasts order:updated event via WebSocket
    And other connected clients receive the update
    And remote clients' UI updates with latest data
    And no manual refresh required

  Scenario: Auto-save preserves pending changes during sync
    Given I'm editing Table 1 order
    And auto-save is in progress
    When I make changes to the order
    Then changes are marked as pending
    And when current auto-save completes
    Then new auto-save is triggered for new changes
    And nothing is lost

  Scenario: Auto-save with multiple concurrent orders
    Given I have orders for Table 1 and Table 2
    When I add items to Table 1 and changes occur for Table 2
    Then each order gets its own auto-save debounce timer
    And each table's changes are saved independently
    And auto-saves don't interfere with each other

  Scenario: Auto-save continues working after manual save
    Given I manually save an order via "Save Order" button
    When the manual save completes
    And I make additional changes
    Then auto-save debounce is triggered again
    And auto-save continues working normally
    And no conflicts between manual and automatic saves

  Scenario: Browser tab closure doesn't lose data
    Given an order with pending changes exists
    And 5 seconds have passed since last change
    When I close the browser tab
    And within 10 seconds the connection closes
    Then depending on implementation:
      - Data is already saved from earlier auto-save, or
      - Final auto-save completes before tab closes, or
      - Service Worker captures pending changes
    And no order data is lost

  Scenario: Auto-save respects offline state
    Given the application detects offline status
    When I make changes to the order
    Then auto-save is queued but not executed
    And changes are stored in memory
    When connection is restored
    Then auto-save is immediately triggered
    And all queued changes are persisted
