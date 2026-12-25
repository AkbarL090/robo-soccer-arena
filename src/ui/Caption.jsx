import { useGameState } from '../match/useGameState'

/** Teks komentator. */
export default function Caption() {
  const caption = useGameState((state) => state.caption)
  if (!caption) return null
  return (
    <p className="caption" role="status">
      {caption}
    </p>
  )
}
