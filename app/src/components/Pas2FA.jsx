import { useState } from 'react'
import { verificaCodul } from '../api/auth.js'

// al doilea pas al autentificării: codul de 6 cifre din Google sau Microsoft Authenticator
// la prima intrare în cont se arată și codul QR care leagă telefonul de cont
export default function Pas2FA({ pas, onIntrare, onRenunta }) {
  const [cod, setCod] = useState('')
  const [eroare, setEroare] = useState(null)
  const [seTrimite, setSeTrimite] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setEroare(null)
    setSeTrimite(true)

    try {
      onIntrare(await verificaCodul(cod))
    } catch (error) {
      setEroare(error.message)
      setCod('')
    } finally {
      setSeTrimite(false)
    }
  }

  return (
    <main className="poarta">
      <h1>Verificare în doi pași</h1>

      {pas.pas === 'configurare' ? (
        <>
          <p className="subtitlu">
            Scanează codul cu Google Authenticator sau Microsoft Authenticator, apoi scrie cele 6 cifre afișate pe telefon.
          </p>
          <img className="qr" src={pas.qr} alt="Cod QR pentru aplicația de autentificare" />
          <p className="nota">Nu poți scana? Scrie în aplicație cheia: <code>{pas.secret}</code></p>
        </>
      ) : (
        <p className="subtitlu">Scrie codul de 6 cifre din aplicația de autentificare de pe telefon.</p>
      )}

      <form onSubmit={handleSubmit}>
        <label htmlFor="cod">Cod</label>
        <input
          id="cod"
          name="cod"
          className="cod"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          title="6 cifre"
          value={cod}
          onChange={(event) => setCod(event.target.value)}
          autoFocus
          required
        />

        {eroare && <p className="eroare">{eroare}</p>}

        <button type="submit" disabled={seTrimite}>
          {seTrimite ? 'Se verifică...' : 'Verifică'}
        </button>
      </form>

      <button type="button" className="vizitator inapoi" onClick={onRenunta}>
        Înapoi
      </button>
    </main>
  )
}
