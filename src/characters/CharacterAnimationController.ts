import type Phaser from 'phaser'
import type {
  CharacterAnimationDefinition,
  CharacterAnimationSlot,
  CharacterConfig,
  CharacterState,
} from './types/CharacterConfig'

const STATE_ANIMATION_SLOT: Readonly<Record<CharacterState, CharacterAnimationSlot>> = {
  idle: 'idle',
  walking: 'walk',
  jumping: 'jump',
  falling: 'fall',
  attacking: 'normalAttack',
  hit: 'hit',
  blocking: 'block',
  defeated: 'defeated',
}

const ANIMATION_SLOTS: readonly CharacterAnimationSlot[] = [
  'idle',
  'walk',
  'jump',
  'fall',
  'normalAttack',
  'hit',
  'block',
  'defeated',
]

export class CharacterAnimationController {
  private readonly scene: Phaser.Scene
  private readonly sprite: Phaser.Physics.Arcade.Sprite
  private readonly config: CharacterConfig
  private readonly hasSpriteSheet: boolean
  private currentAnimationKey: string | null = null

  public constructor(
    scene: Phaser.Scene,
    sprite: Phaser.Physics.Arcade.Sprite,
    config: CharacterConfig,
  ) {
    this.scene = scene
    this.sprite = sprite
    this.config = config
    this.hasSpriteSheet = scene.textures.exists(config.spriteSheetAssetKey)
    this.registerAnimations()
  }

  public update(state: CharacterState): void {
    const definition = this.config.animations[STATE_ANIMATION_SLOT[state]]

    if (!this.hasSpriteSheet || !definition || !this.scene.anims.exists(definition.key)) {
      this.stopCurrentAnimation()
      return
    }

    if (this.currentAnimationKey === definition.key) {
      return
    }

    this.sprite.anims.play(definition.key)
    this.currentAnimationKey = definition.key
  }

  public playActionAnimation(key: string): void {
    if (this.hasSpriteSheet && this.scene.anims.exists(key)) {
      this.sprite.anims.play(key)
      this.currentAnimationKey = key
      return
    }

    this.update('attacking')
  }

  public pause(): void {
    this.sprite.anims.pause()
  }

  public resume(state: CharacterState): void {
    const definition = this.config.animations[STATE_ANIMATION_SLOT[state]]
    if (
      definition &&
      this.hasSpriteSheet &&
      this.scene.anims.exists(definition.key) &&
      this.currentAnimationKey === definition.key
    ) {
      this.sprite.anims.resume()
      return
    }

    this.update(state)
  }

  private registerAnimations(): void {
    if (!this.hasSpriteSheet) {
      return
    }

    for (const slot of ANIMATION_SLOTS) {
      const definition = this.config.animations[slot]
      if (definition) {
        this.createAnimation(definition)
      }
    }
  }

  private createAnimation(definition: CharacterAnimationDefinition): void {
    if (this.scene.anims.exists(definition.key)) {
      return
    }

    this.scene.anims.create({
      key: definition.key,
      frames: this.scene.anims.generateFrameNumbers(this.config.spriteSheetAssetKey, {
        start: definition.startFrame,
        end: definition.endFrame,
      }),
      frameRate: definition.frameRate,
      repeat: definition.repeat,
    })
  }

  private stopCurrentAnimation(): void {
    if (this.currentAnimationKey === null) {
      return
    }

    this.sprite.anims.stop()
    this.currentAnimationKey = null
  }
}
