import { ONLINE } from '../config/online'
import { fromBase64, toBase64 } from './codec'

// Kiriman cepat dilewati jika antrean menumpuk, supaya tidak makin tertinggal.
const MAX_QUEUE = 48 * 1024

/**
 * Sambungan antara host dan satu pemain. Dimulai sebagai WebRTC langsung,
 * dan pindah ke titipan Firebase jika jaringan tidak mengizinkan.
 */
export class PeerLink {
  kind = null
  closed = false
  waiting = []
  releases = []

  constructor({ room, uid, isHost, onSure, onFast, onReady, onLost }) {
    Object.assign(this, { room, uid, isHost, onSure, onFast, onReady, onLost })
    this.outbox = isHost ? 'toGuest' : 'toHost'
    this.inbox = isHost ? 'toHost' : 'toGuest'
    this.releases.push(room.onPost(uid, this.inbox, (message) => this.handlePost(message)))
    if (!isHost) this.offer()
  }

  // ---------- Sambungan langsung ----------

  createPeer() {
    this.peer?.close()
    const peer = new RTCPeerConnection({ iceServers: [{ urls: ONLINE.stunServers }] })
    this.peer = peer
    peer.onicecandidate = ({ candidate }) => candidate && this.post({ t: 'ice', candidate: candidate.toJSON() })
    peer.onconnectionstatechange = () => {
      if (this.peer === peer && peer.connectionState === 'failed') this.useRelay(true)
    }
    return peer
  }

  async offer() {
    this.timer = setTimeout(() => this.useRelay(true), ONLINE.directTimeout)
    try {
      const peer = this.createPeer()
      // Dua jalur: "sure" pasti sampai dan berurutan, "fast" boleh hilang asal cepat.
      this.bind(peer.createDataChannel('sure'))
      this.bind(peer.createDataChannel('fast', { ordered: false, maxRetransmits: 0 }))
      await peer.setLocalDescription(await peer.createOffer())
      this.post({ t: 'offer', sdp: peer.localDescription.sdp })
    } catch {
      this.useRelay(true)
    }
  }

  /** Tawaran baru berarti pemain memuat ulang halaman, jadi sambungan lama dilepas. */
  async answer(sdp) {
    this.kind = null
    this.releaseRelay?.()
    const peer = this.createPeer()
    peer.ondatachannel = ({ channel }) => this.bind(channel)
    await peer.setRemoteDescription({ type: 'offer', sdp })
    await this.flushCandidates()
    await peer.setLocalDescription(await peer.createAnswer())
    this.post({ t: 'answer', sdp: peer.localDescription.sdp })
  }

  bind(channel) {
    this[channel.label] = channel
    channel.binaryType = 'arraybuffer'
    channel.onopen = () => {
      if (this.sure?.readyState === 'open' && this.fast?.readyState === 'open') this.become('p2p')
    }
    channel.onmessage = ({ data }) => {
      if (channel.label === 'fast') this.onFast(new Uint8Array(data))
      else this.onSure(JSON.parse(data))
    }
  }

  candidates = []

  async addCandidate(candidate) {
    if (!this.peer?.remoteDescription) this.candidates.push(candidate)
    else await this.peer.addIceCandidate(candidate).catch(() => {})
  }

  async flushCandidates() {
    const candidates = this.candidates
    this.candidates = []
    for (const candidate of candidates) await this.peer.addIceCandidate(candidate).catch(() => {})
  }

  // ---------- Titipan lewat Firebase ----------

  post(message) {
    if (!this.closed) this.room.post(this.uid, this.outbox, message).catch(() => this.onLost?.())
  }

  async handlePost(message) {
    if (this.closed) return
    try {
      if (message.t === 'offer') await this.answer(message.sdp)
      else if (message.t === 'answer') {
        await this.peer.setRemoteDescription({ type: 'answer', sdp: message.sdp })
        await this.flushCandidates()
      } else if (message.t === 'ice') await this.addCandidate(message.candidate)
      else if (message.t === 'relay') this.useRelay(false)
      else if (message.t === 'data') this.onSure(message.data)
    } catch {
      this.useRelay(true)
    }
  }

  useRelay(tellOther) {
    if (this.closed || this.kind === 'relay') return
    clearTimeout(this.timer)
    this.peer?.close()
    this.peer = null
    if (tellOther) this.post({ t: 'relay' })
    this.releaseRelay = this.room.onLatest(this.uid, `${this.inbox}Fast`, (text) => this.onFast(fromBase64(text)))
    this.releases.push(this.releaseRelay)
    this.become('relay')
  }

  become(kind) {
    if (this.closed || this.kind === kind) return
    clearTimeout(this.timer)
    this.kind = kind
    const waiting = this.waiting
    this.waiting = []
    waiting.forEach((message) => this.send(message))
    this.onReady(kind)
  }

  // ---------- Pengiriman ----------

  /** Pesan penting. Ditahan dulu jika sambungan belum siap. */
  send(message) {
    if (this.kind === 'relay') this.post({ t: 'data', data: message })
    else if (this.kind === 'p2p' && this.sure.readyState === 'open') this.sure.send(JSON.stringify(message))
    else if (!this.closed) this.waiting.push(message)
  }

  sendFast(bytes) {
    if (this.kind === 'relay') this.room.postLatest(this.uid, `${this.outbox}Fast`, toBase64(bytes)).catch(() => {})
    else if (this.kind === 'p2p' && this.fast.readyState === 'open' && this.fast.bufferedAmount < MAX_QUEUE) this.fast.send(bytes)
  }

  close() {
    this.closed = true
    clearTimeout(this.timer)
    this.releases.forEach((release) => release())
    this.peer?.close()
  }
}
