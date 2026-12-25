export interface GameSettingsValues {
  readonly musicVolume: number
  readonly sfxVolume: number
  readonly muted: boolean
  readonly screenShake: boolean
  readonly fullscreen: boolean
}

type SettingsListener = (settings: GameSettingsValues) => void

const STORAGE_KEY = 'cartoon-fighter-settings'

const DEFAULT_SETTINGS: GameSettingsValues = {
  musicVolume: 0.35,
  sfxVolume: 0.55,
  muted: false,
  screenShake: true,
  fullscreen: false,
}

export class GameSettings {
  private values: GameSettingsValues = this.load()
  private readonly listeners = new Set<SettingsListener>()

  public get current(): GameSettingsValues {
    return { ...this.values }
  }

  public update(patch: Partial<GameSettingsValues>): void {
    const next = { ...this.values, ...patch }
    if (
      !Number.isFinite(next.musicVolume) ||
      next.musicVolume < 0 ||
      next.musicVolume > 1 ||
      !Number.isFinite(next.sfxVolume) ||
      next.sfxVolume < 0 ||
      next.sfxVolume > 1
    ) {
      throw new RangeError('Music and SFX volumes must be between 0 and 1.')
    }

    this.values = next
    this.persist()
    const snapshot = this.current
    for (const listener of this.listeners) {
      listener(snapshot)
    }
  }

  public subscribe(listener: SettingsListener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private load(): GameSettingsValues {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved === null) {
        return { ...DEFAULT_SETTINGS }
      }

      const value: unknown = JSON.parse(saved)
      if (typeof value !== 'object' || value === null) {
        throw new TypeError('Saved settings must be an object.')
      }

      const savedSettings = value as Record<string, unknown>
      if (
        typeof savedSettings.musicVolume !== 'number' ||
        typeof savedSettings.sfxVolume !== 'number' ||
        typeof savedSettings.muted !== 'boolean' ||
        typeof savedSettings.screenShake !== 'boolean' ||
        typeof savedSettings.fullscreen !== 'boolean'
      ) {
        throw new TypeError('Saved settings contain invalid values.')
      }

      const musicVolume = normalizeVolume(savedSettings.musicVolume)
      const sfxVolume = normalizeVolume(savedSettings.sfxVolume)
      if (musicVolume === null || sfxVolume === null) {
        throw new RangeError('Saved audio volume is outside the supported range.')
      }

      return {
        musicVolume,
        sfxVolume,
        muted: savedSettings.muted,
        screenShake: savedSettings.screenShake,
        fullscreen: savedSettings.fullscreen,
      }
    } catch (error) {
      console.warn('[GameSettings] Unable to load saved settings; using defaults.', error)
      return { ...DEFAULT_SETTINGS }
    }
  }

  private persist(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.values))
    } catch (error) {
      console.error('[GameSettings] Unable to persist settings.', error)
    }
  }
}

function normalizeVolume(value: number): number | null {
  return Number.isFinite(value) && value >= 0 && value <= 1 ? value : null
}

export const gameSettings = new GameSettings()
