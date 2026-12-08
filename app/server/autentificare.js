import jwt from 'jsonwebtoken'

// Laboratorul 6: se trece ca argument înaintea funcției rutei; rutele fără el rămân publice
export function cereToken(req, res, next) {
  const antet = req.headers.authorization ?? ''

  if (!antet.startsWith('Bearer ')) {
    return res.status(401).json({ eroare: 'Lipsește tokenul.' })
  }

  // verify nu întoarce false, ci aruncă: semnătură greșită, token stricat sau expirat
  try {
    // primele 7 caractere sunt „Bearer ”
    req.utilizator = jwt.verify(antet.slice(7), process.env.JWT_SECRET)
  } catch {
    return res.status(401).json({ eroare: 'Token invalid sau expirat.' })
  }

  next()
}
