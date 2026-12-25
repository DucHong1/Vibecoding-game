import Phaser from 'phaser'
import { gameSettings, type GameSettingsValues } from '../systems/GameSettings'
import { SoundManager } from '../systems/SoundManager'
import { SETTINGS_SCENE } from './SceneKeys'

const WIDTH = 960
const HEIGHT = 540
const FONT = 'Trebuchet MS, Arial, sans-serif'

export class SettingsScene extends Phaser.Scene {
  public constructor() {
    super(SETTINGS_SCENE)
  }

  public create(): void {
    this.cameras.main.setBounds(0, 0, WIDTH, HEIGHT).setScroll(0, 0)
    this.drawBackground()
    this.add
      .text(WIDTH / 2, 76, 'SETTINGS', {
        align: 'center',
        color: '#fff4bd',
        fontFamily: FONT,
        fontSize: '38px',
        fontStyle: 'bold',
        stroke: '#27356e',
        strokeThickness: 8,
      })
      .setOrigin(0.5)

    this.add
      .rectangle(WIDTH / 2, 286, 690, 330, 0x1e2d59, 0.96)
      .setStrokeStyle(3, 0x7183b3)
    this.drawVolumeControl('MUSIC VOLUME', 'musicVolume', 184)
    this.drawVolumeControl('SFX VOLUME', 'sfxVolume', 250)
    this.drawToggle('MUTE AUDIO', 318, (settings) => settings.muted, (value) => {
      gameSettings.update({ muted: value })
    })
    this.drawToggle('SCREEN SHAKE', 364, (settings) => settings.screenShake, (value) => {
      gameSettings.update({ screenShake: value })
    })
    this.drawFullscreenButton()
    this.drawBackButton()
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
  }

  private drawVolumeControl(
    label: string,
    setting: 'musicVolume' | 'sfxVolume',
    y: number,
  ): void {
    this.add
      .text(200, y, label, {
        color: '#fff4bd',
        fontFamily: FONT,
        fontSize: '18px',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5)
    const value = this.add
      .text(745, y, '', {
        align: 'right',
        color: '#ffffff',
        fontFamily: FONT,
        fontSize: '16px',
        fontStyle: 'bold',
      })
      .setOrigin(1, 0.5)
    this.createButton(790, y, '−', 0x455b91, () => {
      gameSettings.update({ [setting]: Math.max(0, gameSettings.current[setting] - 0.1) })
      this.refreshVolume(value, setting)
    })
    this.createButton(860, y, '+', 0x368a68, () => {
      gameSettings.update({ [setting]: Math.min(1, gameSettings.current[setting] + 0.1) })
      this.refreshVolume(value, setting)
    })
    this.refreshVolume(value, setting)
  }

  private refreshVolume(
    text: Phaser.GameObjects.Text,
    setting: 'musicVolume' | 'sfxVolume',
  ): void {
    text.setText(`${Math.round(gameSettings.current[setting] * 100)}%`)
  }

  private drawToggle(
    label: string,
    y: number,
    read: (settings: GameSettingsValues) => boolean,
    write: (value: boolean) => void,
  ): void {
    this.add
      .text(200, y, label, {
        color: '#fff4bd',
        fontFamily: FONT,
        fontSize: '16px',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5)
    const button = this.createButton(815, y, '', 0x455b91, () => {
      write(!read(gameSettings.current))
      this.refreshToggle(button, read)
    }, 140, 34)
    this.refreshToggle(button, read)
  }

  private refreshToggle(
    button: Phaser.GameObjects.Container,
    read: (settings: GameSettingsValues) => boolean,
  ): void {
    const label = button.getAt(1)
    if (label instanceof Phaser.GameObjects.Text) {
      const enabled = read(gameSettings.current)
      label.setText(enabled ? 'ON' : 'OFF')
      const face = button.getAt(0)
      if (face instanceof Phaser.GameObjects.Rectangle) {
        face.setFillStyle(enabled ? 0x368a68 : 0x455b91)
      }
    }
  }

  private drawFullscreenButton(): void {
    this.add
      .text(200, 410, 'FULLSCREEN', {
        color: '#fff4bd',
        fontFamily: FONT,
        fontSize: '16px',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5)
    const button = this.createButton(815, 410, '', 0x455b91, () => {
      if (!document.fullscreenEnabled) {
        const label = button.getAt(1)
        if (label instanceof Phaser.GameObjects.Text) {
          label.setText('UNAVAILABLE')
        }
        return
      }

      if (this.scale.isFullscreen) {
        this.scale.stopFullscreen()
        gameSettings.update({ fullscreen: false })
      } else {
        this.scale.startFullscreen()
        gameSettings.update({ fullscreen: true })
      }
      this.refreshFullscreen(button)
    }, 140, 34)
    this.scale.on('enterfullscreen', this.handleFullscreenChange, this)
    this.scale.on('leavefullscreen', this.handleFullscreenChange, this)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('enterfullscreen', this.handleFullscreenChange, this)
      this.scale.off('leavefullscreen', this.handleFullscreenChange, this)
    })
    this.refreshFullscreen(button)
  }

  private readonly handleFullscreenChange = (): void => {
    gameSettings.update({ fullscreen: this.scale.isFullscreen })
  }

  private refreshFullscreen(button: Phaser.GameObjects.Container): void {
    const label = button.getAt(1)
    if (label instanceof Phaser.GameObjects.Text) {
      label.setText(this.scale.isFullscreen ? 'ON' : 'OFF')
      const face = button.getAt(0)
      if (face instanceof Phaser.GameObjects.Rectangle) {
        face.setFillStyle(this.scale.isFullscreen ? 0x368a68 : 0x455b91)
      }
    }
  }

  private drawBackButton(): void {
    this.createButton(WIDTH / 2, 474, 'BACK TO MENU', 0xc65359, () => {
      SoundManager.current?.play('ui')
      this.scene.start('MenuScene')
    }, 220, 48)
  }

  private createButton(
    x: number,
    y: number,
    label: string,
    color: number,
    onClick: () => void,
    width = 54,
    height = 38,
  ): Phaser.GameObjects.Container {
    const button = this.add.container(x, y)
    const face = this.add
      .rectangle(0, 0, width, height, color)
      .setStrokeStyle(2, 0xfff4bd)
    const text = this.add
      .text(0, 0, label, {
        align: 'center',
        color: '#ffffff',
        fontFamily: FONT,
        fontSize: width > 100 ? '14px' : '21px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
    button.add([face, text])
    button.setSize(width, height).setInteractive({ useHandCursor: true })
    button.on('pointerover', () => {
      face.setFillStyle(Phaser.Display.Color.IntegerToColor(color).brighten(14).color)
    })
    button.on('pointerout', () => face.setFillStyle(color))
    button.on('pointerdown', () => {
      SoundManager.current?.play('ui')
      onClick()
    })
    return button
  }
}
