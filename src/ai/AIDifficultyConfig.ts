export type AIDifficulty = 'EASY' | 'NORMAL' | 'HARD'

export interface AIDifficultyProfile {
  readonly reactionDelay: {
    readonly minimum: number
    readonly maximum: number
  }
  readonly preferredDistance: {
    readonly minimum: number
    readonly maximum: number
  }
  readonly normalAttackChance: number
  readonly blockChance: number
  readonly skillChance: number
  readonly ultimateChance: number
  readonly jumpChance: number
  readonly mistakeChance: number
  readonly retreatHealthRatio: number
  readonly buffHealthRatio: number
  readonly blockDuration: {
    readonly minimum: number
    readonly maximum: number
  }
}

export const AI_DIFFICULTY_PROFILES: Readonly<Record<AIDifficulty, AIDifficultyProfile>> = {
  EASY: {
    reactionDelay: { minimum: 700, maximum: 1000 },
    preferredDistance: { minimum: 105, maximum: 245 },
    normalAttackChance: 0.3,
    blockChance: 0.06,
    skillChance: 0.12,
    ultimateChance: 0.05,
    jumpChance: 0.05,
    mistakeChance: 0.25,
    retreatHealthRatio: 0.18,
    buffHealthRatio: 0.42,
    blockDuration: { minimum: 180, maximum: 320 },
  },
  NORMAL: {
    reactionDelay: { minimum: 350, maximum: 600 },
    preferredDistance: { minimum: 115, maximum: 225 },
    normalAttackChance: 0.52,
    blockChance: 0.2,
    skillChance: 0.38,
    ultimateChance: 0.18,
    jumpChance: 0.1,
    mistakeChance: 0.08,
    retreatHealthRatio: 0.2,
    buffHealthRatio: 0.58,
    blockDuration: { minimum: 260, maximum: 460 },
  },
  HARD: {
    reactionDelay: { minimum: 150, maximum: 300 },
    preferredDistance: { minimum: 105, maximum: 205 },
    normalAttackChance: 0.68,
    blockChance: 0.42,
    skillChance: 0.68,
    ultimateChance: 0.82,
    jumpChance: 0.14,
    mistakeChance: 0.015,
    retreatHealthRatio: 0.28,
    buffHealthRatio: 0.72,
    blockDuration: { minimum: 340, maximum: 560 },
  },
}
