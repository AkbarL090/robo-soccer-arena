export const TEAMS = {
  A: {
    name: 'TIM A', primary: '#f2f4f5', accent: '#f26a1b', joint: '#15171a',
    robots: ['Garda', 'Bima', 'Raka', 'Sena', 'Jati'],
  },
  B: {
    name: 'TIM B', primary: '#14274e', accent: '#b4bcc6', joint: '#15171a',
    robots: ['Karang', 'Badai', 'Naga', 'Topan', 'Guntur'],
  },
}

export const robotName = ({ team, slot }) => TEAMS[team].robots[slot]
/** Nama orang yang memegang robot ini, atau nama robotnya jika dipegang AI. */
export const displayName = (robot) => robot.playerName ?? robotName(robot)
