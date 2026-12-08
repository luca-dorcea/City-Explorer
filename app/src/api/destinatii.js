// Laboratorul 5: datele vin de la serverul Express propriu, din MariaDB
const API_URL = 'http://localhost:3000/api'

// GET /destinatii: lista completă; publică, deci fără token
export async function getDestinatii() {
  const response = await fetch(`${API_URL}/destinatii`)

  if (!response.ok) {
    throw new Error(`Serverul a răspuns cu ${response.status}`)
  }

  return response.json()
}

// POST /destinatii: serverul întoarce obiectul salvat, cu id-ul generat de el
export async function postDestinatie(destinatie, token) {
  const response = await fetch(`${API_URL}/destinatii`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(destinatie),
  })

  if (!response.ok) {
    throw new Error(`Serverul a răspuns cu ${response.status}`)
  }

  return response.json()
}

// PATCH /destinatii/:id: se schimbă doar câmpul vizitat
export async function patchVizitat(id, vizitat, token) {
  const response = await fetch(`${API_URL}/destinatii/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ vizitat }),
  })

  if (!response.ok) {
    throw new Error(`Serverul a răspuns cu ${response.status}`)
  }

  return response.json()
}

// DELETE /destinatii/:id: răspunsul 204 nu are corp, deci nu se întoarce nimic
export async function stergeDestinatie(id, token) {
  const response = await fetch(`${API_URL}/destinatii/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error(`Serverul a răspuns cu ${response.status}`)
  }
}
