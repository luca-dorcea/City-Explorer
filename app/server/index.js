import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { pool } from './db.js'
import { jurnal } from './jurnal.js'
import { cereToken, cereCont } from './autentificare.js'
import statistici from './rute/statistici.js'
import raportJurnal from './rute/jurnal.js'
import auth from './rute/auth.js'

if (!process.env.JWT_SECRET) {
  throw new Error('Lipsește JWT_SECRET din .env.')
}

const app = express()

// pentru fișă: terminalul devine lista a tot ce cere pagina
app.use((req, res, next) => {
  console.log(req.method, req.originalUrl)
  next()
})

// înaintea lui cors(): cors() răspunde singur la OPTIONS, fără next(),
// deci un jurnal scris după el nu ar vedea cererile de verificare
app.use(jurnal)

// cookie-urile se trimit numai către adrese numite explicit, nu către oricine
const adrese = (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(',')
app.use(cors({ origin: adrese, credentials: true }))
app.use(express.json()) // citește corpul cererilor POST, PUT și PATCH
app.use(cookieParser()) // citește cookie-urile în req.cookies

// singurele rute deschise: cele prin care se obține un token
app.use('/api/auth', auth)

// de aici în jos TOATE rutele cer token; cele care scriu cer și cont
app.use('/api', cereToken)

const SELECT_DESTINATII = `SELECT d.id, d.oras, t.nume AS tara, d.zile, d.vizitat
                           FROM destinatii d JOIN tari t ON t.id = d.tara_id`

// convertește un rând din tabelă în forma așteptată de interfață
const deTrimis = (d) => ({ ...d, id: String(d.id), vizitat: Boolean(d.vizitat) })

async function citesteDestinatia(id) {
  const [randuri] = await pool.query(`${SELECT_DESTINATII} WHERE d.id = ?`, [id])
  return randuri.length === 0 ? null : deTrimis(randuri[0])
}

// identificatorul țării; dacă nu există încă în tabela tari, se adaugă
async function idTara(nume) {
  const [rezultat] = await pool.query(
    'INSERT INTO tari (nume) VALUES (?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)',
    [nume],
  )
  return rezultat.insertId
}

// se verifică din nou: validarea din interfață poate fi ocolită
function dateValide({ oras, tara, zile }) {
  const textValid = (v) => typeof v === 'string' && v.trim() !== '' && v.trim().length <= 100
  return textValid(oras) && textValid(tara) && Number.isInteger(zile) && zile >= 1 && zile <= 30
}

// ----- READ -----

app.get('/api/destinatii', async (req, res) => {
  const [randuri] = await pool.query(`${SELECT_DESTINATII} ORDER BY d.id`)
  res.json(randuri.map(deTrimis))
})

app.get('/api/destinatii/caut', async (req, res) => {
  const [randuri] = await pool.query(
    `${SELECT_DESTINATII} WHERE d.oras = ?`,
    [String(req.query.oras ?? '')],
  )
  res.json(randuri.map(deTrimis))
})

// ----- CREATE -----

app.post('/api/destinatii', cereCont, async (req, res) => {
  const date = req.body ?? {}

  if (!dateValide(date)) {
    return res.status(400).json({ eroare: 'Date invalide.' })
  }

  const [rezultat] = await pool.query(
    'INSERT INTO destinatii (oras, tara_id, zile, vizitat, utilizator_id) VALUES (?, ?, ?, ?, ?)',
    [date.oras.trim(), await idTara(date.tara.trim()), date.zile, false, req.utilizator.sub],
  )

  res.status(201).json(await citesteDestinatia(rezultat.insertId))
})

// ----- UPDATE: toată destinația (PUT) sau numai câmpul vizitat (PATCH) -----

app.put('/api/destinatii/:id', cereCont, async (req, res) => {
  const date = req.body ?? {}

  if (!dateValide(date)) {
    return res.status(400).json({ eroare: 'Date invalide.' })
  }

  const [rezultat] = await pool.query(
    'UPDATE destinatii SET oras = ?, tara_id = ?, zile = ? WHERE id = ?',
    [date.oras.trim(), await idTara(date.tara.trim()), date.zile, req.params.id],
  )

  // niciun rând atins: identificatorul nu există
  if (rezultat.affectedRows === 0) {
    return res.status(404).json({ eroare: 'Destinația nu există.' })
  }

  res.json(await citesteDestinatia(req.params.id))
})

app.patch('/api/destinatii/:id', cereCont, async (req, res) => {
  const { vizitat } = req.body ?? {}

  if (typeof vizitat !== 'boolean') {
    return res.status(400).json({ eroare: 'Câmpul vizitat trebuie să fie true sau false.' })
  }

  const [rezultat] = await pool.query(
    'UPDATE destinatii SET vizitat = ? WHERE id = ?',
    [vizitat, req.params.id],
  )

  if (rezultat.affectedRows === 0) {
    return res.status(404).json({ eroare: 'Destinația nu există.' })
  }

  res.json(await citesteDestinatia(req.params.id))
})

// ----- DELETE -----

app.delete('/api/destinatii/:id', cereCont, async (req, res) => {
  const [rezultat] = await pool.query(
    'DELETE FROM destinatii WHERE id = ?',
    [req.params.id],
  )

  // zero rânduri șterse nu este o eroare pentru baza de date
  if (rezultat.affectedRows === 0) {
    return res.status(404).json({ eroare: 'Destinația nu există.' })
  }

  // 204: s-a făcut, răspunsul nu are corp
  res.status(204).end()
})

app.use('/api/statistici', statistici)
app.use('/api/jurnal', cereCont, raportJurnal)

const port = Number(process.env.PORT) || 3000

app.listen(port, () => {
  console.log(`API pornit pe http://localhost:${port}`)
})
