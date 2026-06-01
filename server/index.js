import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import nodemailer from 'nodemailer'
import pg from 'pg'
import { z } from 'zod'
import { attachAuthRoutes, initAuth } from './auth.js'

const { Pool } = pg
const app = express()
const port = process.env.PORT || 5001
const databaseUrl = process.env.DATABASE_URL

const dbPool = databaseUrl
  ? new Pool({
      connectionString: databaseUrl,
      ssl: { rejectUnauthorized: false },
    })
  : null

app.use(cors())
app.use(express.json({ limit: '2mb' }))

attachAuthRoutes(app, dbPool)

const smtpSchema = z.object({
  host: z.string().min(1, 'SMTP host is required'),
  port: z.number().int().min(1).max(65535),
  secure: z.boolean(),
  user: z.string().min(1, 'SMTP user is required'),
  pass: z.string().min(1, 'SMTP password is required'),
  fromName: z.string().min(1, 'From name is required'),
  fromEmail: z.email('Valid from email is required'),
  replyTo: z.email('Reply-to must be a valid email').optional().or(z.literal('')),
})

const sendOneSchema = z.object({
  smtp: smtpSchema,
  recipient: z.object({
    first_name: z.string().min(1),
    last_name: z.string().min(1),
    email: z.email(),
  }),
  renderedEmail: z.object({
    subject: z.string().min(1),
    html: z.string().min(1),
  }),
})

const uploadCustomersSchema = z.object({
  customers: z.array(
    z.object({
      first_name: z.string().min(1),
      last_name: z.string().min(1),
      email: z.email(),
    }),
  ),
})

const ensureCustomersTable = async () => {
  if (!dbPool) {
    throw new Error('DATABASE_URL is not set')
  }

  await dbPool.query(`
    CREATE TABLE IF NOT EXISTS customers (
      id BIGSERIAL PRIMARY KEY,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `)
}

app.post('/api/send-one', async (req, res) => {
  const parseResult = sendOneSchema.safeParse(req.body)
  if (!parseResult.success) {
    const details = parseResult.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }))

    return res.status(400).json({
      message: 'Invalid request payload',
      errors: parseResult.error.flatten(),
      details,
    })
  }

  const { smtp, recipient, renderedEmail } = parseResult.data

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
    })

    await transporter.sendMail({
      from: `"${smtp.fromName}" <${smtp.fromEmail}>`,
      to: recipient.email,
      replyTo: smtp.replyTo || undefined,
      subject: renderedEmail.subject,
      html: renderedEmail.html,
    })

    return res.json({ success: true })
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to send email',
    })
  }
})

app.post('/api/customers/upload', async (req, res) => {
  if (!dbPool) {
    return res.status(500).json({
      message: 'DATABASE_URL is not set',
    })
  }

  const parseResult = uploadCustomersSchema.safeParse(req.body)
  if (!parseResult.success) {
    const details = parseResult.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }))

    return res.status(400).json({
      message: 'Invalid upload payload',
      details,
    })
  }

  const { customers } = parseResult.data

  try {
    await ensureCustomersTable()
    const savedCustomers = []

    for (const customer of customers) {
      const result = await dbPool.query(
        `
          INSERT INTO customers (first_name, last_name, email, updated_at)
          VALUES ($1, $2, $3, NOW())
          ON CONFLICT (email)
          DO UPDATE SET
            first_name = EXCLUDED.first_name,
            last_name = EXCLUDED.last_name,
            updated_at = NOW()
          RETURNING id, first_name, last_name, email, created_at, updated_at
        `,
        [customer.first_name, customer.last_name, customer.email],
      )

      savedCustomers.push(result.rows[0])
    }

    return res.json({
      success: true,
      count: savedCustomers.length,
      customers: savedCustomers,
    })
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to save customers',
    })
  }
})

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

app.get('/api/db/health', async (_req, res) => {
  if (!dbPool) {
    return res.status(500).json({
      ok: false,
      message: 'DATABASE_URL is not set',
    })
  }

  try {
    const result = await dbPool.query('SELECT NOW() AS now')
    return res.json({
      ok: true,
      now: result.rows[0]?.now,
    })
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error instanceof Error ? error.message : 'DB connection failed',
    })
  }
})

async function start() {
  if (dbPool) {
    try {
      await initAuth(dbPool)
    } catch (err) {
      console.error('Failed to initialize auth schema / seed:', err)
      process.exit(1)
    }
  }

  app.listen(port, () => {
    console.log(`API running on http://localhost:${port}`)
    if (!databaseUrl) {
      console.warn('DATABASE_URL is missing. DB endpoints will fail.')
    }
  })
}

void start()
