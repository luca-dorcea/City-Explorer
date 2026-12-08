import { useState } from 'react'
import { autentificare, inregistrare, intraVizitator } from '../api/auth.js'
import Pas2FA from './Pas2FA.jsx'

export default function PaginaAutentificare({ onIntrare }) {
  const [mod, setMod] = useState('intrare')
  const [email, setEmail] = useState('')
  const [parola, setParola] = useState('')
  const [eroare, setEroare] = useState(null)
  const [seTrimite, setSeTrimite] = useState(false)
  // răspunsul primului pas; cât timp există, se desenează ecranul cu codul de pe telefon
  const [pas, setPas] = useState(null)

  function schimbaModul(nou) {
    setMod(nou)
    setEroare(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setEroare(null)
    setSeTrimite(true)

    try {
      if (mod === 'cont-nou') {
        await inregistrare(email, parola)
      }

      setPas(await autentificare(email, parola))
      setParola('')
      // contul tocmai creat există deja, deci un „Înapoi” duce la autentificare
      setMod('intrare')
    } catch (error) {
      setEroare(error.message)
    } finally {
      setSeTrimite(false)
    }
  }

  // vizitatorul primește și el un token de la server, dar numai pentru citire
  async function handleVizitator() {
    setEroare(null)

    try {
      onIntrare(await intraVizitator())
    } catch (error) {
      setEroare(error.message)
    }
  }

  if (pas) {
    return <Pas2FA pas={pas} onIntrare={onIntrare} onRenunta={() => setPas(null)} />
  }

  return (
    <main className="poarta">
      <h1>City Explorer</h1>
      <p className="subtitlu">Lista de destinații se vede de către oricine. Pentru a o modifica este nevoie de cont.</p>

      <div className="taburi">
        <button
          type="button"
          className={mod === 'intrare' ? 'activ' : ''}
          onClick={() => schimbaModul('intrare')}
        >
          Am deja cont
        </button>
        <button
          type="button"
          className={mod === 'cont-nou' ? 'activ' : ''}
          onClick={() => schimbaModul('cont-nou')}
        >
          Cont nou
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />

        <label htmlFor="parola">Parolă</label>
        <input
          id="parola"
          name="parola"
          type="password"
          value={parola}
          onChange={(event) => setParola(event.target.value)}
          required
        />
        {mod === 'cont-nou' && <p className="indiciu">Cel puțin 8 caractere.</p>}

        {eroare && <p className="eroare">{eroare}</p>}

        <button type="submit" disabled={seTrimite}>
          {seTrimite ? 'Se trimite...' : mod === 'cont-nou' ? 'Creează contul' : 'Intră în cont'}
        </button>
      </form>

      <p className="separator">sau</p>

      <button type="button" className="vizitator" onClick={handleVizitator}>
        Continuă ca vizitator
      </button>
      <p className="nota">Ca vizitator vezi lista, căutarea și statisticile, dar nu poți adăuga, modifica sau șterge destinații.</p>
    </main>
  )
}
