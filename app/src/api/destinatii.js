import { cere } from './client.js'

export const getDestinatii = () => cere('/destinatii')

// serverul întoarce obiectul salvat, cu id-ul generat de el
export const postDestinatie = (destinatie) => cere('/destinatii', 'POST', destinatie)

// înlocuiește orașul, țara și numărul de zile
export const putDestinatie = (id, destinatie) => cere(`/destinatii/${id}`, 'PUT', destinatie)

// schimbă doar câmpul vizitat
export const patchVizitat = (id, vizitat) => cere(`/destinatii/${id}`, 'PATCH', { vizitat })

export const stergeDestinatie = (id) => cere(`/destinatii/${id}`, 'DELETE')
