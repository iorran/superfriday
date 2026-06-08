/**
 * MongoDB Database Client
 * Uses mongodb driver for database operations
 * Compatible with MongoDB Atlas from Vercel
 *
 * Uses a global singleton to survive Next.js hot reloads and Vercel
 * Fluid Compute instance reuse, preventing MongoTopologyClosedError.
 */

import { MongoClient, Db } from 'mongodb'

const databaseUrl = process.env.MONGODB_URI || process.env.DATABASE_URL

if (!databaseUrl) {
  throw new Error('MONGODB_URI or DATABASE_URL environment variable is required')
}

declare global {
  var _mongoClient: MongoClient | undefined
  var _mongoConnectPromise: Promise<MongoClient> | undefined
}

const clientOptions = {
  maxPoolSize: 10,
  minPoolSize: 2,
  maxIdleTimeMS: 30000,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  connectTimeoutMS: 10000,
}

const dbName = databaseUrl!.split('/').pop()?.split('?')[0] || 'superfriday'

/**
 * Single shared MongoClient (global singleton). Survives Next.js hot reloads
 * and Vercel Fluid Compute instance reuse. Reused by Better Auth too, so the
 * whole app holds ONE connection pool — avoids exhausting the Atlas connection
 * limit, which is what triggers MongoTopologyClosedError.
 */
const getClient = (): MongoClient => {
  if (!global._mongoClient) {
    global._mongoClient = new MongoClient(databaseUrl!, clientOptions)
  }
  return global._mongoClient
}

/**
 * Synchronous Db handle. The driver lazily connects on the first operation,
 * so this is safe to pass to adapters that need a Db at module init
 * (e.g. Better Auth's mongodbAdapter).
 */
export const getDbSync = (): Db => getClient().db(dbName)

/**
 * Get MongoDB database instance.
 * Awaits a cached connect promise so concurrent callers share one client.
 * Driver's topology monitor handles reconnects.
 */
export const getDatabase = async (): Promise<Db> => {
  const client = getClient()
  if (!global._mongoConnectPromise) {
    global._mongoConnectPromise = client.connect().catch((err) => {
      // Clear so next call retries instead of caching the rejection
      global._mongoConnectPromise = undefined
      throw err
    })
    global._mongoConnectPromise.then(() =>
      console.log(`MongoDB connected (${process.env.NODE_ENV})`)
    )
  }

  await global._mongoConnectPromise
  return client.db(dbName)
}
