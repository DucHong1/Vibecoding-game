import type { GameState, GameTimeState } from "./game";
import type { BuildingId, ClubId, FoodIllustration, FoodId } from "./buildings";

export type ActivityId =
  | `eat:${FoodId}`
  | "sleep:short"
  | "sleep:full"
  | "study:light"
  | "study:deep"
  | `class:${string}`
  | `club:${ClubId}`;

export interface ActivityEffects {
  money: number;
  energy: number;
  health: number;
  mental: number;
  knowledge: number;
}

export interface ActivityAvailability {
  minimumMoney?: number;
  minimumEnergy?: number;
  requiresRecovery?: boolean;
  schedule?: { id: string; startTime: string };
}

export interface ActivityDefinition {
  id: ActivityId;
  name: string;
  description: string;
  location: BuildingId;
  durationMinutes: number;
  effects: ActivityEffects;
  availability: ActivityAvailability;
  resultMessage: string;
  illustration?: FoodIllustration;
  icon?: string;
}

export interface ActivityOption {
  activity: ActivityDefinition;
  available: boolean;
  unavailableReason: string | null;
}

export interface ActivityProgress {
  attendedClassKeys: string[];
}

export type ActivityExecutionResult =
  | {
      success: true;
      message: string;
      activity: ActivityDefinition;
      effects: ActivityEffects;
      timeBefore: GameTimeState;
      timeAfter: GameTimeState;
    }
  | {
      success: false;
      message: string;
    };

export type ActivityServiceOutcome =
  | (Extract<ActivityExecutionResult, { success: true }> & { nextGame: GameState })
  | Extract<ActivityExecutionResult, { success: false }>;

export interface ActivityListing {
  options: ActivityOption[];
  emptyMessage: string | null;
}
