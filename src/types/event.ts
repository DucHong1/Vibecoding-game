import type { CourseId } from "./academic";
import type { GameTimeState, GameState } from "./game";

export type EventCategory =
  | "academic"
  | "financial"
  | "health"
  | "social"
  | "campus"
  | "humor";

export type EventRarity = "common" | "uncommon" | "rare";

export interface EventEffects {
  money: number;
  energy: number;
  health: number;
  mental: number;
  knowledge: number;
  timeMinutes: number;
}

export interface EventTriggerConditions {
  minimumMoney?: number;
  maximumMoney?: number;
  minimumEnergy?: number;
  maximumEnergy?: number;
  minimumMental?: number;
  maximumMental?: number;
  minimumKnowledge?: number;
  minimumWeek?: number;
  maximumWeek?: number;
  minimumDay?: number;
  requiresPendingDeadline?: boolean;
}

export interface EventChoiceDefinition {
  id: string;
  label: string;
  effects: EventEffects;
  resultMessage: string;
  followUpEventId?: string;
}

export interface EventChainPrerequisite {
  eventId: string;
  choiceId: string;
}

export interface RandomEventDefinition {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  rarity: EventRarity;
  triggerConditions: EventTriggerConditions;
  choices: readonly EventChoiceDefinition[];
  cooldownMinutes: number;
  maximumOccurrences: number;
  chainPrerequisite?: EventChainPrerequisite;
}

export interface PendingRandomEvent {
  eventId: string;
  occurredAt: GameTimeState;
  triggeredAtGameMinute: number;
}

export interface EventHistoryEntry {
  eventId: string;
  title: string;
  category: EventCategory;
  occurredAt: GameTimeState;
  resolvedAt: GameTimeState;
  choiceId: string;
  choiceLabel: string;
  resultMessage: string;
  effects: EventEffects;
}

export type DeadlineDifficulty = "Dễ" | "Vừa" | "Khó";
export type DeadlineStatus = "pending" | "completed" | "missed";

export interface DeadlinePenalty {
  mental: number;
  knowledge: number;
}

export interface DeadlineDefinition {
  id: string;
  title: string;
  description: string;
  difficulty: DeadlineDifficulty;
  relatedCourseId: CourseId | null;
  dueAfterMinutes: number;
  completionDurationMinutes: number;
  energyCost: number;
  knowledgeReward: number;
  completionMessage: string;
  missedPenalty: DeadlinePenalty;
}

export interface DeadlineProgress {
  id: string;
  createdAtGameMinute: number;
  dueAtGameMinute: number;
  status: DeadlineStatus;
  completedAtGameMinute: number | null;
  missedAtGameMinute: number | null;
}

export interface EventProgress {
  rngState: number;
  lastCheckedGameMinute: number;
  pendingEvent: PendingRandomEvent | null;
  history: EventHistoryEntry[];
  encounteredEventIds: string[];
  cooldowns: Record<string, number>;
  queuedFollowUpEventIds: string[];
  completedChainKeys: string[];
  deadlines: DeadlineProgress[];
}

export type EventActionResult =
  | {
      success: true;
      message: string;
      nextGame: GameState;
      historyEntry?: EventHistoryEntry;
    }
  | {
      success: false;
      message: string;
      nextGame?: GameState;
    };

export type DeadlineActionResult =
  | {
      success: true;
      message: string;
      nextGame: GameState;
    }
  | {
      success: false;
      message: string;
      nextGame?: GameState;
    };
