/**
 * Run once (or anytime) to create auth tables and seed the first admin from env.
 * Usage: npm run db:init
 * Requires: DATABASE_URL, JWT_SECRET (for consistency), ADMIN_EMAIL, ADMIN_PASSWORD for seed.
 */
import 'dotenv/config'
import pg from 'pg'
import { ensureAuthSchema, seedAdminFromEnv } from '../server/auth.js'

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
  console.error('DATABASE_URL is not set.')
  process.exit(1)
}

const pool = new pg.Pool({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
})

try {
  await ensureAuthSchema(pool)
  await seedAdminFromEnv(pool)
  console.log('Database auth schema ready and admin seed attempted.')
} catch (err) {
  console.error(err)
  process.exit(1)
} finally {
  await pool.end()
}
