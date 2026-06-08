/**
 * Better Auth Server Configuration
 * Server-side authentication setup and utilities
 */

import { betterAuth } from 'better-auth'
import { mongodbAdapter } from 'better-auth/adapters/mongodb'
import { headers } from 'next/headers'
import { getDbSync } from './db'

const baseURL = process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_BETTER_AUTH_URL
if (!baseURL || baseURL.trim() === '') {
  throw new Error('BETTER_AUTH_URL or NEXT_PUBLIC_BETTER_AUTH_URL environment variable is required and cannot be empty')
}

// Validate that baseURL is a valid absolute URL
try {
  new URL(baseURL)
} catch {
  throw new Error(`BETTER_AUTH_URL or NEXT_PUBLIC_BETTER_AUTH_URL must be a valid absolute URL (e.g., https://yourdomain.com). Got: ${baseURL}`)
}

if (!process.env.BETTER_AUTH_SECRET) {
  throw new Error('BETTER_AUTH_SECRET environment variable is required')
}

export const auth = betterAuth({
  database: mongodbAdapter(getDbSync()),
  emailAndPassword: {
    enabled: true,
  },
  baseURL,
  basePath: '/api/auth',
  secret: process.env.BETTER_AUTH_SECRET,
})

export type Session = typeof auth.$Infer.Session
export type User = typeof auth.$Infer.Session.user

/**
 * Get the current session on the server
 */
export const getSession = async () => {
  const headersList = await headers()
  const cookieHeader = headersList.get('cookie') || ''
  
  return await auth.api.getSession({
    headers: {
      cookie: cookieHeader,
    },
  })
}

/**
 * Get the current user on the server
 */
export const getCurrentUser = async () => {
  const session = await getSession()
  return session?.user || null
}

/**
 * Require authentication - throws error if not authenticated
 */
export const requireAuth = async () => {
  const session = await getSession()
  if (!session?.user) {
    throw new Error('Unauthorized')
  }
  return session
}




