import type { Fighter } from '../characters/Fighter'

export interface ComboChangeEvent {
  readonly comboOwner: Fighter
  readonly comboTarget: Fighter
  readonly hitCount: number
  readonly isActive: boolean
}

interface ComboSequence {
  readonly comboOwner: Fighter
  readonly comboTarget: Fighter
  hitCount: number
  lastHitTime: number
  isActive: boolean
}

export class ComboSystem {
  private readonly comboTimeout: number
  private readonly sequences = new Map<Fighter, ComboSequence>()
  private readonly listeners = new Set<(event: ComboChangeEvent) => void>()
  private elapsedTime = 0

  public constructor(comboTimeout = 1000) {
    if (!Number.isFinite(comboTimeout) || comboTimeout < 0) {
      throw new RangeError('Combo timeout must be a non-negative finite duration.')
    }

    this.comboTimeout = comboTimeout
  }

  public registerHit(comboOwner: Fighter, comboTarget: Fighter): number {
    const sequence = this.sequences.get(comboOwner)
    const canContinue =
      sequence?.isActive === true &&
      sequence.comboTarget === comboTarget &&
      (this.elapsedTime - sequence.lastHitTime <= this.comboTimeout ||
        comboTarget.isInHitstun)

    if (canContinue && sequence) {
      sequence.hitCount += 1
      sequence.lastHitTime = this.elapsedTime
      this.publish(sequence)
      return sequence.hitCount
    }

    const interruptedSequence = this.sequences.get(comboTarget)
    if (interruptedSequence?.comboTarget === comboOwner) {
      this.reset(comboTarget)
    }

    const newSequence: ComboSequence = {
      comboOwner,
      comboTarget,
      hitCount: 1,
      lastHitTime: this.elapsedTime,
      isActive: true,
    }
    this.sequences.set(comboOwner, newSequence)
    this.publish(newSequence)
    return newSequence.hitCount
  }

  public handleBlockedHit(comboOwner: Fighter, comboTarget: Fighter): void {
    const sequence = this.sequences.get(comboOwner)
    if (sequence?.comboTarget === comboTarget) {
      this.reset(comboOwner)
    }
  }

  public update(delta: number): void {
    this.elapsedTime += Math.max(0, delta)

    for (const [comboOwner, sequence] of this.sequences) {
      const timedOut =
        this.elapsedTime - sequence.lastHitTime >= this.comboTimeout
      if (
        comboOwner.isDefeated ||
        sequence.comboTarget.isDefeated ||
        (timedOut && !sequence.comboTarget.isInHitstun)
      ) {
        this.reset(comboOwner)
      }
    }
  }

  public subscribe(listener: (event: ComboChangeEvent) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private reset(comboOwner: Fighter): void {
    const sequence = this.sequences.get(comboOwner)
    if (!sequence) {
      return
    }

    sequence.isActive = false
    this.publish(sequence)
    this.sequences.delete(comboOwner)
  }

  private publish(sequence: ComboSequence): void {
    const event: ComboChangeEvent = {
      comboOwner: sequence.comboOwner,
      comboTarget: sequence.comboTarget,
      hitCount: sequence.hitCount,
      isActive: sequence.isActive,
    }
    for (const listener of this.listeners) {
      listener(event)
    }
  }
}
