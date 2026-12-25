import Phaser from 'phaser'
import { CharacterFactory } from '../characters/CharacterFactory'
import { Fighter } from '../characters/Fighter'
import { characterRegistry } from '../characters/registerCharacters'
import { gameSessionState } from '../systems/GameSessionState'
import { InputManager } from '../systems/InputManager'

export const BATTLE_SCENE = 'BattleScene'

const WIDTH = 960
const HEIGHT = 540
const ARENA_LEFT = 24
const ARENA_RIGHT = WIDTH - ARENA_LEFT
const GROUND_Y = 400
const PLATFORM_HEIGHT = 36
const PLATFORM_TEXTURE = 'cartoon-fighter-arena-platform'

export class BattleScene extends Phaser.Scene {
  private inputManager!: InputManager
  private playerOne!: Fighter
  private playerTwo!: Fighter

  public constructor() {
    super(BATTLE_SCENE)
  }

  public create(): void {
    this.cameras.main.setBounds(0, 0, WIDTH, HEIGHT).setScroll(0, 0)
    this.physics.world.setBounds(ARENA_LEFT, 0, ARENA_RIGHT - ARENA_LEFT, HEIGHT)
    this.drawArena()

    const platform = this.createPlatform()
    const characterFactory = new CharacterFactory(this, characterRegistry)
    const playerOneId = this.resolveCharacterId(
      gameSessionState.playerOneCharacterId,
      'Player 1',
    )
    const playerTwoId = this.resolveCharacterId(
      gameSessionState.playerTwoCharacterId,
      'Player 2',
    )
    this.playerOne = characterFactory.createById(playerOneId, {
      x: 355,
      y: GROUND_Y,
    })
    this.playerTwo = characterFactory.createById(playerTwoId, {
      x: 605,
      y: GROUND_Y,
    })

    this.physics.add.collider(this.playerOne.sprite, platform)
    this.physics.add.collider(this.playerTwo.sprite, platform)
    this.physics.add.collider(this.playerOne.sprite, this.playerTwo.sprite)
    this.inputManager = new InputManager(this)
    this.createBattleHud()
  }

  private resolveCharacterId(requestedId: string | null, playerName: string): string {
    const fallback = characterRegistry.getAll()[0]
    if (!fallback) {
      throw new Error('Cannot start BattleScene because no characters are registered.')
    }

    if (requestedId !== null && characterRegistry.has(requestedId)) {
      return requestedId
    }

    const missingId = requestedId === null ? 'no character was selected' : `ID "${requestedId}" is unknown`
    console.error(
      `[BattleScene] ${playerName}: ${missingId}; using "${fallback.id}" as a safe fallback.`,
    )
    return fallback.id
  }

  public update(): void {
    const input = this.inputManager.readFrame()
    this.playerOne.update(input.playerOne)
    this.playerTwo.update(input.playerTwo)
    this.playerOne.faceToward(this.playerTwo.x)
    this.playerTwo.faceToward(this.playerOne.x)
  }

  private drawArena(): void {
    const graphics = this.add.graphics()
    graphics.fillGradientStyle(0x55cbed, 0x55cbed, 0x654b8f, 0x654b8f, 1)
    graphics.fillRect(0, 0, WIDTH, GROUND_Y)

    graphics.fillStyle(0xffdf74, 0.18)
    graphics.fillTriangle(172, 0, 16, GROUND_Y, 328, GROUND_Y)
    graphics.fillTriangle(788, 0, 632, GROUND_Y, 944, GROUND_Y)

    graphics.fillStyle(0x202c59, 1)
    graphics.fillRect(ARENA_LEFT, 320, ARENA_RIGHT - ARENA_LEFT, 80)
    graphics.fillStyle(0x34457b, 1)
    for (let x = ARENA_LEFT + 14; x < ARENA_RIGHT - 20; x += 48) {
      const rowOffset = Math.floor(x / 48) % 2 === 0 ? 0 : 7
      graphics.fillRoundedRect(x, 336 + rowOffset, 30, 25, 8)
    }

    graphics.fillStyle(0xffdf74, 1)
    graphics.fillRect(ARENA_LEFT, GROUND_Y - 4, ARENA_RIGHT - ARENA_LEFT, 8)
    graphics.fillGradientStyle(0x70495a, 0x70495a, 0x3e294d, 0x3e294d, 1)
    graphics.fillRect(ARENA_LEFT, GROUND_Y + 4, ARENA_RIGHT - ARENA_LEFT, HEIGHT - GROUND_Y)

    graphics.lineStyle(5, 0xffdf74, 1)
    graphics.lineBetween(ARENA_LEFT, 0, ARENA_LEFT, GROUND_Y)
    graphics.lineBetween(ARENA_RIGHT, 0, ARENA_RIGHT, GROUND_Y)

    graphics.fillStyle(0x9a5c62, 1)
    graphics.fillRect(ARENA_LEFT, GROUND_Y + 5, ARENA_RIGHT - ARENA_LEFT, 5)
    graphics.setDepth(0)
  }

  private createPlatform(): Phaser.Types.Physics.Arcade.ImageWithStaticBody {
    if (!this.textures.exists(PLATFORM_TEXTURE)) {
      const graphics = this.make.graphics({ x: 0, y: 0 }, false)
      graphics.fillStyle(0xffffff, 1)
      graphics.fillRect(0, 0, 4, 4)
      graphics.generateTexture(PLATFORM_TEXTURE, 4, 4)
      graphics.destroy()
    }

    return this.physics.add
      .staticImage(WIDTH / 2, GROUND_Y + PLATFORM_HEIGHT / 2, PLATFORM_TEXTURE)
      .setDisplaySize(ARENA_RIGHT - ARENA_LEFT, PLATFORM_HEIGHT)
      .setTint(0x70495a)
      .setDepth(1)
      .refreshBody()
  }

  private createBattleHud(): void {
    this.add
      .text(WIDTH / 2, 28, 'TRAINING ARENA', {
        align: 'center',
        color: '#fff4bd',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        stroke: '#27356e',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(10)

    this.add
      .text(48, 24, 'PLAYER 1', {
        color: '#ffb2a7',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        stroke: '#27356e',
        strokeThickness: 4,
      })
      .setDepth(10)
    this.add
      .text(48, 49, 'A / D  MOVE     W  JUMP', {
        color: '#ffffff',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        stroke: '#27356e',
        strokeThickness: 3,
      })
      .setDepth(10)

    this.add
      .text(WIDTH - 48, 24, 'PLAYER 2', {
        align: 'right',
        color: '#b5d3ff',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        stroke: '#27356e',
        strokeThickness: 4,
      })
      .setOrigin(1, 0)
      .setDepth(10)
    this.add
      .text(WIDTH - 48, 49, '← / →  MOVE     ↑  JUMP', {
        align: 'right',
        color: '#ffffff',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        stroke: '#27356e',
        strokeThickness: 3,
      })
      .setOrigin(1, 0)
      .setDepth(10)

    const back = this.add
      .text(WIDTH / 2, 493, 'BACK TO MENU', {
        align: 'center',
        color: '#fff4bd',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        backgroundColor: '#27356e',
        padding: { x: 14, y: 8 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .setDepth(10)

    back.on('pointerover', () => back.setColor('#ffdf74'))
    back.on('pointerout', () => back.setColor('#fff4bd'))
    back.on('pointerdown', () => this.scene.start('MenuScene'))
  }
}
