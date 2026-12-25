import { TEAMS } from '../../config/teams'

/** Lembar susunan tim. rows: [{ number, name, note, isHuman, isMe }] */
export default function TeamSheet({ team, rows, children }) {
  return (
    <section className={`sheet sheet-${team.toLowerCase()}`} aria-label={TEAMS[team].name}>
      <h2>{TEAMS[team].name}</h2>
      {children}
      <ol>
        {rows.map(({ number, name, note, isHuman, isMe }) => (
          <li key={number} data-human={isHuman} data-me={isMe}>
            <b>{number}</b>
            <span>{name}</span>
            <small>{note}</small>
          </li>
        ))}
      </ol>
    </section>
  )
}
