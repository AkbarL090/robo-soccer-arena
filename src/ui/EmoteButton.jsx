import { useState } from 'react'
import { EMOTES } from '../config/cosmetics'
import { game } from '../match/game'
import { useGameState } from '../match/useGameState'
import ActionIcon from './ActionIcon'

/** Ketukan pertama membuka tiga pilihan, ketukan kedua memainkannya. */
export default function EmoteButton() {
  const [isOpen, setOpen] = useState(false)
  const emotes = useGameState((state) => state.collection.equipped.emotes)
  const play = (slot) => {
    game.emote(slot)
    setOpen(false)
  }
  return (
    <div className="emote-touch">
      <button type="button" className="emote-toggle" aria-label="Emote" aria-expanded={isOpen} onPointerDown={() => setOpen(!isOpen)}>
        <ActionIcon name="emote" />
      </button>
      {isOpen &&
        emotes.map(
          (id, slot) =>
            id && (
              <button key={id} type="button" onPointerDown={() => play(slot)}>
                {EMOTES[id].label}
              </button>
            ),
        )}
    </div>
  )
}
