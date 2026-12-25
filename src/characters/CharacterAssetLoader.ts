import type Phaser from 'phaser'
import type { CharacterConfig } from './types/CharacterConfig'

export class CharacterAssetLoader {
  public static queue(scene: Phaser.Scene, characters: readonly CharacterConfig[]): void {
    for (const character of characters) {
      const { spriteSheetPath, spriteSheetAssetKey } = character

      if (spriteSheetPath === null || scene.textures.exists(spriteSheetAssetKey)) {
        continue
      }

      scene.load.spritesheet(spriteSheetAssetKey, spriteSheetPath, {
        frameWidth: character.spriteSheetFrameWidth,
        frameHeight: character.spriteSheetFrameHeight,
      })
    }
  }
}
