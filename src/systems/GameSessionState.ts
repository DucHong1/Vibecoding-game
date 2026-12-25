import type { AIDifficulty } from '../ai/AIDifficultyConfig'

export type GameMode = 'local-two-player' | 'single-player-vs-ai'

export type CharacterSelectionPhase = 'P1_SELECTING' | 'P2_SELECTING' | 'READY'

export class GameSessionState {
  public gameMode: GameMode | null = null
  public aiDifficulty: AIDifficulty | null = null
  public playerOneCharacterId: string | null = null
  public playerTwoCharacterId: string | null = null
  public selectionPhase: CharacterSelectionPhase = 'P1_SELECTING'

  public reset(): void {
    this.gameMode = null
    this.aiDifficulty = null
    this.playerOneCharacterId = null
    this.playerTwoCharacterId = null
    this.selectionPhase = 'P1_SELECTING'
  }

  public chooseGameMode(mode: GameMode): void {
    if (this.gameMode !== mode) {
      this.playerOneCharacterId = null
      this.playerTwoCharacterId = null
      this.selectionPhase = 'P1_SELECTING'
    }

    this.gameMode = mode
  }

  public chooseAIDifficulty(difficulty: AIDifficulty): void {
    if (this.gameMode !== 'single-player-vs-ai') {
      throw new Error('AI difficulty can only be selected in single-player versus AI mode.')
    }

    this.aiDifficulty = difficulty
    this.playerOneCharacterId = null
    this.playerTwoCharacterId = null
    this.selectionPhase = 'P1_SELECTING'
  }

  public beginCharacterSelection(): void {
    this.playerOneCharacterId = null
    this.playerTwoCharacterId = null
    this.selectionPhase = 'P1_SELECTING'
  }

  public confirmPlayerOne(characterId: string): void {
    this.playerOneCharacterId = characterId
    this.selectionPhase = this.playerTwoCharacterId === null ? 'P2_SELECTING' : 'READY'
  }

  public confirmPlayerTwo(characterId: string): void {
    if (this.gameMode !== 'local-two-player') {
      throw new Error('Player 2 character selection is only available in local multiplayer.')
    }

    this.playerTwoCharacterId = characterId
    this.selectionPhase = 'READY'
  }

  public confirmAICharacters(playerOneCharacterId: string, aiCharacterId: string): void {
    if (this.gameMode !== 'single-player-vs-ai' || this.aiDifficulty === null) {
      throw new Error('AI fighter selection requires a selected AI game mode and difficulty.')
    }

    this.playerOneCharacterId = playerOneCharacterId
    this.playerTwoCharacterId = aiCharacterId
    this.selectionPhase = 'READY'
  }

  public isReady(): boolean {
    return (
      this.selectionPhase === 'READY' &&
      this.playerOneCharacterId !== null &&
      this.playerTwoCharacterId !== null &&
      (this.gameMode === 'local-two-player' ||
        (this.gameMode === 'single-player-vs-ai' && this.aiDifficulty !== null))
    )
  }
}

export const gameSessionState = new GameSessionState()
