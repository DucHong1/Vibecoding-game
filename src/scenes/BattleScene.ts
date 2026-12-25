import Phaser from 'phaser'

export const BATTLE_SCENE = 'BattleScene'

const WIDTH = 960
const HEIGHT = 540

export class BattleScene extends Phaser.Scene {
  public constructor() {
    super(BATTLE_SCENE)
  }

  public create(): void {
    this.cameras.main.setBounds(0, 0, WIDTH, HEIGHT).setScroll(0, 0)
    this.drawArena()

    this.add
      .text(WIDTH / 2, 83, 'BATTLE ARENA', {
        align: 'center',
        color: '#fff4bd',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '40px',
        fontStyle: 'bold',
        stroke: '#27356e',
        strokeThickness: 8,
      })
      .setOrigin(0.5)

    this.add
      .text(WIDTH / 2, 220, 'THE SHOWDOWN IS COMING!', {
        align: 'center',
        color: '#ffffff',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        stroke: '#27356e',
        strokeThickness: 5,
      })
      .setOrigin(0.5)

    const back = this.add
      .text(WIDTH / 2, 470, 'BACK TO MENU', {
        align: 'center',
        color: '#fff4bd',
        fontFamily: 'Trebuchet MS, Arial, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        backgroundColor: '#27356e',
        padding: { x: 18, y: 12 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })

    back.on('pointerover', () => back.setColor('#ffdf74'))
    back.on('pointerout', () => back.setColor('#fff4bd'))
    back.on('pointerdown', () => this.scene.start('MenuScene'))
  }

  private drawArena(): void {
    const graphics = this.add.graphics()
    graphics.fillGradientStyle(0x293d7c, 0x293d7c, 0x654b8f, 0x654b8f, 1)
    graphics.fillRect(0, 0, WIDTH, 390)

    graphics.fillStyle(0xffc867, 0.22)
    graphics.fillTriangle(135, 0, 0, 330, 270, 330)
    graphics.fillTriangle(825, 0, 690, 330, WIDTH, 330)

    graphics.fillStyle(0x202c59, 1)
    graphics.fillRect(0, 328, WIDTH, 62)
    graphics.fillStyle(0x34457b, 1)
    for (let x = 20; x < WIDTH; x += 48) {
      graphics.fillRoundedRect(x, 344 + ((x / 48) % 2) * 7, 30, 25, 8)
    }

    graphics.fillStyle(0xffdf74, 1)
    graphics.fillRect(0, 390, WIDTH, 13)
    graphics.fillGradientStyle(0x70495a, 0x70495a, 0x3e294d, 0x3e294d, 1)
    graphics.fillRect(0, 403, WIDTH, HEIGHT - 403)
    graphics.fillStyle(0x9a5c62, 1)
    graphics.fillRect(0, 403, WIDTH, 8)
    graphics.fillStyle(0xffffff, 0.08)
    graphics.fillRect(0, 411, WIDTH, 2)
  }
}
