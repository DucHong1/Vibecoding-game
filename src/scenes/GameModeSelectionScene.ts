import Phaser from 'phaser'
import { gameSessionState } from '../systems/GameSessionState'
import { SoundManager } from '../systems/SoundManager'
import {
  AI_DIFFICULTY_SELECTION_SCENE,
  CHARACTER_SELECT_SCENE,
  GAME_MODE_SELECTION_SCENE,
} from './SceneKeys'

const WIDTH = 960
const HEIGHT = 540

export class GameModeSelectionScene extends Phaser.Scene {
  private enterKey!: Phaser.Input.Keyboard.Key
  private escapeKey!: Phaser.Input.Keyboard.Key

  public constructor() {
    super(GAME_MODE_SELECTION_SCENE)
  }

  public create(): void {
    this.cameras.main.setBounds(0, 0, WIDTH, HEIGHT).setScroll(0, 0)
    this.drawBackground()
    this.add
      .text(WIDTH / 2, 82, 'CHOOSE YOUR GAME MODE', {
        align: 'center',
        color: '#fff4bd',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '38px',
        fontStyle: 'bold',
        stroke: '#27356e',
        strokeThickness: 8,
      })
      .setOrigin(0.5)

    this.createModeCard(
      285,
      '2 PLAYERS LOCAL',
      'Choose fighters in turn\nand battle on one keyboard.',
      '2P',
      this.startLocalMode,
    )
    this.createModeCard(
      675,
      '1 PLAYER VS AI',
      'Choose a difficulty, then\nfight a CPU opponent.',
      'CPU',
      this.startAIMode,
    )

    const keyboard = this.input.keyboard
    if (!keyboard) {
      throw new Error('Keyboard input is required for GameModeSelectionScene.')
    }
    this.enterKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER)
    this.escapeKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC)

    const back = this.add
      .text(WIDTH / 2, 482, 'BACK TO MENU', {
        align: 'center',
        color: '#fff4bd',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        backgroundColor: '#27356e',
        padding: { x: 16, y: 9 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
    back.on('pointerover', () => back.setColor('#ffdf74'))
    back.on('pointerout', () => back.setColor('#fff4bd'))
    back.on('pointerdown', () => {
      SoundManager.current?.play('ui')
      this.scene.start('MenuScene')
    })
  }

  public update(): void {
    if (Phaser.Input.Keyboard.JustDown(this.enterKey)) {
      this.startLocalMode()
    }

    if (Phaser.Input.Keyboard.JustDown(this.escapeKey)) {
      this.scene.start('MenuScene')
    }
  }

  private drawBackground(): void {
    const graphics = this.add.graphics()
    graphics.fillGradientStyle(0x15244f, 0x15244f, 0x362d68, 0x362d68, 1)
    graphics.fillRect(0, 0, WIDTH, HEIGHT)
    graphics.fillStyle(0xffdf74, 0.1)
    graphics.fillCircle(480, 262, 270)
    graphics.lineStyle(2, 0x8c9be2, 0.12)
    for (let x = -300; x < WIDTH + 300; x += 72) {
      graphics.lineBetween(x, 0, x + 250, HEIGHT)
    }
    graphics.fillStyle(0x111d42, 0.7)
    graphics.fillRoundedRect(60, 412, 840, 68, 24)
  }

  private createModeCard(
    centerX: number,
    title: string,
    description: string,
    iconLabel: string,
    onSelect: () => void,
  ): void {
    const card = this.add.container(centerX, 280)
    const color = 0x304783
    const outline = 0xffdf74
    const face = this.add
      .rectangle(0, 0, 330, 260, color)
      .setStrokeStyle(5, outline)
    const badge = this.add
      .circle(0, -68, 35, 0xff6b62)
      .setStrokeStyle(4, 0xfff4bd)
    const icon = this.add
      .text(0, -68, iconLabel, {
        align: 'center',
        color: '#fff8d8',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: iconLabel.length > 2 ? '16px' : '24px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
    const heading = this.add
      .text(0, -6, title, {
        align: 'center',
        color: '#fff4bd',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '23px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
    const detail = this.add
      .text(0, 43, description, {
        align: 'center',
        color: '#ffffff',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '16px',
        lineSpacing: 7,
      })
      .setOrigin(0.5)

    card.add([face, badge, icon, heading, detail])

    card.setSize(330, 260).setInteractive({ useHandCursor: true })
    card.on('pointerover', () => {
      this.tweens.add({ targets: card, scale: 1.04, duration: 130, ease: 'Back.Out' })
      face.setFillStyle(0x3c5793)
    })
    card.on('pointerout', () => {
      this.tweens.add({ targets: card, scale: 1, duration: 130, ease: 'Back.Out' })
      face.setFillStyle(0x304783)
    })
    card.on('pointerdown', onSelect)
  }

  private readonly startLocalMode = (): void => {
    SoundManager.current?.play('ui')
    gameSessionState.chooseGameMode('local-two-player')
    this.scene.start(CHARACTER_SELECT_SCENE)
  }

  private readonly startAIMode = (): void => {
    SoundManager.current?.play('ui')
    gameSessionState.chooseGameMode('single-player-vs-ai')
    this.scene.start(AI_DIFFICULTY_SELECTION_SCENE)
  }
}
