Feature: Manage Orders Screen
  As a restaurant staff member
  I want to view all tables at a glance
  So that I can manage seating and track order progress

  Background:
    Given the restaurant has multiple sections
    And various tables are in different states
    And I am logged in as staff member

  Scenario: Navigate to Manage Orders screen
    When I click "Manage Orders" from dashboard
    Or I navigate to /orders/manage
    Then the full-screen table grid is displayed
    And no other UI elements compete for space
    And the view is optimized for quick scanning

  Scenario: Table grid displays all sections
    Given the restaurant has sections:
      | Section | Tables |
      | Main Hall | T-1 to T-5 |
      | Patio | P-1 to P-3 |
      | Private | PR-1 to PR-2 |
    When the screen loads
    Then each section appears with clear header
    And tables are grouped by section
    And sections are visually distinct
    And no tables are hidden

  Scenario: Table cards display in grid layout
    When the table grid is displayed
    Then tables are shown in responsive grid
    | Breakpoint | Columns |
    | Mobile | 2-3 |
    | Tablet | 3-4 |
    | Desktop | 4-6 |
    And layout adapts to screen size
    And all tables are visible without excessive scrolling
    And spacing is consistent

  Scenario: Vacant table shown in green
    Given table "T-1" has status VACANT
    When the table card is displayed
    Then the card background is green/light green
    And the card has green border indicator
    And the text shows "VACANT" or "Available"
    And the color is clearly distinct from occupied

  Scenario: Occupied table shown in amber
    Given table "T-2" has status OCCUPIED
    When the table card is displayed
    Then the card background is amber/yellow
    And the card has amber border indicator
    And the text shows "OCCUPIED" or "In Use"
    And the color is clearly distinct from vacant

  Scenario: Table card displays basic information
    Given table "T-5" with order
    When the card is displayed
    Then I see:
      | Element | Content |
      | Table Name | "Table 5" or "T-5" |
      | Status | Color-coded |
      | Capacity | "4 Seats" |
      | Current Order | Shows current total |
      | Pending Orders | Badge with count |

  Scenario: Table shows order total amount
    Given table "T-5" has active order with items:
      | Item | Price | Qty |
      | Chai | ₹50 | 2 |
      | Samosa | ₹20 | 3 |
    When the table card is displayed
    Then the card shows:
      | Field | Value |
      | Order Total | ₹170 |
      | Formatted | ₹ 170.00 or similar |
    And the amount is visually prominent
    And helps staff estimate customer spend

  Scenario: Pending orders badge on table card
    Given table "T-3" has 2 saved orders
    When the table card is displayed
    Then a badge showing "2" appears
    And the badge is in top-right corner
    And badge color indicates pending status (red/orange)
    And clicking badge opens pending orders modal

  Scenario: Click table card to start/continue order
    Given I can see the table grid
    When I click on a VACANT table "T-1"
    Then I'm navigated to /orders?tableId=T-1
    And the orders page loads for that table
    And table becomes activeTableId

  Scenario: Click OCCUPIED table shows options
    Given I can see the table grid
    When I click on an OCCUPIED table "T-2"
    Then one of these happens:
      - I'm navigated to /orders?tableId=T-2 to resume order, or
      - A context menu appears with options:
        * Continue Order
        * View Pending Orders
        * Mark as Vacant (admin)
    And user has clear action options

  Scenario: Search or filter tables
    Given I have many tables on screen
    When I use search input (if provided)
    And I search "T-5"
    Then only table "T-5" is highlighted/focused
    Or matching tables are filtered
    And other tables fade/hide
    And helps locate specific table quickly

  Scenario: Sort tables by section
    Given tables from multiple sections
    When I see the screen
    Then tables are automatically grouped by section
    And sections are in logical order
    Or I can rearrange section order
    And helps navigate large restaurant

  Scenario: Real-time updates to table status
    Given I'm viewing the table grid
    When another staff member changes table status
    Then my view updates in real-time
    Or updates when I refresh
    And status changes are reflected immediately
    And no manual refresh needed (WebSocket)

  Scenario: Table details on hover
    Given I'm viewing table cards
    When I hover over a table card
    Then a tooltip or expanded view appears showing:
      | Info | Content |
      | Table Number | T-5 |
      | Status | OCCUPIED |
      | Capacity | 4 persons |
      | Current Order | ₹ amount |
      | Last Activity | Time |
    And tooltip disappears when moving away

  Scenario: Keyboard shortcuts for table navigation
    Given I'm viewing the table grid
    When using keyboard (if supported)
    Then I can use shortcuts:
      - Arrow keys: Navigate between tables
      - Enter: Select table
      - N: Create new order on selected table
      - P: View pending orders
    And improves workflow efficiency

  Scenario: Table grid responsive on mobile
    Given I'm viewing on mobile device
    When the screen loads
    Then the grid adapts to mobile size
    And tables are in 2-3 column layout
    And table cards remain readable
    And no horizontal scrolling
    And buttons are touch-friendly
    And restaurant can manage orders on phone

  Scenario: Print table layout/map
    Given I'm viewing the table grid
    When I click "Print" button
    Then a printable view is generated showing:
      | Element | Included |
      | Section layout | yes |
      | Table positions | yes |
      | Current status | yes |
      | Order amounts | yes |
    And printout helps visualize restaurant
    And useful for training or reference

  Scenario: Export table data
    Given I'm viewing the table grid
    When I click "Export" (if supported)
    And I choose CSV or Excel format
    Then the data is downloaded:
      | Column | Content |
      | Table | ID |
      | Section | Name |
      | Status | VACANT/OCCUPIED |
      | Order | Amount |
      | Pending | Count |
    And data can be analyzed in spreadsheet

  Scenario: Settings for table display
    Given I'm viewing the table grid
    When I access display settings (if supported)
    Then I can configure:
      - Show/hide capacity
      - Show/hide amounts
      - Sort by section/name/status
      - Color scheme (standard/colorblind friendly)
    And improves personalization

  Scenario: Table occupancy summary
    Given multiple tables with mixed status
    When I look at the screen
    Then a summary shows:
      | Metric | Display |
      | Total Tables | 20 |
      | Occupied | 12 |
      | Vacant | 8 |
      | Occupancy % | 60% |
    And helps understand restaurant load

  Scenario: Handle no tables scenario
    Given the restaurant has no tables configured
    When I navigate to /orders/manage
    Then I see message: "No tables configured"
    And a link to "Configure Tables"
    And application remains usable

  Scenario: Performance with many tables
    Given a large restaurant with 100+ tables
    When the screen loads
    Then the page loads quickly
    And no lag or slowness
    And all tables are visible with pagination or virtual scrolling
    And scrolling is smooth

  Scenario: Table state consistency
    Given I'm viewing the table grid
    When external changes occur (other users, auto-save, etc)
    Then table data stays consistent
    And no duplicate orders shown
    And all amounts calculate correctly
    And state always matches database
