import Phaser from 'phaser'
import type { PlayerFrameInput } from '../systems/InputManager'
import type { CharacterConfig, CharacterState } from './types/CharacterConfig'
import type { FighterSpawnPoint } from './CharacterFactory'

const PLACEHOLDER_WIDTH = 56
const PLACEHOLDER_HEIGHT = 88
const DEFAULT_PLACEHOLDER_COLOR = 0xff6b62
const CHARACTER_STATES: readonly CharacterState[] = [
  'idle',
  'walking',
  'jumping',
  'falling',
  'attacking',
  'hit',
  'blocking',
  'defeated',
]

export class Fighter {
  public readonly sprite: Phaser.Physics.Arcade.Sprite
  public readonly config: CharacterConfig

  private readonly scene: Phaser.Scene
  private readonly body: Phaser.Physics.Arcade.Body
  private readonly hasSpriteSheet: boolean
  private currentState: CharacterState = 'idle'

  public constructor(scene: Phaser.Scene, config: CharacterConfig, position: FighterSpawnPoint) {
    this.scene = scene
    this.config = config
    this.hasSpriteSheet = scene.textures.exists(config.assetKey)
    const textureKey = this.hasSpriteSheet
      ? config.assetKey
      : this.createPlaceholderTexture(config)

    this.registerAnimations()
    this.sprite = scene.physics.add
      .sprite(position.x, position.y, textureKey)
      .setOrigin(0.5, 1)
      .setScale(config.scale)
      .setCollideWorldBounds(true)
      .setDepth(2)

    const body = this.sprite.body

    if (!(body instanceof Phaser.Physics.Arcade.Body)) {
      throw new Error(`Fighter "${config.id}" requires a dynamic Arcade Physics body.`)
    }

    this.body = body
    this.body
      .setSize(config.width, config.height)
      .setOffset(
        (this.sprite.frame.width - config.width) / 2,
        this.sprite.frame.height - config.height,
      )
    this.playStateAnimation(this.currentState)
  }

  public get x(): number {
    return this.sprite.x
  }

  public get state(): CharacterState {
    return this.currentState
  }

  public update(input: PlayerFrameInput): void {
    this.body.setVelocityX(input.moveDirection * this.config.walkSpeed)

    const isGrounded = this.body.blocked.down || this.body.touching.down
    if (input.jumpPressed && isGrounded) {
      this.body.setVelocityY(-this.config.jumpVelocity)
    }

    if (!isGrounded || input.jumpPressed) {
      this.setState(this.body.velocity.y < 0 ? 'jumping' : 'falling')
    } else {
      this.setState(input.moveDirection === 0 ? 'idle' : 'walking')
    }
  }

  public faceToward(targetX: number): void {
    if (targetX !== this.sprite.x) {
      this.sprite.setFlipX(targetX < this.sprite.x)
    }
  }

  private setState(state: CharacterState): void {
    if (this.currentState === state) {
      return
    }

    this.currentState = state
    this.playStateAnimation(state)
  }

  private playStateAnimation(state: CharacterState): void {
    if (!this.hasSpriteSheet || !this.config.animations[state]) {
      return
    }

    const animationKey = this.getAnimationKey(state)
    if (this.scene.anims.exists(animationKey)) {
      this.sprite.anims.play(animationKey, true)
    }
  }

  private registerAnimations(): void {
    if (!this.hasSpriteSheet) {
      return
    }

    for (const state of CHARACTER_STATES) {
      const definition = this.config.animations[state]
      if (!definition) {
        continue
      }

      const animationKey = this.getAnimationKey(state)
      if (!this.scene.anims.exists(animationKey)) {
        this.scene.anims.create({
          key: animationKey,
          frames: this.scene.anims.generateFrameNumbers(this.config.assetKey, {
            start: definition.startFrame,
            end: definition.endFrame,
          }),
          frameRate: definition.frameRate,
          repeat: definition.repeat,
        })
      }
    }
  }

  private getAnimationKey(state: CharacterState): string {
    return `${this.config.id}:${state}`
  }

  private createPlaceholderTexture(config: CharacterConfig): string {
    const textureKey = `placeholder-${config.id}`

    if (this.scene.textures.exists(textureKey)) {
      return textureKey
    }

    const graphics = this.scene.make.graphics({ x: 0, y: 0 }, false)
    const color = config.placeholderColor ?? DEFAULT_PLACEHOLDER_COLOR
    graphics.fillStyle(0x27356e, 1)
    graphics.fillRoundedRect(5, 29, 46, 55, 10)
    graphics.fillStyle(color, 1)
    graphics.fillRoundedRect(7, 27, 42, 54, 9)

    graphics.fillStyle(0x27356e, 1)
    graphics.fillCircle(28, 19, 17)
    graphics.fillStyle(0xffdfbd, 1)
    graphics.fillCircle(28, 18, 15)
    graphics.fillStyle(color, 1)
    graphics.fillRoundedRect(13, 3, 31, 12, 6)

    graphics.fillStyle(0xffffff, 1)
    graphics.fillCircle(34, 19, 3)
    graphics.fillStyle(0x27356e, 1)
    graphics.fillCircle(35, 19, 1.5)
    graphics.lineStyle(2, 0x7d3645, 1)
    graphics.lineBetween(30, 26, 37, 26)

    graphics.fillStyle(0xffdfbd, 1)
    graphics.fillRoundedRect(0, 39, 10, 25, 5)
    graphics.fillRoundedRect(46, 39, 10, 25, 5)
    graphics.generateTexture(textureKey, PLACEHOLDER_WIDTH, PLACEHOLDER_HEIGHT)
    graphics.destroy()

    return textureKey
  }
}
