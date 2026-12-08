import { cere } from './client.js'

export const inregistrare = (email, parola) =>
  cere('/auth/inregistrare', 'POST', { email, parola })

// pasul 1: întoarce { pas: 'cod' } sau { pas: 'configurare', qr, secret }
export const autentificare = (email, parola) =>
  cere('/auth/autentificare', 'POST', { email, parola })

// pasul 2: codul de pe telefon; întoarce { rol, email }
export const verificaCodul = (cod) => cere('/auth/verificare', 'POST', { cod })

export const intraVizitator = () => cere('/auth/vizitator', 'POST')

// cine este autentificat acum, după cookie; 401 dacă nimeni
export const cineSunt = () => cere('/auth/eu')

export const iesire = () => cere('/auth/iesire', 'POST')
