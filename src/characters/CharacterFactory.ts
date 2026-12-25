import Phaser from 'phaser'
import { CharacterRegistry } from './CharacterRegistry'
import { Fighter } from './Fighter'
import type { CharacterConfig } from './types/CharacterConfig'

export interface FighterSpawnPoint {
  readonly x: number
  readonly y: number
}

export class CharacterFactory {
  private readonly scene: Phaser.Scene
  private readonly registry: CharacterRegistry

  public constructor(scene: Phaser.Scene, registry: CharacterRegistry) {
    this.scene = scene
    this.registry = registry
  }

  public create(config: CharacterConfig, position: FighterSpawnPoint): Fighter {
    return new Fighter(this.scene, config, position)
  }

  public createById(id: string, position: FighterSpawnPoint): Fighter {
    return this.create(this.registry.getById(id), position)
  }
}
