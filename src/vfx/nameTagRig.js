import { CanvasTexture, Group, Sprite, SpriteMaterial, SRGBColorSpace } from 'three'
import { TEAMS } from '../config/teams'

const MAX = 10
const WIDTH = 256
const HEIGHT = 56
const HEIGHT_ABOVE = 2.08

function drawName(ctx, name, team) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT)
  ctx.font = '700 36px "Saira Condensed", Bahnschrift, "Roboto Condensed", Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const width = Math.min(WIDTH, ctx.measureText(name).width + 28)
  ctx.fillStyle = team === 'A' ? '#f2f4f5' : '#14274e'
  ctx.fillRect((WIDTH - width) / 2, 6, width, HEIGHT - 12)
  ctx.fillStyle = TEAMS[team].accent
  ctx.fillRect((WIDTH - width) / 2, HEIGHT - 11, width, 5)
  ctx.fillStyle = team === 'A' ? '#15171a' : '#f2f4f5'
  ctx.fillText(name, WIDTH / 2, HEIGHT / 2, WIDTH - 20)
}

export class NameTagRig {
  group = new Group()
  tags = Array.from({ length: MAX }, () => {
    const canvas = document.createElement('canvas')
    canvas.width = WIDTH
    canvas.height = HEIGHT
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    const sprite = new Sprite(new SpriteMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }))
    sprite.visible = false
    sprite.renderOrder = 5
    this.group.add(sprite)
    return { sprite, texture, ctx: canvas.getContext('2d'), key: '' }
  })

  update({ stage, sim }) {
    this.tags.forEach((tag, index) => {
      const robot = stage?.robots[index]
      const name = robot && !stage.isReplay ? robot.playerName : null
      const { sprite } = tag
      sprite.visible = Boolean(name) && robot !== sim.controlled
      if (!sprite.visible) return
      const key = `${robot.team}${name}`
      if (tag.key !== key) {
        tag.key = key
        drawName(tag.ctx, name, robot.team)
        tag.texture.needsUpdate = true
      }
      sprite.position.set(robot.x, HEIGHT_ABOVE, robot.z)
      sprite.scale.set(1.5, (1.5 * HEIGHT) / WIDTH, 1)
    })
  }

  dispose() {
    for (const { sprite, texture } of this.tags) {
      texture.dispose()
      sprite.material.dispose()
    }
  }
}
