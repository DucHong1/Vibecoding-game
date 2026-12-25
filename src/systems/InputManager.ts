import Phaser from 'phaser'

export type PhysicalControlAction = 'attack' | 'block' | 'skill1' | 'skill2' | 'ultimate'

export interface PlayerControlBindings {
  readonly left: number
  readonly right: number
  readonly jump: number
  readonly attack: number
  readonly block: number
  readonly skill1: number
  readonly skill2: number
  readonly ultimate: number
  readonly physicalCodes?: Readonly<Partial<Record<PhysicalControlAction, string>>>
}

export interface GameControlBindings {
  readonly playerOne: PlayerControlBindings
  readonly playerTwo: PlayerControlBindings
}

export const DEFAULT_CONTROL_BINDINGS: GameControlBindings = {
  playerOne: {
    left: Phaser.Input.Keyboard.KeyCodes.A,
    right: Phaser.Input.Keyboard.KeyCodes.D,
    jump: Phaser.Input.Keyboard.KeyCodes.W,
    attack: Phaser.Input.Keyboard.KeyCodes.J,
    block: Phaser.Input.Keyboard.KeyCodes.K,
    skill1: Phaser.Input.Keyboard.KeyCodes.U,
    skill2: Phaser.Input.Keyboard.KeyCodes.I,
    ultimate: Phaser.Input.Keyboard.KeyCodes.O,
  },
  playerTwo: {
    left: Phaser.Input.Keyboard.KeyCodes.LEFT,
    right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
    jump: Phaser.Input.Keyboard.KeyCodes.UP,
    attack: Phaser.Input.Keyboard.KeyCodes.NUMPAD_ONE,
    block: Phaser.Input.Keyboard.KeyCodes.NUMPAD_TWO,
    skill1: Phaser.Input.Keyboard.KeyCodes.NUMPAD_THREE,
    skill2: Phaser.Input.Keyboard.KeyCodes.NUMPAD_FOUR,
    ultimate: Phaser.Input.Keyboard.KeyCodes.NUMPAD_FIVE,
    physicalCodes: {
      attack: 'Numpad1',
      block: 'Numpad2',
      skill1: 'Numpad3',
      skill2: 'Numpad4',
      ultimate: 'Numpad5',
    },
  },
}

export interface PlayerFrameInput {
  readonly moveDirection: -1 | 0 | 1
  readonly jumpPressed: boolean
  readonly attackPressed: boolean
  readonly blockHeld: boolean
  readonly skill1Pressed: boolean
  readonly skill2Pressed: boolean
  readonly ultimatePressed: boolean
}

interface PlayerKeys {
  readonly left: Phaser.Input.Keyboard.Key
  readonly right: Phaser.Input.Keyboard.Key
  readonly jump: Phaser.Input.Keyboard.Key
  readonly attack: Phaser.Input.Keyboard.Key
  readonly block: Phaser.Input.Keyboard.Key
  readonly skill1: Phaser.Input.Keyboard.Key
  readonly skill2: Phaser.Input.Keyboard.Key
  readonly ultimate: Phaser.Input.Keyboard.Key
  jumpWasDown: boolean
  attackWasDown: boolean
  skill1WasDown: boolean
  skill2WasDown: boolean
  ultimateWasDown: boolean
}

export interface FrameInput {
  readonly playerOne: PlayerFrameInput
  readonly playerTwo: PlayerFrameInput
}

const EDGE_ACTIONS: readonly Exclude<PhysicalControlAction, 'block'>[] = [
  'attack',
  'skill1',
  'skill2',
  'ultimate',
]

const EMPTY_PHYSICAL_ACTIONS: ReadonlySet<PhysicalControlAction> = new Set()

export class InputManager {
  private readonly keyboard: Phaser.Input.Keyboard.KeyboardPlugin
  private readonly bindings: GameControlBindings
  private readonly playerOneKeys: PlayerKeys
  private readonly playerTwoKeys: PlayerKeys
  private readonly playerTwoPhysicalPresses = new Set<PhysicalControlAction>()
  private readonly playerTwoPhysicalHeld = new Set<PhysicalControlAction>()

  public constructor(
    scene: Phaser.Scene,
    bindings: GameControlBindings = DEFAULT_CONTROL_BINDINGS,
  ) {
    const keyboard = scene.input.keyboard

    if (!keyboard) {
      throw new Error('Keyboard input is unavailable in this environment.')
    }

    this.keyboard = keyboard
    this.bindings = bindings
    this.playerOneKeys = this.createPlayerKeys(bindings.playerOne)
    this.playerTwoKeys = this.createPlayerKeys(bindings.playerTwo)
    keyboard.on('keydown', this.handlePhysicalKeyDown, this)
    keyboard.on('keyup', this.handlePhysicalKeyUp, this)
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.dispose, this)
  }

  public readFrame(): FrameInput {
    const playerOne = this.readPlayer(this.playerOneKeys)
    const playerTwo = this.readPlayer(
      this.playerTwoKeys,
      this.playerTwoPhysicalPresses,
      this.playerTwoPhysicalHeld,
    )
    this.playerTwoPhysicalPresses.clear()
    return { playerOne, playerTwo }
  }

  public synchronizeAfterPause(): void {
    this.synchronizeKeys(this.playerOneKeys)
    this.synchronizeKeys(this.playerTwoKeys)
    this.playerTwoPhysicalPresses.clear()
  }

  private createPlayerKeys(bindings: PlayerControlBindings): PlayerKeys {
    return {
      left: this.keyboard.addKey(bindings.left),
      right: this.keyboard.addKey(bindings.right),
      jump: this.keyboard.addKey(bindings.jump),
      attack: this.keyboard.addKey(bindings.attack),
      block: this.keyboard.addKey(bindings.block),
      skill1: this.keyboard.addKey(bindings.skill1),
      skill2: this.keyboard.addKey(bindings.skill2),
      ultimate: this.keyboard.addKey(bindings.ultimate),
      jumpWasDown: false,
      attackWasDown: false,
      skill1WasDown: false,
      skill2WasDown: false,
      ultimateWasDown: false,
    }
  }

  private readPlayer(
    keys: PlayerKeys,
    physicalPresses: ReadonlySet<PhysicalControlAction> = EMPTY_PHYSICAL_ACTIONS,
    physicalHeld: ReadonlySet<PhysicalControlAction> = EMPTY_PHYSICAL_ACTIONS,
  ): PlayerFrameInput {
    const moveDirection =
      keys.left.isDown === keys.right.isDown
        ? 0
        : keys.left.isDown
          ? -1
          : 1
    const jumpPressed = keys.jump.isDown && !keys.jumpWasDown
    const attackPressed =
      (keys.attack.isDown && !keys.attackWasDown) || physicalPresses.has('attack')
    const skill1Pressed =
      (keys.skill1.isDown && !keys.skill1WasDown) || physicalPresses.has('skill1')
    const skill2Pressed =
      (keys.skill2.isDown && !keys.skill2WasDown) || physicalPresses.has('skill2')
    const ultimatePressed =
      (keys.ultimate.isDown && !keys.ultimateWasDown) || physicalPresses.has('ultimate')

    keys.jumpWasDown = keys.jump.isDown
    keys.attackWasDown = keys.attack.isDown
    keys.skill1WasDown = keys.skill1.isDown
    keys.skill2WasDown = keys.skill2.isDown
    keys.ultimateWasDown = keys.ultimate.isDown

    return {
      moveDirection,
      jumpPressed,
      attackPressed,
      blockHeld: keys.block.isDown || physicalHeld.has('block'),
      skill1Pressed,
      skill2Pressed,
      ultimatePressed,
    }
  }

  private synchronizeKeys(keys: PlayerKeys): void {
    keys.jumpWasDown = keys.jump.isDown
    keys.attackWasDown = keys.attack.isDown
    keys.skill1WasDown = keys.skill1.isDown
    keys.skill2WasDown = keys.skill2.isDown
    keys.ultimateWasDown = keys.ultimate.isDown
  }

  private readonly handlePhysicalKeyDown = (event: KeyboardEvent): void => {
    const action = this.getPlayerTwoPhysicalAction(event.code)
    if (!action) {
      return
    }

    if (action === 'block') {
      this.playerTwoPhysicalHeld.add(action)
    } else if (EDGE_ACTIONS.includes(action) && !event.repeat) {
      this.playerTwoPhysicalPresses.add(action)
    }
  }

  private readonly handlePhysicalKeyUp = (event: KeyboardEvent): void => {
    const action = this.getPlayerTwoPhysicalAction(event.code)
    if (action === 'block') {
      this.playerTwoPhysicalHeld.delete(action)
    }
  }

  private getPlayerTwoPhysicalAction(code: string): PhysicalControlAction | null {
    const physicalCodes = this.bindings.playerTwo.physicalCodes
    if (!physicalCodes) {
      return null
    }

    for (const action of ['attack', 'block', 'skill1', 'skill2', 'ultimate'] as const) {
      if (physicalCodes[action] === code) {
        return action
      }
    }
    return null
  }

  private dispose(): void {
    this.keyboard.off('keydown', this.handlePhysicalKeyDown, this)
    this.keyboard.off('keyup', this.handlePhysicalKeyUp, this)
    this.playerTwoPhysicalPresses.clear()
    this.playerTwoPhysicalHeld.clear()
  }
}
