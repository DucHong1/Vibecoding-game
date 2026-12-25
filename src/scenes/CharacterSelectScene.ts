import Phaser from 'phaser'
import { characterRegistry } from '../characters/registerCharacters'
import type { CharacterConfig } from '../characters/types/CharacterConfig'
import { gameSessionState, type CharacterSelectionPhase } from '../systems/GameSessionState'
import { SoundManager } from '../systems/SoundManager'
import { BATTLE_SCENE } from './BattleScene'
import {
  AI_DIFFICULTY_SELECTION_SCENE,
  CHARACTER_SELECT_SCENE,
  GAME_MODE_SELECTION_SCENE,
} from './SceneKeys'

const WIDTH = 960
const HEIGHT = 540
const PAGE_SIZE = 6
const GRID_COLUMNS = 3
const FONT = 'Trebuchet MS, Arial, sans-serif'

interface SelectionKeyCodes {
  readonly left: string
  readonly right: string
  readonly up: string
  readonly down: string
  readonly confirm: string
  readonly back: string
}

interface SelectionInput {
  readonly left: boolean
  readonly right: boolean
  readonly up: boolean
  readonly down: boolean
  readonly confirm: boolean
  readonly back: boolean
}

const PLAYER_ONE_KEY_CODES: SelectionKeyCodes = {
  left: 'KeyA',
  right: 'KeyD',
  up: 'KeyW',
  down: 'KeyS',
  confirm: 'KeyJ',
  back: 'KeyK',
}

const PLAYER_TWO_KEY_CODES: SelectionKeyCodes = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  up: 'ArrowUp',
  down: 'ArrowDown',
  confirm: 'Numpad1',
  back: 'Numpad2',
}

const SUPPORTED_KEY_CODES = new Set([
  ...Object.values(PLAYER_ONE_KEY_CODES),
  ...Object.values(PLAYER_TWO_KEY_CODES),
])

export class CharacterSelectScene extends Phaser.Scene {
  private characters: readonly CharacterConfig[] = []
  private content!: Phaser.GameObjects.Container
  private keyboard!: Phaser.Input.Keyboard.KeyboardPlugin
  private readonly pendingKeyCodes = new Set<string>()
  private playerOneCursor = 0
  private playerTwoCursor = 0

  public constructor() {
    super(CHARACTER_SELECT_SCENE)
    this.characters = characterRegistry.getAll()
  }

  public create(): void {
    SoundManager.current?.startMusic('menu')
    this.cameras.main.setBounds(0, 0, WIDTH, HEIGHT).setScroll(0, 0)
    this.drawBackground()
    this.content = this.add.container(0, 0)
    this.characters = characterRegistry.getAll()
    this.pendingKeyCodes.clear()
    this.createKeyboardControls()
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.removeKeyboardListeners, this)
    this.playerOneCursor = this.findCharacterIndex(gameSessionState.playerOneCharacterId)
    this.playerTwoCursor = this.findCharacterIndex(gameSessionState.playerTwoCharacterId)
    this.render()
  }

  public update(): void {
    const playerOneInput = this.readInput(PLAYER_ONE_KEY_CODES)
    const playerTwoInput = this.readInput(PLAYER_TWO_KEY_CODES)
    const phase = gameSessionState.selectionPhase

    if (phase === 'P1_SELECTING') {
      this.handlePickingInput(playerOneInput, 'P1_SELECTING')
    } else if (phase === 'P2_SELECTING') {
      this.handlePickingInput(playerTwoInput, 'P2_SELECTING')
    } else if (playerOneInput.back || playerTwoInput.back) {
      this.beginPlayerTwoSelection()
    }
  }

  private createKeyboardControls(): void {
    const keyboard = this.input.keyboard
    if (!keyboard) {
      throw new Error('Keyboard input is required for CharacterSelectScene.')
    }
    this.keyboard = keyboard
    keyboard.on('keydown', this.handleKeyboardKeyDown, this)
  }

  private readInput(keyCodes: SelectionKeyCodes): SelectionInput {
    return {
      left: this.consumeKeyCode(keyCodes.left),
      right: this.consumeKeyCode(keyCodes.right),
      up: this.consumeKeyCode(keyCodes.up),
      down: this.consumeKeyCode(keyCodes.down),
      confirm: this.consumeKeyCode(keyCodes.confirm),
      back: this.consumeKeyCode(keyCodes.back),
    }
  }

  private readonly handleKeyboardKeyDown = (event: KeyboardEvent): void => {
    if (!event.repeat && SUPPORTED_KEY_CODES.has(event.code)) {
      this.pendingKeyCodes.add(event.code)
    }
  }

  private consumeKeyCode(code: string): boolean {
    const wasPressed = this.pendingKeyCodes.has(code)
    this.pendingKeyCodes.delete(code)
    return wasPressed
  }

  private removeKeyboardListeners(): void {
    this.keyboard.off('keydown', this.handleKeyboardKeyDown, this)
    this.pendingKeyCodes.clear()
  }

  private handlePickingInput(input: SelectionInput, phase: CharacterSelectionPhase): void {
    if (input.back) {
      if (phase === 'P1_SELECTING') {
        this.returnToPreviousSelection()
      } else {
        gameSessionState.selectionPhase = 'P1_SELECTING'
        this.render()
      }
      return
    }

    if (input.up) {
      this.moveCursor(phase, -GRID_COLUMNS)
    } else if (input.down) {
      this.moveCursor(phase, GRID_COLUMNS)
    } else if (input.left) {
      this.moveCursor(phase, -1)
    } else if (input.right) {
      this.moveCursor(phase, 1)
    }

    if (input.confirm) {
      this.confirmCurrentCharacter(phase)
    }
  }

  private moveCursor(phase: CharacterSelectionPhase, delta: number): void {
    if (this.characters.length === 0) {
      return
    }

    const index = phase === 'P1_SELECTING' ? this.playerOneCursor : this.playerTwoCursor
    const nextIndex = (index + delta + this.characters.length) % this.characters.length
    SoundManager.current?.play('ui')
    if (phase === 'P1_SELECTING') {
      this.playerOneCursor = nextIndex
    } else {
      this.playerTwoCursor = nextIndex
    }
    this.render()
  }

  private confirmCurrentCharacter(phase: CharacterSelectionPhase): void {
    const index = phase === 'P1_SELECTING' ? this.playerOneCursor : this.playerTwoCursor
    const character = this.characters[index]
    if (!character) {
      return
    }

    SoundManager.current?.play('ui')
    if (phase === 'P1_SELECTING') {
      if (gameSessionState.gameMode === 'single-player-vs-ai') {
        const aiCharacterId = this.chooseAICharacterId(character.id)
        gameSessionState.confirmAICharacters(character.id, aiCharacterId)
      } else {
        gameSessionState.confirmPlayerOne(character.id)
      }
    } else {
      gameSessionState.confirmPlayerTwo(character.id)
    }

    this.render()
  }

  private beginPlayerOneSelection(): void {
    this.playerOneCursor = this.findCharacterIndex(gameSessionState.playerOneCharacterId)
    if (gameSessionState.gameMode === 'single-player-vs-ai') {
      gameSessionState.playerOneCharacterId = null
      gameSessionState.playerTwoCharacterId = null
    }
    gameSessionState.selectionPhase = 'P1_SELECTING'
    this.render()
  }

  private beginPlayerTwoSelection(): void {
    if (gameSessionState.gameMode === 'single-player-vs-ai') {
      this.rerollAICharacter()
      return
    }

    this.playerTwoCursor = this.findCharacterIndex(gameSessionState.playerTwoCharacterId)
    gameSessionState.selectionPhase = 'P2_SELECTING'
    this.render()
  }

  private returnToPreviousSelection(): void {
    if (gameSessionState.gameMode === 'single-player-vs-ai') {
      this.scene.start(AI_DIFFICULTY_SELECTION_SCENE)
    } else {
      this.scene.start(GAME_MODE_SELECTION_SCENE)
    }
  }

  private chooseAICharacterId(
    playerOneCharacterId: string,
    previousAICharacterId: string | null = null,
  ): string {
    let candidates = this.characters.filter(
      (character) =>
        character.id !== playerOneCharacterId &&
        character.id !== previousAICharacterId,
    )
    if (candidates.length === 0) {
      candidates = this.characters.filter(
        (character) => character.id !== playerOneCharacterId,
      )
    }
    if (candidates.length === 0) {
      candidates = [...this.characters]
    }

    const candidate = candidates[Math.floor(Math.random() * candidates.length)]
    if (!candidate) {
      throw new Error('Cannot choose a CPU fighter because the character roster is empty.')
    }
    return candidate.id
  }

  private rerollAICharacter(): void {
    const playerOneCharacterId = gameSessionState.playerOneCharacterId
    if (playerOneCharacterId === null) {
      this.beginPlayerOneSelection()
      return
    }

    const aiCharacterId = this.chooseAICharacterId(
      playerOneCharacterId,
      gameSessionState.playerTwoCharacterId,
    )
    gameSessionState.confirmAICharacters(playerOneCharacterId, aiCharacterId)
    this.render()
  }

  private findCharacterIndex(characterId: string | null): number {
    if (characterId === null) {
      return 0
    }
    const index = this.characters.findIndex((character) => character.id === characterId)
    return index >= 0 ? index : 0
  }

  private render(): void {
    this.content.removeAll(true)
    if (gameSessionState.selectionPhase === 'READY') {
      this.renderReadyScreen()
    } else {
      this.renderPickingScreen()
    }
  }

  private drawBackground(): void {
    const graphics = this.add.graphics()
    graphics.fillGradientStyle(0x172653, 0x172653, 0x3a326c, 0x3a326c, 1)
    graphics.fillRect(0, 0, WIDTH, HEIGHT)
    graphics.fillStyle(0x5bc7dc, 0.08)
    graphics.fillCircle(128, 174, 170)
    graphics.fillStyle(0xffdf74, 0.08)
    graphics.fillCircle(850, 370, 220)
    graphics.lineStyle(2, 0xb9c7ff, 0.09)
    for (let x = -240; x < WIDTH + 240; x += 80) {
      graphics.lineBetween(x, 0, x + 260, HEIGHT)
    }
  }

  private renderPickingScreen(): void {
    const isPlayerOne = gameSessionState.selectionPhase === 'P1_SELECTING'
    const player = isPlayerOne ? 'PLAYER 1' : 'PLAYER 2'
    const cursor = isPlayerOne ? this.playerOneCursor : this.playerTwoCursor
    const page = Math.floor(cursor / PAGE_SIZE)

    this.addText(WIDTH / 2, 34, 'CHOOSE YOUR FIGHTER', 33, '#fff4bd', true).setOrigin(0.5)
    this.addPill(WIDTH / 2, 77, `${player} SELECTING`, isPlayerOne ? 0xc65359 : 0x3976bd)

    this.addPanel(20, 107, 410, 338)
    this.addPanel(444, 107, 496, 338)
    this.addText(40, 125, `ROSTER  ·  ${this.characters.length}`, 16, '#fff4bd', true)
    this.addText(464, 125, 'FIGHTER PROFILE', 16, '#fff4bd', true)

    if (this.characters.length === 0) {
      this.addText(225, 270, 'NO FIGHTERS REGISTERED', 18, '#ffffff', true).setOrigin(0.5)
      this.addText(690, 265, 'Add a character configuration\nto the registry to begin.', 17, '#c5d3f0')
        .setOrigin(0.5)
    } else {
      const start = page * PAGE_SIZE
      const visibleCharacters = this.characters.slice(start, start + PAGE_SIZE)
      visibleCharacters.forEach((character, localIndex) => {
        const index = start + localIndex
        const centerX = 88 + (localIndex % GRID_COLUMNS) * 130
        const centerY = 207 + Math.floor(localIndex / GRID_COLUMNS) * 118
        this.drawCharacterCard(character, index, centerX, centerY, index === cursor)
      })

      const selectedCharacter = this.characters[cursor]
      if (selectedCharacter) {
        this.drawCharacterProfile(selectedCharacter)
      }

      this.addPager(page)
    }

    const confirmedPlayerOne =
      gameSessionState.selectionPhase === 'P2_SELECTING'
        ? this.characters.find((character) => character.id === gameSessionState.playerOneCharacterId)
        : undefined
    if (confirmedPlayerOne) {
      this.addText(464, 151, `P1 LOCKED: ${confirmedPlayerOne.name}`, 13, '#ffcf9c', true)
    }

    const canConfirm = this.characters.length > 0
    this.addButton(135, 478, 150, 44, 'BACK', 0x45527e, () => {
      if (gameSessionState.selectionPhase === 'P1_SELECTING') {
        this.returnToPreviousSelection()
      } else {
        gameSessionState.selectionPhase = 'P1_SELECTING'
        this.render()
      }
    })
    this.addButton(
      315,
      478,
      190,
      44,
      isPlayerOne ? 'CONFIRM  [J]' : 'CONFIRM  [NUM 1]',
      canConfirm ? (isPlayerOne ? 0xc65359 : 0x3976bd) : 0x555d73,
      () => this.confirmCurrentCharacter(gameSessionState.selectionPhase),
    )
    this.addText(
      698,
      476,
      isPlayerOne ? 'MOVE  W A S D     BACK  K' : 'MOVE  ARROWS     BACK  NUM 2',
      13,
      '#dce7ff',
      true,
    ).setOrigin(0.5)
  }

  private drawCharacterCard(
    character: CharacterConfig,
    index: number,
    centerX: number,
    centerY: number,
    selected: boolean,
  ): void {
    const background = this.add
      .rectangle(centerX, centerY, 116, 106, selected ? 0x526da8 : 0x2a3967)
      .setStrokeStyle(selected ? 4 : 2, selected ? 0xffdf74 : 0x61729f)
      .setInteractive({ useHandCursor: true })
    background.on('pointerdown', () => {
      SoundManager.current?.play('ui')
      if (gameSessionState.selectionPhase === 'P1_SELECTING') {
        this.playerOneCursor = index
      } else if (gameSessionState.selectionPhase === 'P2_SELECTING') {
        this.playerTwoCursor = index
      }
      this.render()
    })
    this.content.add(background)
    this.addPortrait(character, centerX, centerY - 13, 54, 54)
    this.addText(centerX, centerY + 36, character.name.toUpperCase(), 13, '#ffffff', true)
      .setOrigin(0.5)
  }

  private drawCharacterProfile(character: CharacterConfig): void {
    this.addPortrait(character, 542, 275, 118, 148)
    this.addText(630, 161, character.name.toUpperCase(), 23, '#fff4bd', true)
    this.addText(630, 192, character.description, 14, '#e3eaff').setWordWrapWidth(278)
    this.drawStat('HEALTH', character.maxHealth, 'maxHealth', 260)
    this.drawStat('POWER', character.attackPower, 'attackPower', 302)
    this.drawStat('DEFENSE', character.defense, 'defense', 344)
    this.drawStat('SPEED', character.walkSpeed, 'walkSpeed', 386)
  }

  private drawStat(
    label: string,
    value: number,
    key: 'maxHealth' | 'attackPower' | 'defense' | 'walkSpeed',
    y: number,
  ): void {
    const maxValue = Math.max(...this.characters.map((character) => character[key]), 1)
    const barX = 713
    const barWidth = 196
    const ratio = Math.min(value / maxValue, 1)
    this.addText(630, y, label, 12, '#d4e0ff', true)
    this.addText(922, y, String(value), 12, '#fff4bd', true).setOrigin(1, 0)
    const bar = this.add.graphics()
    bar.fillStyle(0x172653, 1)
    bar.fillRoundedRect(barX, y + 18, barWidth, 8, 4)
    bar.fillStyle(0xffdf74, 1)
    bar.fillRoundedRect(barX, y + 18, Math.max(4, barWidth * ratio), 8, 4)
    this.content.add(bar)
  }

  private addPager(page: number): void {
    const pageCount = Math.ceil(this.characters.length / PAGE_SIZE)
    this.addText(219, 423, `${page + 1} / ${pageCount}`, 13, '#dce7ff', true).setOrigin(0.5)
    this.addButton(56, 423, 38, 28, '<', 0x394975, () => {
      if (page > 0) {
        this.setCursor(page * PAGE_SIZE - 1)
      }
    })
    this.addButton(383, 423, 38, 28, '>', 0x394975, () => {
      if (page + 1 < pageCount) {
        this.setCursor((page + 1) * PAGE_SIZE)
      }
    })
  }

  private setCursor(index: number): void {
    if (gameSessionState.selectionPhase === 'P1_SELECTING') {
      this.playerOneCursor = index
    } else if (gameSessionState.selectionPhase === 'P2_SELECTING') {
      this.playerTwoCursor = index
    }
    this.render()
  }

  private renderReadyScreen(): void {
    const playerOne = this.characters.find(
      (character) => character.id === gameSessionState.playerOneCharacterId,
    )
    const playerTwo = this.characters.find(
      (character) => character.id === gameSessionState.playerTwoCharacterId,
    )

    this.addText(WIDTH / 2, 48, 'FIGHTERS LOCKED IN!', 34, '#fff4bd', true).setOrigin(0.5)
    this.addText(WIDTH / 2, 88, 'READY FOR THE ARENA?', 16, '#dce7ff', true).setOrigin(0.5)
    this.addPanel(100, 125, 760, 282)

    if (playerOne && playerTwo) {
      this.drawReadyFighter(playerOne, 300, 'PLAYER 1')
      const opponentLabel =
        gameSessionState.gameMode === 'single-player-vs-ai' ? 'CPU' : 'PLAYER 2'
      this.drawReadyFighter(playerTwo, 660, opponentLabel)
      this.addText(WIDTH / 2, 259, 'VS', 34, '#ffdf74', true).setOrigin(0.5)
    } else {
      this.addText(WIDTH / 2, 255, 'A selected character is no longer registered.', 17, '#ffffff')
        .setOrigin(0.5)
    }

    this.addButton(235, 454, 190, 48, 'CHANGE P1', 0xc65359, () =>
      this.beginPlayerOneSelection(),
    )
    this.addButton(
      480,
      454,
      210,
      48,
      gameSessionState.gameMode === 'single-player-vs-ai' ? 'REROLL CPU' : 'BACK TO P2 PICK',
      0x45527e,
      () => this.beginPlayerTwoSelection(),
    )
    this.addButton(725, 454, 190, 48, 'START BATTLE', 0x368a68, () => {
      if (gameSessionState.isReady()) {
        this.scene.start(BATTLE_SCENE)
      }
    })
  }

  private drawReadyFighter(character: CharacterConfig, centerX: number, label: string): void {
    this.addText(centerX, 157, label, 15, '#dce7ff', true).setOrigin(0.5)
    this.addPortrait(character, centerX, 263, 110, 142)
    this.addText(centerX, 366, character.name.toUpperCase(), 20, '#fff4bd', true).setOrigin(0.5)
  }

  private addPortrait(
    character: CharacterConfig,
    centerX: number,
    centerY: number,
    width: number,
    height: number,
  ): void {
    const frame = this.add
      .rectangle(centerX, centerY, width + 8, height + 8, 0x172653)
      .setStrokeStyle(2, 0xffdf74)
    this.content.add(frame)

    if (this.textures.exists(character.portraitAssetKey)) {
      const image = this.add.image(centerX, centerY, character.portraitAssetKey)
      const scale = Math.min(width / image.width, height / image.height)
      image.setScale(scale)
      this.content.add(image)
      return
    }

    const placeholder = this.add.graphics()
    placeholder.fillStyle(character.placeholderColor, 1)
    placeholder.fillRoundedRect(centerX - width / 2, centerY - height / 2, width, height, 12)
    placeholder.fillStyle(0xffffff, 0.15)
    placeholder.fillTriangle(
      centerX - width / 2,
      centerY + height / 2,
      centerX + width / 2,
      centerY - height / 2,
      centerX + width / 2,
      centerY + height / 2,
    )
    this.content.add(placeholder)
    this.addText(centerX, centerY, character.name.slice(0, 1).toUpperCase(), Math.max(24, width * 0.46), '#ffffff', true)
      .setOrigin(0.5)
  }

  private addPanel(x: number, y: number, width: number, height: number): void {
    const panel = this.add
      .rectangle(x + width / 2, y + height / 2, width, height, 0x1e2d59, 0.96)
      .setStrokeStyle(2, 0x7183b3)
    this.content.add(panel)
  }

  private addPill(centerX: number, centerY: number, label: string, color: number): void {
    const pill = this.add
      .rectangle(centerX, centerY, 220, 30, color)
      .setStrokeStyle(2, 0xfff4bd)
    const text = this.add
      .text(centerX, centerY, label, {
        color: '#ffffff',
        fontFamily: FONT,
        fontSize: '14px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
    this.content.add([pill, text])
  }

  private addText(
    x: number,
    y: number,
    text: string,
    fontSize: number,
    color: string,
    bold = false,
  ): Phaser.GameObjects.Text {
    const gameText = this.add.text(x, y, text, {
      color,
      fontFamily: FONT,
      fontSize: `${fontSize}px`,
      fontStyle: bold ? 'bold' : 'normal',
      lineSpacing: 4,
    })
    this.content.add(gameText)
    return gameText
  }

  private addButton(
    centerX: number,
    centerY: number,
    width: number,
    height: number,
    label: string,
    color: number,
    onClick: () => void,
  ): void {
    const button = this.add.container(centerX, centerY)
    const shadow = this.add.rectangle(0, 4, width, height, 0x111d42)
    const face = this.add
      .rectangle(0, 0, width, height, color)
      .setStrokeStyle(2, 0xfff4bd)
    const text = this.add
      .text(0, 0, label, {
        align: 'center',
        color: '#ffffff',
        fontFamily: FONT,
        fontSize: '14px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
    button.add([shadow, face, text])
    button.setSize(width, height).setInteractive({ useHandCursor: true })
    button.on('pointerover', () => {
      face.setFillStyle(Phaser.Display.Color.IntegerToColor(color).brighten(14).color)
    })
    button.on('pointerout', () => face.setFillStyle(color))
    button.on('pointerdown', () => {
      SoundManager.current?.play('ui')
      onClick()
    })
    this.content.add(button)
  }
}
