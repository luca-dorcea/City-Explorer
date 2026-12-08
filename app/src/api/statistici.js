import { cere } from './client.js'

export function getStatistici(prag, tara) {
  const parametri = new URLSearchParams({ prag })

  if (tara !== '') {
    parametri.set('tara', tara)
  }

  return cere(`/statistici?${parametri}`)
}
