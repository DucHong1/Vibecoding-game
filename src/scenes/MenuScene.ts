import Phaser from 'phaser'
import { gameSessionState } from '../systems/GameSessionState'
import { SoundManager } from '../systems/SoundManager'
import {
  AI_DIFFICULTY_SELECTION_SCENE,
  CHARACTER_SELECT_SCENE,
  SETTINGS_SCENE,
} from './SceneKeys'

const WIDTH = 960
const HEIGHT = 540

export class MenuScene extends Phaser.Scene {
  public constructor() {
    super('MenuScene')
  }

  public create(): void {
    SoundManager.current?.startMusic('menu')
    this.cameras.main.setBounds(0, 0, WIDTH, HEIGHT).setScroll(0, 0)
    this.drawBackdrop()
    this.drawDecorations()

    this.add
      .text(WIDTH / 2, 157, 'CARTOON\nFIGHTER', {
        align: 'center',
        color: '#fff4bd',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '66px',
        fontStyle: 'bold',
        lineSpacing: -8,
        stroke: '#27356e',
        strokeThickness: 11,
        shadow: {
          color: '#172653',
          fill: true,
          offsetX: 0,
          offsetY: 9,
          blur: 0,
          stroke: true,
        },
      })
      .setOrigin(0.5)

    this.add
      .text(WIDTH / 2, 292, '2D FIGHTING GAME', {
        align: 'center',
        color: '#fff',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        letterSpacing: 5,
        stroke: '#27356e',
        strokeThickness: 4,
      })
      .setOrigin(0.5)

    this.createMenuButtons()
    this.add
      .text(WIDTH / 2, 502, 'GET READY TO RUMBLE!', {
        align: 'center',
        color: '#e5f8ff',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        letterSpacing: 3,
      })
      .setOrigin(0.5)
      .setAlpha(0.85)
  }

  private drawBackdrop(): void {
    const graphics = this.add.graphics()
    graphics.fillGradientStyle(0x55cbed, 0x55cbed, 0x9be8e2, 0x9be8e2, 1)
    graphics.fillRect(0, 0, WIDTH, HEIGHT)

    graphics.fillStyle(0xffdf74, 1)
    graphics.fillCircle(782, 116, 55)
    graphics.fillStyle(0xfff3b5, 0.3)
    graphics.fillCircle(782, 116, 72)

    graphics.fillStyle(0x69c7b2, 1)
    graphics.fillTriangle(0, 363, 190, 132, 401, 363)
    graphics.fillTriangle(242, 363, 498, 113, 715, 363)
    graphics.fillTriangle(590, 363, 823, 161, WIDTH, 363)

    graphics.fillStyle(0x4aa995, 1)
    graphics.fillTriangle(0, 405, 242, 221, 467, 405)
    graphics.fillTriangle(434, 405, 708, 215, WIDTH, 405)

    graphics.fillStyle(0x47b779, 1)
    graphics.fillRect(0, 385, WIDTH, HEIGHT - 385)
    graphics.fillStyle(0x2d9d65, 1)
    graphics.fillRect(0, 385, WIDTH, 12)
  }

  private drawDecorations(): void {
    const graphics = this.add.graphics()

    graphics.fillStyle(0xffffff, 0.78)
    this.drawCloud(graphics, 165, 115, 1)
    this.drawCloud(graphics, 612, 82, 0.72)

    const confetti: Array<{ x: number; y: number; color: number; angle: number }> = [
      { x: 85, y: 272, color: 0xff6b6b, angle: -22 },
      { x: 878, y: 278, color: 0xffdf74, angle: 18 },
      { x: 133, y: 332, color: 0x8377ef, angle: 28 },
      { x: 825, y: 344, color: 0xff6b6b, angle: -30 },
      { x: 324, y: 93, color: 0xffdf74, angle: 30 },
      { x: 690, y: 280, color: 0x8377ef, angle: -17 },
    ]

    for (const piece of confetti) {
      this.add
        .rectangle(piece.x, piece.y, 13, 30, piece.color)
        .setAngle(piece.angle)
        .setAlpha(0.9)
    }

    this.add.star(255, 122, 5, 7, 17, 0xfff4bd).setAngle(-12)
    this.add.star(713, 176, 5, 6, 14, 0xffffff).setAngle(14)
    this.add.star(74, 189, 5, 5, 12, 0xffffff).setAlpha(0.9)
  }

  private drawCloud(graphics: Phaser.GameObjects.Graphics, x: number, y: number, scale: number): void {
    graphics.fillCircle(x, y, 23 * scale)
    graphics.fillCircle(x + 24 * scale, y - 10 * scale, 30 * scale)
    graphics.fillCircle(x + 52 * scale, y, 21 * scale)
    graphics.fillRoundedRect(
      x - 5 * scale,
      y - 1 * scale,
      64 * scale,
      22 * scale,
      11 * scale,
    )
  }

  private createMenuButtons(): void {
    this.createMenuButton(126, '1 PLAYER', 0xff6b62, () => {
      gameSessionState.reset()
      gameSessionState.chooseGameMode('single-player-vs-ai')
      this.scene.start(AI_DIFFICULTY_SELECTION_SCENE)
    })
    this.createMenuButton(362, '2 PLAYERS', 0x368a68, () => {
      gameSessionState.reset()
      gameSessionState.chooseGameMode('local-two-player')
      this.scene.start(CHARACTER_SELECT_SCENE)
    })
    this.createMenuButton(598, 'SETTINGS', 0x455b91, () => {
      this.scene.start(SETTINGS_SCENE)
    })
    this.createMenuButton(834, 'EXIT', 0xc65359, () => this.showExitMessage())
  }

  private createMenuButton(
    centerX: number,
    text: string,
    color: number,
    onClick: () => void,
  ): void {
    const button = this.add.container(centerX, 410)
    const shadow = this.add
      .rectangle(0, 8, 205, 78, 0x26366e)
      .setStrokeStyle(4, 0x26366e)
    const face = this.add
      .rectangle(0, 0, 205, 78, color)
      .setStrokeStyle(5, 0xfff4bd)
    const label = this.add
      .text(0, -1, text, {
        align: 'center',
        color: '#fff8d8',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        stroke: '#b63e55',
        strokeThickness: 4,
      })
      .setOrigin(0.5)

    button.add([shadow, face, label])
    button.setSize(205, 86).setInteractive({ useHandCursor: true })
    button.on('pointerover', () => {
      this.tweens.add({ targets: button, scale: 1.07, duration: 120, ease: 'Back.Out' })
      face.setFillStyle(Phaser.Display.Color.IntegerToColor(color).brighten(14).color)
    })
    button.on('pointerout', () => {
      this.tweens.add({ targets: button, scale: 1, duration: 120, ease: 'Back.Out' })
      face.setFillStyle(color)
    })
    button.on('pointerdown', () => {
      SoundManager.current?.play('ui')
      onClick()
    })
  }

  private showExitMessage(): void {
    const overlay = this.add.container(0, 0).setDepth(20)
    const shade = this.add
      .rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x101a3c, 0.78)
      .setInteractive()
    const panel = this.add
      .rectangle(WIDTH / 2, HEIGHT / 2, 560, 190, 0x26366e)
      .setStrokeStyle(4, 0xffdf74)
    const message = this.add
      .text(WIDTH / 2, 230, 'CLOSE THIS BROWSER TAB TO EXIT', {
        align: 'center',
        color: '#fff4bd',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
    const back = this.add
      .text(WIDTH / 2, 300, 'BACK TO GAME', {
        align: 'center',
        color: '#ffffff',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        backgroundColor: '#368a68',
        padding: { x: 18, y: 10 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
    back.on('pointerover', () => back.setColor('#ffdf74'))
    back.on('pointerout', () => back.setColor('#ffffff'))
    back.on('pointerdown', () => {
      SoundManager.current?.play('ui')
      overlay.destroy()
    })
    overlay.add([shade, panel, message, back])
  }
}
