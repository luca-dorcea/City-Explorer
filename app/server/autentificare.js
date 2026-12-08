import jwt from 'jsonwebtoken'
import { pool } from './db.js'

// cookie-ul cu tokenul de sesiune și cel dintre parolă și codul de pe telefon
export const COOKIE_SESIUNE = 'ce_token'
export const COOKIE_PAS_2FA = 'ce_2fa'

// httpOnly: codul JavaScript din pagină nu poate citi tokenul, spre deosebire de localStorage
// sameSite: browserul nu trimite cookie-ul la cererile pornite de pe alte site-uri
// secure: numai prin HTTPS, când aplicația este publicată
export const optiuniCookie = {
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production',
  path: '/api',
}

export function semneaza(continut, expiresIn) {
  return jwt.sign(continut, process.env.JWT_SECRET, { expiresIn })
}

// întoarce conținutul tokenului sau null dacă lipsește, e modificat, expirat sau are alt rol
export function citesteToken(token, ...roluri) {
  try {
    const continut = jwt.verify(token, process.env.JWT_SECRET)
    return roluri.includes(continut.rol) ? continut : null
  } catch {
    return null
  }
}

// stă înaintea tuturor rutelor cu date: fără token valid nu se citește și nu se scrie nimic
export async function cereToken(req, res, next) {
  const token = req.cookies[COOKIE_SESIUNE]

  if (!token) {
    return res.status(401).json({ eroare: 'Lipsește tokenul.' })
  }

  const continut = citesteToken(token, 'utilizator', 'vizitator')

  if (!continut) {
    return res.status(401).json({ eroare: 'Token invalid sau expirat.' })
  }

  // un cont trebuie să aibă și sesiunea în bază: după ieșire, tokenul vechi nu mai merge
  if (continut.rol === 'utilizator') {
    const [randuri] = await pool.query(
      'SELECT id FROM sesiuni WHERE id = ? AND expira_la > NOW()',
      [continut.sid],
    )

    if (randuri.length === 0) {
      return res.status(401).json({ eroare: 'Sesiunea s-a încheiat.' })
    }
  }

  req.utilizator = continut
  next()
}

// după cereToken: 401 înseamnă „nu știu cine ești”, 403 „știu cine ești, dar nu ai voie”
export function cereCont(req, res, next) {
  if (req.utilizator.rol !== 'utilizator') {
    return res.status(403).json({ eroare: 'Operația cere un cont.' })
  }

  next()
}
