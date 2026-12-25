import Phaser from 'phaser'
import type { Fighter } from '../characters/Fighter'
import type { SkillSlot } from '../characters/types/CharacterConfig'

type HUDSide = 'left' | 'right'

const FONT = 'Trebuchet MS, Arial, sans-serif'

export class SkillHUD {
  private readonly scene: Phaser.Scene
  private readonly fighter: Fighter
  private readonly side: HUDSide
  private readonly color: number
  private readonly controls: Readonly<Record<SkillSlot, string>>
  private readonly skillOneText: Phaser.GameObjects.Text
  private readonly skillTwoText: Phaser.GameObjects.Text
  private readonly ultimateText: Phaser.GameObjects.Text
  private readonly meterGraphics: Phaser.GameObjects.Graphics
  private readonly unsubscribeMeter: () => void

  public constructor(
    scene: Phaser.Scene,
    fighter: Fighter,
    side: HUDSide,
    color: number,
    controls: Readonly<Record<SkillSlot, string>>,
  ) {
    this.scene = scene
    this.fighter = fighter
    this.side = side
    this.color = color
    this.controls = controls
    const panelX = side === 'left' ? 16 : 486
    scene.add
      .rectangle(panelX + 229, 468, 458, 78, 0x17244d, 0.94)
      .setStrokeStyle(2, color, 0.9)
      .setDepth(10)

    const textX = side === 'left' ? panelX + 12 : panelX + 446
    const originX = side === 'left' ? 0 : 1
    this.skillOneText = this.addText(textX, 440, '', 11, originX)
    this.skillTwoText = this.addText(textX, 455, '', 11, originX)
    this.ultimateText = this.addText(textX, 470, '', 11, originX)
    this.meterGraphics = scene.add.graphics().setDepth(12)
    this.unsubscribeMeter = fighter.ultimateMeter.subscribe(() => this.update())
    this.update()
  }

  public update(): void {
    this.updateSkillLine('skill1', this.skillOneText)
    this.updateSkillLine('skill2', this.skillTwoText)
    const ultimate = this.fighter.skillController.getSkill('ultimate')
    const ultimateReady = this.fighter.skillController.isReady('ultimate', this.fighter)
    const meter = this.fighter.ultimateMeter
    const status = ultimateReady
      ? 'READY'
      : meter.current < ultimate.resourceCost
        ? 'METER'
        : this.formatCooldown('ultimate')
    const meterText = `${Math.floor(meter.current)} / ${meter.maximum}`
    const ultimateControl = this.controls.ultimate
      ? `${this.controls.ultimate}  `
      : ''
    this.ultimateText
      .setText(`${ultimateControl}${ultimate.name.toUpperCase()}  ${status}  ${meterText}`)
      .setColor(ultimateReady ? '#fff1aa' : '#9da9c9')
    this.drawMeter()
  }

  public destroy(): void {
    this.unsubscribeMeter()
  }

  private updateSkillLine(slot: 'skill1' | 'skill2', text: Phaser.GameObjects.Text): void {
    const skill = this.fighter.skillController.getSkill(slot)
    const ready = this.fighter.skillController.isReady(slot, this.fighter)
    const status = ready
      ? 'READY'
      : this.fighter.ultimateMeter.current < skill.resourceCost
        ? 'METER'
        : this.formatCooldown(slot)
    const control = this.controls[slot] ? `${this.controls[slot]}  ` : ''
    text
      .setText(`${control}${skill.name.toUpperCase()}  ${status}`)
      .setColor(ready ? '#ffffff' : '#9da9c9')
  }

  private formatCooldown(slot: SkillSlot): string {
    const remaining = this.fighter.skillController.getCooldownRemaining(slot)
    return remaining > 0 ? `${(remaining / 1000).toFixed(1)}s` : 'BUSY'
  }

  private drawMeter(): void {
    const panelX = this.side === 'left' ? 16 : 486
    const meterX = this.side === 'left' ? panelX + 292 : panelX + 46
    const meterWidth = 148
    const ratio =
      this.fighter.ultimateMeter.maximum === 0
        ? 0
        : this.fighter.ultimateMeter.current / this.fighter.ultimateMeter.maximum
    this.meterGraphics.clear()
    this.meterGraphics.fillStyle(0x0d1634, 1)
    this.meterGraphics.fillRoundedRect(meterX, 487, meterWidth, 7, 3)
    if (ratio > 0) {
      this.meterGraphics.fillStyle(this.color, 1)
      this.meterGraphics.fillRoundedRect(meterX, 487, meterWidth * ratio, 7, 3)
    }
  }

  private addText(
    x: number,
    y: number,
    text: string,
    size: number,
    originX: number,
  ): Phaser.GameObjects.Text {
    return this.scene.add
      .text(x, y, text, {
        color: '#ffffff',
        fontFamily: FONT,
        fontSize: `${size}px`,
        fontStyle: 'bold',
        stroke: '#17244d',
        strokeThickness: 2,
      })
      .setOrigin(originX, 0)
      .setDepth(12)
  }
}
