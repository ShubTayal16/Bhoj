import { PrismaClient } from '../../generated/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'

const globalForPrisma = global as unknown as { prisma: PrismaClient }

// Create connection pool for PostgreSQL
const connectionString = process.env.DATABASE_URL
console.log('DATABASE_URL:', connectionString) // Log the connection string for debugging (be careful with sensitive info in production)
if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is not set')
}

console.log('[Prisma] Connecting to database:', connectionString.replace(/password:[^@]*@/, 'password:***@'))

const pool = new Pool({ 
  connectionString 
})

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    adapter: new PrismaPg( pool as any ), // Cast to any to satisfy PrismaClientOptions type
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
