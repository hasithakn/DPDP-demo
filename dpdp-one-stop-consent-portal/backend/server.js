const express = require('express')
const cors = require('cors')
const Database = require('better-sqlite3')
const { v4: uuidv4 } = require('uuid')

const app = express()
const PORT = process.env.PORT || 3001
const CONSENT_API_BASE = process.env.CONSENT_API_BASE || 'http://localhost:3000/api/v1'
const ORG_ID = process.env.ORG_ID || 'insurance-org'
const db = new Database('./portal.db')

app.use(cors())
app.use(express.json())

// ── Schema ──────────────────────────────────────────────────────────────────

db.exec(`
  CREATE TABLE IF NOT EXISTS dpo (
    id           TEXT PRIMARY KEY,
    name         TEXT DEFAULT '',
    email        TEXT DEFAULT '',
    designation  TEXT DEFAULT 'Data Protection Officer',
    organization TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS users (
    username  TEXT PRIMARY KEY,
    role      TEXT DEFAULT 'customer',
    name      TEXT DEFAULT '',
    email     TEXT DEFAULT '',
    phone     TEXT DEFAULT '',
    password  TEXT DEFAULT '',
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS user_pii (
    username  TEXT NOT NULL,
    pii_key   TEXT NOT NULL,
    label     TEXT NOT NULL DEFAULT '',
    value     TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (username, pii_key)
  );

  CREATE TABLE IF NOT EXISTS grievances (
    id          TEXT PRIMARY KEY,
    userId      TEXT DEFAULT '',
    customer    TEXT DEFAULT '',
    subject     TEXT DEFAULT '',
    description TEXT DEFAULT '',
    submitted   TEXT DEFAULT (datetime('now')),
    deadline    TEXT DEFAULT '',
    status      TEXT DEFAULT 'Open',
    notes       TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS data_processors (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    type            TEXT DEFAULT 'Data Processor',
    callbackUrl     TEXT DEFAULT '',
    callbackSecret  TEXT DEFAULT '',
    signedPayloads  INTEGER DEFAULT 0,
    status          TEXT DEFAULT 'Active'
  );
`)

// ── Migrations (idempotent — SQLite ignores duplicate columns) ────────────────
try { db.exec("ALTER TABLE data_processors ADD COLUMN callbackSecret TEXT DEFAULT ''") } catch (_) {}
try { db.exec("ALTER TABLE data_processors ADD COLUMN signedPayloads INTEGER DEFAULT 0") } catch (_) {}

// ── Seed defaults ─────────────────────────────────────────────────────────────

const dpoCount = db.prepare('SELECT COUNT(*) AS n FROM dpo').get().n
if (dpoCount === 0) {
  db.prepare(`
    INSERT INTO dpo (id, name, email, designation, organization)
    VALUES (?, 'Alex Jordan', 'alex.dpo@orginsurance.in', 'Data Protection Officer', 'Org Insurance')
  `).run(uuidv4())
}

const adminExists = db.prepare('SELECT username FROM users WHERE username = ?').get('admin')
if (!adminExists) {
  db.prepare(`
    INSERT INTO users (username, role, name, email)
    VALUES ('admin', 'admin', 'Admin User', 'admin@orginsurance.in')
  `).run()
}

// ── Grievances ────────────────────────────────────────────────────────────────

app.get('/api/grievances', (req, res) => {
  const { userId } = req.query
  const rows = userId
    ? db.prepare('SELECT * FROM grievances WHERE userId = ? ORDER BY submitted DESC').all(userId)
    : db.prepare('SELECT * FROM grievances ORDER BY submitted DESC').all()
  res.json(rows)
})

app.post('/api/grievances', (req, res) => {
  const count = db.prepare('SELECT COUNT(*) AS n FROM grievances').get().n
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

  db.prepare(`
    INSERT INTO grievances (id, userId, customer, subject, description, submitted, deadline, status, notes)
    VALUES (@id, @userId, @customer, @subject, @description, @submitted, @deadline, @status, @notes)
  `).run(g)

  res.status(201).json(g)
})

app.put('/api/grievances/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM grievances WHERE id = ?').get(req.params.id)
  if (!existing) return res.status(404).json({ error: 'Not found' })

  const updated = { ...existing, ...req.body, id: req.params.id }
  db.prepare(`
    UPDATE grievances
    SET userId=@userId, customer=@customer, subject=@subject, description=@description,
        submitted=@submitted, deadline=@deadline, status=@status, notes=@notes
    WHERE id=@id
  `).run(updated)

  res.json(updated)
})

// ── DPO ───────────────────────────────────────────────────────────────────────

app.get('/api/dpo', (_req, res) => {
  res.json(db.prepare('SELECT * FROM dpo ORDER BY rowid').all())
})

app.post('/api/dpo', (req, res) => {
  const { name, email, designation, organization } = req.body
  if (!email?.trim()) return res.status(400).json({ error: 'email is required' })
  const id = uuidv4()
  db.prepare(`
    INSERT INTO dpo (id, name, email, designation, organization)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    id, name ?? '', email.trim(),
    designation ?? 'Data Protection Officer', organization ?? '',
  )
  res.status(201).json(db.prepare('SELECT * FROM dpo WHERE id = ?').get(id))
})

app.put('/api/dpo/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM dpo WHERE id = ?').get(req.params.id)
  if (!existing) return res.status(404).json({ error: 'Not found' })
  const { name, email, designation, organization } = req.body
  db.prepare(`
    UPDATE dpo SET name=?, email=?, designation=?, organization=? WHERE id=?
  `).run(
    name ?? existing.name, email ?? existing.email,
    designation ?? existing.designation, organization ?? existing.organization,
    req.params.id,
  )
  res.json(db.prepare('SELECT * FROM dpo WHERE id = ?').get(req.params.id))
})

app.delete('/api/dpo/:id', (req, res) => {
  db.prepare('DELETE FROM dpo WHERE id = ?').run(req.params.id)
  res.status(204).end()
})

// ── Data Processors ───────────────────────────────────────────────────────────

app.get('/api/processors', (_req, res) => {
  const rows = db.prepare('SELECT * FROM data_processors ORDER BY name').all()
  res.json(rows.map(r => ({ ...r, signedPayloads: r.signedPayloads === 1 })))
})

app.post('/api/processors', (req, res) => {
  const { name, type, callbackUrl, callbackSecret, signedPayloads } = req.body
  if (!name?.trim()) return res.status(400).json({ error: 'name is required' })

  const proc = {
    id: uuidv4(),
    name: name.trim(),
    type: type ?? 'Data Processor',
    callbackUrl: callbackUrl ?? '',
    callbackSecret: callbackSecret ?? '',
    signedPayloads: signedPayloads ? 1 : 0,
    status: 'Active',
  }
  db.prepare(`
    INSERT INTO data_processors (id, name, type, callbackUrl, callbackSecret, signedPayloads, status)
    VALUES (@id, @name, @type, @callbackUrl, @callbackSecret, @signedPayloads, @status)
  `).run(proc)

  res.status(201).json({ ...proc, signedPayloads: Boolean(proc.signedPayloads) })
})

app.put('/api/processors/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM data_processors WHERE id = ?').get(req.params.id)
  if (!existing) return res.status(404).json({ error: 'Not found' })

  const merged = { ...existing, ...req.body, id: req.params.id }
  const updated = { ...merged, signedPayloads: merged.signedPayloads ? 1 : 0 }
  db.prepare(`
    UPDATE data_processors
    SET name=@name, type=@type, callbackUrl=@callbackUrl, callbackSecret=@callbackSecret, signedPayloads=@signedPayloads, status=@status
    WHERE id=@id
  `).run(updated)

  res.json({ ...updated, signedPayloads: Boolean(updated.signedPayloads) })
})

app.delete('/api/processors/:id', (req, res) => {
  db.prepare('DELETE FROM data_processors WHERE id = ?').run(req.params.id)
  res.status(204).end()
})

// ── Users ─────────────────────────────────────────────────────────────────────

app.get('/api/users', (_req, res) => {
  const rows = db.prepare('SELECT username, role, name, email, phone, createdAt FROM users').all()
  res.json(rows)
})

app.get('/api/users/:username', (req, res) => {
  const user = db.prepare(
    'SELECT username, role, name, email, phone, createdAt FROM users WHERE username = ?'
  ).get(req.params.username)
  if (!user) return res.status(404).json({ error: 'User not found' })
  res.json(user)
})

app.post('/api/users', (req, res) => {
  const { username, name, email, phone, password } = req.body
  if (!username?.trim()) return res.status(400).json({ error: 'username is required' })

  const exists = db.prepare('SELECT username FROM users WHERE username = ?').get(username.trim())
  if (exists) return res.status(409).json({ error: 'Username already taken' })

  db.prepare(`
    INSERT INTO users (username, role, name, email, phone, password)
    VALUES (?, 'customer', ?, ?, ?, ?)
  `).run(username.trim(), name ?? '', email ?? '', phone ?? '', password ?? '')

  const user = db.prepare(
    'SELECT username, role, name, email, phone, createdAt FROM users WHERE username = ?'
  ).get(username.trim())

  res.status(201).json(user)
})

// ── User PII (dynamic key-value rows) ────────────────────────────────────────

app.get('/api/users/:username/pii', (req, res) => {
  const rows = db.prepare(
    'SELECT pii_key AS key, label, value FROM user_pii WHERE username = ? ORDER BY rowid'
  ).all(req.params.username)
  res.json(rows)
})

app.put('/api/users/:username/pii', (req, res) => {
  // Body: [{key, label, value}]
  const items = Array.isArray(req.body) ? req.body : []
  const upsert = db.prepare(`
    INSERT INTO user_pii (username, pii_key, label, value)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(username, pii_key) DO UPDATE SET label=excluded.label, value=excluded.value
  `)
  const upsertAll = db.transaction((rows) => {
    for (const row of rows) {
      if (row.key) upsert.run(req.params.username, row.key, row.label ?? row.key, row.value ?? '')
    }
  })
  upsertAll(items)

  const result = db.prepare(
    'SELECT pii_key AS key, label, value FROM user_pii WHERE username = ? ORDER BY rowid'
  ).all(req.params.username)
  res.json(result)
})

app.delete('/api/users/:username/pii/:key', (req, res) => {
  db.prepare('DELETE FROM user_pii WHERE username = ? AND pii_key = ?').run(
    req.params.username, req.params.key
  )
  res.status(204).end()
})

// ── Delete / Anonymize User ───────────────────────────────────────────────────
// Generates a single UUID for the user, then:
//   1. Deletes all PII rows
//   2. Anonymises grievances (userId → UUID, customer → 'Anonymous')
//   3. Deletes the user record
//   4. Best-effort: anonymises consent authorizations in the external Consent API

app.delete('/api/users/:username', async (req, res) => {
  const { username } = req.params
  const user = db.prepare('SELECT username FROM users WHERE username = ?').get(username)
  if (!user) return res.status(404).json({ error: 'User not found' })

  const anonymousId = uuidv4()

  // Local DB operations (synchronous, transactional)
  db.transaction(() => {
    db.prepare('DELETE FROM user_pii WHERE username = ?').run(username)
    db.prepare("UPDATE grievances SET userId = ?, customer = 'Anonymous' WHERE userId = ?")
      .run(anonymousId, username)
    db.prepare('DELETE FROM users WHERE username = ?').run(username)
  })()

  // Best-effort consent anonymisation (async, external API)
  const apiHeaders = {
    'org-id': ORG_ID,
    'group-id': ORG_ID,
    'Content-Type': 'application/json',
  }
  try {
    const listResp = await fetch(
      `${CONSENT_API_BASE}/consents?userIds=${encodeURIComponent(username)}&limit=100`,
      { headers: apiHeaders }
    )
    if (listResp.ok) {
      const listData = await listResp.json()
      const consents = listData.data ?? []
      for (const consent of consents) {
        try {
          const detailResp = await fetch(
            `${CONSENT_API_BASE}/consents/${encodeURIComponent(consent.id)}`,
            { headers: apiHeaders }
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
            { method: 'PUT', headers: apiHeaders, body: JSON.stringify(body) }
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

app.listen(PORT, () => {
  console.log(`Portal backend running on http://localhost:${PORT}`)
})
