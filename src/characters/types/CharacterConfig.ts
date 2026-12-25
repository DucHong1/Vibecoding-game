export type CharacterState =
  | 'idle'
  | 'walking'
  | 'jumping'
  | 'falling'
  | 'attacking'
  | 'hit'
  | 'blocking'
  | 'defeated'

export interface CharacterAnimationDefinition {
  readonly startFrame: number
  readonly endFrame: number
  readonly frameRate: number
  /** Use -1 to repeat indefinitely. */
  readonly repeat: number
}

export interface CharacterConfig {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly maxHealth: number
  readonly walkSpeed: number
  readonly jumpVelocity: number
  readonly width: number
  readonly height: number
  readonly scale: number
  readonly assetKey: string
  readonly placeholderColor?: number
  readonly animations: Readonly<
    Partial<Record<CharacterState, CharacterAnimationDefinition>>
  >
  readonly combat?: Readonly<Record<string, number>>
}
