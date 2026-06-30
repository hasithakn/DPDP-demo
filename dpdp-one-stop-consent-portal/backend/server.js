const express = require('express')
const cors = require('cors')
const mysql = require('mysql2/promise')
const { v4: uuidv4 } = require('uuid')

const app = express()
const PORT = process.env.PORT || 3001
const CONSENT_API_BASE = process.env.CONSENT_API_BASE || 'http://localhost:3000/api/v1'
const ORG_ID = process.env.ORG_ID || 'insurance-org'

app.use(cors())
app.use(express.json())

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'portal_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
})

// ── Schema + seed ─────────────────────────────────────────────────────────────

async function initDb() {
  for (let i = 0; i < 30; i++) {
    try {
      await pool.execute('SELECT 1')
      break
    } catch {
      console.log(`[DB] Waiting for MySQL (attempt ${i + 1}/30)...`)
      await new Promise(r => setTimeout(r, 2000))
      if (i === 29) throw new Error('Could not connect to MySQL after 30 attempts')
    }
  }

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS dpo (
      id           VARCHAR(36) NOT NULL PRIMARY KEY,
      name         TEXT,
      email        TEXT,
      designation  TEXT,
      organization TEXT
    )
  `)

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS users (
      username  VARCHAR(255) NOT NULL PRIMARY KEY,
      role      VARCHAR(50)  DEFAULT 'customer',
      name      TEXT,
      email     TEXT,
      phone     TEXT,
      password  TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `)

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS user_pii (
      username  VARCHAR(255) NOT NULL,
      pii_key   VARCHAR(255) NOT NULL,
      label     TEXT NOT NULL,
      value     TEXT NOT NULL,
      PRIMARY KEY (username, pii_key)
    )
  `)

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS grievances (
      id          VARCHAR(20)  NOT NULL PRIMARY KEY,
      userId      VARCHAR(255) DEFAULT '',
      customer    TEXT,
      subject     TEXT,
      description TEXT,
      submitted   TEXT,
      deadline    TEXT,
      status      VARCHAR(50)  DEFAULT 'Open',
      notes       TEXT
    )
  `)

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS data_processors (
      id             VARCHAR(36)  NOT NULL PRIMARY KEY,
      name           TEXT         NOT NULL,
      type           VARCHAR(100) DEFAULT 'Data Processor',
      callbackUrl    TEXT,
      callbackSecret TEXT,
      signedPayloads TINYINT(1)   DEFAULT 0,
      status         VARCHAR(50)  DEFAULT 'Active'
    )
  `)

  // Seed default DPO
  const [[{ n: dpoCount }]] = await pool.execute('SELECT COUNT(*) AS n FROM dpo')
  if (dpoCount === 0) {
    await pool.execute(
      'INSERT INTO dpo (id, name, email, designation, organization) VALUES (?, ?, ?, ?, ?)',
      [uuidv4(), 'Alex Jordan', 'alex.dpo@orginsurance.in', 'Data Protection Officer', 'Org Insurance'],
    )
  }

  // Seed admin user
  const [adminRows] = await pool.execute('SELECT username FROM users WHERE username = ?', ['admin'])
  if (adminRows.length === 0) {
    await pool.execute(
      "INSERT INTO users (username, role, name, email) VALUES ('admin', 'admin', 'Admin User', 'admin@orginsurance.in')",
    )
  }

  console.log('[DB] Schema ready')
}

// ── Grievances ────────────────────────────────────────────────────────────────

app.get('/api/grievances', async (req, res) => {
  try {
    const { userId } = req.query
    const [rows] = userId
      ? await pool.execute('SELECT * FROM grievances WHERE userId = ? ORDER BY submitted DESC', [userId])
      : await pool.execute('SELECT * FROM grievances ORDER BY submitted DESC')
    res.json(rows)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.post('/api/grievances', async (req, res) => {
  try {
    const [[{ n: count }]] = await pool.execute('SELECT COUNT(*) AS n FROM grievances')
    const id = `GRV-${String(count + 1).padStart(3, '0')}`
    const now = new Date().toISOString()
    const deadline = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString()

    const g = {
      id,
      userId: req.body.userId ?? '',
      customer: req.body.customer ?? '',
      subject: req.body.subject ?? '',
      description: req.body.description ?? '',
      submitted: now,
      deadline,
      status: 'Open',
      notes: '',
    }

    await pool.execute(
      'INSERT INTO grievances (id, userId, customer, subject, description, submitted, deadline, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [g.id, g.userId, g.customer, g.subject, g.description, g.submitted, g.deadline, g.status, g.notes],
    )

    res.status(201).json(g)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.put('/api/grievances/:id', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM grievances WHERE id = ?', [req.params.id])
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' })
    const existing = rows[0]
    const updated = { ...existing, ...req.body, id: req.params.id }

    await pool.execute(
      'UPDATE grievances SET userId=?, customer=?, subject=?, description=?, submitted=?, deadline=?, status=?, notes=? WHERE id=?',
      [updated.userId, updated.customer, updated.subject, updated.description, updated.submitted, updated.deadline, updated.status, updated.notes, updated.id],
    )

    res.json(updated)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

// ── DPO ───────────────────────────────────────────────────────────────────────

app.get('/api/dpo', async (_req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM dpo')
    res.json(rows)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.post('/api/dpo', async (req, res) => {
  try {
    const { name, email, designation, organization } = req.body
    if (!email?.trim()) return res.status(400).json({ error: 'email is required' })
    const id = uuidv4()
    await pool.execute(
      'INSERT INTO dpo (id, name, email, designation, organization) VALUES (?, ?, ?, ?, ?)',
      [id, name ?? '', email.trim(), designation ?? 'Data Protection Officer', organization ?? ''],
    )
    const [rows] = await pool.execute('SELECT * FROM dpo WHERE id = ?', [id])
    res.status(201).json(rows[0])
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.put('/api/dpo/:id', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM dpo WHERE id = ?', [req.params.id])
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' })
    const existing = rows[0]
    const { name, email, designation, organization } = req.body
    await pool.execute(
      'UPDATE dpo SET name=?, email=?, designation=?, organization=? WHERE id=?',
      [name ?? existing.name, email ?? existing.email, designation ?? existing.designation, organization ?? existing.organization, req.params.id],
    )
    const [updated] = await pool.execute('SELECT * FROM dpo WHERE id = ?', [req.params.id])
    res.json(updated[0])
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.delete('/api/dpo/:id', async (req, res) => {
  try {
    await pool.execute('DELETE FROM dpo WHERE id = ?', [req.params.id])
    res.status(204).end()
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

// ── Data Processors ───────────────────────────────────────────────────────────

app.get('/api/processors', async (_req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM data_processors ORDER BY name')
    res.json(rows.map(r => ({ ...r, signedPayloads: r.signedPayloads === 1 })))
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.post('/api/processors', async (req, res) => {
  try {
    const { name, type, callbackUrl, callbackSecret, signedPayloads } = req.body
    if (!name?.trim()) return res.status(400).json({ error: 'name is required' })

    const id = uuidv4()
    const sp = signedPayloads ? 1 : 0
    await pool.execute(
      'INSERT INTO data_processors (id, name, type, callbackUrl, callbackSecret, signedPayloads, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, name.trim(), type ?? 'Data Processor', callbackUrl ?? '', callbackSecret ?? '', sp, 'Active'],
    )

    res.status(201).json({
      id,
      name: name.trim(),
      type: type ?? 'Data Processor',
      callbackUrl: callbackUrl ?? '',
      callbackSecret: callbackSecret ?? '',
      signedPayloads: Boolean(sp),
      status: 'Active',
    })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.put('/api/processors/:id', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM data_processors WHERE id = ?', [req.params.id])
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' })
    const existing = rows[0]
    const merged = { ...existing, ...req.body, id: req.params.id }
    const sp = merged.signedPayloads ? 1 : 0
    await pool.execute(
      'UPDATE data_processors SET name=?, type=?, callbackUrl=?, callbackSecret=?, signedPayloads=?, status=? WHERE id=?',
      [merged.name, merged.type, merged.callbackUrl, merged.callbackSecret, sp, merged.status, req.params.id],
    )
    res.json({ ...merged, signedPayloads: Boolean(sp) })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.delete('/api/processors/:id', async (req, res) => {
  try {
    await pool.execute('DELETE FROM data_processors WHERE id = ?', [req.params.id])
    res.status(204).end()
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

// ── Users ─────────────────────────────────────────────────────────────────────

app.get('/api/users', async (_req, res) => {
  try {
    const [rows] = await pool.execute('SELECT username, role, name, email, phone, createdAt FROM users')
    res.json(rows)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.get('/api/users/:username', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT username, role, name, email, phone, createdAt FROM users WHERE username = ?',
      [req.params.username],
    )
    if (rows.length === 0) return res.status(404).json({ error: 'User not found' })
    res.json(rows[0])
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.post('/api/users', async (req, res) => {
  try {
    const { username, name, email, phone, password } = req.body
    if (!username?.trim()) return res.status(400).json({ error: 'username is required' })

    const [existing] = await pool.execute('SELECT username FROM users WHERE username = ?', [username.trim()])
    if (existing.length > 0) return res.status(409).json({ error: 'Username already taken' })

    await pool.execute(
      "INSERT INTO users (username, role, name, email, phone, password) VALUES (?, 'customer', ?, ?, ?, ?)",
      [username.trim(), name ?? '', email ?? '', phone ?? '', password ?? ''],
    )

    const [rows] = await pool.execute(
      'SELECT username, role, name, email, phone, createdAt FROM users WHERE username = ?',
      [username.trim()],
    )
    res.status(201).json(rows[0])
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

// ── User PII (dynamic key-value rows) ────────────────────────────────────────

app.get('/api/users/:username/pii', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT pii_key AS `key`, label, value FROM user_pii WHERE username = ? ORDER BY pii_key',
      [req.params.username],
    )
    res.json(rows)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.put('/api/users/:username/pii', async (req, res) => {
  const items = Array.isArray(req.body) ? req.body : []
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    for (const row of items) {
      if (row.key) {
        await conn.execute(
          'INSERT INTO user_pii (username, pii_key, label, value) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE label = VALUES(label), value = VALUES(value)',
          [req.params.username, row.key, row.label ?? row.key, row.value ?? ''],
        )
      }
    }
    await conn.commit()
    const [result] = await conn.execute(
      'SELECT pii_key AS `key`, label, value FROM user_pii WHERE username = ? ORDER BY pii_key',
      [req.params.username],
    )
    res.json(result)
  } catch (e) {
    await conn.rollback()
    res.status(500).json({ error: e.message })
  } finally {
    conn.release()
  }
})

app.delete('/api/users/:username/pii/:key', async (req, res) => {
  try {
    await pool.execute('DELETE FROM user_pii WHERE username = ? AND pii_key = ?', [req.params.username, req.params.key])
    res.status(204).end()
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

// ── Delete / Anonymize User ───────────────────────────────────────────────────

app.delete('/api/users/:username', async (req, res) => {
  const { username } = req.params

  try {
    const [userRows] = await pool.execute('SELECT username FROM users WHERE username = ?', [username])
    if (userRows.length === 0) return res.status(404).json({ error: 'User not found' })
  } catch (e) {
    return res.status(500).json({ error: e.message })
  }

  const anonymousId = uuidv4()

  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    await conn.execute('DELETE FROM user_pii WHERE username = ?', [username])
    await conn.execute("UPDATE grievances SET userId = ?, customer = 'Anonymous' WHERE userId = ?", [anonymousId, username])
    await conn.execute('DELETE FROM users WHERE username = ?', [username])
    await conn.commit()
  } catch (e) {
    await conn.rollback()
    return res.status(500).json({ error: e.message })
  } finally {
    conn.release()
  }

  // Best-effort consent anonymisation (async, external API)
  const apiHeaders = {
    'org-id': ORG_ID,
    'group-id': ORG_ID,
    'Content-Type': 'application/json',
  }
  try {
    const listResp = await fetch(
      `${CONSENT_API_BASE}/consents?userIds=${encodeURIComponent(username)}&limit=100`,
      { headers: apiHeaders },
    )
    if (listResp.ok) {
      const listData = await listResp.json()
      const consents = listData.data ?? []
      for (const consent of consents) {
        try {
          const detailResp = await fetch(
            `${CONSENT_API_BASE}/consents/${encodeURIComponent(consent.id)}`,
            { headers: apiHeaders },
          )
          if (!detailResp.ok) continue
          const detail = await detailResp.json()
          const body = {
            type: detail.type,
            expirationTime: detail.expirationTime ?? detail.validityTime ?? 0,
            recurringIndicator: detail.recurringIndicator ?? false,
            dataAccessValidityDuration: detail.dataAccessValidityDuration ?? 0,
            frequency: detail.frequency ?? 0,
            purposes: (detail.purposes ?? []).map(p => ({
              name: p.name,
              elements: (p.elements ?? []).map(el => ({
                name: el.name,
                isUserApproved: el.isUserApproved ?? true,
                value: el.value ?? {},
              })),
            })),
            authorizations: (detail.authorizations ?? []).map(auth => {
              const rawStatus = (auth.status ?? '').toUpperCase()
              const safeStatus = rawStatus.startsWith('SYS_') ? 'REJECTED' : auth.status
              return {
                userId: auth.userId === username ? anonymousId : auth.userId,
                type: auth.type,
                status: safeStatus,
                resources: auth.resources ?? {},
              }
            }),
          }
          await fetch(
            `${CONSENT_API_BASE}/consents/${encodeURIComponent(consent.id)}`,
            { method: 'PUT', headers: apiHeaders, body: JSON.stringify(body) },
          )
          console.log(`[Anonymise] Consent ${consent.id} anonymised for user ${username}`)
        } catch (e) {
          console.warn(`[Anonymise] Could not anonymise consent ${consent.id}:`, e.message)
        }
      }
    }
  } catch (e) {
    console.warn('[Anonymise] Consent API unreachable during anonymisation:', e.message)
  }

  res.json({ anonymousId })
})

// ── Start ─────────────────────────────────────────────────────────────────────

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Portal backend running on http://localhost:${PORT}`)
    })
  })
  .catch(err => {
    console.error('[DB] Failed to initialize database:', err)
    process.exit(1)
  })
