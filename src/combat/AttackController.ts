import type { AttackConfig } from '../characters/types/CharacterConfig'

export type AttackPhase = 'IDLE' | 'STARTUP' | 'ACTIVE' | 'RECOVERY'

export class AttackController {
  public phase: AttackPhase = 'IDLE'

  private readonly config: AttackConfig
  private remainingDuration = 0
  private readonly hitTargets = new Set<object>()

  public constructor(config: AttackConfig) {
    this.config = config
  }

  public get isAttacking(): boolean {
    return this.phase !== 'IDLE'
  }

  public get isActive(): boolean {
    return this.phase === 'ACTIVE'
  }

  public get attack(): AttackConfig {
    return this.config
  }

  public start(): boolean {
    if (this.phase !== 'IDLE') {
      return false
    }

    this.phase = 'STARTUP'
    this.remainingDuration = this.config.startupDuration
    this.hitTargets.clear()
    return true
  }

  public update(delta: number): void {
    if (this.phase === 'IDLE') {
      return
    }

    this.remainingDuration -= Math.max(0, delta)
    if (this.remainingDuration > 0) {
      return
    }

    if (this.phase === 'STARTUP') {
      this.phase = 'ACTIVE'
      this.remainingDuration = this.config.activeDuration
    } else if (this.phase === 'ACTIVE') {
      this.phase = 'RECOVERY'
      this.remainingDuration = this.config.recoveryDuration
    } else {
      this.phase = 'IDLE'
      this.remainingDuration = 0
      this.hitTargets.clear()
    }
  }

  public registerHit(target: object): boolean {
    if (!this.isActive || this.hitTargets.has(target)) {
      return false
    }

    this.hitTargets.add(target)
    return true
  }

  public cancel(): void {
    this.phase = 'IDLE'
    this.remainingDuration = 0
    this.hitTargets.clear()
  }
}
