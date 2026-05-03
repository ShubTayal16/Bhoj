# Bhoj Development Guide

## Architecture Overview

### Technology Stack
- **Frontend**: Next.js 16 (App Router) + React 19 + TypeScript
- **Backend**: Next.js API Routes + TypeScript
- **Database**: PostgreSQL + Prisma ORM
- **Styling**: Tailwind CSS + Shadcn/ui Components
- **State Management**: Zustand
- **Forms**: React Hook Form
- **Real-time**: Socket.io (WebSocket)
- **HTTP Client**: Axios
- **Type Safety**: TypeScript + Zod for validation

### Architectural Patterns

#### 1. API Design
```
/api/{resource}/{action}
- /api/auth/login (POST)
- /api/orders (GET, POST)
- /api/orders/{id} (GET, PUT, PATCH, DELETE)
- /api/menu/categories (GET, POST)
```

#### 2. State Management (Zustand)
```typescript
// Store location: src/store/{feature}.ts
const useStore = create<StoreType>((set) => ({
  state: initialValue,
  action: () => set({ state: newValue }),
}))
```

#### 3. Component Structure
```
src/components/
├── ui/              # Reusable base components
├── layout/          # Page layout components
├── {feature}/       # Feature-specific components
└── ...
```

#### 4. Type Safety
- All API responses typed with TypeScript interfaces
- Prisma generates types from schema
- Input validation with Zod schemas

---

## Coding Standards

### TypeScript
- Strict mode enabled in `tsconfig.json`
- Use interfaces over types (except for unions)
- Export types from `src/types/index.ts`

### File Naming
- Components: PascalCase (e.g., `TableCard.tsx`)
- Utilities: camelCase (e.g., `formatCurrency.ts`)
- Types: PascalCase (e.g., `OrderResponse.ts`)
- Stores: camelCase with `use` prefix (e.g., `useOrderStore.ts`)

### Component Examples

**Server Component** (default):
```typescript
// src/app/orders/page.tsx
export default async function OrdersPage() {
  const orders = await fetchOrders()
  return <OrderList orders={orders} />
}
```

**Client Component** (interactive):
```typescript
// src/components/OrderForm.tsx
'use client'

import { useState } from 'react'

export default function OrderForm() {
  const [items, setItems] = useState([])
  return <form>...</form>
}
```

### API Route Pattern

```typescript
// src/app/api/orders/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { createSuccessResponse, createErrorResponse } from '@/lib/utils/api'

export async function GET(req: NextRequest) {
  try {
    // Authorization check
    const token = req.headers.get('authorization')
    if (!token) {
      return NextResponse.json(
        createErrorResponse(401, 'Unauthorized'),
        { status: 401 }
      )
    }

    // Business logic
    const data = await prisma.order.findMany()

    // Response
    return NextResponse.json(createSuccessResponse(data))
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json(
      createErrorResponse(500, 'Internal server error'),
      { status: 500 }
    )
  }
}
```

### Store Example

```typescript
// src/store/order.ts
import { create } from 'zustand'
import { OrderItemDetail } from '@/types'

interface OrderStore {
  items: OrderItemDetail[]
  addItem: (item: OrderItemDetail) => void
  removeItem: (itemId: string) => void
}

export const useOrderStore = create<OrderStore>((set) => ({
  items: [],
  addItem: (item) =>
    set((state) => ({
      items: [...state.items, item],
    })),
  removeItem: (itemId) =>
    set((state) => ({
      items: state.items.filter((i) => i.menuItemId !== itemId),
    })),
}))
```

---

## Database Development

### Prisma Setup

**View Database**:
```bash
npx prisma studio
```

**Create Migration**:
```bash
npx prisma migrate dev --name add_new_model
```

**Reset Database** (development only):
```bash
npx prisma migrate reset
```

### Schema Patterns

```prisma
// Example model with relations
model Order {
  id            String   @id @default(cuid())
  orderId       String   @unique
  restaurantId  String   // Foreign key
  items         OrderItem[] // One-to-many
  bill          Bill? // One-to-one
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  // Index for better query performance
  @@index([restaurantId])
  @@index([createdAt])
  
  // Unique constraint
  @@unique([restaurantId, orderId])
}
```

### Query Examples

```typescript
// src/app/api/orders/route.ts
import { prisma } from '@/lib/db/prisma'

// Create
const order = await prisma.order.create({
  data: {
    orderId: generateOrderId(),
    restaurantId: 'rest_123',
    customerId: 'cust_456',
    items: {
      create: [
        {
          menuItemId: 'item_789',
          quantity: 2,
          basePrice: 300,
        },
      ],
    },
  },
  include: { items: true },
})

// Read
const orders = await prisma.order.findMany({
  where: { restaurantId: 'rest_123' },
  include: { items: true, bill: true },
  take: 10,
  skip: 0,
  orderBy: { createdAt: 'desc' },
})

// Update
const updated = await prisma.order.update({
  where: { id: 'order_123' },
  data: { status: 'COMPLETED' },
})

// Delete
await prisma.order.delete({
  where: { id: 'order_123' },
})
```

---

## Feature Development Workflow

### 1. Database Schema
- Add/modify Prisma model in `prisma/schema.prisma`
- Create migration: `npx prisma migrate dev`
- Review migration in `prisma/migrations/`

### 2. Types
- Create TypeScript interfaces in `src/types/index.ts`
- Define API request/response types

### 3. API Routes
- Create route handler in `src/app/api/{resource}/route.ts`
- Or route handler with ID: `src/app/api/{resource}/[id]/route.ts`
- Implement GET, POST, PUT, PATCH, DELETE as needed

### 4. State Management
- Create store in `src/store/{feature}.ts` if needed
- Use Zustand for client-side state

### 5. Components
- Create reusable components in `src/components/{feature}/`
- Use shadcn/ui components as building blocks

### 6. Pages
- Create page in `src/app/{feature}/page.tsx`
- Use server components by default
- Mark components with `'use client'` only when needed

### 7. Testing
- Write tests for complex logic
- Test API endpoints with Postman/curl

---

## Common Tasks

### Add a New API Endpoint

1. **Create route handler**:
```typescript
// src/app/api/reservations/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'

export async function POST(req: NextRequest) {
  const data = await req.json()
  const reservation = await prisma.reservation.create({
    data: {
      ...data,
      restaurantId: req.headers.get('x-restaurant-id') || '',
    },
  })
  return NextResponse.json(reservation, { status: 201 })
}
```

2. **Call from client**:
```typescript
fetch('/api/reservations', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-restaurant-id': restaurantId,
  },
  body: JSON.stringify(data),
})
```

### Add a New Component

1. **Create component file**:
```typescript
// src/components/tables/TableCard.tsx
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface TableCardProps {
  tableNumber: number
  status: 'VACANT' | 'OCCUPIED' | 'RESERVED'
  onClick: () => void
}

export function TableCard({ tableNumber, status, onClick }: TableCardProps) {
  return (
    <Card onClick={onClick} className={`cursor-pointer ${statusClass}`}>
      <div className="p-4">
        <h3 className="text-lg font-bold">T-{tableNumber}</h3>
        <p className="text-sm uppercase">{status}</p>
      </div>
    </Card>
  )
}
```

2. **Use in page**:
```typescript
import { TableCard } from '@/components/tables/TableCard'

export default function TablesPage() {
  return (
    <div className="grid grid-cols-4 gap-4">
      {tables.map((table) => (
        <TableCard key={table.id} {...table} onClick={() => {}} />
      ))}
    </div>
  )
}
```

### Add Form Validation

```typescript
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const orderSchema = z.object({
  tableId: z.string().min(1, 'Table is required'),
  items: z.array(z.object({
    menuItemId: z.string(),
    quantity: z.number().min(1),
  })),
})

type OrderFormData = z.infer<typeof orderSchema>

export function OrderForm() {
  const { register, handleSubmit, errors } = useForm<OrderFormData>({
    resolver: zodResolver(orderSchema),
  })

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input {...register('tableId')} />
      {errors.tableId && <p>{errors.tableId.message}</p>}
    </form>
  )
}
```

---

## Performance Optimization

### Database
- Use indexes for frequently queried fields
- Use `select` to fetch only needed columns
- Use pagination for list endpoints
- Use `include`/`select` efficiently in queries

### Frontend
- Use dynamic imports for heavy components
- Implement suspense for loading states
- Use memoization for expensive computations
- Optimize images

### API
- Implement response caching
- Use compression
- Implement rate limiting
- Pagination for large datasets

---

## Deployment Preparation

### Before Production

1. **Security**:
   - Change all default secrets
   - Enable HTTPS/SSL
   - Setup firewall rules
   - Implement rate limiting

2. **Database**:
   - Setup automated backups
   - Enable connection pooling
   - Monitor performance
   - Setup alerts

3. **Application**:
   - Run production build: `npm run build`
   - Test error handling
   - Setup error logging
   - Setup monitoring

4. **Testing**:
   - Manual testing of critical flows
   - Load testing
   - Security audit

---

## Debugging

### Enable Debug Mode
```typescript
// src/lib/db/prisma.ts
const prisma = new PrismaClient({
  log: ['query', 'warn', 'error'], // Show all queries
})
```

### API Debuggin
```bash
# Test API endpoint
curl -X GET http://localhost:3000/api/orders \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Browser DevTools
- Use Network tab to inspect API calls
- Use React DevTools to inspect state
- Use Console for error messages

---

## Resources

- [Next.js Docs](https://nextjs.org/docs)
- [Prisma Docs](https://www.prisma.io/docs/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Zustand Docs](https://github.com/pmndrs/zustand)

---

**Happy coding! 🚀**
