import { TEAMS } from '../config/teams'
import ArenaColliders from './ArenaColliders'
import Boards from './Boards'
import Crowd from './Crowd'
import Goal from './Goal'
import Backdrop from './Backdrop'
import Hall from './Hall'
import OpenAir from './OpenAir'
import { useArena } from './useArena'
import Pitch from './Pitch'
import Stands from './Stands'

export default function Stadium({ quality }) {
  const { arena } = useArena()
  return (
    <>
      <Pitch anisotropy={quality.anisotropy} />
      <Boards anisotropy={quality.anisotropy} />
      <Goal side={-1} team={TEAMS.A} />
      <Goal side={1} team={TEAMS.B} />
      <Stands />
      {quality.crowd > 0 && <Crowd density={quality.crowd} />}
      {arena.indoor ? <Hall /> : <OpenAir />}
      {arena.backdrop && <Backdrop />}
      <ArenaColliders />
    </>
  )
}
