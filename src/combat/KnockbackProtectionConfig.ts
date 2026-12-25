export interface KnockbackProtectionConfig {
  readonly enabled: boolean
  readonly minimumHitsBeforeKnockback: number
  /** Horizontal velocity in pixels per second for hits below the threshold. */
  readonly lightDisplacement: number
}

export const DEFAULT_KNOCKBACK_PROTECTION: KnockbackProtectionConfig = {
  enabled: true,
  minimumHitsBeforeKnockback: 3,
  lightDisplacement: 2,
}
