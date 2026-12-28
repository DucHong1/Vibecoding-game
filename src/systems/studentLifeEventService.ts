import { SAMPLE_DEADLINES } from "../data/deadlines";
import { RANDOM_EVENTS } from "../data/randomEvents";
import {
  DAYS_PER_SEMESTER,
  GAME_DAY_MINUTES,
  GAME_DAY_START_HOUR,
  INITIAL_GAME_TIME,
  isGameTimeState,
} from "../data/gameTime";
import type { GameState, GameTimeState } from "../types/game";
import type {
  DeadlineActionResult,
  DeadlineProgress,
  EventActionResult,
  EventEffects,
  EventHistoryEntry,
  EventProgress,
  PendingRandomEvent,
  RandomEventDefinition,
} from "../types/event";
import {
  updateEnergy,
  updateHealth,
  updateKnowledge,
  updateMental,
  updateMoney,
} from "./playerStats";

const EVENT_CHECK_INTERVAL_MINUTES = 60;
const EVENT_CHANCE_PER_CHECK = 0.035;
const MAX_HISTORY_ENTRIES = 100;
const MAX_SEED = 0xffffffff;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function getGameMinute(time: GameTimeState): number {
  const absoluteDay =
    (time.academicYear - 1) * 2 * DAYS_PER_SEMESTER +
    (time.semester - 1) * DAYS_PER_SEMESTER +
    (time.day - 1);
  return absoluteDay * GAME_DAY_MINUTES + (time.hour - GAME_DAY_START_HOUR) * 60 + time.minute;
}

function validSeed(seed: unknown): seed is number {
  return typeof seed === "number" && Number.isInteger(seed) && seed > 0 && seed <= MAX_SEED;
}

function nextRandom(state: number): { state: number; value: number } {
  let next = state >>> 0;
  next ^= next << 13;
  next ^= next >>> 17;
  next ^= next << 5;
  next >>>= 0;
  if (next === 0) next = 0x6d2b79f5;
  return { state: next, value: next / MAX_SEED };
}

function seedForNewGame(): number {
  const seed = Math.floor(Math.random() * MAX_SEED);
  return seed === 0 ? 1 : seed;
}

export function createInitialEventProgress(time: GameTimeState, seed = seedForNewGame()): EventProgress {
  const now = getGameMinute(time);
  const deadlines: DeadlineProgress[] = SAMPLE_DEADLINES.map((deadline) => ({
    id: deadline.id,
    createdAtGameMinute: now,
    dueAtGameMinute: now + deadline.dueAfterMinutes,
    status: "pending",
    completedAtGameMinute: null,
    missedAtGameMinute: null,
  }));
  return {
    rngState: validSeed(seed) ? seed : seedForNewGame(),
    lastCheckedGameMinute: now,
    pendingEvent: null,
    history: [],
    encounteredEventIds: [],
    cooldowns: {},
    queuedFollowUpEventIds: [],
    completedChainKeys: [],
    deadlines,
  };
}

function validEffects(value: unknown): value is EventEffects {
  if (!isRecord(value)) return false;
  return ["money", "energy", "health", "mental", "knowledge", "timeMinutes"].every(
    (key) => typeof value[key] === "number" && Number.isFinite(value[key] as number),
  );
}

function restoreDeadlineProgress(value: unknown, time: GameTimeState): DeadlineProgress[] {
  const initial = createInitialEventProgress(time).deadlines;
  if (!Array.isArray(value)) return initial;
  const validById = new Map(SAMPLE_DEADLINES.map((definition) => [definition.id, definition]));
  const restored = new Map<string, DeadlineProgress>();

  for (const entry of value) {
    if (!isRecord(entry) || typeof entry.id !== "string" || !validById.has(entry.id)) continue;
    if (
      typeof entry.createdAtGameMinute !== "number" ||
      !Number.isFinite(entry.createdAtGameMinute) ||
      typeof entry.dueAtGameMinute !== "number" ||
      !Number.isFinite(entry.dueAtGameMinute) ||
      (entry.status !== "pending" && entry.status !== "completed" && entry.status !== "missed")
    ) continue;
    const completedAtGameMinute =
      typeof entry.completedAtGameMinute === "number" && Number.isFinite(entry.completedAtGameMinute)
        ? entry.completedAtGameMinute
        : null;
    const missedAtGameMinute =
      typeof entry.missedAtGameMinute === "number" && Number.isFinite(entry.missedAtGameMinute)
        ? entry.missedAtGameMinute
        : null;
    if ((entry.status === "completed" && completedAtGameMinute === null) ||
        (entry.status === "missed" && missedAtGameMinute === null)) continue;
    restored.set(entry.id, {
      id: entry.id,
      createdAtGameMinute: entry.createdAtGameMinute,
      dueAtGameMinute: entry.dueAtGameMinute,
      status: entry.status,
      completedAtGameMinute,
      missedAtGameMinute,
    });
  }

  return initial.map((deadline) => restored.get(deadline.id) ?? deadline);
}

function restorePendingEvent(value: unknown): PendingRandomEvent | null {
  if (!isRecord(value) || typeof value.eventId !== "string" ||
      !RANDOM_EVENTS.some((event) => event.id === value.eventId) ||
      !isGameTimeState(value.occurredAt) ||
      typeof value.triggeredAtGameMinute !== "number" ||
      !Number.isFinite(value.triggeredAtGameMinute)) return null;
  return {
    eventId: value.eventId,
    occurredAt: value.occurredAt,
    triggeredAtGameMinute: value.triggeredAtGameMinute,
  };
}

function restoreHistory(value: unknown): EventHistoryEntry[] {
  if (!Array.isArray(value)) return [];
  const eventById = new Map(RANDOM_EVENTS.map((event) => [event.id, event]));
  const entries: EventHistoryEntry[] = [];

  for (const entry of value) {
    if (!isRecord(entry) || typeof entry.eventId !== "string") continue;
    const definition = eventById.get(entry.eventId);
    if (!definition || !isGameTimeState(entry.occurredAt) || !isGameTimeState(entry.resolvedAt) ||
        typeof entry.choiceId !== "string" || !validEffects(entry.effects) ||
        typeof entry.choiceLabel !== "string" || typeof entry.resultMessage !== "string") continue;
    const selected = definition.choices.find((candidate) => candidate.id === entry.choiceId);
    if (!selected) continue;
    entries.push({
      eventId: definition.id,
      title: definition.title,
      category: definition.category,
      occurredAt: entry.occurredAt,
      resolvedAt: entry.resolvedAt,
      choiceId: selected.id,
      choiceLabel: selected.label,
      resultMessage: entry.resultMessage,
      effects: entry.effects,
    });
  }
  return entries.slice(-MAX_HISTORY_ENTRIES);
}

export function restoreEventProgress(value: unknown, time: GameTimeState): EventProgress {
  const fallback = createInitialEventProgress(time);
  if (!isRecord(value)) return fallback;
  const history = restoreHistory(value.history);
  const pendingEvent = restorePendingEvent(value.pendingEvent);
  const knownIds = new Set(RANDOM_EVENTS.map((event) => event.id));
  const encounteredEventIds = Array.isArray(value.encounteredEventIds)
    ? [...new Set(value.encounteredEventIds.filter((id): id is string => typeof id === "string" && knownIds.has(id)))]
    : history.map((entry) => entry.eventId);
  const cooldowns: Record<string, number> = {};
  if (isRecord(value.cooldowns)) {
    for (const [id, until] of Object.entries(value.cooldowns)) {
      if (knownIds.has(id) && typeof until === "number" && Number.isFinite(until) && until >= 0) cooldowns[id] = until;
    }
  }
  const stringList = (entry: unknown): string[] =>
    Array.isArray(entry) ? [...new Set(entry.filter((item): item is string => typeof item === "string" && knownIds.has(item)))] : [];
  const chainKeys = Array.isArray(value.completedChainKeys)
    ? [...new Set(value.completedChainKeys.filter((item): item is string =>
      typeof item === "string" && RANDOM_EVENTS.some((definition) => item.startsWith(`${definition.id}:`))))]
    : [];
  return {
    rngState: validSeed(value.rngState) ? value.rngState : fallback.rngState,
    lastCheckedGameMinute:
      typeof value.lastCheckedGameMinute === "number" && Number.isFinite(value.lastCheckedGameMinute)
        ? Math.min(getGameMinute(time), Math.max(0, value.lastCheckedGameMinute))
        : getGameMinute(time),
    pendingEvent,
    history,
    encounteredEventIds,
    cooldowns,
    queuedFollowUpEventIds: stringList(value.queuedFollowUpEventIds),
    completedChainKeys: chainKeys,
    deadlines: restoreDeadlineProgress(value.deadlines, time),
  };
}

function getEvent(game: GameState, eventId: string): RandomEventDefinition | undefined {
  return RANDOM_EVENTS.find((definition) => definition.id === eventId);
}

function hasPendingDeadlines(game: GameState): boolean {
  return game.eventProgress.deadlines.some((deadline) => deadline.status === "pending");
}

function conditionsMatch(game: GameState, event: RandomEventDefinition): boolean {
  const conditions = event.triggerConditions;
  const { player, time } = game;
  return (
    (conditions.minimumMoney === undefined || player.money >= conditions.minimumMoney) &&
    (conditions.maximumMoney === undefined || player.money <= conditions.maximumMoney) &&
    (conditions.minimumEnergy === undefined || player.energy >= conditions.minimumEnergy) &&
    (conditions.maximumEnergy === undefined || player.energy <= conditions.maximumEnergy) &&
    (conditions.minimumMental === undefined || player.mental >= conditions.minimumMental) &&
    (conditions.maximumMental === undefined || player.mental <= conditions.maximumMental) &&
    (conditions.minimumKnowledge === undefined || player.knowledge >= conditions.minimumKnowledge) &&
    (conditions.minimumWeek === undefined || time.week >= conditions.minimumWeek) &&
    (conditions.maximumWeek === undefined || time.week <= conditions.maximumWeek) &&
    (conditions.minimumDay === undefined || time.day >= conditions.minimumDay) &&
    (conditions.requiresPendingDeadline !== true || hasPendingDeadlines(game))
  );
}

function chainKey(eventId: string, choiceId: string): string {
  return `${eventId}:${choiceId}`;
}

function eligibleEvent(game: GameState, definition: RandomEventDefinition, now: number): boolean {
  const progress = game.eventProgress;
  const seenCount = progress.history.filter((entry) => entry.eventId === definition.id).length +
    (progress.pendingEvent?.eventId === definition.id ? 1 : 0);
  if (seenCount >= definition.maximumOccurrences || (progress.cooldowns[definition.id] ?? 0) > now) return false;
  if (!conditionsMatch(game, definition)) return false;
  if (definition.chainPrerequisite &&
      !progress.completedChainKeys.includes(chainKey(
        definition.chainPrerequisite.eventId,
        definition.chainPrerequisite.choiceId,
      ))) return false;
  return true;
}

function rarityWeight(rarity: RandomEventDefinition["rarity"]): number {
  if (rarity === "rare") return 1;
  if (rarity === "uncommon") return 2;
  return 5;
}

function selectWeightedEvent(
  candidates: readonly RandomEventDefinition[],
  randomValue: number,
): RandomEventDefinition | undefined {
  const totalWeight = candidates.reduce((total, definition) => total + rarityWeight(definition.rarity), 0);
  if (totalWeight === 0) return undefined;
  let threshold = randomValue * totalWeight;
  for (const definition of candidates) {
    threshold -= rarityWeight(definition.rarity);
    if (threshold < 0) return definition;
  }
  return candidates[candidates.length - 1];
}

function applyEffects(game: GameState, effects: EventEffects): GameState {
  if (effects.money < 0 && game.player.money < -effects.money) {
    throw new RangeError("Bạn không có đủ tiền cho lựa chọn này.");
  }
  if (effects.energy < 0 && game.player.energy < -effects.energy) {
    throw new RangeError("Bạn không đủ năng lượng cho lựa chọn này.");
  }
  let player = updateMoney(game.player, effects.money);
  player = updateEnergy(player, effects.energy);
  player = updateHealth(player, effects.health);
  player = updateMental(player, effects.mental);
  player = updateKnowledge(player, effects.knowledge);
  return { ...game, player };
}

export function reconcileDeadlines(game: GameState): GameState {
  const now = getGameMinute(game.time);
  const expired = game.eventProgress.deadlines.filter(
    (deadline) => deadline.status === "pending" && deadline.dueAtGameMinute <= now,
  );
  if (!expired.length) return game;

  let player = game.player;
  const missedIds = new Set(expired.map((deadline) => deadline.id));
  for (const deadline of expired) {
    const definition = SAMPLE_DEADLINES.find((item) => item.id === deadline.id);
    if (!definition) continue;
    player = updateMental(player, definition.missedPenalty.mental);
    player = updateKnowledge(player, definition.missedPenalty.knowledge);
  }
  return {
    ...game,
    player,
    eventProgress: {
      ...game.eventProgress,
      deadlines: game.eventProgress.deadlines.map((deadline) =>
        missedIds.has(deadline.id)
          ? { ...deadline, status: "missed", missedAtGameMinute: now }
          : deadline,
      ),
    },
  };
}

export function processClockTick(game: GameState): GameState {
  let nextGame = reconcileDeadlines(game);
  const now = getGameMinute(nextGame.time);
  const progress = nextGame.eventProgress;
  if (
    progress.pendingEvent ||
    nextGame.academic.activeAssessment ||
    nextGame.time.speed === "paused" ||
    now - progress.lastCheckedGameMinute < EVENT_CHECK_INTERVAL_MINUTES
  ) return nextGame;

  const randomRoll = nextRandom(progress.rngState);
  let updatedProgress: EventProgress = {
    ...progress,
    rngState: randomRoll.state,
    lastCheckedGameMinute: now,
  };
  nextGame = { ...nextGame, eventProgress: updatedProgress };
  if (randomRoll.value >= EVENT_CHANCE_PER_CHECK) return nextGame;

  const queuedId = updatedProgress.queuedFollowUpEventIds.find((id) => {
    const definition = getEvent(nextGame, id);
    return definition && eligibleEvent(nextGame, definition, now);
  });
  const candidates = queuedId
    ? [getEvent(nextGame, queuedId)].filter((item): item is RandomEventDefinition => item !== undefined)
    : RANDOM_EVENTS.filter((definition) => eligibleEvent(nextGame, definition, now));
  const selectionRoll = nextRandom(updatedProgress.rngState);
  const selected = selectWeightedEvent(candidates, selectionRoll.value);
  updatedProgress = { ...updatedProgress, rngState: selectionRoll.state };
  if (!selected) return { ...nextGame, eventProgress: updatedProgress };

  const pendingEvent: PendingRandomEvent = {
    eventId: selected.id,
    occurredAt: nextGame.time,
    triggeredAtGameMinute: now,
  };
  const queuedFollowUpEventIds = updatedProgress.queuedFollowUpEventIds.filter((id) => id !== selected.id);
  return {
    ...nextGame,
    eventProgress: {
      ...updatedProgress,
      pendingEvent,
      encounteredEventIds: updatedProgress.encounteredEventIds.includes(selected.id)
        ? updatedProgress.encounteredEventIds
        : [...updatedProgress.encounteredEventIds, selected.id],
      cooldowns: {
        ...updatedProgress.cooldowns,
        [selected.id]: now + selected.cooldownMinutes,
      },
      queuedFollowUpEventIds,
    },
  };
}

export function resolveRandomEvent(
  game: GameState,
  eventId: string,
  choiceId: string,
): EventActionResult {
  const pending = game.eventProgress.pendingEvent;
  if (!pending || pending.eventId !== eventId) {
    return { success: false, message: "Sự kiện này không còn chờ bạn lựa chọn." };
  }
  const definition = getEvent(game, eventId);
  const selected = definition?.choices.find((candidate) => candidate.id === choiceId);
  if (!definition || !selected) {
    return { success: false, message: "Lựa chọn sự kiện không hợp lệ." };
  }

  try {
    let nextGame = applyEffects(game, selected.effects);
    const nextTime = selected.effects.timeMinutes > 0
      ? advanceMinutes(nextGame.time, selected.effects.timeMinutes)
      : nextGame.time;
    const completedChainKeys = [...new Set([
      ...nextGame.eventProgress.completedChainKeys,
      chainKey(definition.id, selected.id),
    ])];
    const queuedFollowUpEventIds = selected.followUpEventId &&
      !nextGame.eventProgress.queuedFollowUpEventIds.includes(selected.followUpEventId)
      ? [...nextGame.eventProgress.queuedFollowUpEventIds, selected.followUpEventId]
      : nextGame.eventProgress.queuedFollowUpEventIds;
    const historyEntry: EventHistoryEntry = {
      eventId: definition.id,
      title: definition.title,
      category: definition.category,
      occurredAt: pending.occurredAt,
      resolvedAt: nextTime,
      choiceId: selected.id,
      choiceLabel: selected.label,
      resultMessage: selected.resultMessage,
      effects: selected.effects,
    };
    nextGame = {
      ...nextGame,
      time: nextTime,
      player: {
        ...nextGame.player,
        year: nextTime.academicYear,
        semester: nextTime.semester,
      },
      eventProgress: {
        ...nextGame.eventProgress,
        pendingEvent: null,
        history: [...nextGame.eventProgress.history, historyEntry].slice(-MAX_HISTORY_ENTRIES),
        completedChainKeys,
        queuedFollowUpEventIds,
      },
    };
    nextGame = reconcileDeadlines(nextGame);
    return {
      success: true,
      message: selected.resultMessage,
      nextGame,
      historyEntry,
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Không thể áp dụng lựa chọn này.",
    };
  }
}

function advanceMinutes(time: GameTimeState, minutes: number): GameTimeState {
  return advanceGameMinutes(time, minutes);
}

export function completeDeadline(game: GameState, deadlineId: string): DeadlineActionResult {
  const progress = game.eventProgress.deadlines.find((deadline) => deadline.id === deadlineId);
  const definition = SAMPLE_DEADLINES.find((deadline) => deadline.id === deadlineId);
  if (!progress || !definition || progress.status !== "pending") {
    return { success: false, message: "Công việc này không còn khả dụng." };
  }
  const now = getGameMinute(game.time);
  if (now >= progress.dueAtGameMinute) {
    const reconciled = reconcileDeadlines(game);
    return {
      success: false,
      message: "Đã quá hạn, công việc này không thể hoàn thành nữa.",
      nextGame: reconciled,
    };
  }
  if (game.player.energy < definition.energyCost) {
    return {
      success: false,
      message: `Bạn cần ít nhất ${definition.energyCost} năng lượng để hoàn thành công việc này.`,
    };
  }

  try {
    let player = updateEnergy(game.player, -definition.energyCost);
    player = updateKnowledge(player, definition.knowledgeReward);
    const nextTime = advanceGameMinutes(game.time, definition.completionDurationMinutes);
    let nextGame: GameState = {
      ...game,
      player: {
        ...player,
        year: nextTime.academicYear,
        semester: nextTime.semester,
      },
      time: nextTime,
      eventProgress: {
        ...game.eventProgress,
        deadlines: game.eventProgress.deadlines.map((deadline) =>
          deadline.id === deadlineId
            ? {
                ...deadline,
                status: "completed",
                completedAtGameMinute: getGameMinute(nextTime),
              }
            : deadline,
        ),
      },
    };
    nextGame = reconcileDeadlines(nextGame);
    return { success: true, message: definition.completionMessage, nextGame };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Không thể hoàn thành công việc này.",
    };
  }
}
