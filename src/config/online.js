import { FIREBASE_PROJECT } from './firebaseProject.js'

const env = import.meta.env ?? {}

const fromEnv = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: env.VITE_FIREBASE_DATABASE_URL,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}

/**
 * Konfigurasi web Firebase. Bawaannya proyek milik game ini; isi VITE_FIREBASE_* di
 * .env.local bila ingin memakai proyek lain (misalnya untuk percobaan).
 */
export const FIREBASE_CONFIG = fromEnv.apiKey && fromEnv.databaseURL ? fromEnv : FIREBASE_PROJECT
export const FIREBASE_EMULATOR = env.VITE_FIREBASE_EMULATOR ?? null
export const isOnlineReady = Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.databaseURL)

export const ONLINE = {
  codeLength: 5,
  // Tanpa huruf dan angka yang mirip, supaya kode mudah dibacakan.
  codeLetters: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
  nameLength: 14,
  stunServers: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'],
  // Jika sambungan langsung belum jadi dalam waktu ini, data dititipkan lewat Firebase.
  directTimeout: 8000,
  // Jumlah kiriman per detik.
  rate: { p2p: 30, relay: 10 },
  // Tampilan sengaja sedikit tertinggal, supaya gerakan robot lain tetap mulus.
  delay: { p2p: 0.09, relay: 0.26 },
  maxDelay: 0.5,
  hostGrace: 8000,
}

/** Urutan robot yang diisi orang. Kiper terakhir, karena paling cocok untuk AI. */
export const SEAT_ORDER = [1, 2, 3, 4, 0]
