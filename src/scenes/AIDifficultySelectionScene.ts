import Phaser from 'phaser'
import { AI_DIFFICULTY_PROFILES, type AIDifficulty } from '../ai/AIDifficultyConfig'
import { gameSessionState } from '../systems/GameSessionState'
import { SoundManager } from '../systems/SoundManager'
import {
  AI_DIFFICULTY_SELECTION_SCENE,
  CHARACTER_SELECT_SCENE,
  GAME_MODE_SELECTION_SCENE,
} from './SceneKeys'

const WIDTH = 960
const HEIGHT = 540

const DIFFICULTIES: readonly {
  readonly value: AIDifficulty
  readonly title: string
  readonly description: string
  readonly color: number
  readonly keyCode: number
}[] = [
  {
    value: 'EASY',
    title: 'EASY',
    description: 'Relaxed pace, rare blocks,\nand occasional missed attacks.',
    color: 0x368a68,
    keyCode: Phaser.Input.Keyboard.KeyCodes.E,
  },
  {
    value: 'NORMAL',
    title: 'NORMAL',
    description: 'Balanced spacing, attacks,\nskills and defensive reads.',
    color: 0xc07b36,
    keyCode: Phaser.Input.Keyboard.KeyCodes.N,
  },
  {
    value: 'HARD',
    title: 'HARD',
    description: 'Quick reactions, better defense\nand strategic skill use.',
    color: 0xc65359,
    keyCode: Phaser.Input.Keyboard.KeyCodes.H,
  },
]

export class AIDifficultySelectionScene extends Phaser.Scene {
  private readonly difficultyKeys = new Map<AIDifficulty, Phaser.Input.Keyboard.Key>()
  private escapeKey!: Phaser.Input.Keyboard.Key

  public constructor() {
    super(AI_DIFFICULTY_SELECTION_SCENE)
  }

  public create(): void {
    if (gameSessionState.gameMode !== 'single-player-vs-ai') {
      throw new Error('AI difficulty selection requires single-player versus AI mode.')
    }

    this.cameras.main.setBounds(0, 0, WIDTH, HEIGHT).setScroll(0, 0)
    this.drawBackground()
    this.add
      .text(WIDTH / 2, 82, 'CHOOSE CPU DIFFICULTY', {
        align: 'center',
        color: '#fff4bd',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '38px',
        fontStyle: 'bold',
        stroke: '#27356e',
        strokeThickness: 8,
      })
      .setOrigin(0.5)

    const keyboard = this.input.keyboard
    if (!keyboard) {
      throw new Error('Keyboard input is required for AIDifficultySelectionScene.')
    }
    this.difficultyKeys.clear()

    DIFFICULTIES.forEach((difficulty, index) => {
      const centerX = 180 + index * 300
      this.createDifficultyCard(centerX, difficulty)
      this.difficultyKeys.set(
        difficulty.value,
        keyboard.addKey(difficulty.keyCode),
      )
    })
    this.escapeKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC)

    const back = this.add
      .text(WIDTH / 2, 482, 'BACK TO GAME MODES', {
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
      this.scene.start(GAME_MODE_SELECTION_SCENE)
    })
  }

  public update(): void {
    for (const [difficulty, key] of this.difficultyKeys) {
      if (Phaser.Input.Keyboard.JustDown(key)) {
        this.selectDifficulty(difficulty)
        return
      }
    }

    if (Phaser.Input.Keyboard.JustDown(this.escapeKey)) {
      this.scene.start(GAME_MODE_SELECTION_SCENE)
    }
  }

  private createDifficultyCard(
    centerX: number,
    difficulty: (typeof DIFFICULTIES)[number],
  ): void {
    const profile = AI_DIFFICULTY_PROFILES[difficulty.value]
    const card = this.add.container(centerX, 275)
    const face = this.add
      .rectangle(0, 0, 260, 260, 0x304783)
      .setStrokeStyle(5, difficulty.color)
    const badge = this.add
      .circle(0, -72, 36, difficulty.color)
      .setStrokeStyle(3, 0xfff4bd)
    const keyHint = this.add
      .text(0, -72, difficulty.title.slice(0, 1), {
        color: '#ffffff',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
    const title = this.add
      .text(0, -14, difficulty.title, {
        color: '#fff4bd',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
    const description = this.add
      .text(0, 40, difficulty.description, {
        align: 'center',
        color: '#ffffff',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '14px',
        lineSpacing: 7,
      })
      .setOrigin(0.5)
    const reaction = this.add
      .text(
        0,
        100,
        `REACTION  ${profile.reactionDelay.minimum}–${profile.reactionDelay.maximum} ms`,
        {
          color: '#dce7ff',
          fontFamily: 'Trebuchet MS, Arial, sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
        },
      )
      .setOrigin(0.5)

    card.add([face, badge, keyHint, title, description, reaction])
    card.setSize(260, 260).setInteractive({ useHandCursor: true })
    card.on('pointerover', () => {
      this.tweens.add({ targets: card, scale: 1.04, duration: 130, ease: 'Back.Out' })
      face.setFillStyle(0x3c5793)
    })
    card.on('pointerout', () => {
      this.tweens.add({ targets: card, scale: 1, duration: 130, ease: 'Back.Out' })
      face.setFillStyle(0x304783)
    })
    card.on('pointerdown', () => this.selectDifficulty(difficulty.value))
  }

  private selectDifficulty(difficulty: AIDifficulty): void {
    SoundManager.current?.play('ui')
    gameSessionState.chooseAIDifficulty(difficulty)
    this.scene.start(CHARACTER_SELECT_SCENE)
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
}
