import Phaser from 'phaser'
import type { Fighter } from '../characters/Fighter'
import type { SkillConfig } from '../characters/types/CharacterConfig'
import type { GameSettings } from './GameSettings'

export class VFXSystem {
  private readonly scene: Phaser.Scene
  private readonly settings: GameSettings
  private readonly activeEffects = new Set<Phaser.GameObjects.GameObject>()
  private readonly attackWasActive = new Map<Fighter, boolean>()
  private destroyed = false

  public constructor(scene: Phaser.Scene, settings: GameSettings) {
    this.scene = scene
    this.settings = settings
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this)
  }

  public updateAttacks(fighters: readonly Fighter[]): number {
    if (this.destroyed) {
      return 0
    }

    let attacksStarted = 0
    for (const fighter of fighters) {
      const active = fighter.attackController.isActive
      if (active && !this.attackWasActive.get(fighter)) {
        this.playAttackTrail(fighter)
        attacksStarted += 1
      }
      this.attackWasActive.set(fighter, active)
    }
    return attacksStarted
  }

  public playImpact(x: number, y: number, blocked: boolean, damage: number): void {
    const color = blocked ? 0x8ed5ff : 0xffdf74
    const intensity = Phaser.Math.Clamp(0.85 + damage / 30, 0.85, 1.8)
    const core = this.track(
      this.scene.add.circle(x, y, 5 * intensity, 0xffffff, 0.95).setDepth(17),
    )
    this.scene.tweens.add({
      targets: core,
      alpha: 0,
      scale: 2.4,
      duration: 100,
      ease: 'Cubic.Out',
      onComplete: () => this.remove(core),
    })

    for (let index = 0; index < 6; index += 1) {
      const angle = (Math.PI * 2 * index) / 6 + Phaser.Math.FloatBetween(-0.2, 0.2)
      const distance = Phaser.Math.Between(18, 30) * intensity
      const spark = this.track(
        this.scene.add
          .star(x, y, 4, 2.2 * intensity, 6 * intensity, color, 1)
          .setDepth(16)
          .setRotation(angle),
      )
      this.scene.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance,
        alpha: 0,
        scale: 0.2,
        duration: 130,
        ease: 'Cubic.Out',
        onComplete: () => this.remove(spark),
      })
    }

    if (!blocked) {
      this.shake(48, 0.0011 * intensity)
    }
  }

  public playSkillActivation(fighter: Fighter, skill: SkillConfig, ultimate: boolean): void {
    const color = ultimate ? 0xffdf74 : fighter.config.placeholderColor
    const ring = this.track(
      this.scene.add
        .circle(fighter.x, fighter.sprite.y - fighter.config.height * 0.52, 16, color, 0.12)
        .setStrokeStyle(ultimate ? 4 : 3, color, 0.95)
        .setDepth(15)
        .setScale(0.5),
    )
    this.scene.tweens.add({
      targets: ring,
      scale: ultimate ? 3.2 : 2.3,
      alpha: 0,
      duration: ultimate ? 270 : 190,
      ease: 'Cubic.Out',
      onComplete: () => this.remove(ring),
    })

    if (skill.type === 'MELEE') {
      this.playAttackTrail(fighter, ultimate)
    }
    if (ultimate) {
      this.shake(85, 0.002)
    }
  }

  public playDefeat(fighter: Fighter): void {
    const x = fighter.x
    const y = fighter.sprite.y - fighter.config.height * 0.55
    for (let index = 0; index < 8; index += 1) {
      const angle = (Math.PI * 2 * index) / 8
      const distance = Phaser.Math.Between(28, 54)
      const spark = this.track(
        this.scene.add
          .star(x, y, 5, 3, 9, fighter.config.placeholderColor, 0.95)
          .setDepth(18)
          .setRotation(angle),
      )
      this.scene.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance - 12,
        alpha: 0,
        scale: 0.15,
        duration: 360,
        ease: 'Cubic.Out',
        onComplete: () => this.remove(spark),
      })
    }
  }

  public destroy(): void {
    if (this.destroyed) {
      return
    }
    this.destroyed = true
    for (const effect of this.activeEffects) {
      this.scene.tweens.killTweensOf(effect)
      effect.destroy()
    }
    this.activeEffects.clear()
    this.attackWasActive.clear()
  }

  private playAttackTrail(fighter: Fighter, strong = false): void {
    const direction = fighter.facingDirection
    const x = fighter.x + direction * (fighter.config.width / 2 + 23)
    const y = fighter.sprite.y - fighter.config.height * 0.52
    const trail = this.track(
      this.scene.add
        .ellipse(x, y, strong ? 74 : 58, strong ? 28 : 20, fighter.config.placeholderColor, 0.68)
        .setDepth(14)
        .setRotation(direction === 1 ? -0.28 : Math.PI + 0.28),
    )
    this.scene.tweens.add({
      targets: trail,
      x: x + direction * (strong ? 26 : 17),
      alpha: 0,
      scaleX: 1.35,
      duration: strong ? 150 : 105,
      ease: 'Cubic.Out',
      onComplete: () => this.remove(trail),
    })
  }

  private shake(duration: number, intensity: number): void {
    if (this.settings.current.screenShake) {
      this.scene.cameras.main.shake(duration, intensity)
    }
  }

  private track<T extends Phaser.GameObjects.GameObject>(effect: T): T {
    this.activeEffects.add(effect)
    effect.once(Phaser.GameObjects.Events.DESTROY, () => this.activeEffects.delete(effect))
    return effect
  }

  private remove(effect: Phaser.GameObjects.GameObject): void {
    this.activeEffects.delete(effect)
    effect.destroy()
  }
}
