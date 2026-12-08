// Laboratorul 6: crearea contului și autentificarea
const API_URL = 'http://localhost:3000/api/auth'

// amândouă rutele primesc aceleași două câmpuri și răspund tot cu un obiect
async function trimite(ruta, email, parola) {
  const response = await fetch(`${API_URL}/${ruta}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, parola }),
  })

  // corpul se citește înainte de verificare: mesajul de eroare este chiar în el
  const raspuns = await response.json()

  if (!response.ok) {
    throw new Error(raspuns.eroare)
  }

  return raspuns
}

// întoarce { id, email }
export async function inregistrare(email, parola) {
  return trimite('inregistrare', email, parola)
}

// întoarce { token, email }
export async function autentificare(email, parola) {
  return trimite('autentificare', email, parola)
}
