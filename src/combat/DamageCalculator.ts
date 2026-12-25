import type { CharacterConfig } from '../characters/types/CharacterConfig'

export interface DamageSource {
  readonly damage: number
  readonly blockable: boolean
}

export class DamageCalculator {
  /**
   * Damage = attack damage × attacker power multiplier × 100 / (100 + defense),
   * then apply the defender's block multiplier for blockable attacks. The
   * result is rounded to a non-negative whole health point.
   */
  public calculate(
    attack: DamageSource,
    defender: CharacterConfig,
    isBlocking: boolean,
    defenderDefense = defender.defense,
    attackerPowerMultiplier = 1,
  ): number {
    const defense = Math.max(0, defenderDefense)
    const defenseScale = 100 / (100 + defense)
    const blockScale =
      isBlocking && attack.blockable ? defender.combat.blockDamageMultiplier : 1
    const attackDamage = Math.max(0, attack.damage * attackerPowerMultiplier)
    return Math.max(0, Math.round(attackDamage * defenseScale * blockScale))
  }
}
