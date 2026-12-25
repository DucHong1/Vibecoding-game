import Phaser from 'phaser'
import { AIController } from '../ai/AIController'
import type { AIDifficulty } from '../ai/AIDifficultyConfig'
import { ComboSystem } from '../combat/ComboSystem'
import { CombatSystem } from '../combat/CombatSystem'
import { HitstopSystem } from '../combat/HitstopSystem'
import { SkillSystem } from '../combat/SkillSystem'
import { CharacterFactory } from '../characters/CharacterFactory'
import { Fighter } from '../characters/Fighter'
import { characterRegistry } from '../characters/registerCharacters'
import { gameSessionState } from '../systems/GameSessionState'
import { gameSettings } from '../systems/GameSettings'
import { InputManager } from '../systems/InputManager'
import { SoundManager } from '../systems/SoundManager'
import { VFXSystem } from '../systems/VFXSystem'
import { BattleHUD } from '../ui/BattleHUD'
import { CHARACTER_SELECT_SCENE, PAUSE_SCENE } from './SceneKeys'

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
  private combatSystem!: CombatSystem
  private comboSystem!: ComboSystem
  private hitstopSystem!: HitstopSystem
  private skillSystem!: SkillSystem
  private battleHUD!: BattleHUD
  private vfxSystem!: VFXSystem
  private escapeKey!: Phaser.Input.Keyboard.Key
  private pauseKey!: Phaser.Input.Keyboard.Key
  private aiController: AIController | null = null
  private playerOne!: Fighter
  private playerTwo!: Fighter
  private matchElapsed = 0
  private pauseMenuOpen = false
  private roundResultShown = false

  public constructor() {
    super(BATTLE_SCENE)
  }

  public create(): void {
    this.roundResultShown = false
    this.matchElapsed = 0
    this.pauseMenuOpen = false
    this.aiController = null
    SoundManager.current?.startMusic('battle')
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
    const playerTwoIsAI = gameSessionState.gameMode === 'single-player-vs-ai'
    const aiDifficulty = gameSessionState.aiDifficulty
    if (playerTwoIsAI) {
      if (aiDifficulty === null) {
        throw new Error('Cannot start an AI battle without a selected difficulty.')
      }
      this.aiController = new AIController(this.playerTwo, this.playerOne, aiDifficulty)
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroyAIController, this)
    }

    this.physics.add.collider(this.playerOne.sprite, platform)
    this.physics.add.collider(this.playerTwo.sprite, platform)
    this.physics.add.collider(this.playerOne.sprite, this.playerTwo.sprite)
    this.inputManager = new InputManager(this)
    this.comboSystem = new ComboSystem()
    this.hitstopSystem = new HitstopSystem(this)
    this.vfxSystem = new VFXSystem(this, gameSettings)
    this.battleHUD = new BattleHUD(
      this,
      this.playerOne,
      this.playerTwo,
      () => this.returnToMainMenu(),
      this.comboSystem,
      this.getOpponentLabel(playerTwoIsAI, aiDifficulty),
      playerTwoIsAI,
      () => this.openPauseMenu(),
    )
    this.combatSystem = new CombatSystem(
      this,
      undefined,
      false,
      (event) => {
        if (event.hitstopDuration === null) {
          this.hitstopSystem.start([event.attacker, event.defender], 'normalAttack')
        } else {
          this.hitstopSystem.startForDuration(
            [event.attacker, event.defender],
            event.hitstopDuration,
          )
        }
        this.vfxSystem.playImpact(
          event.defender.hurtbox.bounds.centerX,
          event.defender.hurtbox.bounds.centerY,
          event.blocked,
          event.attack.damage,
        )
        SoundManager.current?.play(event.blocked ? 'block' : 'hit')
      },
      this.comboSystem,
    )
    this.skillSystem = new SkillSystem(
      this,
      [this.playerOne, this.playerTwo],
      this.combatSystem,
      (fighter, skill, ultimate) => {
        this.vfxSystem.playSkillActivation(fighter, skill, ultimate)
        SoundManager.current?.play(ultimate ? 'ultimate' : 'skill')
      },
    )
    const keyboard = this.input.keyboard
    if (!keyboard) {
      throw new Error('Keyboard input is required to pause a battle.')
    }
    this.escapeKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC)
    this.pauseKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P)
    keyboard.on('keydown', this.handlePauseKeyDown, this)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      keyboard.off('keydown', this.handlePauseKeyDown, this)
    })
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

  public update(_time: number, delta: number): void {
    if (
      !this.roundResultShown &&
      (Phaser.Input.Keyboard.JustDown(this.escapeKey) ||
        Phaser.Input.Keyboard.JustDown(this.pauseKey))
    ) {
      this.openPauseMenu()
      return
    }

    const isHitstopped = this.hitstopSystem.update(delta)
    if (this.roundResultShown) {
      this.comboSystem.update(delta)
      this.battleHUD.setMatchTime(this.matchElapsed)
      this.battleHUD.update(delta)
      return
    }

    const input = this.inputManager.readFrame()
    if (!isHitstopped) {
      this.matchElapsed += delta
      this.playerOne.update(input.playerOne, delta)
      const playerTwoInput =
        this.aiController?.update(delta) ?? input.playerTwo
      this.playerTwo.update(playerTwoInput, delta)
      this.playerOne.faceToward(this.playerTwo.x)
      this.playerTwo.faceToward(this.playerOne.x)
      const attacksStarted = this.vfxSystem.updateAttacks([
        this.playerOne,
        this.playerTwo,
      ])
      if (attacksStarted > 0) {
        SoundManager.current?.play('attack')
      }
      this.skillSystem.update(delta, {
        playerOne: input.playerOne,
        playerTwo: playerTwoInput,
      })
      this.combatSystem.update([this.playerOne, this.playerTwo])
    }
    this.comboSystem.update(delta)
    this.battleHUD.setMatchTime(this.matchElapsed)
    this.battleHUD.update(delta)

    if (this.playerOne.isDefeated) {
      this.roundResultShown = true
      this.skillSystem.cancelAll()
      this.playerOne.freeze()
      this.playerTwo.freeze()
      this.vfxSystem.playDefeat(this.playerOne)
      SoundManager.current?.play('defeat')
      const winner =
        gameSessionState.gameMode === 'single-player-vs-ai' ? 'CPU' : 'PLAYER 2'
      this.showRoundResult(winner, this.playerTwo.config.name)
    } else if (this.playerTwo.isDefeated) {
      this.roundResultShown = true
      this.skillSystem.cancelAll()
      this.playerOne.freeze()
      this.playerTwo.freeze()
      this.vfxSystem.playDefeat(this.playerTwo)
      SoundManager.current?.play('victory')
      this.showRoundResult('PLAYER 1', this.playerOne.config.name)
    }
  }

  private getOpponentLabel(playerTwoIsAI: boolean, difficulty: AIDifficulty | null): string {
    if (!playerTwoIsAI) {
      return 'PLAYER 2'
    }
    if (difficulty === null) {
      throw new Error('AI opponent label requires a selected difficulty.')
    }
    return `CPU · ${difficulty}`
  }

  private showRoundResult(winner: string, winningCharacterName: string): void {
    this.battleHUD.showRoundResult(
      winner,
      winningCharacterName,
      () => this.scene.restart(),
      () => {
        gameSessionState.beginCharacterSelection()
        this.scene.start(CHARACTER_SELECT_SCENE)
      },
      () => this.returnToMainMenu(),
    )
  }

  private openPauseMenu(): void {
    if (this.pauseMenuOpen || this.roundResultShown) {
      return
    }
    this.pauseMenuOpen = true
    SoundManager.current?.play('ui')
    this.inputManager.synchronizeAfterPause()
    this.events.once(Phaser.Scenes.Events.RESUME, () => {
      this.pauseMenuOpen = false
      this.inputManager.synchronizeAfterPause()
    })
    this.scene.launch(PAUSE_SCENE)
    this.scene.pause()
  }

  private readonly handlePauseKeyDown = (event: KeyboardEvent): void => {
    const isPauseKey =
      event.code === 'Escape' ||
      event.key === 'Escape' ||
      event.key === 'Esc' ||
      event.keyCode === Phaser.Input.Keyboard.KeyCodes.ESC ||
      event.code === 'KeyP'
    if (
      !isPauseKey ||
      event.repeat ||
      this.roundResultShown ||
      this.pauseMenuOpen
    ) {
      return
    }
    event.preventDefault()
    this.openPauseMenu()
  }

  private returnToMainMenu(): void {
    gameSessionState.reset()
    this.scene.start('MenuScene')
  }

  private destroyAIController(): void {
    this.aiController?.destroy()
    this.aiController = null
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

}
