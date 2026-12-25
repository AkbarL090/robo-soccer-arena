import { FIREBASE_CONFIG, FIREBASE_EMULATOR } from '../config/online'

let connection = null

/** SDK Firebase baru diunduh saat pemain membuka menu online. */
async function connect() {
  const [{ initializeApp }, auth, database] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/database')])
  const app = initializeApp(FIREBASE_CONFIG)
  // Identitas per tab, supaya dua tab di laptop yang sama dihitung sebagai dua pemain.
  const session = auth.initializeAuth(app, { persistence: auth.browserSessionPersistence })
  const db = database.getDatabase(app)
  if (FIREBASE_EMULATOR) {
    auth.connectAuthEmulator(session, `http://${FIREBASE_EMULATOR}:9099`, { disableWarnings: true })
    database.connectDatabaseEmulator(db, FIREBASE_EMULATOR, 9000)
  }
  await session.authStateReady()
  const user = session.currentUser ?? (await auth.signInAnonymously(session)).user
  return { uid: user.uid, api: database, db }
}

/** Operasi database yang dibutuhkan ruang main bareng. */
export async function openBackend() {
  connection ??= connect()
  try {
    const { uid, api, db } = await connection
    const at = (path) => api.ref(db, path)
    return {
      uid,
      now: () => api.serverTimestamp(),
      get: async (path) => (await api.get(at(path))).val(),
      set: (path, value) => api.set(at(path), value),
      update: (path, value) => api.update(at(path), value),
      push: (path, value) => api.push(at(path), value),
      remove: (path) => api.remove(at(path)),
      removeOnDisconnect: (path) => api.onDisconnect(at(path)).remove(),
      cancelOnDisconnect: (path) => api.onDisconnect(at(path)).cancel(),
      onValue: (path, listener, onError) => api.onValue(at(path), (snapshot) => listener(snapshot.val()), onError),
      onAdded: (path, listener, onError) => api.onChildAdded(at(path), (snapshot) => listener(snapshot.val(), snapshot.key), onError),
    }
  } catch (error) {
    connection = null
    throw error
  }
}
