export type GameMode = 'local-two-player' | 'single-player-vs-ai'

export type CharacterSelectionPhase = 'P1_SELECTING' | 'P2_SELECTING' | 'READY'

export class GameSessionState {
  public gameMode: GameMode | null = null
  public playerOneCharacterId: string | null = null
  public playerTwoCharacterId: string | null = null
  public selectionPhase: CharacterSelectionPhase = 'P1_SELECTING'

  public reset(): void {
    this.gameMode = null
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

  public confirmPlayerOne(characterId: string): void {
    this.playerOneCharacterId = characterId
    this.selectionPhase = this.playerTwoCharacterId === null ? 'P2_SELECTING' : 'READY'
  }

  public confirmPlayerTwo(characterId: string): void {
    this.playerTwoCharacterId = characterId
    this.selectionPhase = 'READY'
  }

  public isReady(): boolean {
    return (
      this.selectionPhase === 'READY' &&
      this.playerOneCharacterId !== null &&
      this.playerTwoCharacterId !== null
    )
  }
}

export const gameSessionState = new GameSessionState()
