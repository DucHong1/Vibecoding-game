import Phaser from 'phaser'

export class Hurtbox {
  public readonly bounds = new Phaser.Geom.Rectangle()

  public update(x: number, y: number, width: number, height: number): void {
    this.bounds.setTo(x, y, width, height)
  }
}
