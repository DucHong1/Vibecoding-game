import Phaser from 'phaser'

export const MENU_SCENE = 'MenuScene'

export class BootScene extends Phaser.Scene {
  public constructor() {
    super('BootScene')
  }

  public create(): void {
    this.cameras.main.setBounds(0, 0, 960, 540).setScroll(0, 0)
    this.scene.start(MENU_SCENE)
  }
}
