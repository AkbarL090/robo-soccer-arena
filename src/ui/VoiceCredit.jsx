import { useGameState } from '../match/useGameState'

const CREDITS = {
  elevenlabs: { text: 'Suara komentator dibuat dengan', name: 'elevenlabs.io', url: 'https://elevenlabs.io' },
  gemini: { text: 'Suara komentator dibuat dengan AI dari', name: 'Google Gemini', url: 'https://ai.google.dev' },
}

/** Paket gratis ElevenLabs mewajibkan nama layanannya dicantumkan. */
export default function VoiceCredit() {
  const credit = CREDITS[useGameState((state) => state.voiceProvider)]
  if (!credit) return null
  return (
    <p className="voice-credit">
      {credit.text}{' '}
      <a href={credit.url} target="_blank" rel="noreferrer">
        {credit.name}
      </a>
    </p>
  )
}
