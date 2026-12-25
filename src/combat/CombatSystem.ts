import Phaser from 'phaser'
import { DamageCalculator } from './DamageCalculator'
import { ComboSystem } from './ComboSystem'
import {
  DEFAULT_KNOCKBACK_PROTECTION,
  type KnockbackProtectionConfig,
} from './KnockbackProtectionConfig'
import { Fighter } from '../characters/Fighter'
import type { AttackConfig, SkillConfig } from '../characters/types/CharacterConfig'
import type { DamageSource } from './DamageCalculator'

export type CombatMove = DamageSource & Pick<
  AttackConfig,
  'hitstunDuration' | 'knockback'
>

export interface CombatContactEvent {
  readonly attacker: Fighter
  readonly defender: Fighter
  readonly attack: CombatMove
  readonly skill: SkillConfig | null
  readonly blocked: boolean
  readonly hitstopDuration: number | null
}

export class CombatSystem {
  private readonly damageCalculator: DamageCalculator
  private readonly comboSystem: ComboSystem
  private readonly knockbackProtection: KnockbackProtectionConfig
  private readonly debugGraphics: Phaser.GameObjects.Graphics | null
  private readonly onContact: ((event: CombatContactEvent) => void) | null

  public constructor(
    scene: Phaser.Scene,
    damageCalculator = new DamageCalculator(),
    debugHitboxes = false,
    onContact?: (event: CombatContactEvent) => void,
    comboSystem = new ComboSystem(),
    knockbackProtection: KnockbackProtectionConfig = DEFAULT_KNOCKBACK_PROTECTION,
  ) {
    if (
      !Number.isInteger(knockbackProtection.minimumHitsBeforeKnockback) ||
      knockbackProtection.minimumHitsBeforeKnockback < 1 ||
      !Number.isFinite(knockbackProtection.lightDisplacement) ||
      knockbackProtection.lightDisplacement < 0
    ) {
      throw new RangeError('Knockback protection requires a positive hit threshold and non-negative displacement.')
    }

    this.damageCalculator = damageCalculator
    this.comboSystem = comboSystem
    this.knockbackProtection = knockbackProtection
    this.debugGraphics = debugHitboxes ? scene.add.graphics().setDepth(20) : null
    this.onContact = onContact ?? null
    if (this.debugGraphics) {
      scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.debugGraphics?.destroy())
    }
  }

  public update(fighters: readonly Fighter[]): void {
    this.debugGraphics?.clear()

    for (const attacker of fighters) {
      const attackController = attacker.attackController
      if (!attackController.isActive) {
        attacker.hitbox.deactivate()
        continue
      }

      const attack = attackController.attack
      attacker.hitbox.update(
        attacker.x,
        attacker.feetY,
        attacker.facingDirection,
        attack.hitbox,
      )
      this.drawHitbox(attacker)

      for (const defender of fighters) {
        if (
          defender === attacker ||
          defender.isDefeated ||
          !attacker.hitbox.overlaps(defender.hurtbox) ||
          !attackController.registerHit(defender)
        ) {
          continue
        }

        this.applyContact(attacker, defender, attack, null, false)
      }
    }

    this.drawHurtboxes(fighters)
  }

  public applySkillHit(
    attacker: Fighter,
    defender: Fighter,
    skill: SkillConfig,
    hitTargets: Set<Fighter>,
  ): boolean {
    if (attacker === defender || defender.isDefeated || hitTargets.has(defender)) {
      return false
    }

    hitTargets.add(defender)
    this.applyContact(
      attacker,
      defender,
      skill,
      skill,
      skill.bypassKnockbackProtection === true,
    )
    return true
  }

  private applyContact(
    attacker: Fighter,
    defender: Fighter,
    attack: CombatMove,
    skill: SkillConfig | null,
    bypassKnockbackProtection: boolean,
  ): void {
    const blocked = attack.blockable && defender.isBlocking
    let comboHitCount = 0
    if (blocked) {
      this.comboSystem.handleBlockedHit(attacker, defender)
    } else {
      comboHitCount = this.comboSystem.registerHit(attacker, defender)
    }
    const damage = this.damageCalculator.calculate(
      attack,
      defender.config,
      blocked,
      defender.defense,
      attacker.attackPowerMultiplier,
    )
    const knockback = this.resolveKnockback(
      attack,
      comboHitCount,
      bypassKnockbackProtection,
    )
    defender.receiveHit(
      damage,
      knockback,
      attack.hitstunDuration,
      attacker.facingDirection,
      blocked,
    )
    if (!blocked) {
      attacker.ultimateMeter.add(attacker.ultimateMeter.gainOnHit)
      defender.ultimateMeter.add(defender.ultimateMeter.gainOnDamage)
    }
    this.onContact?.({
      attacker,
      defender,
      attack,
      skill,
      blocked,
      hitstopDuration: skill?.hitstopDuration ?? null,
    })
  }

  private resolveKnockback(
    attack: CombatMove,
    comboHitCount: number,
    bypassKnockbackProtection: boolean,
  ): AttackConfig['knockback'] {
    if (
      !this.knockbackProtection.enabled ||
      bypassKnockbackProtection ||
      comboHitCount >= this.knockbackProtection.minimumHitsBeforeKnockback
    ) {
      return attack.knockback
    }

    return {
      horizontal: this.knockbackProtection.lightDisplacement,
      vertical: 0,
    }
  }

  private drawHitbox(fighter: Fighter): void {
    if (!this.debugGraphics) {
      return
    }
    this.debugGraphics.lineStyle(2, 0xff3d3d, 1)
    this.debugGraphics.strokeRect(
      fighter.hitbox.bounds.x,
      fighter.hitbox.bounds.y,
      fighter.hitbox.bounds.width,
      fighter.hitbox.bounds.height,
    )
  }

  private drawHurtboxes(fighters: readonly Fighter[]): void {
    if (!this.debugGraphics) {
      return
    }
    this.debugGraphics.lineStyle(2, 0x55ff91, 1)
    for (const fighter of fighters) {
      const bounds = fighter.hurtbox.bounds
      this.debugGraphics.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height)
    }
  }

}
