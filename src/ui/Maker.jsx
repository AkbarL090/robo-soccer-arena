import { MAKER } from '../config/maker'

/** Tanda tangan pembuat game. */
export default function Maker() {
  return (
    <a className="maker" href={MAKER.url} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()}>
      made by <b>{MAKER.name}</b>
    </a>
  )
}
