import Phaser from 'phaser'
import type { Fighter } from '../characters/Fighter'

export type HitstopType = 'normalAttack' | 'strongAttack' | 'skill' | 'ultimate'

export const HITSTOP_DURATIONS: Readonly<Record<HitstopType, number>> = {
  normalAttack: 60,
  strongAttack: 90,
  skill: 120,
  ultimate: 180,
}

export class HitstopSystem {
  private readonly durations: Readonly<Record<HitstopType, number>>
  private readonly pausedFighters = new Set<Fighter>()
  private remainingDuration = 0
  private resumePending = false

  public constructor(
    scene: Phaser.Scene,
    durations: Readonly<Record<HitstopType, number>> = HITSTOP_DURATIONS,
  ) {
    for (const duration of Object.values(durations)) {
      if (!Number.isFinite(duration) || duration < 0) {
        throw new RangeError('Hitstop durations must be non-negative finite durations.')
      }
    }

    this.durations = durations
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this)
  }

  public start(
    fighters: readonly Fighter[],
    type: HitstopType = 'normalAttack',
  ): void {
    this.startForDuration(fighters, this.durations[type])
  }

  public startForDuration(fighters: readonly Fighter[], duration: number): void {
    if (!Number.isFinite(duration) || duration < 0) {
      throw new RangeError('Hitstop duration must be a non-negative finite duration.')
    }
    if (duration <= 0) {
      return
    }

    this.remainingDuration = Math.max(this.remainingDuration, duration)
    this.resumePending = false
    for (const fighter of fighters) {
      if (!this.pausedFighters.has(fighter)) {
        fighter.beginHitstop()
        this.pausedFighters.add(fighter)
      }
    }
  }

  public update(delta: number): boolean {
    if (this.resumePending) {
      this.resumePending = false
      this.resumeFighters()
      return false
    }

    if (this.remainingDuration <= 0) {
      return false
    }

    this.remainingDuration = Math.max(0, this.remainingDuration - Math.max(0, delta))
    if (this.remainingDuration === 0) {
      this.resumePending = true
    }
    return true
  }

  public destroy(): void {
    this.remainingDuration = 0
    this.resumePending = false
    this.resumeFighters()
  }

  private resumeFighters(): void {
    for (const fighter of this.pausedFighters) {
      fighter.endHitstop()
    }
    this.pausedFighters.clear()
  }
}
