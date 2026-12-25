import type { UltimateMeterConfig } from '../characters/types/CharacterConfig'

export type MeterChangeListener = (current: number, maximum: number) => void

export class UltimateMeter {
  public readonly maximum: number
  private readonly config: UltimateMeterConfig
  private readonly listeners = new Set<MeterChangeListener>()
  private currentValue = 0

  public constructor(config: UltimateMeterConfig) {
    if (
      !Number.isFinite(config.max) ||
      config.max < 0 ||
      !Number.isFinite(config.gainOnHit) ||
      config.gainOnHit < 0 ||
      !Number.isFinite(config.gainOnDamage) ||
      config.gainOnDamage < 0
    ) {
      throw new RangeError('Ultimate meter values must be non-negative finite numbers.')
    }

    this.config = config
    this.maximum = config.max
  }

  public get current(): number {
    return this.currentValue
  }

  public get gainOnHit(): number {
    return this.config.gainOnHit
  }

  public get gainOnDamage(): number {
    return this.config.gainOnDamage
  }

  public add(amount: number): number {
    if (!Number.isFinite(amount) || amount < 0) {
      throw new RangeError('Ultimate meter gain must be a non-negative finite number.')
    }

    const previous = this.currentValue
    this.currentValue = Math.min(this.maximum, this.currentValue + amount)
    if (this.currentValue !== previous) {
      this.notify()
    }
    return this.currentValue - previous
  }

  public spend(amount: number): boolean {
    if (!Number.isFinite(amount) || amount < 0) {
      throw new RangeError('Ultimate meter cost must be a non-negative finite number.')
    }
    if (this.currentValue < amount) {
      return false
    }

    this.currentValue -= amount
    if (amount > 0) {
      this.notify()
    }
    return true
  }

  public subscribe(listener: MeterChangeListener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener(this.currentValue, this.maximum)
    }
  }
}
