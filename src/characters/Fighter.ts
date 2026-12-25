import Phaser from 'phaser'
import type { PlayerFrameInput } from '../systems/InputManager'
import { CharacterAnimationController } from './CharacterAnimationController'
import type { CharacterConfig, CharacterState } from './types/CharacterConfig'
import type { FighterSpawnPoint } from './CharacterFactory'

const PLACEHOLDER_WIDTH = 56
const PLACEHOLDER_HEIGHT = 88

export class Fighter {
  public readonly sprite: Phaser.Physics.Arcade.Sprite
  public readonly config: CharacterConfig
  public readonly characterId: string

  private readonly scene: Phaser.Scene
  private readonly body: Phaser.Physics.Arcade.Body
  private readonly animationController: CharacterAnimationController
  private currentState: CharacterState = 'idle'

  public constructor(scene: Phaser.Scene, config: CharacterConfig, position: FighterSpawnPoint) {
    this.scene = scene
    this.config = config
    this.characterId = config.id
    const textureKey = scene.textures.exists(config.spriteSheetAssetKey)
      ? config.spriteSheetAssetKey
      : this.createPlaceholderTexture(config)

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
    this.animationController = new CharacterAnimationController(scene, this.sprite, config)
    this.animationController.update(this.currentState)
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

    this.animationController.update(this.currentState)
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
  }

  private createPlaceholderTexture(config: CharacterConfig): string {
    const textureKey = `placeholder-${config.id}`

    if (this.scene.textures.exists(textureKey)) {
      return textureKey
    }

    const graphics = this.scene.make.graphics({ x: 0, y: 0 }, false)
    const color = config.placeholderColor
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

    if (config.weapon?.type === 'hammer') {
      graphics.fillStyle(0x65462f, 1)
      graphics.fillRoundedRect(47, 39, 4, 29, 2)
      graphics.fillStyle(0x27356e, 1)
      graphics.fillRoundedRect(38, 29, 18, 14, 3)
      graphics.fillStyle(config.weapon.placeholderColor, 1)
      graphics.fillRoundedRect(40, 31, 14, 10, 2)
    }

    graphics.generateTexture(textureKey, PLACEHOLDER_WIDTH, PLACEHOLDER_HEIGHT)
    graphics.destroy()

    return textureKey
  }
}
