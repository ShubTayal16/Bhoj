Feature: Order Store Refactoring
  As a restaurant manager
  I want the order store to maintain multiple concurrent orders
  So that I can manage multi-table workflows efficiently

  Background:
    Given the restaurant application is loaded
    And the order store is initialized
    And I am authenticated as a staff member

  Scenario: Store structure supports multiple orders
    When I work with multiple tables simultaneously
    And I switch between Table 1 order and Table 5 order
    Then the store maintains runningOrders Map with each orderId mapped to complete OrderDetails
    And I can access OrderDetails for each table independently

  Scenario: ActiveTableId tracks current UI context
    When I select Table 123 in the Manage Orders screen
    Then the store sets activeTableId to "table_123"
    And activeTableId represents the currently viewed table context
    And switching to another table updates activeTableId accordingly

  Scenario: CurrentOrderId tracks editing context
    Given I have selected Table 1 with orderId "ord_001"
    When I start adding items to the order
    Then the store sets currentOrderId to "ord_001"
    And subsequent item additions modify only the current order
    When I switch to Table 2 with orderId "ord_002"
    And currentOrderId updates to "ord_002"
    Then item additions now modify only Table 2's order

  Scenario: OrderDetails contains complete order data
    Given I have an active order with orderId "ord_456"
    When I retrieve the order details via getOrderDetails()
    Then the system returns OrderDetails containing:
      | Field               | Type      |
      | tableId             | string    |
      | orderId             | string    |
      | items               | array     |
      | customerDetails     | object    |
      | serviceCharge       | number    |
      | discountAmount      | number    |
      | tax                 | object    |

  Scenario: Items array belongs to OrderDetails not root store
    Given I have order "ord_001" with 2 items
    When I add a new item via addItem()
    Then the item is added to runningOrders["ord_001"].items
    And not to root store.items
    And other orders remain unaffected

  Scenario: PersisstedOrderIds tracks tableId to orderId mapping
    When an order is created for table "T-5"
    Then the store sets persistedOrderIds["T-5"] = "ord_456"
    And I can look up the orderId for a table in O(1) time

  Scenario: Reopen order for existing table
    Given I previously created an order for table "T-5" with orderId "ord_456"
    And the order exists in persistedOrderIds["T-5"]
    When I select table "T-5" again
    Then the system looks up orderId via persistedOrderIds["T-5"]
    And loads "ord_456" for editing
    And I can continue modifying the order

  Scenario: Item operations modify correct OrderDetails
    Given I have two concurrent orders:
      | TableId | OrderId | Items |
      | T-1     | ord_001 | 2     |
      | T-2     | ord_002 | 1     |
    When I set currentOrderId to "ord_001"
    And I add an item to the order
    Then the item is added to runningOrders["ord_001"].items
    And runningOrders["ord_002"].items remains unchanged

  Scenario: RemoveItem updates quantities correctly
    Given I have order "ord_001" with items:
      | ItemId  | Quantity |
      | item_1  | 2        |
      | item_2  | 1        |
    When I remove "item_1" via removeItem("item_1")
    Then the item is removed from runningOrders["ord_001"].items
    And order totals are recalculated
    And runningOrders["ord_001"] now has 1 item

  Scenario: UpdateItem modifies quantity for correct order
    Given I have order "ord_456" with "item_1" quantity 2
    When I call updateItem("item_1", 5) with currentOrderId = "ord_456"
    Then the quantity updates to 5 in runningOrders["ord_456"].items
    And order totals are recalculated
    And other orders remain unchanged

  Scenario: SetCurrentOrderId enables seamless table switching
    Given I am editing Table 1's order (ord_001)
    When I switch to Table 2 and call setCurrentOrderId("ord_002")
    Then currentOrderId is updated to "ord_002"
    And subsequent operations target the new order
    And I can later call setCurrentOrderId("ord_001") to resume Table 1

  Scenario: GetOrderDetails uses current editing context
    Given I have multiple orders in the store
    When I call setCurrentOrderId("ord_789")
    And I call getOrderDetails()
    Then the system returns OrderDetails for "ord_789"
    And not for any other order

  Scenario: Store handles rapid table switching
    When I rapidly switch between 5 different tables
    Then currentOrderId updates correctly for each switch
    And no orders are lost or mixed up
    And all item additions go to the correct order
    And all orders can be retrieved successfully
