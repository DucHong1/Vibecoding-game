import Phaser from 'phaser'
import { CharacterAssetLoader } from '../characters/CharacterAssetLoader'
import { characterRegistry } from '../characters/registerCharacters'
import { SoundManager } from '../systems/SoundManager'

export const MENU_SCENE = 'MenuScene'

export class BootScene extends Phaser.Scene {
  public constructor() {
    super('BootScene')
  }

  public preload(): void {
    CharacterAssetLoader.queue(this, characterRegistry.getAll())
  }

  public create(): void {
    this.cameras.main.setBounds(0, 0, 960, 540).setScroll(0, 0)
    SoundManager.initialize(this.game).startMusic('menu')
    this.scene.start(MENU_SCENE)
  }
}
