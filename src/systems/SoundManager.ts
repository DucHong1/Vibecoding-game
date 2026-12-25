import Phaser from 'phaser'
import { gameSettings, type GameSettingsValues } from './GameSettings'

export type SoundEffect =
  | 'ui'
  | 'attack'
  | 'hit'
  | 'block'
  | 'skill'
  | 'ultimate'
  | 'victory'
  | 'defeat'

type MusicTrack = 'menu' | 'battle'

interface ToneProfile {
  readonly startFrequency: number
  readonly endFrequency: number
  readonly duration: number
  readonly wave: OscillatorType
  readonly volume: number
}

const TONE_PROFILES: Readonly<Record<SoundEffect, ToneProfile>> = {
  ui: { startFrequency: 560, endFrequency: 760, duration: 0.07, wave: 'triangle', volume: 0.18 },
  attack: { startFrequency: 190, endFrequency: 110, duration: 0.09, wave: 'sawtooth', volume: 0.2 },
  hit: { startFrequency: 145, endFrequency: 68, duration: 0.12, wave: 'triangle', volume: 0.3 },
  block: { startFrequency: 430, endFrequency: 245, duration: 0.11, wave: 'square', volume: 0.15 },
  skill: { startFrequency: 360, endFrequency: 840, duration: 0.18, wave: 'sine', volume: 0.19 },
  ultimate: { startFrequency: 110, endFrequency: 660, duration: 0.34, wave: 'sawtooth', volume: 0.22 },
  victory: { startFrequency: 440, endFrequency: 880, duration: 0.38, wave: 'triangle', volume: 0.22 },
  defeat: { startFrequency: 520, endFrequency: 130, duration: 0.42, wave: 'triangle', volume: 0.2 },
}

export class SoundManager {
  private static shared: SoundManager | null = null

  public static initialize(game: Phaser.Game): SoundManager {
    if (this.shared) {
      return this.shared
    }
    this.shared = new SoundManager(game)
    return this.shared
  }

  public static get current(): SoundManager | null {
    return this.shared
  }

  private readonly game: Phaser.Game
  private readonly context: AudioContext | null
  private readonly musicGain: GainNode | null
  private readonly effectsGain: GainNode | null
  private readonly unsubscribeSettings: () => void
  private readonly lastEffectTime = new Map<SoundEffect, number>()
  private currentTrack: MusicTrack | null = null
  private musicSource: AudioBufferSourceNode | null = null
  private destroyed = false

  private constructor(game: Phaser.Game) {
    this.game = game
    const manager = game.sound
    this.context =
      manager instanceof Phaser.Sound.WebAudioSoundManager ? manager.context : null
    if (this.context) {
      this.musicGain = this.context.createGain()
      this.effectsGain = this.context.createGain()
      this.musicGain.connect(this.context.destination)
      this.effectsGain.connect(this.context.destination)
    } else {
      this.musicGain = null
      this.effectsGain = null
    }

    this.applySettings(gameSettings.current)
    this.unsubscribeSettings = gameSettings.subscribe(this.applySettings)
    game.canvas.addEventListener('pointerdown', this.unlockAudio, true)
    window.addEventListener('keydown', this.unlockAudio, true)
    game.events.once(Phaser.Core.Events.DESTROY, this.destroy, this)
  }

  public startMusic(track: MusicTrack): void {
    if (!this.context || !this.musicGain || this.currentTrack === track) {
      return
    }

    this.stopMusic()
    const buffer = this.createMusicBuffer(track)
    const source = this.context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.connect(this.musicGain)
    source.start()
    this.musicSource = source
    this.currentTrack = track
  }

  public play(effect: SoundEffect): void {
    if (!this.context || !this.effectsGain || this.destroyed) {
      return
    }

    const now = this.context.currentTime
    const previousTime = this.lastEffectTime.get(effect) ?? -Infinity
    if (now - previousTime < 0.045) {
      return
    }
    this.lastEffectTime.set(effect, now)

    const profile = TONE_PROFILES[effect]
    const oscillator = this.context.createOscillator()
    const envelope = this.context.createGain()
    oscillator.type = profile.wave
    oscillator.frequency.setValueAtTime(profile.startFrequency, now)
    oscillator.frequency.exponentialRampToValueAtTime(profile.endFrequency, now + profile.duration)
    envelope.gain.setValueAtTime(0.0001, now)
    envelope.gain.linearRampToValueAtTime(profile.volume, now + 0.008)
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + profile.duration)
    oscillator.connect(envelope)
    envelope.connect(this.effectsGain)
    oscillator.addEventListener(
      'ended',
      () => {
        oscillator.disconnect()
        envelope.disconnect()
      },
      { once: true },
    )
    oscillator.start(now)
    oscillator.stop(now + profile.duration + 0.01)
  }

  public destroy(): void {
    if (this.destroyed) {
      return
    }
    this.destroyed = true
    this.game.canvas.removeEventListener('pointerdown', this.unlockAudio, true)
    window.removeEventListener('keydown', this.unlockAudio, true)
    this.unsubscribeSettings()
    this.stopMusic()
    this.musicGain?.disconnect()
    this.effectsGain?.disconnect()
    SoundManager.shared = null
  }

  private readonly unlockAudio = (): void => {
    if (!this.context || this.context.state === 'running') {
      this.removeUnlockListeners()
      return
    }

    void this.context
      .resume()
      .then(() => this.removeUnlockListeners())
      .catch((error: unknown) => {
        console.warn('[SoundManager] Audio could not be resumed after user input.', error)
      })
  }

  private removeUnlockListeners(): void {
    this.game.canvas.removeEventListener('pointerdown', this.unlockAudio, true)
    window.removeEventListener('keydown', this.unlockAudio, true)
  }

  private readonly applySettings = (settings: GameSettingsValues): void => {
    if (!this.context || !this.musicGain || !this.effectsGain) {
      return
    }

    const now = this.context.currentTime
    this.musicGain.gain.setTargetAtTime(
      settings.muted ? 0 : settings.musicVolume,
      now,
      0.04,
    )
    this.effectsGain.gain.setTargetAtTime(
      settings.muted ? 0 : settings.sfxVolume,
      now,
      0.025,
    )
  }

  private stopMusic(): void {
    if (!this.musicSource) {
      this.currentTrack = null
      return
    }
    this.musicSource.stop()
    this.musicSource.disconnect()
    this.musicSource = null
    this.currentTrack = null
  }

  private createMusicBuffer(track: MusicTrack): AudioBuffer {
    const context = this.context
    if (!context) {
      throw new Error('Cannot create a music buffer without Web Audio support.')
    }

    const sampleRate = context.sampleRate
    const noteDuration = 0.5
    const notes =
      track === 'menu'
        ? [392, 494, 587, 494, 349, 440, 523, 440]
        : [220, 330, 440, 330, 196, 294, 392, 294]
    const buffer = context.createBuffer(1, sampleRate * noteDuration * notes.length, sampleRate)
    const samples = buffer.getChannelData(0)

    for (let index = 0; index < samples.length; index += 1) {
      const time = index / sampleRate
      const noteIndex = Math.floor(time / noteDuration) % notes.length
      const noteTime = time % noteDuration
      const frequency = notes[noteIndex] ?? 440
      const envelope = Math.min(1, noteTime * 35) * Math.pow(1 - noteTime / noteDuration, 1.25)
      const melody =
        Math.sin(2 * Math.PI * frequency * noteTime) * 0.62 +
        Math.sin(4 * Math.PI * frequency * noteTime) * 0.12
      const bass = Math.sin(2 * Math.PI * (frequency / 2) * time) * 0.18
      samples[index] = (melody * envelope + bass) * 0.16
    }

    return buffer
  }
}
