import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { pool } from '../db.js'

const router = Router()

// de câte ori se reia calculul intern al hash-ului: 2 la puterea COST
const COST = 10

// ----- Exercițiul 1b: înregistrarea -----

router.post('/inregistrare', async (req, res) => {
  const { email, parola } = req.body ?? {}

  if (typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ eroare: 'Emailul lipsește sau nu conține @.' })
  }

  if (typeof parola !== 'string' || parola.length < 8) {
    return res.status(400).json({ eroare: 'Parola trebuie să aibă cel puțin 8 caractere.' })
  }

  // în bază ajunge hash-ul, niciodată parola; saltul este ales de bcrypt
  const hash = await bcrypt.hash(parola, COST)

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

    // orice altă eroare: Express răspunde cu 500
    throw error
  }
})

// ----- Exercițiul 1c: autentificarea -----

router.post('/autentificare', async (req, res) => {
  // String(): un obiect trimis în locul textului ar schimba interogarea
  const email = String(req.body?.email ?? '')
  const parola = String(req.body?.parola ?? '')

  const [randuri] = await pool.query(
    'SELECT id, email, parola_hash FROM utilizatori WHERE email = ?',
    [email],
  )
  const utilizator = randuri[0]

  // un singur if pentru ambele eșecuri: răspunsul nu spune dacă emailul are cont
  if (!utilizator || !(await bcrypt.compare(parola, utilizator.parola_hash))) {
    return res.status(401).json({ eroare: 'Email sau parolă greșite.' })
  }

  // conținutul tokenului se citește fără cheie, deci nu se pune nimic secret în el
  const token = jwt.sign(
    { sub: String(utilizator.id), email: utilizator.email },
    process.env.JWT_SECRET,
    { expiresIn: '2h' },
  )

  res.json({ token, email: utilizator.email })
})

export default router
