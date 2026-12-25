import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { game } from '../match/game'
import { useGameState } from '../match/useGameState'
import { createRobotModel } from './robotModel'
import { RobotAnimator } from './RobotAnimator'

/** Menggambar semua robot dari keadaan simulasi. */
export default function Robots({ quality }) {
  const { reflections, shadowMapSize } = quality
  const teamSize = Number(useGameState((state) => state.teamSize))
  const animators = useMemo(
    () =>
      ['A', 'B'].flatMap((team) =>
        Array.from(
          { length: teamSize },
          (_, slot) => new RobotAnimator(createRobotModel({ team, number: slot + 1, reflections, castShadow: shadowMapSize > 0 })),
        ),
      ),
    [teamSize, reflections, shadowMapSize],
  )

  useFrame(() => {
    const { stage } = game
    if (stage?.robots.length !== animators.length) return
    animators.forEach((animator, index) => animator.update(stage.robots[index], game))
  }, -1)

  return animators.map(({ model }) => <primitive key={model.group.uuid} object={model.group} />)
}
