import Phaser from 'phaser'
import { gameSessionState } from '../systems/GameSessionState'
import { SoundManager } from '../systems/SoundManager'
import { BATTLE_SCENE } from './BattleScene'
import { MENU_SCENE } from './BootScene'
import { PAUSE_SCENE } from './SceneKeys'

const WIDTH = 960
const HEIGHT = 540
const FONT = 'Trebuchet MS, Arial, sans-serif'

export class PauseScene extends Phaser.Scene {
  private transitioning = false
  private keyboard!: Phaser.Input.Keyboard.KeyboardPlugin
  private escapeKey!: Phaser.Input.Keyboard.Key
  private pauseKey!: Phaser.Input.Keyboard.Key

  public constructor() {
    super({ key: PAUSE_SCENE, active: false })
  }

  public create(): void {
    this.transitioning = false
    this.cameras.main.setBounds(0, 0, WIDTH, HEIGHT).setScroll(0, 0)
    this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x101a3c, 0.78)
    this.add
      .rectangle(WIDTH / 2, 270, 520, 360, 0x26366e)
      .setStrokeStyle(4, 0xffdf74)
    this.add
      .text(WIDTH / 2, 144, 'PAUSED', {
        align: 'center',
        color: '#fff4bd',
        fontFamily: FONT,
        fontSize: '38px',
        fontStyle: 'bold',
        stroke: '#172653',
        strokeThickness: 7,
      })
      .setOrigin(0.5)

    this.createButton(270, 'RESUME', 0x368a68, this.resumeBattle)
    this.createButton(330, 'RESTART MATCH', 0x455b91, this.restartMatch)
    this.createButton(390, 'RETURN TO MAIN MENU', 0xc65359, this.returnToMainMenu)

    const keyboard = this.input.keyboard
    if (!keyboard) {
      throw new Error('Keyboard input is required for PauseScene.')
    }
    this.keyboard = keyboard
    this.escapeKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC)
    this.pauseKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P)
    keyboard.on('keydown', this.handleEscapeKey, this)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.removeKeyboardListener, this)
  }

  public update(): void {
    if (
      Phaser.Input.Keyboard.JustDown(this.escapeKey) ||
      Phaser.Input.Keyboard.JustDown(this.pauseKey)
    ) {
      this.resumeBattle()
    }
  }

  private createButton(
    y: number,
    label: string,
    color: number,
    action: () => void,
  ): void {
    const button = this.add.container(WIDTH / 2, y)
    const face = this.add
      .rectangle(0, 0, 270, 46, color)
      .setStrokeStyle(2, 0xfff4bd)
    const text = this.add
      .text(0, 0, label, {
        align: 'center',
        color: '#ffffff',
        fontFamily: FONT,
        fontSize: '15px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
    button.add([face, text])
    button.setSize(270, 46).setInteractive({ useHandCursor: true })
    button.on('pointerover', () => {
      face.setFillStyle(Phaser.Display.Color.IntegerToColor(color).brighten(14).color)
    })
    button.on('pointerout', () => face.setFillStyle(color))
    button.on('pointerdown', () => {
      SoundManager.current?.play('ui')
      action.call(this)
    })
  }

  private readonly resumeBattle = (): void => {
    if (this.transitioning) {
      return
    }
    this.transitioning = true
    this.scene.resume(BATTLE_SCENE)
    this.scene.stop(PAUSE_SCENE)
  }

  private readonly restartMatch = (): void => {
    if (this.transitioning) {
      return
    }
    this.transitioning = true
    this.scene.stop(BATTLE_SCENE)
    this.scene.start(BATTLE_SCENE)
  }

  private readonly returnToMainMenu = (): void => {
    if (this.transitioning) {
      return
    }
    this.transitioning = true
    gameSessionState.reset()
    this.scene.stop(BATTLE_SCENE)
    this.scene.run(MENU_SCENE)
    this.scene.stop(PAUSE_SCENE)
  }

  private readonly handleEscapeKey = (event: KeyboardEvent): void => {
    const isResumeKey =
      event.code === 'Escape' ||
      event.key === 'Escape' ||
      event.key === 'Esc' ||
      event.keyCode === Phaser.Input.Keyboard.KeyCodes.ESC ||
      event.code === 'KeyP'
    if (isResumeKey && !event.repeat) {
      this.resumeBattle()
    }
  }

  private removeKeyboardListener(): void {
    this.keyboard.off('keydown', this.handleEscapeKey, this)
  }
}
