Feature: API Endpoints for Order Management
  As a system
  I want to provide RESTful API endpoints for order operations
  So that the frontend can manage orders reliably

  Background:
    Given the API server is running
    And database is available
    And I have a valid restaurantId "rest_001"
    And I have a valid tableId "table_123"

  Scenario: Create new order via POST /api/orders
    When I send POST /api/orders with:
      | Field        | Value          |
      | restaurantId | rest_001       |
      | tableId      | table_123      |
      | type         | DINE_IN        |
    Then the response status is 201
    And the response contains:
      | Field    | Present |
      | success  | true    |
      | orderId  | yes     |
      | id       | yes     |
      | status   | DRAFT   |
    And the order is saved in the database

  Scenario: Retrieve order via GET /api/orders/[orderId]
    Given an order exists with orderId "ord_456"
    When I send GET /api/orders/ord_456
    Then the response status is 200
    And the response contains complete order details:
      | Field           | Present |
      | id              | yes     |
      | orderId         | yes     |
      | tableId         | yes     |
      | restaurantId    | yes     |
      | status          | yes     |
      | items           | yes     |
      | totalAmount     | yes     |
      | createdAt       | yes     |

  Scenario: Cancel order via DELETE /api/orders/[orderId]
    Given an order exists with orderId "ord_456"
    And the order has items and is associated with table "table_123"
    When I send DELETE /api/orders/ord_456
    Then the response status is 200
    And the response contains:
      | Field   | Value                  |
      | success | true                   |
      | message | Order cancelled        |
    And the order is removed from the database
    And the table status is updated to VACANT

  Scenario: Update order status via PATCH /api/orders/[orderId]
    Given an order exists with orderId "ord_456"
    And the current status is "DRAFT"
    When I send PATCH /api/orders/ord_456 with:
      | Field  | Value   |
      | status | PENDING |
    Then the response status is 200
    And the order status is updated to "PENDING" in database
    And the updatedAt timestamp is refreshed

  Scenario: Auto-save order via POST /api/orders/auto-save
    Given I have order "ord_456" with items
    When I send POST /api/orders/auto-save with:
      | Field        | Value          |
      | restaurantId | rest_001       |
      | tableId      | table_123      |
      | items        | [item1, item2] |
      | serviceCharge| 50             |
      | discountAmount | 0            |
    Then the response status is 200
    And the response contains:
      | Field          | Present |
      | orderId        | yes     |
      | status         | DRAFT   |
      | lastAutoSavedAt| yes     |
    And the order is saved/updated in database

  Scenario: Settle order via POST /api/orders/settle
    Given an order exists with orderId "ord_456"
    And the order status is "PENDING"
    When I send POST /api/orders/settle with:
      | Field   | Value   |
      | orderId | ord_456 |
      | tableId | table_123 |
    Then the response status is 200
    And the order status is updated to "SETTLED"
    And the table status is updated to VACANT
    And payment information is recorded

  Scenario: Handle missing orderId in DELETE request
    When I send DELETE /api/orders/nonexistent_order
    Then the response status is 404
    And the response contains:
      | Field | Value            |
      | error | Order not found  |

  Scenario: Handle invalid restaurantId in POST request
    When I send POST /api/orders with:
      | Field        | Value      |
      | restaurantId | invalid_id |
      | tableId      | table_123  |
      | type         | DINE_IN    |
    Then the response status is 400 or 404
    And the response contains error message

  Scenario: Handle concurrent requests to same orderId
    Given an order exists with orderId "ord_456"
    When I send PATCH and DELETE requests simultaneously to /api/orders/ord_456
    Then one request succeeds
    And the other receives appropriate error
    And database remains in consistent state

  Scenario: Validate required fields in POST /api/orders
    When I send POST /api/orders with missing tableId:
      | Field        | Value    |
      | restaurantId | rest_001 |
    Then the response status is 400
    And the response contains validation error for tableId

  Scenario: Pagination for order listing (if applicable)
    When I send GET /api/orders?page=1&limit=20 with restaurantId
    Then the response status is 200
    And the response contains list of orders with:
      | Field | Present |
      | total | yes     |
      | items | yes     |
      | page  | yes     |

  Scenario: Apply proper HTTP status codes
    When operations complete with different outcomes
    Then successful POST returns 201
    And successful GET returns 200
    And successful PATCH returns 200
    And successful DELETE returns 200
    And not found returns 404
    And validation error returns 400
    And server error returns 500
