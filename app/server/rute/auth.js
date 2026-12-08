import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import bcrypt from 'bcryptjs'
import QRCode from 'qrcode'
import { rateLimit } from 'express-rate-limit'
import { generateSecret, generateURI, verify } from 'otplib'
import { pool } from '../db.js'
import {
  COOKIE_SESIUNE, COOKIE_PAS_2FA, optiuniCookie, semneaza, citesteToken, cereToken,
} from '../autentificare.js'

const router = Router()

const ORE_SESIUNE = 2
const MINUTE_PAS_2FA = 5

// se compară cu el când emailul nu există, ca răspunsul să dureze la fel în ambele cazuri
const HASH_FALS = await bcrypt.hash(randomUUID(), 10)

// cel mult 10 încercări greșite în 15 minute: un cod de 6 cifre nu se poate căuta la rând
const limita = () => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { eroare: 'Prea multe încercări greșite. Încearcă din nou peste 15 minute.' },
})

// ----- Contul nou -----

router.post('/inregistrare', async (req, res) => {
  const { email, parola } = req.body ?? {}

  if (typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ eroare: 'Emailul lipsește sau nu conține @.' })
  }

  if (typeof parola !== 'string' || parola.length < 8) {
    return res.status(400).json({ eroare: 'Parola trebuie să aibă cel puțin 8 caractere.' })
  }

  // în bază ajunge hash-ul, niciodată parola; saltul este ales de bcrypt
  const hash = await bcrypt.hash(parola, 10)

  try {
    const [rezultat] = await pool.query(
      'INSERT INTO utilizatori (email, parola_hash) VALUES (?, ?)',
      [email, hash],
    )

    res.status(201).json({ id: String(rezultat.insertId), email })
  } catch (error) {
    // constrângerea UNIQUE de pe email: contul există deja
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ eroare: 'Există deja un cont cu acest email.' })
    }

    throw error
  }
})

// ----- Pasul 1: emailul și parola -----

router.post('/autentificare', limita(), async (req, res) => {
  // String(): un obiect trimis în locul textului ar schimba interogarea
  const email = String(req.body?.email ?? '')
  const parola = String(req.body?.parola ?? '')

  const [randuri] = await pool.query(
    'SELECT id, email, parola_hash, activ_2fa FROM utilizatori WHERE email = ?',
    [email],
  )
  const user = randuri[0]
  const corecta = await bcrypt.compare(parola, user?.parola_hash ?? HASH_FALS)

  if (!user || !corecta) {
    return res.status(401).json({ eroare: 'Email sau parolă greșite.' })
  }

  // parola nu ajunge: tokenul acesta spune doar că primul pas a fost trecut
  const pas = semneaza({ sub: String(user.id), rol: 'pas-2fa' }, `${MINUTE_PAS_2FA}m`)
  res.cookie(COOKIE_PAS_2FA, pas, { ...optiuniCookie, maxAge: MINUTE_PAS_2FA * 60 * 1000 })

  if (user.activ_2fa) {
    return res.json({ pas: 'cod' })
  }

  // prima autentificare: se creează secretul și se trimite ca imagine QR pentru telefon
  const secret = generateSecret()
  await pool.query('UPDATE utilizatori SET secret_2fa = ? WHERE id = ?', [secret, user.id])

  const adresa = generateURI({ issuer: 'City Explorer', label: user.email, secret })
  res.json({ pas: 'configurare', qr: await QRCode.toDataURL(adresa), secret })
})

// ----- Pasul 2: codul din Google sau Microsoft Authenticator -----

router.post('/verificare', limita(), async (req, res) => {
  const pas = citesteToken(req.cookies[COOKIE_PAS_2FA], 'pas-2fa')

  if (!pas) {
    return res.status(401).json({ eroare: 'Timpul a expirat. Scrie din nou emailul și parola.' })
  }

  const cod = String(req.body?.cod ?? '')

  if (!/^\d{6}$/.test(cod)) {
    return res.status(400).json({ eroare: 'Codul are 6 cifre.' })
  }

  const [randuri] = await pool.query('SELECT id, email, secret_2fa FROM utilizatori WHERE id = ?', [pas.sub])
  const user = randuri[0]

  // 30 s toleranță: ceasul telefonului poate fi puțin diferit de al serverului
  const verificare = user?.secret_2fa
    ? await verify({ secret: user.secret_2fa, token: cod, epochTolerance: 30 })
    : { valid: false }

  if (!verificare.valid) {
    return res.status(401).json({ eroare: 'Cod greșit sau expirat.' })
  }

  // condiția din WHERE refuză un cod deja folosit, chiar dacă cele 30 s nu au trecut
  const [rezultat] = await pool.query(
    `UPDATE utilizatori SET activ_2fa = TRUE, ultim_interval_2fa = ?
     WHERE id = ? AND (ultim_interval_2fa IS NULL OR ultim_interval_2fa < ?)`,
    [verificare.timeStep, user.id, verificare.timeStep],
  )

  if (rezultat.affectedRows === 0) {
    return res.status(401).json({ eroare: 'Codul a fost deja folosit. Așteaptă-l pe următorul.' })
  }

  const sid = randomUUID()
  await pool.query(
    'INSERT INTO sesiuni (id, utilizator_id, expira_la) VALUES (?, ?, NOW() + INTERVAL ? HOUR)',
    [sid, user.id, ORE_SESIUNE],
  )

  const token = semneaza(
    { sub: String(user.id), email: user.email, rol: 'utilizator', sid },
    `${ORE_SESIUNE}h`,
  )

  res.clearCookie(COOKIE_PAS_2FA, optiuniCookie)
  res.cookie(COOKIE_SESIUNE, token, { ...optiuniCookie, maxAge: ORE_SESIUNE * 60 * 60 * 1000 })
  res.json({ rol: 'utilizator', email: user.email })
})

// ----- Vizitatorul: primește și el un token, dar numai pentru citire -----

router.post('/vizitator', (req, res) => {
  const token = semneaza({ rol: 'vizitator' }, `${ORE_SESIUNE}h`)

  res.cookie(COOKIE_SESIUNE, token, { ...optiuniCookie, maxAge: ORE_SESIUNE * 60 * 60 * 1000 })
  res.json({ rol: 'vizitator' })
})

// ----- Sesiunea curentă -----

// pagina nu poate citi cookie-ul, deci întreabă serverul cine este autentificat
router.get('/eu', cereToken, (req, res) => {
  const { rol, email } = req.utilizator
  res.json({ rol, email })
})

router.post('/iesire', cereToken, async (req, res) => {
  if (req.utilizator.rol === 'utilizator') {
    await pool.query('DELETE FROM sesiuni WHERE id = ?', [req.utilizator.sid])
  }

  res.clearCookie(COOKIE_SESIUNE, optiuniCookie)
  res.status(204).end()
})

export default router
