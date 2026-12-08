// adresa serverului; se poate schimba din .env.local
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'

// toate cererile trec pe aici
export async function cere(cale, metoda = 'GET', corp) {
  const response = await fetch(`${API_URL}${cale}`, {
    method: metoda,
    // browserul atașează singur cookie-ul cu tokenul; pagina nu îl vede niciodată
    credentials: 'include',
    headers: corp ? { 'Content-Type': 'application/json' } : {},
    body: corp ? JSON.stringify(corp) : undefined,
  })

  // 204 nu are corp
  const raspuns = response.status === 204 ? null : await response.json()

  if (!response.ok) {
    const error = new Error(raspuns.eroare ?? `Serverul a răspuns cu ${response.status}`)
    error.status = response.status
    throw error
  }

  return raspuns
}
