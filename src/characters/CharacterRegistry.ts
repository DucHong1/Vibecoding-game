import type { CharacterConfig } from './types/CharacterConfig'

export class CharacterRegistry {
  private readonly characters = new Map<string, CharacterConfig>()

  public register(config: CharacterConfig): void {
    if (this.characters.has(config.id)) {
      throw new Error(`Character ID "${config.id}" is already registered.`)
    }

    this.characters.set(config.id, config)
  }

  public getById(id: string): CharacterConfig {
    const config = this.characters.get(id)

    if (!config) {
      throw new Error(`Unknown character ID "${id}".`)
    }

    return config
  }

  public has(id: string): boolean {
    return this.characters.has(id)
  }

  public getAll(): readonly CharacterConfig[] {
    return [...this.characters.values()]
  }
}
