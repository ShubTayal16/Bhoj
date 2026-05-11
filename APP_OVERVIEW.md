# Bhoj - Application Overview

## 🎯 Project Purpose

**Bhoj** is a comprehensive restaurant management system designed for small to medium-sized restaurants. It enables efficient management of orders, menus, tables, and staff operations with real-time synchronization.

---

## 📋 Core Features

### 1. **Order Management**

- Create and manage customer orders per table
- Real-time order tracking with WebSocket synchronization
- Auto-save functionality (10-second debounced batching)
- Draft order persistence for multi-staff environments
- Order settlement and bill generation
- KOT (Kitchen Order Ticket) printing

### 2. **Menu Management**

- Organize menu items by categories
- Support for menu item variations
- Menu import/export functionality
- Dynamic menu updates across all staff terminals

### 3. **Table Management**

- Organize tables by sections/areas
- Real-time table status tracking
- Table occupancy management
- Reservation system

### 4. **Staff & Authentication**

- User authentication with JWT tokens
- Role-based access control
- Session management via secure cookies
- Multi-terminal support

### 5. **Reporting & Analytics**

- Bill/Invoice generation
- Order history tracking
- KOT printing for kitchen

---

## 🏗️ Architecture

### Technology Stack

| Component                   | Technology                         |
| --------------------------- | ---------------------------------- |
| **Frontend**                | Next.js 16 + React 19 + TypeScript |
| **Backend**                 | Next.js API Routes + TypeScript    |
| **Database**                | PostgreSQL + Prisma ORM            |
| **Styling**                 | Tailwind CSS + Shadcn/ui           |
| **State Management**        | Zustand                            |
| **Real-time Communication** | Socket.io (WebSocket)              |
| **Forms & Validation**      | React Hook Form + Zod              |
| **HTTP Client**             | Axios                              |

### Data Models

- **Users**: Authentication & role management
- **Restaurants**: Multi-tenant support
- **RestaurantSections**: Table grouping (bar, dining, lounge, etc.)
- **RestaurantTables**: Individual table tracking
- **MenuCategories**: Menu organization
- **MenuItems** & **MenuItemVariations**: Item pricing & variants
- **Orders**: Customer orders with items
- **OrderItems** & **OrderItemVariations**: Order-item mapping
- **Bills** & **Payments**: Transaction tracking
- **KOTHistory**: Kitchen order tracking
- **OfflineSync**: Offline-first data synchronization
- **Reservations**: Table booking system

---

## 🔄 Key Workflows

### Order Creation Flow

1. Staff selects table
2. Opens menu via MenuGrid component
3. Selects items with variations/quantities
4. Items added to order store (auto-save triggered)
5. After 10 seconds of inactivity → API saves to DB
6. WebSocket broadcasts update to all staff
7. Staff updates order (add/remove items, apply discounts)
8. Order settlement → Bill generation → Payment

### State Synchronization

- **Local State**: Zustand stores (order, menu, restaurant, table, auth)
- **Database Sync**: 10s debounced auto-save via `/api/orders/auto-save`
- **Real-time Broadcast**: WebSocket events update all connected clients
- **Offline Support**: OfflineSync model for offline data persistence

---

## 📁 Project Structure

```
Bhoj/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/               # API routes
│   │   ├── auth/              # Auth pages
│   │   ├── dashboard/         # Dashboard page
│   │   ├── menu/              # Menu management
│   │   ├── orders/            # Order pages
│   │   ├── setup/             # Setup/onboarding
│   │   └── tables/            # Table management
│   ├── components/            # React components
│   │   ├── ui/                # Base components
│   │   ├── layout/            # Layout wrappers
│   │   ├── menu/              # Menu components
│   │   ├── orders/            # Order components
│   │   ├── tables/            # Table components
│   │   └── sections/          # Section components
│   ├── lib/                   # Utilities & helpers
│   │   ├── auth/              # JWT, cookies, password
│   │   ├── db/                # Prisma client
│   │   ├── websocket/         # Socket.io setup
│   │   └── utils/             # Common utilities
│   ├── store/                 # Zustand stores
│   ├── types/                 # TypeScript types
│   ├── hooks/                 # Custom React hooks
│   └── middleware/            # Auth middleware
├── prisma/                    # Database schema & migrations
└── public/                    # Static assets
```

---

## 🔌 API Endpoints

### Authentication

- `POST /api/auth/login` - User login

### Restaurants

- `GET/POST /api/restaurants` - Manage restaurants

### Sections

- `GET/POST /api/sections` - Manage table sections

### Tables

- `GET/POST /api/tables` - Manage tables

### Menu

- `GET/POST /api/menu-categories` - Menu categories
- `GET/POST /api/menu-items` - Menu items
- `POST /api/menu/export` - Export menu
- `POST /api/menu/import` - Import menu

### Orders

- `GET/POST /api/orders` - Create/list orders
- `GET/PUT/PATCH/DELETE /api/orders/{orderId}` - Manage orders
- `POST /api/orders/{orderId}/items` - Add items to order
- `POST /api/orders/{orderId}/cancel` - Cancel order
- `POST /api/orders/auto-save` - Auto-save order changes
- `POST /api/orders/settle` - Settle & close order

### WebSocket

- `GET /api/socket` - WebSocket endpoint for real-time updates

---

## 🎮 User Flows

### Flow 1: Restaurant Setup

1. Login with credentials
2. Create restaurant profile
3. Define table sections (bar, dining, lounge)
4. Create tables in each section
5. Setup menu categories & items

### Flow 2: Taking an Order

1. Select table from table view
2. Open menu/order entry page
3. Add menu items with quantities & variations
4. Apply discounts/service charges
5. Auto-saves every 10 seconds (invisible to user)
6. When ready, settle order → Generate bill → Process payment

### Flow 3: Real-time Staff Coordination

1. Staff A opens table order on terminal 1
2. Staff A adds items → Auto-saved to DB
3. Staff B's terminal auto-updates via WebSocket (no manual refresh)
4. Both see same order state in real-time
5. Prevents double-ordering and conflicts

---

## ⚙️ Development Commands

```bash
# Setup
npm install
npx prisma migrate dev

# Development
npm run dev                    # Start dev server

# Database
npx prisma studio             # Open Prisma data browser
npx prisma migrate dev         # Run migrations

# Build & Deploy
npm run build
npm start
```

---

## 🔐 Security Features

- JWT-based authentication
- Secure HTTP-only cookies
- Password hashing with bcrypt
- Input validation with Zod
- SQL injection prevention via Prisma ORM
- CORS configuration for API routes

---

## 📦 Key Dependencies

- `next@16` - React framework
- `react@19` - UI library
- `prisma@latest` - ORM
- `zustand` - State management
- `react-hook-form` - Form handling
- `zod` - Type validation
- `socket.io` - Real-time communication
- `axios` - HTTP client
- `tailwindcss` - Styling
- `shadcn/ui` - Component library

---

## 🚀 Future Enhancements (Phase 3+)

- ✅ Offline-first PWA support
- ✅ Mobile app (React Native)
- ✅ Advanced analytics & reporting
- ✅ Inventory management
- ✅ Staff performance tracking
- ✅ Multi-location support
- ✅ Payment gateway integration
- ✅ SMS/Email notifications
