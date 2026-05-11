Feature: Order Creation On Demand
  As a restaurant staff
  I want orders to be created automatically when needed
  So that I don't have to manually create orders before adding items

  Background:
    Given the order management system is running
    And I have selected a table "table_456"
    And no order exists for this table

  Scenario: User adds first item triggers order creation
    Given I have no currentOrderId
    And I have menu items available
    When I add my first menu item via addItem()
    Then the system calls POST /api/orders with:
      | Field        | Value    |
      | tableId      | table_456|
      | type         | DINE_IN  |
    And I receive orderId in response
    Then currentOrderId is set to the returned orderId
    And the item is added to the order
    And the order is stored in runningOrders Map

  Scenario: Subsequent items use existing order
    Given I have created an order with currentOrderId "ord_001"
    When I add a second item via addItem()
    Then the system does not call POST /api/orders
    And the item is directly added to runningOrders["ord_001"]
    And no additional database write for order creation occurs

  Scenario: User enters customer details without items
    Given I have no currentOrderId
    And no items have been added
    When I call setCustomerDetails() with name "John Doe"
    Then the system creates an order via POST /api/orders
    And receives orderId in response
    Then currentOrderId is set to the returned orderId
    And the customer details are stored

  Scenario: Customer details on existing order updates without new order
    Given I have an active order with currentOrderId "ord_001"
    When I call setCustomerDetails() with name "Jane Smith"
    Then the system does not call POST /api/orders
    And the customer details are updated on the existing order
    And a single update operation completes

  Scenario: API returns valid order creation response
    Given I trigger order creation
    When POST /api/orders returns:
      | Field    | Value              |
      | success  | true               |
      | data.id  | "ord_123"          |
      | data.orderId | "ORD-20260505-001" |
    Then the system sets currentOrderId = "ord_123"
    And stores in persistedOrderIds[tableId] = "ord_123"
    And continues normal operation

  Scenario: API returns error during order creation
    Given I trigger order creation
    When POST /api/orders returns:
      | Field    | Value                    |
      | success  | false                    |
      | error    | "Restaurant not found"   |
    Then the system shows error notification to user
    And currentOrderId is NOT set
    And user can retry the operation
    And the application remains stable

  Scenario: Order already exists for table - idempotent creation
    Given an order "ord_001" exists for table "table_456"
    When addItem() is called twice rapidly for the same table
    Then the first call creates the order
    And the second call sees existing currentOrderId
    And only one order is created in database
    And both items are added to the same order

  Scenario: Rapid additions don't create duplicate orders
    Given I have no currentOrderId
    When I call addItem() 5 times in quick succession
    Then only one POST /api/orders is made
    And all 5 items are added to the same order
    And currentOrderId is set on first call
    And used by all subsequent calls

  Scenario: Order creation includes restaurantId
    Given the current user's restaurantId is "rest_123"
    When I trigger order creation
    Then the POST /api/orders request includes:
      | Field        | Value    |
      | restaurantId | rest_123 |
    And the order is associated with the correct restaurant

  Scenario: Order creation fails gracefully
    Given the API server is unreachable
    When I add an item triggering order creation
    Then the system handles the error gracefully
    And shows a retry prompt to the user
    And does not proceed with item addition
    And maintains consistent state

  Scenario: Created order ready for all subsequent operations
    Given an order has just been created with orderId "ord_456"
    Then this orderId can be used for:
      - Auto-save updates
      - KOT printing
      - Settlement
      - Cancellation
    And all operations find the order successfully

  Scenario: Order creation respects rate limiting
    When I create 100 orders rapidly
    Then the system queues requests appropriately
    Or returns rate limit error with retry-after
    And no duplicate orders are created
    And database integrity is maintained
