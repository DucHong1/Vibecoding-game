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

export interface CharacterMoveDefinition {
  readonly id: string
  readonly displayName: string
  readonly description: string
  readonly animationKey: string
  readonly damage: number
  readonly cooldown: number
}

export interface CharacterCombatConfig {
  readonly normalAttack: CharacterMoveDefinition
  readonly skill1: CharacterMoveDefinition
  readonly skill2: CharacterMoveDefinition
  readonly ultimate: CharacterMoveDefinition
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
  readonly width: number
  readonly height: number
  readonly animations: Readonly<
    Partial<Record<CharacterAnimationSlot, CharacterAnimationDefinition>>
  >
  readonly combat: CharacterCombatConfig
  readonly weapon?: CharacterWeaponConfig
}
