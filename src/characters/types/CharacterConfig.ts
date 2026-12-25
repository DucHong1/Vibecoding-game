export type CharacterState =
  | 'idle'
  | 'walking'
  | 'jumping'
  | 'falling'
  | 'attacking'
  | 'hit'
  | 'blocking'
  | 'defeated'

export type CharacterAnimationSlot =
  | 'idle'
  | 'walk'
  | 'jump'
  | 'fall'
  | 'normalAttack'
  | 'hit'
  | 'block'
  | 'defeated'

export interface CharacterAnimationDefinition {
  readonly key: string
  readonly startFrame: number
  readonly endFrame: number
  readonly frameRate: number
  /** Use -1 to repeat indefinitely. */
  readonly repeat: number
}

export interface AttackConfig {
  readonly id: string
  readonly name: string
  readonly damage: number
  readonly startupDuration: number
  readonly activeDuration: number
  readonly recoveryDuration: number
  readonly hitbox: {
    readonly width: number
    readonly height: number
    /** Forward distance from the fighter's center. */
    readonly offsetX: number
    /** Upward distance from the fighter's feet. */
    readonly offsetY: number
  }
  readonly knockback: {
    readonly horizontal: number
    readonly vertical: number
  }
  readonly hitstunDuration: number
  readonly blockable: boolean
}

export type SkillType = 'MELEE' | 'PROJECTILE' | 'AREA' | 'BUFF'
export type SkillSlot = 'skill1' | 'skill2' | 'ultimate'
export type BuffableFighterAttribute = 'walkSpeed' | 'jumpVelocity' | 'attackPower' | 'defense'

export interface SkillBaseConfig {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly type: SkillType
  readonly damage: number
  readonly startupDuration: number
  readonly activeDuration: number
  readonly recoveryDuration: number
  readonly cooldown: number
  readonly resourceCost: number
  readonly animationKey: string
  readonly hitstopDuration: number
  readonly knockback: AttackConfig['knockback']
  readonly hitstunDuration: number
  readonly blockable: boolean
  readonly bypassKnockbackProtection?: boolean
}

export interface MeleeSkillConfig extends SkillBaseConfig {
  readonly type: 'MELEE'
  readonly effect: {
    readonly hitbox: AttackConfig['hitbox']
  }
}

export interface ProjectileSkillConfig extends SkillBaseConfig {
  readonly type: 'PROJECTILE'
  readonly effect: {
    readonly speed: number
    readonly range: number
    readonly lifetime: number
    readonly radius: number
  }
}

export interface AreaSkillConfig extends SkillBaseConfig {
  readonly type: 'AREA'
  readonly effect: {
    readonly radius: number
    readonly duration: number
    readonly offsetX: number
    readonly repeatInterval?: number
  }
}

export interface BuffSkillConfig extends SkillBaseConfig {
  readonly type: 'BUFF'
  readonly effect: {
    readonly duration: number
    readonly modifiers: Readonly<Partial<Record<BuffableFighterAttribute, number>>>
  }
}

export type SkillConfig =
  | MeleeSkillConfig
  | ProjectileSkillConfig
  | AreaSkillConfig
  | BuffSkillConfig

export interface CharacterCombatConfig {
  readonly normalAttack: AttackConfig
  readonly blockDamageMultiplier: number
  readonly skill1: SkillConfig
  readonly skill2: SkillConfig
  readonly ultimate: SkillConfig
}

export interface UltimateMeterConfig {
  readonly max: number
  readonly gainOnHit: number
  readonly gainOnDamage: number
}

export interface CharacterWeaponConfig {
  readonly id: string
  readonly name: string
  readonly type: 'hammer'
  readonly placeholderColor: number
}

export interface CharacterConfig {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly portraitAssetKey: string
  readonly portraitPath: string | null
  readonly spriteSheetAssetKey: string
  readonly spriteSheetPath: string | null
  readonly spriteSheetFrameWidth: number
  readonly spriteSheetFrameHeight: number
  readonly placeholderColor: number
  readonly scale: number
  readonly maxHealth: number
  readonly walkSpeed: number
  readonly jumpVelocity: number
  readonly attackPower: number
  readonly defense: number
  readonly ultimateMeter: UltimateMeterConfig
  readonly width: number
  readonly height: number
  readonly animations: Readonly<
    Partial<Record<CharacterAnimationSlot, CharacterAnimationDefinition>>
  >
  readonly combat: CharacterCombatConfig
  readonly weapon?: CharacterWeaponConfig
}
