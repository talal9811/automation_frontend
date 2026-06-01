import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'

const BCRYPT_ROUNDS = 12
const JWT_EXPIRES = process.env.JWT_EXPIRES_IN || '1h'

export async function ensureAuthSchema(pool) {
  if (!pool) return
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGSERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'user')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `)
  await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON users (lower(email));
  `)
}

function normalizeEmail(email) {
  return String(email ?? '').trim().toLowerCase()
}

export async function seedAdminFromEnv(pool) {
  if (!pool) return
  const email = normalizeEmail(process.env.ADMIN_EMAIL)
  const password = process.env.ADMIN_PASSWORD
  if (!email || !password) {
    console.warn('[auth] ADMIN_EMAIL / ADMIN_PASSWORD not set — skipping admin seed.')
    return
  }

  const { rows } = await pool.query(`SELECT id FROM users WHERE role = 'admin' LIMIT 1`)
  if (rows.length > 0) {
    console.log('[auth] Admin user(s) already exist — skipping seed.')
    return
  }

  const password_hash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  await pool.query(
    `INSERT INTO users (email, password_hash, role, updated_at)
     VALUES ($1, $2, 'admin', NOW())`,
    [email, password_hash],
  )
  console.log(`[auth] Seeded initial admin: ${email}`)
}

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET must be set (min 16 characters) for authentication.')
  }
  return secret
}

export async function hashPassword(plain) {
  return bcrypt.hash(plain, BCRYPT_ROUNDS)
}

export async function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash)
}

export function signAccessToken(user) {
  const secret = getJwtSecret()
  return jwt.sign(
    {
      sub: String(user.id),
      email: user.email,
      role: user.role,
    },
    secret,
    { expiresIn: JWT_EXPIRES },
  )
}

export function verifyAccessToken(token) {
  const secret = getJwtSecret()
  return jwt.verify(token, secret)
}

export function attachAuthMiddleware(pool) {
  return function requireAuth(req, res, next) {
    if (!pool) {
      return res.status(503).json({ message: 'Database not configured' })
    }
    const header = req.headers.authorization
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Unauthorized' })
    }
    const token = header.slice(7).trim()
    if (!token) {
      return res.status(401).json({ message: 'Unauthorized' })
    }
    try {
      const payload = verifyAccessToken(token)
      req.authUser = {
        id: Number(payload.sub),
        email: payload.email,
        role: payload.role,
      }
      if (!Number.isFinite(req.authUser.id) || !['admin', 'user'].includes(req.authUser.role)) {
        return res.status(401).json({ message: 'Invalid token payload' })
      }
      next()
    } catch {
      return res.status(401).json({ message: 'Invalid or expired token' })
    }
  }
}

export function requireAdmin(req, res, next) {
  if (req.authUser?.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' })
  }
  next()
}

export function requireUser(req, res, next) {
  if (req.authUser?.role !== 'user') {
    return res.status(403).json({ message: 'User access required' })
  }
  next()
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
})

export function attachAuthRoutes(app, pool) {
  const requireAuth = attachAuthMiddleware(pool)

  app.post('/api/auth/login', async (req, res) => {
    if (!pool) {
      return res.status(503).json({ message: 'Database not configured' })
    }
    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({ message: 'Invalid email or password format', details: parsed.error.flatten() })
    }
    const email = normalizeEmail(parsed.data.email)
    const { password } = parsed.data
    try {
      const { rows } = await pool.query(
        `SELECT id, email, password_hash, role FROM users WHERE lower(email) = $1 LIMIT 1`,
        [email],
      )
      const user = rows[0]
      if (!user) {
        return res.status(401).json({ message: 'Invalid email or password' })
      }
      const ok = await verifyPassword(password, user.password_hash)
      if (!ok) {
        return res.status(401).json({ message: 'Invalid email or password' })
      }
      const token = signAccessToken({ id: user.id, email: user.email, role: user.role })
      const decoded = jwt.decode(token)
      const expSec = decoded && typeof decoded === 'object' && 'exp' in decoded ? Number(decoded.exp) : null
      return res.json({
        token,
        expiresAt: expSec ? new Date(expSec * 1000).toISOString() : null,
        expiresInSeconds: expSec ? Math.max(0, expSec - Math.floor(Date.now() / 1000)) : null,
        user: { id: user.id, email: user.email, role: user.role },
      })
    } catch (err) {
      console.error('[auth] login', err)
      if (err instanceof Error && err.message.includes('JWT_SECRET')) {
        return res.status(500).json({ message: 'Server misconfiguration: JWT_SECRET' })
      }
      return res.status(500).json({ message: err instanceof Error ? err.message : 'Login failed' })
    }
  })

  app.get('/api/auth/me', requireAuth, async (req, res) => {
    try {
      const { rows } = await pool.query(
        `SELECT id, email, role, created_at, updated_at FROM users WHERE id = $1 LIMIT 1`,
        [req.authUser.id],
      )
      const user = rows[0]
      if (!user) {
        return res.status(401).json({ message: 'User no longer exists' })
      }
      return res.json({
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          createdAt: user.created_at,
          updatedAt: user.updated_at,
        },
      })
    } catch (err) {
      console.error('[auth] me', err)
      return res.status(500).json({ message: 'Failed to load profile' })
    }
  })

  app.post('/api/auth/change-password', requireAuth, async (req, res) => {
    const raw = req.body && typeof req.body === 'object' ? req.body : {}
    const merged = {
      currentPassword: raw.currentPassword ?? raw.current_password,
      newPassword: raw.newPassword ?? raw.new_password,
    }
    const parsed = changePasswordSchema.safeParse(merged)
    if (!parsed.success) {
      return res.status(400).json({ message: 'Invalid payload', details: parsed.error.flatten() })
    }
    const { currentPassword, newPassword } = parsed.data
    try {
      const { rows } = await pool.query(`SELECT id, password_hash FROM users WHERE id = $1 LIMIT 1`, [
        req.authUser.id,
      ])
      const user = rows[0]
      if (!user) {
        return res.status(404).json({ message: 'User not found' })
      }
      const ok = await verifyPassword(currentPassword, user.password_hash)
      if (!ok) {
        return res.status(400).json({ message: 'Current password is incorrect' })
      }
      const newHash = await hashPassword(newPassword)
      await pool.query(`UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`, [
        newHash,
        req.authUser.id,
      ])
      return res.json({ message: 'Password updated successfully' })
    } catch (err) {
      console.error('[auth] change-password', err)
      return res.status(500).json({ message: 'Failed to update password' })
    }
  })

  app.get('/api/admin/users', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const { rows } = await pool.query(
        `SELECT id, email, role, created_at, updated_at FROM users ORDER BY created_at ASC`,
      )
      return res.json({ users: rows })
    } catch (err) {
      console.error('[auth] list users', err)
      return res.status(500).json({ message: 'Failed to list users' })
    }
  })

  app.post('/api/admin/users', requireAuth, requireAdmin, async (req, res) => {
    const parsed = createUserSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({ message: 'Invalid payload', details: parsed.error.flatten() })
    }
    const email = normalizeEmail(parsed.data.email)
    const password_hash = await hashPassword(parsed.data.password)
    try {
      const { rows } = await pool.query(
        `INSERT INTO users (email, password_hash, role, updated_at)
         VALUES ($1, $2, 'user', NOW())
         RETURNING id, email, role, created_at, updated_at`,
        [email, password_hash],
      )
      return res.status(201).json({ user: rows[0] })
    } catch (err) {
      if (err && typeof err === 'object' && 'code' in err && err.code === '23505') {
        return res.status(409).json({ message: 'A user with this email already exists' })
      }
      console.error('[auth] create user', err)
      return res.status(500).json({ message: 'Failed to create user' })
    }
  })

  app.delete('/api/admin/users/:id', requireAuth, requireAdmin, async (req, res) => {
    const id = Number(req.params.id)
    if (!Number.isFinite(id)) {
      return res.status(400).json({ message: 'Invalid user id' })
    }
    if (id === req.authUser.id) {
      return res.status(400).json({ message: 'You cannot delete your own account' })
    }
    try {
      const { rowCount } = await pool.query(`DELETE FROM users WHERE id = $1 AND role = 'user'`, [id])
      if (rowCount === 0) {
        return res.status(404).json({ message: 'User not found or cannot delete admin' })
      }
      return res.json({ message: 'User deleted' })
    } catch (err) {
      console.error('[auth] delete user', err)
      return res.status(500).json({ message: 'Failed to delete user' })
    }
  })
}

export async function initAuth(pool) {
  if (!pool) return
  await ensureAuthSchema(pool)
  await seedAdminFromEnv(pool)
}
