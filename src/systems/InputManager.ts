import Phaser from 'phaser'

export interface PlayerFrameInput {
  readonly moveDirection: -1 | 0 | 1
  readonly jumpPressed: boolean
}

interface PlayerKeys {
  readonly left: Phaser.Input.Keyboard.Key
  readonly right: Phaser.Input.Keyboard.Key
  readonly jump: Phaser.Input.Keyboard.Key
  jumpWasDown: boolean
}

export interface FrameInput {
  readonly playerOne: PlayerFrameInput
  readonly playerTwo: PlayerFrameInput
}

export class InputManager {
  private readonly playerOneKeys: PlayerKeys
  private readonly playerTwoKeys: PlayerKeys

  public constructor(scene: Phaser.Scene) {
    const keyboard = scene.input.keyboard

    if (!keyboard) {
      throw new Error('Keyboard input is unavailable in this environment.')
    }

    this.playerOneKeys = {
      left: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      jump: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      jumpWasDown: false,
    }
    this.playerTwoKeys = {
      left: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      jump: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      jumpWasDown: false,
    }
  }

  public readFrame(): FrameInput {
    return {
      playerOne: this.readPlayer(this.playerOneKeys),
      playerTwo: this.readPlayer(this.playerTwoKeys),
    }
  }

  private readPlayer(keys: PlayerKeys): PlayerFrameInput {
    const moveDirection =
      keys.left.isDown === keys.right.isDown
        ? 0
        : keys.left.isDown
          ? -1
          : 1
    const jumpPressed = keys.jump.isDown && !keys.jumpWasDown
    keys.jumpWasDown = keys.jump.isDown

    return {
      moveDirection,
      jumpPressed,
    }
  }
}
