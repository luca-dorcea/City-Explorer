import { useEffect, useState } from 'react'
import { getNevizitate, totalZile, adaugaDestinatie } from './utils/destinatii.js'
import {
  getDestinatii, postDestinatie, putDestinatie, patchVizitat, stergeDestinatie,
} from './api/destinatii.js'
import { cineSunt, iesire } from './api/auth.js'
import PaginaAutentificare from './components/PaginaAutentificare.jsx'
import BaraCont from './components/BaraCont.jsx'
import Rezumat from './components/Rezumat.jsx'
import FormularDestinatie from './components/FormularDestinatie.jsx'
import ListaDestinatii from './components/ListaDestinatii.jsx'
import Cautare from './components/Cautare.jsx'
import PanouStatistici from './components/PanouStatistici.jsx'
import './App.css'

// mesajul afișat când serverul refuză o operație
function explica(error) {
  if (error.status === 401) {
    return 'Serverul a refuzat operația: sesiunea nu este valabilă.'
  }

  return `Operația nu a reușit: ${error.message}`
}

export default function App() {
  // { rol, email } primit de la server; null = ecranul de autentificare
  // tokenul nu este aici și nici în localStorage: stă într-un cookie httpOnly
  const [sesiune, setSesiune] = useState(null)
  // true până când serverul spune, după cookie, dacă există deja o sesiune
  const [verificare, setVerificare] = useState(true)
  const [destinatii, setDestinatii] = useState([])
  const [incarcare, setIncarcare] = useState(true)
  const [eroare, setEroare] = useState(null)
  // separat de eroare: un refuz la scriere nu trebuie să ascundă toată pagina
  const [mesajOperatie, setMesajOperatie] = useState(null)
  // true cât timp formularul așteaptă răspunsul; butonul lui e dezactivat
  const [seTrimite, setSeTrimite] = useState(false)
  // destinația care se modifică acum; null = formularul adaugă una nouă
  const [editata, setEditata] = useState(null)
  const [cautare, setCautare] = useState('')

  // la pornire: 401 înseamnă că nu există sesiune, deci rămâne ecranul de autentificare
  useEffect(() => {
    async function verifica() {
      try {
        setSesiune(await cineSunt())
      } catch {
        setSesiune(null)
      } finally {
        setVerificare(false)
      }
    }

    verifica()
  }, [])

  // lista cere și ea token, deci se încarcă abia după ce există o sesiune
  useEffect(() => {
    if (!sesiune) return

    async function incarca() {
      try {
        setDestinatii(await getDestinatii())
        setEroare(null)
      } catch (error) {
        setEroare(error.message)
      } finally {
        setIncarcare(false)
      }
    }

    incarca()
  }, [sesiune])

  function schimbaSesiunea(noua) {
    setSesiune(noua)
    setIncarcare(true)
    setMesajOperatie(null)
    setEditata(null)
    setCautare('')
  }

  // serverul închide sesiunea și șterge cookie-ul; pagina nu o poate face singură
  async function handleIesire() {
    try {
      await iesire()
      schimbaSesiunea(null)
    } catch (error) {
      // 401: sesiunea era deja închisă
      if (error.status === 401) schimbaSesiunea(null)
      else setMesajOperatie(explica(error))
    }
  }

  // face o operație de scriere și spune dacă a reușit; refuzul ajunge în pagină ca text
  async function incearca(operatie) {
    try {
      await operatie()
      setMesajOperatie(null)
      return true
    } catch (error) {
      setMesajOperatie(explica(error))
      return false
    }
  }

  const inlocuieste = (salvata) =>
    setDestinatii((curent) => curent.map((d) => (d.id === salvata.id ? salvata : d)))

  // întâi modificarea pe server, apoi în stare se pune obiectul întors de el
  function handleToggle(id) {
    const veche = destinatii.find((d) => d.id === id)
    return incearca(async () => inlocuieste(await patchVizitat(id, !veche.vizitat)))
  }

  async function handleSalveaza(date) {
    setSeTrimite(true)

    const reusit = await incearca(async () => {
      if (editata) {
        inlocuieste(await putDestinatie(editata.id, date))
        setEditata(null)
      } else {
        const salvata = await postDestinatie(date)
        setDestinatii((curent) => adaugaDestinatie(curent, salvata))
      }
    })

    setSeTrimite(false)
    return reusit
  }

  // formularul este sus, deci pagina se derulează până la el
  function handleEditeaza(destinatie) {
    setEditata(destinatie)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // cardul dispare din listă abia după ce serverul a confirmat ștergerea
  function handleSterge(id) {
    return incearca(async () => {
      await stergeDestinatie(id)
      setDestinatii((curent) => curent.filter((d) => d.id !== id))
      if (editata?.id === id) setEditata(null)
    })
  }

  if (verificare) {
    return <main><p className="stare">Se verifică sesiunea...</p></main>
  }

  if (!sesiune) {
    return <PaginaAutentificare onIntrare={schimbaSesiunea} />
  }

  // spune doar ce se desenează; ce are voie să se întâmple hotărăște serverul
  const autentificat = sesiune.rol === 'utilizator'

  // se filtrează doar lista afișată; rezumatul rămâne calculat din toată starea
  const text = cautare.trim().toLowerCase()
  const afisate = destinatii.filter(
    (d) => d.oras.toLowerCase().includes(text) ||
      d.tara.toLowerCase().includes(text),
  )

  return (
    <main>
      <h1>City Explorer</h1>
      <BaraCont sesiune={sesiune} onIesire={handleIesire} />
      {mesajOperatie && <p className="stare eroare">{mesajOperatie}</p>}
      {incarcare && <p className="stare">Se încarcă destinațiile...</p>}
      {!incarcare && eroare && (
        <p className="stare eroare">Nu am putut încărca datele: {eroare}</p>
      )}
      {!incarcare && !eroare && (
        <>
          {/* numerele se calculează din stare la fiecare desenare */}
          <Rezumat
            total={destinatii.length}
            nevizitate={getNevizitate(destinatii).length}
            zile={totalZile(getNevizitate(destinatii))}
          />
          {autentificat ? (
            // key: la altă destinație formularul pornește de la zero, cu valorile ei
            <FormularDestinatie
              key={editata?.id ?? 'noua'}
              initiala={editata}
              onSalveaza={handleSalveaza}
              onRenunta={() => setEditata(null)}
              seTrimite={seTrimite}
            />
          ) : (
            <p className="doar-citire">
              Ești vizitator. Intră în cont ca să adaugi, să modifici sau să ștergi destinații.
            </p>
          )}
          <Cautare valoare={cautare} onChange={setCautare} />
          {/* cifrele panoului sunt calculate în SQL, la /api/statistici */}
          <PanouStatistici />
          {/* întâi: există vreo destinație? abia apoi: a lăsat căutarea ceva? */}
          {destinatii.length === 0 && (
            <p className="gol">
              Nu există nicio destinație.{autentificat && ' Adaugă prima din formular.'}
            </p>
          )}
          {destinatii.length > 0 && afisate.length === 0 && (
            <p className="gol">Niciun rezultat pentru „{cautare.trim()}”.</p>
          )}
          {afisate.length > 0 && (
            <ListaDestinatii
              destinatii={afisate}
              onToggle={handleToggle}
              onEditeaza={handleEditeaza}
              onSterge={handleSterge}
              autentificat={autentificat}
            />
          )}
        </>
      )}
    </main>
  )
}
