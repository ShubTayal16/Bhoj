Feature: Pending Orders Management
  As a restaurant staff
  I want to view and manage saved but unpaid orders
  So that I can track pending payments and fulfill customer requests

  Background:
    Given the order management system is running
    And I am on the /orders/manage screen
    And one or more tables have SAVED orders

  Scenario: Pending orders count badge displays on table
    Given table "T-5" has one SAVED order
    When the Manage Orders screen loads
    Then I see table "T-5" with OCCUPIED status (amber color)
    And a badge showing "1" appears on the table card
    And the badge is positioned in the top-right corner
    And the badge clearly indicates pending orders count

  Scenario: Multiple pending orders badge shows total
    Given table "T-3" has:
      | OrderId | Status |
      | ord_001 | SAVED |
      | ord_002 | SAVED |
      | ord_003 | SAVED |
    When the table card is displayed
    Then the badge shows "3"
    And the count represents total SAVED orders for that table

  Scenario: No badge when no pending orders
    Given table "T-2" has no SAVED orders
    When the table card is displayed
    Then no pending badge appears
    And the table shows VACANT status
    And table appears available for new orders

  Scenario: Click pending badge opens modal
    Given table "T-5" is displayed with pending badge "1"
    When I click on the "1" badge
    Then a modal dialog opens titled "Pending Orders - Table T-5"
    And the modal is not too large (uses reasonable screen space)
    And it shows scrollable list of orders

  Scenario: Modal displays saved order details
    Given the Pending Orders Modal is open for table "T-5"
    When the modal displays an order
    Then I see each order showing:
      | Field | Present |
      | Order Number | yes |
      | Customer Name | yes (if available) |
      | Item Count | yes |
      | Total Amount | yes |
      | Created Time | yes |
      | Status Badge | yes |

  Scenario: Modal order listing includes complete information
    Given order "ORD-20260507-001" has:
      | Field | Value |
      | Items | Chai x2, Samosa x3, Dosa x1 |
      | Total | ₹185 |
      | Customer | Raj Kumar |
      | Created | 2026-05-07 14:30 |
    When displayed in modal
    Then I see:
      | Section | Content |
      | Order Header | "ORD-20260507-001" |
      | Customer Line | "Raj Kumar" |
      | Summary Line | "6 items" |
      | Total Line | "₹185" |
      | Time | "14:30" |

  Scenario: View order details button (Eye icon)
    Given I'm viewing orders in the pending modal
    When I hover over an order
    Then an "Eye" icon appears
    When I click the eye icon
    Then a detailed view shows:
      | Section | Content |
      | Order Info | Number, date, time |
      | Items | Complete list with quantities |
      | Breakdown | Subtotal, tax, charges |
      | Customer | Full details |
      | Notes | Any special requests |
    And I can read all order information
    And I can print or export if needed

  Scenario: Delete pending order (Trash icon)
    Given I'm viewing orders in the pending modal
    When I hover over an order
    Then a "Trash/Delete" icon appears
    When I click the delete icon
    Then a confirmation dialog appears:
      | Field | Content |
      | Title | "Delete Order?" |
      | Message | "Are you sure you want to delete this order?" |
      | Note | "This action cannot be undone" |

  Scenario: Confirm deletion of pending order
    Given the delete confirmation dialog is open
    When I click "Yes, Delete"
    Then the system calls DELETE /api/orders/{orderId}
    And the order is removed from database
    And the modal closes or refreshes
    And the pending badge updates if no orders remain
    And success message appears: "Order deleted successfully"

  Scenario: Cancel deletion keeps order intact
    Given the delete confirmation dialog is open
    When I click "No, Cancel" or press Escape
    Then the dialog closes
    And the order remains in database
    And no deletion occurs
    And modal continues showing the order

  Scenario: Modal updates when orders are deleted
    Given the pending modal shows 3 orders
    When I delete the first order
    Then the modal refreshes/updates
    And it now shows 2 orders
    And the badge on table card updates to "2"
    And deletion is reflected immediately

  Scenario: Load pending orders for multiple tables
    Given tables T-1, T-3, T-5 each have pending orders
    And I click on each table's pending badge
    Then each modal loads correctly with:
      | Table | Badge | Modal Shows |
      | T-1 | 2 | 2 orders |
      | T-3 | 1 | 1 order |
      | T-5 | 3 | 3 orders |
    And no cross-contamination of order lists
    And each shows only that table's orders

  Scenario: Loading state while fetching orders
    Given I click on a pending badge
    When orders are being fetched from API
    Then a loading indicator shows (spinner, skeleton, etc)
    And user sees visual feedback
    And actual data appears when loaded
    And error message if fetch fails

  Scenario: Error handling in pending orders modal
    Given the pending orders modal is open
    When DELETE request fails with error
    Then the modal shows error message:
      | Element | Content |
      | Title | "Error" |
      | Message | "Failed to delete order" |
      | Retry Button | "Try Again" |
      | Close Button | "Close" |
    And order remains intact
    And modal stays open for user action

  Scenario: Pending orders sorted by time
    Given table has orders:
      | Order | Time |
      | ORD-001 | 14:30 |
      | ORD-002 | 14:15 |
      | ORD-003 | 14:45 |
    When displayed in modal
    Then orders are sorted (newest or oldest first)
    And order is consistent
    And user can identify which order is oldest (for priority)

  Scenario: Filter or search pending orders (if supported)
    Given many pending orders exist
    When I use search/filter in modal
    Then I can filter by:
      - Order number
      - Customer name
      - Date range
      - Amount range
    And results update in real-time

  Scenario: Bulk operations on pending orders (if supported)
    Given multiple orders are selected
    When I select "Delete All" action
    Then confirmation dialog shows:
      | Message | "Delete 3 orders?" |
    When confirmed:
    Then all selected orders are deleted
    And modal refreshes
    And pending badge updates

  Scenario: Pending orders persist across page navigation
    Given I view pending orders modal
    When I close the modal
    And I scroll the page
    And I click pending badge again
    Then the modal opens again
    And shows the same list (unless updated elsewhere)
    And no data is lost

  Scenario: Mobile responsive pending orders UI
    Given I'm viewing on mobile device
    When pending modal opens
    Then the modal takes appropriate screen size
    And buttons are thumb-friendly size
    And text is readable
    And delete/view actions work on touch
    And no horizontal scrolling needed

  Scenario: Pending orders show payment status
    Given orders have different payment states
    When displaying in modal
    Then each order shows:
      | Status | Badge Color |
      | SAVED | Yellow/Amber |
      | PENDING_PAYMENT | Red |
      | READY_TO_SERVE | Blue |
    And status is visually distinct
    And helps staff prioritize

  Scenario: Pending order aging indicator
    Given orders were created at different times
    When displayed in modal
    Then I can see how long each order has been pending
    Or color indicator changes as order ages (red if very old)
    And helps identify orders that need attention
    And oldest orders are obvious

  Scenario: Archive or history of deleted orders
    Given orders have been deleted
    When accessing order history/reports
    Then I can see:
      | Field | Visible |
      | Deleted order numbers | yes |
      | Deletion timestamp | yes |
      | Deleted by user | yes |
      | Reason (if recorded) | maybe |
    And deleted orders are traceable
    And useful for audits and disputes
