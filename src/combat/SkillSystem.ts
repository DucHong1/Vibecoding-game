import Phaser from 'phaser'
import { Fighter } from '../characters/Fighter'
import type {
  AreaSkillConfig,
  MeleeSkillConfig,
  ProjectileSkillConfig,
  SkillConfig,
} from '../characters/types/CharacterConfig'
import type { FrameInput } from '../systems/InputManager'
import { CombatSystem } from './CombatSystem'

interface ProjectileInstance {
  readonly owner: Fighter
  readonly target: Fighter
  readonly skill: ProjectileSkillConfig
  readonly hitTargets: Set<Fighter>
  readonly visual: Phaser.GameObjects.Arc
  readonly direction: -1 | 1
  x: number
  elapsed: number
  traveled: number
}

interface AreaInstance {
  readonly owner: Fighter
  readonly target: Fighter
  readonly skill: AreaSkillConfig
  readonly executionHitTargets: Set<Fighter>
  readonly visual: Phaser.GameObjects.Arc
  readonly x: number
  readonly y: number
  readonly targetHitTimes: Map<Fighter, number>
  elapsed: number
}

interface BuffInstance {
  remainingDuration: number
  readonly restore: () => void
}

export class SkillSystem {
  private readonly scene: Phaser.Scene
  private readonly combatSystem: CombatSystem
  private readonly fighters: readonly [Fighter, Fighter]
  private readonly projectiles: ProjectileInstance[] = []
  private readonly areas: AreaInstance[] = []
  private readonly buffs: BuffInstance[] = []
  private readonly onSkillActive: (
    owner: Fighter,
    skill: SkillConfig,
    ultimate: boolean,
  ) => void
  private destroyed = false

  public constructor(
    scene: Phaser.Scene,
    fighters: readonly [Fighter, Fighter],
    combatSystem: CombatSystem,
    onSkillActive?: (owner: Fighter, skill: SkillConfig, ultimate: boolean) => void,
  ) {
    this.scene = scene
    this.fighters = fighters
    this.combatSystem = combatSystem
    this.onSkillActive = onSkillActive ?? (() => undefined)
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this)
  }

  public update(delta: number, input: FrameInput): void {
    if (this.destroyed) {
      return
    }

    this.updateFighterSkill(this.fighters[0], this.fighters[1], input.playerOne, delta)
    this.updateFighterSkill(this.fighters[1], this.fighters[0], input.playerTwo, delta)
    this.updateProjectiles(delta)
    this.updateAreas(delta)
    this.updateBuffs(delta)
  }

  public cancelAll(): void {
    for (const fighter of this.fighters) {
      fighter.skillController.cancel()
      fighter.setSkillActionLocked(false)
    }
    for (const projectile of this.projectiles) {
      projectile.visual.destroy()
    }
    this.projectiles.length = 0
    for (const area of this.areas) {
      area.visual.destroy()
    }
    this.areas.length = 0
    for (const buff of this.buffs) {
      buff.restore()
    }
    this.buffs.length = 0
  }

  public destroy(): void {
    if (this.destroyed) {
      return
    }
    this.destroyed = true
    this.cancelAll()
  }

  private updateFighterSkill(
    owner: Fighter,
    target: Fighter,
    playerInput: FrameInput['playerOne'],
    delta: number,
  ): void {
    const update = owner.skillController.update(delta, owner, playerInput)
    const execution = update.execution
    if (!execution) {
      return
    }

    if (update.activeStarted) {
      this.beginEffect(owner, target, execution.skill, execution.hitTargets)
    }
    if (execution.phase === 'ACTIVE' && execution.skill.type === 'MELEE') {
      this.updateMelee(owner, target, execution.skill, execution.hitTargets)
    }
  }

  private beginEffect(
    owner: Fighter,
    target: Fighter,
    skill: SkillConfig,
    hitTargets: Set<Fighter>,
  ): void {
    this.onSkillActive(
      owner,
      skill,
      owner.skillController.getSkill('ultimate') === skill,
    )
    if (skill.type === 'PROJECTILE') {
      this.createProjectile(owner, target, skill, hitTargets)
    } else if (skill.type === 'AREA') {
      this.createArea(owner, target, skill, hitTargets)
    } else if (skill.type === 'BUFF') {
      const restore = owner.applyTemporaryBuff(skill.effect.modifiers)
      this.buffs.push({ remainingDuration: skill.effect.duration, restore })
    }
  }

  private updateMelee(
    owner: Fighter,
    target: Fighter,
    skill: MeleeSkillConfig,
    hitTargets: Set<Fighter>,
  ): void {
    owner.hitbox.update(
      owner.x,
      owner.feetY,
      owner.facingDirection,
      skill.effect.hitbox,
    )
    if (owner.hitbox.overlaps(target.hurtbox)) {
      this.combatSystem.applySkillHit(owner, target, skill, hitTargets)
    }
  }

  private createProjectile(
    owner: Fighter,
    target: Fighter,
    skill: ProjectileSkillConfig,
    hitTargets: Set<Fighter>,
  ): void {
    const direction = owner.facingDirection
    const x = owner.x + direction * (owner.config.width / 2 + skill.effect.radius)
    const y = owner.sprite.y - owner.config.height * 0.55
    const visual = this.scene.add
      .circle(x, y, skill.effect.radius, owner.config.placeholderColor, 0.95)
      .setStrokeStyle(2, 0xffffff, 0.9)
      .setDepth(15)

    this.projectiles.push({
      owner,
      target,
      skill,
      hitTargets,
      visual,
      direction,
      x,
      elapsed: 0,
      traveled: 0,
    })
  }

  private updateProjectiles(delta: number): void {
    const seconds = Math.max(0, delta) / 1000
    for (let index = this.projectiles.length - 1; index >= 0; index -= 1) {
      const projectile = this.projectiles[index]
      const step = projectile.skill.effect.speed * seconds
      projectile.x += projectile.direction * step
      projectile.traveled += step
      projectile.elapsed += Math.max(0, delta)
      projectile.visual.setPosition(projectile.x, projectile.visual.y)

      if (this.circleOverlapsFighter(projectile.x, projectile.visual.y, projectile.skill.effect.radius, projectile.target)) {
        this.combatSystem.applySkillHit(
          projectile.owner,
          projectile.target,
          projectile.skill,
          projectile.hitTargets,
        )
        projectile.visual.destroy()
        this.projectiles.splice(index, 1)
      } else if (
        projectile.traveled >= projectile.skill.effect.range ||
        projectile.elapsed >= projectile.skill.effect.lifetime
      ) {
        projectile.visual.destroy()
        this.projectiles.splice(index, 1)
      }
    }
  }

  private createArea(
    owner: Fighter,
    target: Fighter,
    skill: AreaSkillConfig,
    executionHitTargets: Set<Fighter>,
  ): void {
    const x = owner.x + owner.facingDirection * skill.effect.offsetX
    const y = owner.sprite.y - owner.config.height * 0.52
    const visual = this.scene.add
      .circle(x, y, skill.effect.radius, owner.config.placeholderColor, 0.25)
      .setStrokeStyle(3, owner.config.placeholderColor, 0.9)
      .setDepth(14)

    this.areas.push({
      owner,
      target,
      skill,
      executionHitTargets,
      visual,
      x,
      y,
      targetHitTimes: new Map<Fighter, number>(),
      elapsed: 0,
    })
  }

  private updateAreas(delta: number): void {
    const elapsedDelta = Math.max(0, delta)
    for (let index = this.areas.length - 1; index >= 0; index -= 1) {
      const area = this.areas[index]
      area.elapsed += elapsedDelta
      if (area.elapsed >= area.skill.effect.duration) {
        area.visual.destroy()
        this.areas.splice(index, 1)
        continue
      }

      if (!this.circleOverlapsFighter(area.x, area.y, area.skill.effect.radius, area.target)) {
        continue
      }

      const repeatInterval = area.skill.effect.repeatInterval
      if (repeatInterval === undefined) {
        this.combatSystem.applySkillHit(
          area.owner,
          area.target,
          area.skill,
          area.executionHitTargets,
        )
        continue
      }

      const lastHitTime = area.targetHitTimes.get(area.target) ?? -Infinity
      if (area.elapsed - lastHitTime >= repeatInterval) {
        const oneContact = new Set<Fighter>()
        this.combatSystem.applySkillHit(area.owner, area.target, area.skill, oneContact)
        area.targetHitTimes.set(area.target, area.elapsed)
      }
    }
  }

  private updateBuffs(delta: number): void {
    const elapsed = Math.max(0, delta)
    for (let index = this.buffs.length - 1; index >= 0; index -= 1) {
      const buff = this.buffs[index]
      buff.remainingDuration -= elapsed
      if (buff.remainingDuration <= 0) {
        buff.restore()
        this.buffs.splice(index, 1)
      }
    }
  }

  private circleOverlapsFighter(
    x: number,
    y: number,
    radius: number,
    fighter: Fighter,
  ): boolean {
    const bounds = fighter.hurtbox.bounds
    const closestX = Phaser.Math.Clamp(x, bounds.left, bounds.right)
    const closestY = Phaser.Math.Clamp(y, bounds.top, bounds.bottom)
    const distanceX = x - closestX
    const distanceY = y - closestY
    return distanceX * distanceX + distanceY * distanceY <= radius * radius
  }
}
