Feature: Complete Order Management Workflow
  As a restaurant staff member
  I want to manage orders from start to finish
  So that customers receive their food and payment is collected

  Background:
    Given the restaurant is open and operational
    And I am logged in as staff member
    And I have access to the Manage Orders screen
    And all tables are initially VACANT

  Scenario: Complete order workflow from creation to settlement
    # Step 1: Navigate to orders screen
    When I navigate to /orders/manage
    Then I see a grid of all tables in different sections
    And all tables initially show green (VACANT) status

    # Step 2: Select a table to start order
    When I click on table "T-5"
    Then the application navigates to /orders?tableId=T-5
    And the order page loads for table "T-5"
    And table "T-5" is set to activeTableId in store

    # Step 3: Add menu items
    When I see the menu categories on the left
    And I click on "Beverages" category
    And I select "Chai" from the items
    And I click "Add to Order"
    Then the system creates order (POST /api/orders)
    And "Chai" is added with quantity 1
    And I see it in the order summary panel on the right
    And item subtotal is calculated

    # Step 4: Add more items
    When I add "Samosa" (Qty 2)
    And I add "Dosa" (Qty 1)
    Then all 3 items are shown in order summary
    And subtotal updates: 50 + (20*2) + 80 = 170
    And tax is calculated (CGST+SGST: 2.5% each)
    And order total shown: ~177

    # Step 5: Set customer details
    When I click "Add Customer Details"
    And I enter:
      | Field | Value |
      | Name | Raj Kumar |
      | Mobile | 9876543210 |
      | Address | MG Road, Bangalore |
    And I click "Save"
    Then customer details are stored in the order
    And order summary shows customer name

    # Step 6: Send KOT to kitchen
    When I click "Send KOT" button
    Then the system calls POST /api/orders with status=PENDING
    And KOT (Kitchen Order Ticket) is generated
    And KOT is displayed in a modal/printable format showing:
      | Field | Content |
      | Order# | ORD-20260507-001 |
      | Table | T-5 |
      | Items | Chai x1, Samosa x2, Dosa x1 |
      | Special Notes | [if any] |
    And I can print the KOT
    And kitchen receives the notification

    # Step 7: Manual order save (creates SAVED status)
    When items are being prepared
    And I click "Save Order" button
    Then POST /api/orders is called with status=SAVED
    And order is marked as SAVED in database
    And order is added to pendingOrderIds for table "T-5"
    And success message appears

    # Step 8: View pending orders
    When I navigate to /orders/manage
    Then I see table "T-5" with amber/yellow color (OCCUPIED)
    And I see a badge showing "1" pending order
    When I click the pending badge on table "T-5"
    Then a modal opens showing:
      | Field | Content |
      | Order# | ORD-20260507-001 |
      | Items | Chai x1, Samosa x2, Dosa x1 |
      | Total | ₹177 |
      | Customer | Raj Kumar |
    And I see "Eye" icon to view details
    And I see "Trash" icon to delete

    # Step 9: Continue to settlement
    When I click back into table "T-5"
    And items are ready
    And I click "Settle Bill" button
    Then a settlement modal appears with:
      | Field | Content |
      | Order Details | All items |
      | Subtotal | ₹170 |
      | Tax | ₹7 |
      | Service Charge | ₹0 (or configured amount) |
      | Discount | ₹0 |
      | Total Amount | ₹177 |
      | Customer Name | Raj Kumar |
    And I can see payment method options

    # Step 10: Print bill
    When I click "Print Bill"
    Then a printable bill is generated showing:
      | Section | Content |
      | Header | Restaurant name, address |
      | Order Info | Order #, Date, Time |
      | Items | Chai (1) @ ₹50, Samosa (2) @ ₹40, Dosa (1) @ ₹80 |
      | Totals | Subtotal ₹170, Tax ₹7, Total ₹177 |
      | Customer | Name and contact |
      | Footer | Thank you message |
    And I can print or download as PDF

    # Step 11: Complete payment
    When I select payment method (Cash/Card/etc)
    And I click "Confirm Payment"
    Then POST /api/orders/settle is called
    And order status changes to SETTLED
    And table "T-5" status changes to VACANT
    And PATCH /api/tables/T-5 is called with status VACANT

    # Step 12: Return to table grid
    When settlement completes
    Then I'm returned to /orders/manage
    And table "T-5" shows green (VACANT) color
    And pending badge disappears
    And table is ready for new customers
    And order data is available in history

  Scenario: Order workflow interrupted by cancellation
    Given I've added items to table "T-1" order
    When I realize I made a mistake
    And I click "Cancel Order" button
    Then confirmation dialog appears
    When I confirm "Yes, Cancel"
    Then DELETE /api/orders is called
    And order is completely removed
    And table "T-1" returns to VACANT immediately
    And I'm back at /orders/manage
    And I can immediately place new order on table "T-1"

  Scenario: Handle auto-save during workflow
    Given I'm adding items one by one
    When I add Chai
    Then item is added, auto-save debounce starts (10s)
    When I add Samosa within 5 seconds
    Then auto-save debounce resets (10s)
    When I add Dosa within next 5 seconds
    Then auto-save debounce resets again (10s)
    When 10 seconds pass with no changes
    Then POST /api/orders/auto-save is called
    And all 3 items are saved in DRAFT status
    And pendingChanges is cleared
    And user can safely leave page

  Scenario: Multi-table workflow
    Given I'm managing multiple tables simultaneously
    When I take order for table "T-1"
    Then I add items and click "Save Order"
    Then I switch to table "T-2"
    And I add different items to "T-2"
    And I click "Send KOT" for "T-2"
    When I go back to "T-1"
    Then I can view "T-1" items correctly
    And no items from "T-2" appear in "T-1"
    And each table maintains separate state
    When I navigate to manage view
    Then both tables show OCCUPIED with pending badges
    And I can settle either table independently

  Scenario: Error recovery in workflow
    Given I'm placing an order
    When the network connection drops
    And I've already added items
    Then auto-save preserves the data (if 10s passed)
    Or pending changes are queued
    When connection resumes
    Then auto-save completes if needed
    And I can continue without data loss
    And workflow resumes smoothly

  Scenario: Customer demographic tracking
    Given I'm entering customer details
    When I save the order
    Then system records:
      | Data | Purpose |
      | Customer name | For history and loyalty |
      | Phone | For follow-up |
      | Address | For delivery if needed |
      | Timestamp | When order was placed |
    And this data is available for reports
    And customer history is searchable

  Scenario: Kitchen workflow integration
    Given an order has been KOT sent
    When kitchen receives notification
    Then kitchen can track order progress
    And mark items as "Preparing", "Ready", "Served"
    And staff can see kitchen status
    And delivery/serve status updates UI
    And notification sent when order is ready

  Scenario: Concurrent orders on same table
    Given table "T-5" had previous order which was settled
    When I place new order on "T-5"
    Then a new orderId is generated (not reusing old)
    And old order history is available separately
    And new order starts fresh
    And pendingOrderIds updated with new orderId

  Scenario: Workflow audit trail
    When order workflow completes
    Then system has recorded:
      | Event | Recorded |
      | Order Created | timestamp, user |
      | Items Added | each item, quantity |
      | KOT Sent | time, kitchen notification |
      | Order Saved | time, status |
      | Bill Settled | time, payment method |
      | Table Freed | time, new status |
    And audit trail is available for reconciliation
    And used for daily/weekly reporting
