export type HealthChangeListener = (currentHealth: number, maxHealth: number) => void

export class HealthComponent {
  public readonly maxHealth: number
  private currentValue: number
  private readonly listeners = new Set<HealthChangeListener>()

  public constructor(maxHealth: number) {
    this.maxHealth = Math.max(0, maxHealth)
    this.currentValue = this.maxHealth
  }

  public get currentHealth(): number {
    return this.currentValue
  }

  public get isDepleted(): boolean {
    return this.currentValue <= 0
  }

  public applyDamage(amount: number): number {
    if (this.isDepleted || amount <= 0) {
      return 0
    }

    const previousHealth = this.currentValue
    this.currentValue = Math.max(0, this.currentValue - amount)
    const appliedDamage = previousHealth - this.currentValue

    if (appliedDamage > 0) {
      for (const listener of this.listeners) {
        listener(this.currentValue, this.maxHealth)
      }
    }

    return appliedDamage
  }

  public subscribe(listener: HealthChangeListener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
}
