import type { Player, PlayerStats } from "../types/game";

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

export function validatePlayerStats(value: unknown): value is PlayerStats {
  if (typeof value !== "object" || value === null) return false;
  const stats = value as Partial<PlayerStats>;
  return (
    isFiniteNumber(stats.energy) &&
    stats.energy >= 0 &&
    stats.energy <= 100 &&
    isFiniteNumber(stats.health) &&
    stats.health >= 0 &&
    stats.health <= 100 &&
    isFiniteNumber(stats.mental) &&
    stats.mental >= 0 &&
    stats.mental <= 100 &&
    isFiniteNumber(stats.knowledge) &&
    stats.knowledge >= 0 &&
    isFiniteNumber(stats.money) &&
    stats.money >= 0 &&
    (stats.gpa === null || (isFiniteNumber(stats.gpa) && stats.gpa >= 0 && stats.gpa <= 4))
  );
}

function assertValidStats(player: Player): void {
  if (!validatePlayerStats(player)) {
    throw new RangeError("Player statistics are invalid.");
  }
}

function assertFiniteChange(change: number): void {
  if (!Number.isFinite(change)) {
    throw new RangeError("Stat changes must be finite numbers.");
  }
}

function updateBoundedStat(player: Player, key: "energy" | "health" | "mental", change: number): Player {
  assertFiniteChange(change);
  assertValidStats(player);
  const value = player[key] + change;
  if (!Number.isFinite(value)) {
    throw new RangeError(`${key} must remain a finite number.`);
  }
  return { ...player, [key]: Math.min(100, Math.max(0, value)) };
}

export function updateEnergy(player: Player, change: number): Player {
  return updateBoundedStat(player, "energy", change);
}

export function updateHealth(player: Player, change: number): Player {
  return updateBoundedStat(player, "health", change);
}

export function updateMental(player: Player, change: number): Player {
  return updateBoundedStat(player, "mental", change);
}

export function updateKnowledge(player: Player, change: number): Player {
  assertFiniteChange(change);
  assertValidStats(player);
  const knowledge = player.knowledge + change;
  if (!Number.isFinite(knowledge)) {
    throw new RangeError("Knowledge must remain a finite number.");
  }
  return { ...player, knowledge: Math.max(0, knowledge) };
}

export function updateMoney(player: Player, change: number): Player {
  assertFiniteChange(change);
  assertValidStats(player);
  const money = player.money + change;
  if (!Number.isFinite(money) || money < 0) {
    throw new RangeError("Money must remain a finite, non-negative number.");
  }
  return { ...player, money };
}

export function updateGPA(player: Player, gpa: number | null): Player {
  assertValidStats(player);
  if (gpa !== null && (!Number.isFinite(gpa) || gpa < 0 || gpa > 4)) {
    throw new RangeError("GPA must be null or a number between 0 and 4.");
  }
  return { ...player, gpa };
}

export function getPlayerStats(player: Player): Readonly<PlayerStats> {
  assertValidStats(player);
  return Object.freeze({
    money: player.money,
    energy: player.energy,
    health: player.health,
    mental: player.mental,
    knowledge: player.knowledge,
    gpa: player.gpa,
  });
}
