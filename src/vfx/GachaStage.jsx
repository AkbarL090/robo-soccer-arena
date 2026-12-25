import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGameState } from '../match/useGameState'
import { game } from '../match/game'
import { GachaRig } from './gachaRig'

function Stage({ reflections, castShadow }) {
  const rig = useMemo(() => new GachaRig({ reflections, castShadow }), [reflections, castShadow])
  useEffect(() => () => rig.dispose(), [rig])
  useFrame(({ camera }) => rig.update(game, camera))
  return <primitive object={rig.group} />
}

/** Peti dan hadiahnya. Hanya ada selama layar gacha terbuka. */
export default function GachaStage({ quality }) {
  const isOpen = useGameState((state) => state.gachaView !== null)
  return isOpen && <Stage reflections={quality.reflections} castShadow={quality.shadowMapSize > 0} />
}
