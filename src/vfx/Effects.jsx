import { useEffect } from 'react'
import { game } from '../match/game'
import BallTrail from './BallTrail'
import BatteryBars from './BatteryBars'
import EyeWeapon from './EyeWeapon'
import GoalBeams from './GoalBeams'
import GroundPulses from './GroundPulses'
import HookBeams from './HookBeams'
import Particles from './Particles'
import Projectiles from './Projectiles'
import NameTags from './NameTags'
import Shields from './Shields'

export default function Effects({ amount }) {
  useEffect(() => game.effects.setAmount(amount), [amount])
  return (
    <>
      <Particles />
      <BallTrail />
      <GroundPulses />
      <Projectiles />
      <HookBeams />
      <Shields />
      <BatteryBars />
      <NameTags />
      <EyeWeapon />
      {amount > 0.5 && <GoalBeams />}
    </>
  )
}
