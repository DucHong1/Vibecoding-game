import { Fighter } from '../characters/Fighter'
import type { SkillConfig, SkillSlot } from '../characters/types/CharacterConfig'
import type { PlayerFrameInput } from '../systems/InputManager'
import {
  AI_DIFFICULTY_PROFILES,
  type AIDifficulty,
  type AIDifficultyProfile,
} from './AIDifficultyConfig'

export type AIState =
  | 'IDLE'
  | 'APPROACH'
  | 'RETREAT'
  | 'ATTACK'
  | 'USE_SKILL'
  | 'BLOCK'
  | 'JUMP'
  | 'RECOVER'

type PendingAction = 'attack' | 'jump' | SkillSlot | null

const EMPTY_INPUT: PlayerFrameInput = {
  moveDirection: 0,
  jumpPressed: false,
  attackPressed: false,
  blockHeld: false,
  skill1Pressed: false,
  skill2Pressed: false,
  ultimatePressed: false,
}

const SKILL_SLOTS: readonly SkillSlot[] = ['skill1', 'skill2']

export class AIController {
  private readonly fighter: Fighter
  private readonly opponent: Fighter
  private readonly difficulty: AIDifficulty
  private readonly profile: AIDifficultyProfile
  private decisionRemaining: number
  private blockRemaining = 0
  private moveDirection: -1 | 0 | 1 = 0
  private pendingAction: PendingAction = null
  private currentState: AIState = 'IDLE'
  private destroyed = false

  public constructor(
    fighter: Fighter,
    opponent: Fighter,
    difficulty: AIDifficulty,
  ) {
    this.fighter = fighter
    this.opponent = opponent
    this.difficulty = difficulty
    this.profile = AI_DIFFICULTY_PROFILES[difficulty]
    this.decisionRemaining = this.randomReactionDelay()
  }

  public get state(): AIState {
    return this.currentState
  }

  public update(delta: number): PlayerFrameInput {
    if (this.destroyed || this.fighter.isDefeated) {
      return EMPTY_INPUT
    }

    if (this.fighter.isInHitstun) {
      this.enterRecovery(delta)
      return EMPTY_INPUT
    }

    if (this.fighter.attackController.isAttacking || this.fighter.skillController.isBusy) {
      this.currentState = 'RECOVER'
      this.moveDirection = 0
      this.pendingAction = null
      this.blockRemaining = 0
      this.decisionRemaining = Math.max(0, this.decisionRemaining - delta)
      return EMPTY_INPUT
    }

    if (this.decisionRemaining > 0) {
      this.decisionRemaining = Math.max(0, this.decisionRemaining - delta)
      this.blockRemaining = Math.max(0, this.blockRemaining - delta)
      if (this.blockRemaining === 0 && this.currentState === 'BLOCK') {
        this.currentState = 'IDLE'
      }
      return this.buildInput(null)
    }

    this.chooseAction()
    this.decisionRemaining = this.randomReactionDelay()
    return this.buildInput(this.pendingAction)
  }

  public destroy(): void {
    this.destroyed = true
    this.pendingAction = null
    this.moveDirection = 0
    this.blockRemaining = 0
    this.currentState = 'IDLE'
  }

  private chooseAction(): void {
    this.pendingAction = null
    this.moveDirection = 0
    this.blockRemaining = 0
    this.currentState = 'IDLE'

    const horizontalDistance = this.opponent.x - this.fighter.x
    const distance = Math.abs(horizontalDistance)
    const towardOpponent: -1 | 1 = horizontalDistance < 0 ? -1 : 1
    const awayFromOpponent: -1 | 1 = towardOpponent === 1 ? -1 : 1
    const opponentIsAttacking =
      this.opponent.state === 'attacking' ||
      this.opponent.attackController.isActive ||
      (this.opponent.skillController.execution?.phase === 'ACTIVE' &&
        this.opponent.skillController.execution.skill.type !== 'BUFF')
    const opponentFacesAI =
      this.opponent.facingDirection === (this.fighter.x > this.opponent.x ? 1 : -1)
    const aiHealthRatio =
      this.fighter.health.maxHealth === 0
        ? 0
        : this.fighter.health.currentHealth / this.fighter.health.maxHealth
    const opponentHealthRatio =
      this.opponent.health.maxHealth === 0
        ? 0
        : this.opponent.health.currentHealth / this.opponent.health.maxHealth
    const opponentHasReadySkill = this.hasReadySkill(this.opponent)
    const attackThreatRange = this.normalAttackRange() + 55

    if (
      opponentIsAttacking &&
      opponentFacesAI &&
      distance <= attackThreatRange &&
      this.random() <
        this.profile.blockChance *
          (aiHealthRatio < this.profile.retreatHealthRatio || opponentHasReadySkill ? 1.25 : 1)
    ) {
      this.currentState = 'BLOCK'
      this.blockRemaining = this.randomBetween(
        this.profile.blockDuration.minimum,
        this.profile.blockDuration.maximum,
      )
      return
    }

    if (
      this.shouldUseUltimate(opponentHealthRatio) &&
      this.skillIsInRange(this.fighter.skillController.getSkill('ultimate'), distance)
    ) {
      this.currentState = 'USE_SKILL'
      this.pendingAction = 'ultimate'
      return
    }

    const readySkills = SKILL_SLOTS.filter((slot) => {
      const skill = this.fighter.skillController.getSkill(slot)
      return (
        this.fighter.skillController.isReady(slot, this.fighter) &&
        this.skillIsInRange(skill, distance, aiHealthRatio)
      )
    })
    if (readySkills.length > 0 && this.random() < this.profile.skillChance) {
      const slot = this.chooseSkill(readySkills)
      this.currentState = 'USE_SKILL'
      this.pendingAction = slot
      return
    }

    const normalAttackRange = this.normalAttackRange()
    if (
      distance <= normalAttackRange &&
      this.random() < this.profile.normalAttackChance
    ) {
      this.currentState = 'ATTACK'
      this.pendingAction = 'attack'
      return
    }

    if (
      opponentIsAttacking &&
      distance > attackThreatRange &&
      this.random() < this.profile.jumpChance
    ) {
      this.currentState = 'JUMP'
      this.pendingAction = 'jump'
      this.moveDirection = towardOpponent
      return
    }

    if (
      this.difficulty === 'EASY' &&
      distance <= normalAttackRange + 70 &&
      distance > normalAttackRange &&
      this.random() < this.profile.mistakeChance
    ) {
      this.currentState = 'ATTACK'
      this.pendingAction = 'attack'
      return
    }

    if (
      distance < this.profile.preferredDistance.minimum &&
      (aiHealthRatio < this.profile.retreatHealthRatio || opponentIsAttacking)
    ) {
      this.currentState = 'RETREAT'
      this.moveDirection = this.limitMovement(awayFromOpponent)
      return
    }

    if (distance > this.profile.preferredDistance.maximum) {
      this.currentState = 'APPROACH'
      this.moveDirection = this.limitMovement(towardOpponent)
      return
    }

    if (this.random() < this.profile.jumpChance * 0.45) {
      this.currentState = 'JUMP'
      this.pendingAction = 'jump'
      return
    }

    if (this.random() < this.profile.mistakeChance) {
      this.currentState = 'IDLE'
      return
    }

    this.currentState = 'IDLE'
  }

  private shouldUseUltimate(opponentHealthRatio: number): boolean {
    if (!this.fighter.skillController.isReady('ultimate', this.fighter)) {
      return false
    }

    const appropriateMoment =
      opponentHealthRatio <= 0.62 ||
      (this.difficulty === 'HARD' && opponentHealthRatio <= 0.82)
    return appropriateMoment && this.random() < this.profile.ultimateChance
  }

  private skillIsInRange(
    skill: SkillConfig,
    distance: number,
    aiHealthRatio = 1,
  ): boolean {
    const combinedHalfWidths = (this.fighter.config.width + this.opponent.config.width) / 2
    switch (skill.type) {
      case 'MELEE': {
        const { hitbox } = skill.effect
        return distance <= hitbox.offsetX + hitbox.width / 2 + combinedHalfWidths
      }
      case 'PROJECTILE':
        return distance <= skill.effect.range + combinedHalfWidths
      case 'AREA':
        return distance <= skill.effect.radius + Math.abs(skill.effect.offsetX) + combinedHalfWidths
      case 'BUFF':
        return (
          aiHealthRatio <= this.profile.buffHealthRatio ||
          distance > this.profile.preferredDistance.minimum
        )
    }
  }

  private chooseSkill(readySkills: readonly SkillSlot[]): SkillSlot {
    const situationalSkills = readySkills.filter((slot) => {
      const skill = this.fighter.skillController.getSkill(slot)
      return skill.type === 'BUFF'
        ? this.fighter.health.currentHealth / this.fighter.health.maxHealth <=
            this.profile.buffHealthRatio
        : skill.type === 'PROJECTILE'
    })

    const choices = situationalSkills.length > 0 ? situationalSkills : readySkills
    return choices[Math.floor(this.random() * choices.length)] ?? 'skill1'
  }

  private normalAttackRange(): number {
    const { hitbox } = this.fighter.attackController.attack
    return (
      hitbox.offsetX +
      hitbox.width / 2 +
      (this.fighter.config.width + this.opponent.config.width) / 2
    )
  }

  private hasReadySkill(fighter: Fighter): boolean {
    return (['skill1', 'skill2', 'ultimate'] as const).some((slot) =>
      fighter.skillController.isReady(slot, fighter),
    )
  }

  private limitMovement(direction: -1 | 1): -1 | 0 | 1 {
    if (direction < 0 && this.fighter.x <= 58) {
      return 0
    }
    if (direction > 0 && this.fighter.x >= 902) {
      return 0
    }
    return direction
  }

  private enterRecovery(delta: number): void {
    this.currentState = 'RECOVER'
    this.moveDirection = 0
    this.pendingAction = null
    this.blockRemaining = 0
    this.decisionRemaining = Math.max(
      this.decisionRemaining,
      this.randomBetween(
        this.profile.reactionDelay.minimum,
        Math.min(this.profile.reactionDelay.maximum, this.profile.reactionDelay.minimum + delta),
      ),
    )
  }

  private buildInput(action: PendingAction): PlayerFrameInput {
    const input: PlayerFrameInput = {
      moveDirection: this.moveDirection,
      jumpPressed: action === 'jump',
      attackPressed: action === 'attack',
      blockHeld: this.blockRemaining > 0,
      skill1Pressed: action === 'skill1',
      skill2Pressed: action === 'skill2',
      ultimatePressed: action === 'ultimate',
    }
    this.pendingAction = null
    return input
  }

  private randomReactionDelay(): number {
    return this.randomBetween(
      this.profile.reactionDelay.minimum,
      this.profile.reactionDelay.maximum,
    )
  }

  private randomBetween(minimum: number, maximum: number): number {
    return minimum + this.random() * (maximum - minimum)
  }

  private random(): number {
    return Math.random()
  }
}
