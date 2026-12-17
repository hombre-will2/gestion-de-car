import express from 'express'
import cors from 'cors'
import pg from 'pg'

const app = express()
app.use(cors())
app.use(express.json())
const pool = process.env.DATABASE_URL ? new pg.Pool({ connectionString: process.env.DATABASE_URL }) : null

const payments = []
const subscribers = [
  { id: 1, name: 'Awa Koné', status: 'Actif', endDate: '2027-01-17' },
  { id: 2, name: 'Jean Mensah', status: 'En attente', endDate: null },
]

app.get('/api/health', (_req, res) => res.json({ ok: true }))
app.get('/api/subscribers', async (_req, res) => {
  if (!pool) return res.json(subscribers)
  try {
    const result = await pool.query('SELECT id, name, status FROM users WHERE role = $1', ['passager'])
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ error: 'Base PostgreSQL indisponible' })
  }
})
app.post('/api/payments/cash', async (req, res) => {
  const { subscriberId, managerName, car, pin } = req.body
  if (!/^\d{4}$/.test(pin || '') || !subscriberId || !managerName || !car) {
    return res.status(400).json({ error: 'Données ou PIN invalide' })
  }
  if (pool) {
    try {
      await pool.query('BEGIN')
      await pool.query("UPDATE users SET status = 'Actif' WHERE id = $1", [subscriberId])
      await pool.query(
        'INSERT INTO payments (subscriber_id, amount, mode, manager_name) VALUES ($1, 15000, $2, $3)',
        [subscriberId, 'cash', managerName]
      )
      await pool.query('COMMIT')
      return res.status(201).json({ ok: true })
    } catch (error) {
      await pool.query('ROLLBACK')
      return res.status(500).json({ error: 'Impossible d’enregistrer le paiement' })
    }
  }
  const subscriber = subscribers.find(s => s.id === Number(subscriberId))
  if (!subscriber) return res.status(404).json({ error: 'Abonné introuvable' })
  subscriber.status = 'Actif'
  subscriber.endDate = '2027-01-17'
  payments.push({ subscriberId, managerName, car, amount: 15000, mode: 'cash', at: new Date().toISOString() })
  res.status(201).json({ ok: true, subscriber })
})

app.listen(process.env.PORT || 3001, () => console.log('API Gestion de Car sur http://localhost:3001'))
