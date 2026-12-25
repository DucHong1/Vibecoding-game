import Phaser from 'phaser'
import type { Fighter } from '../characters/Fighter'
import type { ComboSystem } from '../combat/ComboSystem'
import { ComboCounter } from './ComboCounter'
import { SkillHUD } from './SkillHUD'

const WIDTH = 960
const HEIGHT = 540
const FONT = 'Trebuchet MS, Arial, sans-serif'
const BAR_WIDTH = 280

export class BattleHUD {
  private readonly scene: Phaser.Scene
  private readonly playerOne: Fighter
  private readonly playerTwo: Fighter
  private readonly playerOneBar: Phaser.GameObjects.Graphics
  private readonly playerTwoBar: Phaser.GameObjects.Graphics
  private readonly playerOneHealthText: Phaser.GameObjects.Text
  private readonly playerTwoHealthText: Phaser.GameObjects.Text
  private readonly matchTimeText: Phaser.GameObjects.Text
  private readonly unsubscribePlayerOne: () => void
  private readonly unsubscribePlayerTwo: () => void
  private readonly unsubscribeCombos: () => void
  private readonly comboCounters: ReadonlyMap<Fighter, ComboCounter>
  private readonly skillHUDs: readonly [SkillHUD, SkillHUD]
  private readonly damagePopups = new Set<Phaser.GameObjects.Text>()
  private playerOneDisplayedRatio = 1
  private playerTwoDisplayedRatio = 1
  private playerOneTargetRatio = 1
  private playerTwoTargetRatio = 1
  private resultOverlay: Phaser.GameObjects.Container | null = null

  public constructor(
    scene: Phaser.Scene,
    playerOne: Fighter,
    playerTwo: Fighter,
    onBackToMenu: () => void,
    comboSystem: ComboSystem,
    opponentLabel: string,
    playerTwoIsAI: boolean,
    onPause: () => void,
  ) {
    this.scene = scene
    this.playerOne = playerOne
    this.playerTwo = playerTwo
    this.drawPlayerPanel(24, 'PLAYER 1', playerOne.config.name, 0xf05e5e, false)
    this.drawPlayerPanel(574, opponentLabel, playerTwo.config.name, 0x4c9ff0, true)
    this.playerOneBar = scene.add.graphics().setDepth(11)
    this.playerTwoBar = scene.add.graphics().setDepth(11)
    this.playerOneHealthText = this.addText(374, 52, '', 13, '#fff4bd', true)
      .setOrigin(1, 0)
    this.playerTwoHealthText = this.addText(624, 52, '', 13, '#fff4bd', true)
      .setOrigin(0, 0)
    this.addText(WIDTH / 2, 26, 'TRAINING ARENA', 23, '#fff4bd', true).setOrigin(0.5)
    this.addText(34, 96, 'A / D MOVE   W JUMP   J ATTACK   K BLOCK   U / I / O SKILLS', 10, '#ffffff', true)
    this.addText(
      WIDTH - 34,
      96,
      playerTwoIsAI
        ? 'CPU OPPONENT · AI CONTROLS PLAYER 2'
        : 'ARROWS MOVE   UP JUMP   NUM 1 ATTACK   NUM 2 BLOCK   NUM 3 / 4 / 5 SKILLS',
      10,
      '#ffffff',
      true,
    ).setOrigin(1, 0)
    this.skillHUDs = [
      new SkillHUD(scene, playerOne, 'left', 0xf05e5e, {
        skill1: 'U',
        skill2: 'I',
        ultimate: 'O',
      }),
      new SkillHUD(scene, playerTwo, 'right', 0x4c9ff0, {
        skill1: playerTwoIsAI ? '' : 'NUM 3',
        skill2: playerTwoIsAI ? '' : 'NUM 4',
        ultimate: playerTwoIsAI ? '' : 'NUM 5',
      }),
    ]
    const playerOneCombo = new ComboCounter(scene, playerOne, '#ffdf74')
    const playerTwoCombo = new ComboCounter(scene, playerTwo, '#9ed3ff')
    this.comboCounters = new Map([
      [playerOne, playerOneCombo],
      [playerTwo, playerTwoCombo],
    ])
    const backToMenu = this.addText(355, 518, 'BACK TO MENU', 12, '#fff4bd', true)
      .setOrigin(0.5)
      .setBackgroundColor('#27356e')
      .setPadding(14, 8)
      .setInteractive({ useHandCursor: true })
    const pause = this.addText(605, 518, 'PAUSE  [P]', 12, '#fff4bd', true)
      .setOrigin(0.5)
      .setBackgroundColor('#27356e')
      .setPadding(14, 8)
      .setInteractive({ useHandCursor: true })
    backToMenu.on('pointerover', () => backToMenu.setColor('#ffdf74'))
    backToMenu.on('pointerout', () => backToMenu.setColor('#fff4bd'))
    backToMenu.on('pointerdown', onBackToMenu)
    pause.on('pointerover', () => pause.setColor('#ffdf74'))
    pause.on('pointerout', () => pause.setColor('#fff4bd'))
    pause.on('pointerdown', onPause)

    let previousPlayerOneHealth = playerOne.health.currentHealth
    let previousPlayerTwoHealth = playerTwo.health.currentHealth
    this.unsubscribePlayerOne = playerOne.health.subscribe((current) => {
      this.showDamageFeedback(playerOne, previousPlayerOneHealth, current)
      previousPlayerOneHealth = current
      this.refreshHealthBars()
    })
    this.unsubscribePlayerTwo = playerTwo.health.subscribe((current) => {
      this.showDamageFeedback(playerTwo, previousPlayerTwoHealth, current)
      previousPlayerTwoHealth = current
      this.refreshHealthBars()
    })
    this.unsubscribeCombos = comboSystem.subscribe((event) => {
      const counter = this.comboCounters.get(event.comboOwner)
      if (!counter) {
        return
      }

      if (event.isActive) {
        counter.show(event.hitCount)
      } else {
        counter.hide()
      }
    })
    this.refreshHealthBars()
    this.matchTimeText = this.addText(WIDTH / 2, 70, '00:00', 18, '#fff4bd', true)
      .setOrigin(0.5)
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this)
  }

  public showRoundResult(
    winner: string,
    winningCharacterName: string,
    onRematch: () => void,
    onCharacterSelect: () => void,
    onMainMenu: () => void,
  ): void {
    if (this.resultOverlay) {
      return
    }

    const overlay = this.scene.add.container(0, 0).setDepth(30)
    const shade = this.scene.add
      .rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x101a3c, 0.78)
      .setInteractive()
    const panel = this.scene.add
      .rectangle(WIDTH / 2, 270, 700, 270, 0x26366e)
      .setStrokeStyle(5, 0xffdf74)
    const title = this.scene.add
      .text(WIDTH / 2, 226, `${winner} WINS!`, {
        align: 'center',
        color: '#fff4bd',
        fontFamily: FONT,
        fontSize: '36px',
        fontStyle: 'bold',
        stroke: '#172653',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
    const subtitle = this.scene.add
      .text(0, 0, 'REMATCH OR CHOOSE YOUR NEXT FIGHT', {
        align: 'center',
        color: '#ffffff',
        fontFamily: FONT,
        fontSize: '15px',
        fontStyle: 'bold',
      })
      .setPosition(WIDTH / 2, 258)
      .setOrigin(0.5)
    const characterName = this.scene.add
      .text(WIDTH / 2, 290, winningCharacterName.toUpperCase(), {
        align: 'center',
        color: '#ffdf74',
        fontFamily: FONT,
        fontSize: '17px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
    subtitle.setText('WINS THE ROUND')
    const rematchButton = this.createResultButton(
      270,
      355,
      'REMATCH',
      0x368a68,
      onRematch,
    )
    const selectButton = this.createResultButton(
      480,
      355,
      'CHARACTER SELECT',
      0x45527e,
      onCharacterSelect,
    )
    const menuButton = this.createResultButton(
      690,
      355,
      'MAIN MENU',
      0xc65359,
      onMainMenu,
    )
    overlay.add([
      shade,
      panel,
      title,
      subtitle,
      characterName,
      rematchButton,
      selectButton,
      menuButton,
    ])
    this.resultOverlay = overlay
  }

  public destroy(): void {
    this.unsubscribePlayerOne()
    this.unsubscribePlayerTwo()
    this.unsubscribeCombos()
    for (const counter of this.comboCounters.values()) {
      counter.destroy()
    }
    for (const skillHUD of this.skillHUDs) {
      skillHUD.destroy()
    }
    this.resultOverlay?.destroy()
    this.resultOverlay = null
    for (const popup of this.damagePopups) {
      this.scene.tweens.killTweensOf(popup)
      popup.destroy()
    }
    this.damagePopups.clear()
  }

  public update(delta = 16): void {
    const interpolation = 1 - Math.exp(-Math.max(0, delta) / 85)
    this.playerOneDisplayedRatio = Phaser.Math.Linear(
      this.playerOneDisplayedRatio,
      this.playerOneTargetRatio,
      interpolation,
    )
    this.playerTwoDisplayedRatio = Phaser.Math.Linear(
      this.playerTwoDisplayedRatio,
      this.playerTwoTargetRatio,
      interpolation,
    )
    if (Math.abs(this.playerOneDisplayedRatio - this.playerOneTargetRatio) < 0.001) {
      this.playerOneDisplayedRatio = this.playerOneTargetRatio
    }
    if (Math.abs(this.playerTwoDisplayedRatio - this.playerTwoTargetRatio) < 0.001) {
      this.playerTwoDisplayedRatio = this.playerTwoTargetRatio
    }
    this.drawHealthBar(
      this.playerOneBar,
      44,
      false,
      0xf05e5e,
      this.playerOneDisplayedRatio,
    )
    this.drawHealthBar(
      this.playerTwoBar,
      636,
      true,
      0x4c9ff0,
      this.playerTwoDisplayedRatio,
    )
    for (const counter of this.comboCounters.values()) {
      counter.update()
    }
    for (const skillHUD of this.skillHUDs) {
      skillHUD.update()
    }
  }

  public setMatchTime(elapsedMilliseconds: number): void {
    const totalSeconds = Math.floor(Math.max(0, elapsedMilliseconds) / 1000)
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    this.matchTimeText.setText(
      `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
    )
  }

  private drawPlayerPanel(
    x: number,
    label: string,
    name: string,
    color: number,
    rightAligned: boolean,
  ): void {
    this.scene.add
      .rectangle(x + 181, 52, 362, 76, 0x1e2d59, 0.95)
      .setStrokeStyle(2, 0x7183b3)
      .setDepth(10)
    const text = this.addText(
      rightAligned ? x + 342 : x + 20,
      23,
      `${label}  ·  ${name.toUpperCase()}`,
      15,
      color === 0xf05e5e ? '#ffb2a7' : '#b5d3ff',
      true,
    )
    if (rightAligned) {
      text.setOrigin(1, 0)
    }
    const barX = rightAligned ? x + 62 : x + 20
    this.scene.add
      .rectangle(barX + BAR_WIDTH / 2, 61, BAR_WIDTH, 16, 0x121e45)
      .setStrokeStyle(1, 0xa9b8de)
      .setDepth(11)
  }

  private refreshHealthBars(): void {
    this.playerOneTargetRatio = this.getHealthRatio(this.playerOne)
    this.playerTwoTargetRatio = this.getHealthRatio(this.playerTwo)
    this.playerOneHealthText.setText(
      `${this.playerOne.health.currentHealth} / ${this.playerOne.health.maxHealth}`,
    )
    this.playerTwoHealthText.setText(
      `${this.playerTwo.health.currentHealth} / ${this.playerTwo.health.maxHealth}`,
    )
  }

  private drawHealthBar(
    graphics: Phaser.GameObjects.Graphics,
    x: number,
    rightAligned: boolean,
    color: number,
    ratio: number,
  ): void {
    const width = BAR_WIDTH * ratio
    const fillX = rightAligned ? x + BAR_WIDTH - width : x
    graphics.clear()
    graphics.fillStyle(color, 1)
    graphics.fillRoundedRect(fillX, 54, width, 14, 6)
  }

  private getHealthRatio(fighter: Fighter): number {
    return fighter.health.maxHealth === 0
      ? 0
      : fighter.health.currentHealth / fighter.health.maxHealth
  }

  private showDamageFeedback(fighter: Fighter, previous: number, current: number): void {
    const damage = previous - current
    if (damage <= 0) {
      return
    }

    const popup = this.scene.add
      .text(fighter.x, fighter.sprite.y - fighter.config.height - 4, `-${damage}`, {
        color: '#fff4bd',
        fontFamily: FONT,
        fontSize: '22px',
        fontStyle: 'bold',
        stroke: '#c65359',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(20)
    this.damagePopups.add(popup)
    popup.once(Phaser.GameObjects.Events.DESTROY, () => this.damagePopups.delete(popup))
    this.scene.tweens.add({
      targets: popup,
      y: popup.y - 28,
      alpha: 0,
      duration: 520,
      ease: 'Cubic.Out',
      onComplete: () => popup.destroy(),
    })
  }

  private addText(
    x: number,
    y: number,
    text: string,
    fontSize: number,
    color: string,
    bold = false,
  ): Phaser.GameObjects.Text {
    return this.scene.add
      .text(x, y, text, {
        color,
        fontFamily: FONT,
        fontSize: `${fontSize}px`,
        fontStyle: bold ? 'bold' : 'normal',
        stroke: '#27356e',
        strokeThickness: 3,
      })
      .setDepth(12)
  }

  private createResultButton(
    x: number,
    y: number,
    label: string,
    color: number,
    onClick: () => void,
  ): Phaser.GameObjects.Container {
    const button = this.scene.add.container(x, y)
    const face = this.scene.add
      .rectangle(0, 0, 180, 50, color)
      .setStrokeStyle(2, 0xfff4bd)
    const text = this.scene.add
      .text(0, 0, label, {
        align: 'center',
        color: '#ffffff',
        fontFamily: FONT,
        fontSize: '13px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
    button.add([face, text])
    button.setSize(180, 50).setInteractive({ useHandCursor: true })
    button.on('pointerover', () => {
      face.setFillStyle(Phaser.Display.Color.IntegerToColor(color).brighten(14).color)
    })
    button.on('pointerout', () => face.setFillStyle(color))
    button.on('pointerdown', onClick)
    return button
  }
}
