import Phaser from 'phaser'
import type { AttackConfig } from '../characters/types/CharacterConfig'
import { Hurtbox } from './Hurtbox'

export class Hitbox {
  public readonly bounds = new Phaser.Geom.Rectangle()
  public active = false

  public update(
    fighterX: number,
    feetY: number,
    facingDirection: -1 | 1,
    config: AttackConfig['hitbox'],
  ): void {
    const centerX = fighterX + facingDirection * config.offsetX
    const centerY = feetY - config.offsetY
    this.bounds.setTo(
      centerX - config.width / 2,
      centerY - config.height / 2,
      config.width,
      config.height,
    )
    this.active = true
  }

  public overlaps(hurtbox: Hurtbox): boolean {
    return (
      this.active &&
      Phaser.Geom.Intersects.RectangleToRectangle(this.bounds, hurtbox.bounds)
    )
  }

  public deactivate(): void {
    this.active = false
  }
}
