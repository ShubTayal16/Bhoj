# Bhoj - Setup & Deployment Guide

## Quick Start (Development)

### Prerequisites
- Node.js 18+
- PostgreSQL 12+
- npm or yarn

### Step 1: Install Dependencies
```bash
cd ~/bhoj
npm install
```

### Step 2: Setup PostgreSQL Database
```bash
# Create PostgreSQL user (if not exists)
createuser -P bhoj_user
# When prompted, set password

# Create database
createdb -U bhoj_user bhoj_db
```

### Step 3: Configure Environment Variables
```bash
# Copy .env.example to .env
cp .env.example .env

# Edit .env and update:
DATABASE_URL="postgresql://bhoj_user:your_password@localhost:5432/bhoj_db"
JWT_SECRET="your-super-secret-key-min-32-chars"
```

### Step 4: Setup Database Schema
```bash
# Run Prisma migrations
npx prisma migrate dev --name init

# Generate Prisma Client
npx prisma generate
```

### Step 5: Start Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Database Setup Details

### PostgreSQL Installation

**macOS (Homebrew):**
```bash
brew install postgresql@15
brew services start postgresql@15
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt-get install postgresql postgresql-contrib
sudo service postgresql start
```

**Windows:**
Download installer from [postgresql.org](https://www.postgresql.org/download/windows/)

### Create Database& User
```bash
psql -U postgres

-- Inside psql:
CREATE USER bhoj_user WITH PASSWORD 'bhoj_password';
CREATE DATABASE bhoj_db OWNER bhoj_user;
GRANT ALL PRIVILEGES ON DATABASE bhoj_db TO bhoj_user;
\q
```

### Verify Connection
```bash
psql -U bhoj_user -d bhoj_db -h localhost
```

---

## Project Structure

```
bhoj/
├── src/
│   ├── app/                           # Next.js App Router
│   │   ├── api/                      # API endpoints
│   │   ├── auth/                     # Authentication pages
│   │   ├── setup/                    # Setup wizard
│   │   ├── dashboard/                # Main dashboard
│   │   └── layout.tsx                # Root layout
│   ├── components/                    # React components
│   │   ├── ui/                       # Base UI components
│   │   ├── layout/                   # Layout components
│   │   ├── tables/                   # Table components
│   │   ├── orders/                   # Order components
│   │   └── menu/                     # Menu components
│   ├── lib/                          # Utilities
│   │   ├── auth/                     # Auth utilities
│   │   ├── db/                       # DB utilities
│   │   └── utils/                    # Helper functions
│   ├── store/                        # Zustand stores
│   ├── hooks/                        # Custom hooks
│   ├── middleware/                   # Middleware
│   ├── types/                        # TypeScript types
│   └── services/                     # API services
├── prisma/
│   ├── schema.prisma                 # Database schema
│   └── migrations/                   # DB migrations
└── package.json                      # Dependencies
```

---

## First Time Setup

### 1. Create Your Restaurant
1. Go to [http://localhost:3000](http://localhost:3000)
2. Click "Setup New Restaurant"
3. Fill in restaurant details:
   - Restaurant name
   - Contact information
   - Owner details
   - Set password
4. Click "Complete Setup"

### 2. Login
1. Go to [http://localhost:3000/auth/login](http://localhost:3000/auth/login)
2. Use your restaurant ID and owner email/password
3. You'll be redirected to the dashboard

### 3. Setup Menu
1. From dashboard, go to Menu Management
2. Create categories (e.g., "Appetizers", "Main Course")
3. Add menu items with:
   - Item name
   - Price
   - Preparation time
   - Variations (optional)
   - Description

### 4. Setup Restaurant Layout
1. Go to Restaurant Settings
2. Create sections (e.g., "AC", "Non-AC", "Garden")
3. Add tables to each section
4. Set seating capacity

### 5. Create Staff Accounts
1. Go to User Management
2. Invite staff with roles:
   - Manager
   - Waiter
   - Kitchen Staff

---

## API Endpoints Overview

### Authentication
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user

### Restaurant
- `GET /api/restaurants?id={restaurantId}` - Get restaurant details
- `POST /api/restaurants` - Create new restaurant

### Orders
- `GET /api/orders?restaurantId={id}` - Get orders
- `POST /api/orders` - Create order
- `PUT /api/orders/{orderId}` - Update order
- `POST /api/orders/{orderId}/bills` - Create bill

### Menu
- `GET /api/menu/categories?restaurantId={id}` - Get menu categories
- `POST /api/menu/categories` - Create category
- `GET /api/menu/items?restaurantId={id}` - Get menu items
- `POST /api/menu/items` - Create menu item

### Tables
- `GET /api/tables?restaurantId={id}` - Get tables
- `POST /api/tables` - Create table
- `PATCH /api/tables/{tableId}` - Update table status

---

## Environment Variables

### Development (.env)
```env
# Database
DATABASE_URL="postgresql://bhoj_user:password@localhost:5432/bhoj_db"

# Authentication
JWT_SECRET="your-min-32-char-secret-key"
JWT_EXPIRE_IN="7d"

# Server
NEXT_PUBLIC_API_URL="http://localhost:3000"
NEXT_PUBLIC_SOCKET_URL="http://localhost:3000"

# File Upload
UPLOAD_DIR="./public/uploads"
MAX_FILE_SIZE=5242880

# App
APP_NAME="Bhoj"
NODE_ENV="development"
```

### Production (.env.production)
```env
DATABASE_URL="postgresql://prod_user:strong_password@prod_host:5432/bhoj_prod"
JWT_SECRET="your-production-secret-key-min-32-chars"
NEXT_PUBLIC_API_URL="https://your-domain.com"
NEXT_PUBLIC_SOCKET_URL="https://your-domain.com"
NODE_ENV="production"
```

---

## Development Commands

```bash
# Start dev server
npm run dev

# Build for production
npm run build

# Run production build
npm run start

# Run linter
npm run lint

# View database (Prisma Studio)
npx prisma studio

# Create database migration
npx prisma migrate dev --name migration_name

# Reset database (⚠️ WARNING: Deletes all data)
npx prisma migrate reset

# Generate Prisma Client
npx prisma generate
```

---

## Troubleshooting

### Database Connection Issues

**Error: "Error: connect ECONNREFUSED 127.0.0.1:5432"**
- PostgreSQL is not running
- Solution: Start PostgreSQL (`brew services start postgresql@15`)

**Error: "role "bhoj_user" does not exist"**
- User not created in PostgreSQL
- Solution: Run user creation commands above

### Migration Issues

**Error: "Prisma Client was already generated"**
```bash
rm -rf src/generated
npx prisma generate
```

**Error: "Migration is out of sync"**
```bash
npx prisma migrate resolve --rolled-back migration_name
```

### Build Errors

**Error: "Module not found"**
```bash
rm -rf node_modules
npm install
```

**Error: "Type definitions missing"**
```bash
npm install --save-dev typescript
npx tsc --init
```

---

## Docker Deployment

### Build Docker Image
```bash
docker build -f docker/Dockerfile -t bhoj:latest .
```

### Run Container
```bash
docker run -d \
  -p 3000:3000 \
  -e DATABASE_URL="postgresql://..." \
  -e JWT_SECRET="..." \
  --name bhoj \
  bhoj:latest
```

### Docker Compose
```bash
docker-compose up -d
```

---

## Production Deployment

See [PRODUCTION.md](./PRODUCTION.md) for detailed production deployment instructions.

---

## Security Checklist

- [ ] Change default JWT_SECRET
- [ ] Use strong database passwords
- [ ] Enable HTTPS/SSL certificates
- [ ] Setup firewall rules
- [ ] Enable database backups
- [ ] Use environment-specific configs
- [ ] Implement rate limiting
- [ ] Setup monitoring and logging

---

## Support & Resources

- Documentation: [README.md](./README.md)
- Issues: GitHub Issues
- Contact: support@bhojapp.com

---

**Happy hosting! 🚀**
