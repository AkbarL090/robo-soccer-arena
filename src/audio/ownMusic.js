const DATABASE = 'robo-soccer-arena'
const STORE = 'lagu'

const wrap = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

async function withStore(mode, run) {
  const opening = indexedDB.open(DATABASE, 1)
  opening.onupgradeneeded = () => opening.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true })
  const database = await wrap(opening)
  try {
    return await wrap(run(database.transaction(STORE, mode).objectStore(STORE)))
  } finally {
    database.close()
  }
}

/** Lagu milik pemain. Tersimpan di browser ini saja, tidak pernah dikirim ke mana pun. */
export const ownMusic = {
  list: () => withStore('readonly', (store) => store.getAll()),
  add: (file, slot) => withStore('readwrite', (store) => store.add({ title: file.name.replace(/\.[^.]+$/, ''), slot, start: 0, blob: file })),
  save: (song) => withStore('readwrite', (store) => store.put(song)),
  remove: (id) => withStore('readwrite', (store) => store.delete(id)),
}
