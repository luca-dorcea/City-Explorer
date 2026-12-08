import { useEffect, useState } from 'react'
import { getNevizitate, totalZile, adaugaDestinatie } from './utils/destinatii.js'
import { getDestinatii, postDestinatie, patchVizitat, stergeDestinatie } from './api/destinatii.js'
import { citesteSesiune, scrieSesiune, stergeSesiune } from './sesiune.js'
import PaginaAutentificare from './components/PaginaAutentificare.jsx'
import BaraCont from './components/BaraCont.jsx'
import Rezumat from './components/Rezumat.jsx'
import FormularDestinatie from './components/FormularDestinatie.jsx'
import ListaDestinatii from './components/ListaDestinatii.jsx'
import Cautare from './components/Cautare.jsx'
import PanouStatistici from './components/PanouStatistici.jsx'
import './App.css'

// mesajul afișat când serverul refuză o adăugare, o marcare sau o ștergere
function explica(error) {
  if (error.message.includes('401')) {
    return 'Serverul a refuzat operația: sesiunea nu este valabilă.'
  }

  return `Operația nu a reușit: ${error.message}`
}

export default function App() {
  // sesiunea din localStorage, citită o singură dată, la pornire; null = ecranul de autentificare
  const [sesiune, setSesiune] = useState(citesteSesiune)
  // lista vine de la server; cele trei stări ale cererii
  const [destinatii, setDestinatii] = useState([])
  const [incarcare, setIncarcare] = useState(true)
  const [eroare, setEroare] = useState(null)
  // separat de eroare: un refuz la scriere nu trebuie să ascundă toată pagina
  const [mesajOperatie, setMesajOperatie] = useState(null)
  // true cât timp cererea POST este în curs; butonul formularului e dezactivat
  const [seTrimite, setSeTrimite] = useState(false)
  // textul din câmpul de căutare
  const [cautare, setCautare] = useState('')

  // încărcarea la pornire: lista de dependențe goală, deci o singură dată
  useEffect(() => {
    async function incarca() {
      try {
        const lista = await getDestinatii()
        setDestinatii(lista)
      } catch (error) {
        setEroare(error.message)
      } finally {
        setIncarcare(false)
      }
    }

    incarca()
  }, [])

  // cu cont: tokenul primit de la server se păstrează în browser
  function handleIntrare(token, email) {
    const noua = { rol: 'utilizator', email, token }
    scrieSesiune(noua)
    setSesiune(noua)
    setMesajOperatie(null)
  }

  // vizitator: doar o însemnare în browser, fără nicio cerere către server
  function handleVizitator() {
    const noua = { rol: 'vizitator' }
    scrieSesiune(noua)
    setSesiune(noua)
    setMesajOperatie(null)
  }

  // starea null readuce ecranul de autentificare
  function handleIesire() {
    stergeSesiune()
    setSesiune(null)
    setMesajOperatie(null)
  }

  // întâi modificarea pe server, apoi în stare se pune obiectul întors de el
  async function handleToggle(id) {
    const veche = destinatii.find((d) => d.id === id)

    try {
      const salvata = await patchVizitat(id, !veche.vizitat, sesiune.token)
      setDestinatii((curent) => curent.map((d) => (d.id === id ? salvata : d)))
      setMesajOperatie(null)
    } catch (error) {
      setMesajOperatie(explica(error))
    }
  }

  // trimite destinația la server; în stare se pune obiectul întors, cu id-ul lui
  async function handleAdd(destinatie) {
    setSeTrimite(true)

    try {
      const salvata = await postDestinatie(destinatie, sesiune.token)
      setDestinatii((curent) => adaugaDestinatie(curent, salvata))
      setMesajOperatie(null)
    } catch (error) {
      setMesajOperatie(explica(error))
    } finally {
      setSeTrimite(false)
    }
  }

  // cardul dispare din listă abia după ce serverul a confirmat ștergerea
  async function handleSterge(id) {
    try {
      await stergeDestinatie(id, sesiune.token)
      setDestinatii((curent) => curent.filter((d) => d.id !== id))
      setMesajOperatie(null)
    } catch (error) {
      setMesajOperatie(explica(error))
    }
  }

  // după toate hook-urile: ele trebuie apelate în aceeași ordine la fiecare randare
  if (!sesiune) {
    return <PaginaAutentificare onIntrare={handleIntrare} onVizitator={handleVizitator} />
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
            <FormularDestinatie onAdd={handleAdd} seTrimite={seTrimite} />
          ) : (
            <p className="doar-citire">
              Ești vizitator. Intră în cont ca să adaugi, să marchezi sau să ștergi destinații.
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
              onSterge={handleSterge}
              autentificat={autentificat}
            />
          )}
        </>
      )}
    </main>
  )
}
