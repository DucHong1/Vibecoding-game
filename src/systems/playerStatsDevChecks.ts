import type { Player } from "../types/game";
import {
  getPlayerStats,
  updateEnergy,
  updateGPA,
  updateHealth,
  updateKnowledge,
  updateMental,
  updateMoney,
  validatePlayerStats,
} from "./playerStats";

export interface PlayerStatsCheckResult {
  label: string;
  passed: boolean;
}

function throwsRangeError(action: () => void): boolean {
  try {
    action();
    return false;
  } catch (error) {
    return error instanceof RangeError;
  }
}

export function runPlayerStatsDevChecks(player: Player): PlayerStatsCheckResult[] {
  const originalStats = getPlayerStats(player);
  const updated = updateEnergy(player, 0);

  return [
    { label: "Energy clamps at 100", passed: updateEnergy(player, 1000).energy === 100 },
    { label: "Energy clamps at 0", passed: updateEnergy(player, -1000).energy === 0 },
    { label: "Health clamps at both bounds", passed: updateHealth(updateHealth(player, 1000), -1000).health === 0 },
    { label: "Mental clamps at both bounds", passed: updateMental(updateMental(player, -1000), 1000).mental === 100 },
    { label: "Knowledge cannot become negative", passed: updateKnowledge(player, -Number.MAX_VALUE).knowledge === 0 },
    { label: "Money rejects a negative balance", passed: throwsRangeError(() => updateMoney(player, -(player.money + 1))) },
    { label: "GPA accepts null and 4.0", passed: updateGPA(updateGPA(player, null), 4).gpa === 4 },
    { label: "GPA rejects values outside 0–4", passed: throwsRangeError(() => updateGPA(player, 4.1)) },
    { label: "NaN and Infinity are rejected", passed: throwsRangeError(() => updateEnergy(player, NaN)) && throwsRangeError(() => updateMoney(player, Infinity)) },
    { label: "Updates do not mutate the source player", passed: updated !== player && player.energy === originalStats.energy && player.money === originalStats.money },
    { label: "Invalid saved stats fail validation", passed: !validatePlayerStats({ ...player, mental: Number.NaN }) },
  ];
}
