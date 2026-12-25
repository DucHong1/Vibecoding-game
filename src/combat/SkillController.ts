import type { Fighter } from '../characters/Fighter'
import type {
  CharacterCombatConfig,
  SkillConfig,
  SkillSlot,
} from '../characters/types/CharacterConfig'
import type { PlayerFrameInput } from '../systems/InputManager'

export type SkillPhase = 'STARTUP' | 'ACTIVE' | 'RECOVERY'

export interface SkillExecution {
  readonly skill: SkillConfig
  readonly hitTargets: Set<Fighter>
  phase: SkillPhase
  remainingDuration: number
}

export interface SkillControllerUpdate {
  readonly execution: SkillExecution | null
  readonly activeStarted: boolean
}

const SKILL_SLOTS: readonly SkillSlot[] = ['skill1', 'skill2', 'ultimate']

export class SkillController {
  private readonly skills: Readonly<Record<SkillSlot, SkillConfig>>
  private readonly cooldowns = new Map<SkillSlot, number>()
  private currentExecution: SkillExecution | null = null

  public constructor(config: CharacterCombatConfig) {
    this.skills = {
      skill1: config.skill1,
      skill2: config.skill2,
      ultimate: config.ultimate,
    }
    this.validateSkills()
    for (const slot of SKILL_SLOTS) {
      this.cooldowns.set(slot, 0)
    }
  }

  public get isBusy(): boolean {
    return this.currentExecution !== null
  }

  public get execution(): SkillExecution | null {
    return this.currentExecution
  }

  public getSkill(slot: SkillSlot): SkillConfig {
    return this.skills[slot]
  }

  public getCooldownRemaining(slot: SkillSlot): number {
    return this.cooldowns.get(slot) ?? 0
  }

  public isReady(slot: SkillSlot, fighter: Fighter): boolean {
    const skill = this.skills[slot]
    return (
      !this.isBusy &&
      this.getCooldownRemaining(slot) <= 0 &&
      fighter.ultimateMeter.current >= skill.resourceCost
    )
  }

  public update(
    delta: number,
    fighter: Fighter,
    input: PlayerFrameInput,
  ): SkillControllerUpdate {
    this.updateCooldowns(delta)

    if (fighter.isDefeated || fighter.isInHitstun) {
      this.cancel()
      fighter.setSkillActionLocked(false)
      return { execution: null, activeStarted: false }
    }

    let activeStarted = false
    if (this.currentExecution) {
      let elapsed = Math.max(0, delta)
      while (this.currentExecution) {
        const remainingDuration = this.currentExecution.remainingDuration
        if (remainingDuration > elapsed) {
          this.currentExecution.remainingDuration -= elapsed
          break
        }

        elapsed -= remainingDuration
        activeStarted = this.advancePhase() || activeStarted
        if (elapsed === 0 && this.currentExecution?.remainingDuration) {
          break
        }
      }
    }

    if (this.currentExecution === null && !input.blockHeld) {
      const requestedSlot = this.getRequestedSlot(input)
      if (requestedSlot) {
        this.tryActivate(requestedSlot, fighter)
      }
    }

    fighter.setSkillActionLocked(this.isBusy)
    return { execution: this.currentExecution, activeStarted }
  }

  public cancel(): void {
    this.currentExecution = null
  }

  private tryActivate(slot: SkillSlot, fighter: Fighter): boolean {
    const skill = this.skills[slot]
    if (
      fighter.isDefeated ||
      fighter.isInHitstun ||
      fighter.isBlocking ||
      fighter.attackController.isAttacking ||
      this.getCooldownRemaining(slot) > 0 ||
      !fighter.ultimateMeter.spend(skill.resourceCost)
    ) {
      return false
    }

    this.cooldowns.set(slot, skill.cooldown)
    this.currentExecution = {
      skill,
      phase: 'STARTUP',
      remainingDuration: skill.startupDuration,
      hitTargets: new Set<Fighter>(),
    }
    fighter.setSkillActionLocked(true)
    fighter.playSkillAnimation(skill.animationKey)
    return true
  }

  private advancePhase(): boolean {
    const execution = this.currentExecution
    if (!execution) {
      return false
    }

    if (execution.phase === 'STARTUP') {
      execution.phase = 'ACTIVE'
      execution.remainingDuration = execution.skill.activeDuration
      return true
    }

    if (execution.phase === 'ACTIVE') {
      execution.phase = 'RECOVERY'
      execution.remainingDuration = execution.skill.recoveryDuration
      return false
    }

    this.currentExecution = null
    return false
  }

  private updateCooldowns(delta: number): void {
    const elapsed = Math.max(0, delta)
    for (const slot of SKILL_SLOTS) {
      const remaining = this.cooldowns.get(slot) ?? 0
      this.cooldowns.set(slot, Math.max(0, remaining - elapsed))
    }
  }

  private getRequestedSlot(input: PlayerFrameInput): SkillSlot | null {
    if (input.ultimatePressed) {
      return 'ultimate'
    }
    if (input.skill2Pressed) {
      return 'skill2'
    }
    if (input.skill1Pressed) {
      return 'skill1'
    }
    return null
  }

  private validateSkills(): void {
    for (const slot of SKILL_SLOTS) {
      const skill = this.skills[slot]
      const durations = [
        skill.startupDuration,
        skill.activeDuration,
        skill.recoveryDuration,
        skill.cooldown,
        skill.resourceCost,
        skill.hitstopDuration,
        skill.hitstunDuration,
      ]
      if (
        durations.some((duration) => !Number.isFinite(duration) || duration < 0) ||
        skill.activeDuration === 0
      ) {
        throw new RangeError(`Skill "${skill.id}" has invalid durations or resource cost.`)
      }
    }
  }
}
