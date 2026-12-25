import Phaser from 'phaser'
import type { Fighter } from '../characters/Fighter'

const WIDTH = 960

export class ComboCounter {
  private readonly scene: Phaser.Scene
  private readonly owner: Fighter
  private readonly label: Phaser.GameObjects.Text

  public constructor(scene: Phaser.Scene, owner: Fighter, color: string) {
    this.scene = scene
    this.owner = owner
    this.label = scene.add
      .text(0, 0, '', {
        align: 'center',
        color,
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        stroke: '#172653',
        strokeThickness: 6,
      })
      .setOrigin(0.5, 1)
      .setDepth(16)
      .setScrollFactor(0)
      .setVisible(false)
  }

  public show(hitCount: number): void {
    this.label.setText(`${hitCount} HIT`)
    this.updatePosition()
    this.scene.tweens.killTweensOf(this.label)
    this.label.setVisible(true).setAlpha(0).setScale(0.65)
    this.scene.tweens.add({
      targets: this.label,
      alpha: 1,
      scale: 1,
      duration: 180,
      ease: 'Back.Out',
    })
  }

  public hide(): void {
    this.scene.tweens.killTweensOf(this.label)
    this.label.setVisible(false).setAlpha(0).setScale(1)
  }

  public update(): void {
    if (this.label.visible) {
      this.updatePosition()
    }
  }

  public destroy(): void {
    this.scene.tweens.killTweensOf(this.label)
    this.label.destroy()
  }

  private updatePosition(): void {
    const x = Phaser.Math.Clamp(
      this.owner.x - this.owner.facingDirection * 42,
      90,
      WIDTH - 90,
    )
    const y = Math.max(145, this.owner.sprite.y - this.owner.sprite.displayHeight - 8)
    this.label.setPosition(x, y)
  }
}
