import Phaser from 'phaser'
import type { PlayerFrameInput } from '../systems/InputManager'
import { AttackController } from '../combat/AttackController'
import { HealthComponent } from '../combat/HealthComponent'
import { SkillController } from '../combat/SkillController'
import { Hitbox } from '../combat/Hitbox'
import { Hurtbox } from '../combat/Hurtbox'
import { UltimateMeter } from '../combat/UltimateMeter'
import { CharacterAnimationController } from './CharacterAnimationController'
import type {
  BuffableFighterAttribute,
  CharacterConfig,
  CharacterState,
} from './types/CharacterConfig'
import type { FighterSpawnPoint } from './CharacterFactory'

const PLACEHOLDER_WIDTH = 56
const PLACEHOLDER_HEIGHT = 88

export class Fighter {
  public readonly sprite: Phaser.Physics.Arcade.Sprite
  public readonly config: CharacterConfig
  public readonly characterId: string
  public readonly health: HealthComponent
  public readonly attackController: AttackController
  public readonly skillController: SkillController
  public readonly ultimateMeter: UltimateMeter
  public readonly hitbox = new Hitbox()
  public readonly hurtbox = new Hurtbox()

  private readonly scene: Phaser.Scene
  private readonly body: Phaser.Physics.Arcade.Body
  private readonly animationController: CharacterAnimationController
  private currentState: CharacterState = 'idle'
  private hitstunRemaining = 0
  private hitstopPaused = false
  private movesBeforeHitstop = true
  private skillActionLocked = false
  private nextBuffId = 0
  private readonly buffs = new Map<
    number,
    Readonly<Partial<Record<BuffableFighterAttribute, number>>>
  >()

  public constructor(scene: Phaser.Scene, config: CharacterConfig, position: FighterSpawnPoint) {
    this.scene = scene
    this.config = config
    this.characterId = config.id
    this.health = new HealthComponent(config.maxHealth)
    this.attackController = new AttackController(config.combat.normalAttack)
    this.skillController = new SkillController(config.combat)
    this.ultimateMeter = new UltimateMeter(config.ultimateMeter)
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
    this.updateHurtbox()
  }

  public get x(): number {
    return this.sprite.x
  }

  public get feetY(): number {
    return this.body.position.y + this.body.height
  }

  public get facingDirection(): -1 | 1 {
    return this.sprite.flipX ? -1 : 1
  }

  public get isBlocking(): boolean {
    return this.currentState === 'blocking'
  }

  public get isDefeated(): boolean {
    return this.health.isDepleted
  }

  public get state(): CharacterState {
    return this.currentState
  }

  public get isInHitstun(): boolean {
    return this.hitstunRemaining > 0
  }

  public get walkSpeed(): number {
    return this.config.walkSpeed * this.getBuffMultiplier('walkSpeed')
  }

  public get jumpVelocity(): number {
    return this.config.jumpVelocity * this.getBuffMultiplier('jumpVelocity')
  }

  public get attackPowerMultiplier(): number {
    return this.getBuffMultiplier('attackPower')
  }

  public get defense(): number {
    return this.config.defense * this.getBuffMultiplier('defense')
  }

  public update(input: PlayerFrameInput, delta: number): void {
    if (this.hitstopPaused) {
      return
    }

    this.attackController.update(delta)
    this.updateHurtbox()

    if (this.isDefeated) {
      this.attackController.cancel()
      this.body.setVelocity(0, 0)
      this.setState('defeated')
      return
    }

    if (this.hitstunRemaining > 0) {
      this.hitstunRemaining = Math.max(0, this.hitstunRemaining - delta)
      if (this.hitstunRemaining > 0) {
        this.setState('hit')
        return
      }
      this.body.setVelocityX(0)
    }

    if (this.attackController.isAttacking) {
      this.body.setVelocityX(0)
      this.setState('attacking')
      return
    }

    if (this.skillActionLocked) {
      this.body.setVelocityX(0)
      this.setState('attacking')
      return
    }

    if (input.blockHeld) {
      this.body.setVelocityX(0)
      this.setState('blocking')
      return
    }

    if (input.attackPressed && this.attackController.start()) {
      this.body.setVelocityX(0)
      this.setState('attacking')
      return
    }

    this.body.setVelocityX(input.moveDirection * this.walkSpeed)

    const isGrounded = this.body.blocked.down || this.body.touching.down
    if (input.jumpPressed && isGrounded) {
      this.body.setVelocityY(-this.jumpVelocity)
    }

    if (!isGrounded || input.jumpPressed) {
      this.setState(this.body.velocity.y < 0 ? 'jumping' : 'falling')
    } else {
      this.setState(input.moveDirection === 0 ? 'idle' : 'walking')
    }

    this.updateHurtbox()
  }

  public faceToward(targetX: number): void {
    if (targetX !== this.sprite.x) {
      this.sprite.setFlipX(targetX < this.sprite.x)
    }
  }

  public receiveHit(
    damage: number,
    knockback: CharacterConfig['combat']['normalAttack']['knockback'],
    hitstunDuration: number,
    attackerFacing: -1 | 1,
    blocked: boolean,
  ): void {
    if (this.isDefeated) {
      return
    }

    this.health.applyDamage(damage)
    if (this.health.isDepleted) {
      this.hitstunRemaining = 0
      this.attackController.cancel()
      this.body.allowGravity = false
      this.body.setVelocity(0, 0)
      this.setState('defeated')
      return
    }

    if (blocked) {
      return
    }

    this.attackController.cancel()
    this.hitstunRemaining = hitstunDuration
    this.body.setVelocityX(attackerFacing * knockback.horizontal)
    this.body.setVelocityY(-knockback.vertical)
    this.setState('hit')
  }

  public applyTemporaryBuff(
    modifiers: Readonly<Partial<Record<BuffableFighterAttribute, number>>>,
  ): () => void {
    for (const [attribute, multiplier] of Object.entries(modifiers)) {
      if (multiplier !== undefined && (!Number.isFinite(multiplier) || multiplier < 0)) {
        throw new RangeError(`Buff multiplier for "${attribute}" must be non-negative and finite.`)
      }
    }

    const buffId = this.nextBuffId++
    this.buffs.set(buffId, modifiers)
    return () => this.buffs.delete(buffId)
  }

  public setSkillActionLocked(locked: boolean): void {
    this.skillActionLocked = locked
  }

  public playSkillAnimation(animationKey: string): void {
    this.animationController.playActionAnimation(animationKey)
  }

  public beginHitstop(): void {
    if (this.hitstopPaused) {
      return
    }

    this.hitstopPaused = true
    this.movesBeforeHitstop = this.body.moves
    this.body.moves = false
    this.animationController.pause()
  }

  public endHitstop(): void {
    if (!this.hitstopPaused) {
      return
    }

    this.body.moves = this.movesBeforeHitstop
    this.hitstopPaused = false
    this.animationController.resume(this.currentState)
  }

  public freeze(): void {
    this.attackController.cancel()
    this.hitstunRemaining = 0
    this.body.allowGravity = false
    this.body.setVelocity(0, 0)
    if (!this.isDefeated) {
      this.setState('idle')
    }
  }

  private setState(state: CharacterState): void {
    if (this.currentState === state) {
      return
    }

    this.currentState = state
    if (!this.hitstopPaused) {
      this.animationController.update(state)
    }
  }

  private updateHurtbox(): void {
    this.hurtbox.update(
      this.body.position.x,
      this.body.position.y,
      this.body.width,
      this.body.height,
    )
  }

  private getBuffMultiplier(attribute: BuffableFighterAttribute): number {
    let multiplier = 1
    for (const buff of this.buffs.values()) {
      multiplier *= buff[attribute] ?? 1
    }
    return multiplier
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
