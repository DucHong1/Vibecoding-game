import type { CharacterDraft, GameState, GameTimeState, Player, PlayerStats } from "../types/game";
import type { ActivityProgress } from "../types/activity";
import {
  DAYS_PER_SEMESTER,
  INITIAL_GAME_TIME,
  isGameTimeState,
  isTimeSpeed,
  WEEKDAYS,
} from "./gameTime";
import { validatePlayerStats } from "../systems/playerStats";
import { CAMPUS_SPAWN, isValidPlayerPosition } from "./campusMapData";
import { BUILDING_DATA } from "./buildingInteractionData";
import { createInitialAcademicProgress, restoreGameAcademicState } from "../systems/academicService";

export const STORAGE_KEY = "hust-life-simulator-save";

const INITIAL_PLAYER_STATS: PlayerStats = {
  money: 500000,
  energy: 100,
  health: 100,
  mental: 100,
  knowledge: 0,
  gpa: null,
};

export function createInitialGameState(character: CharacterDraft): GameState {
  return {
    player: {
      name: character.name.trim(),
      appearance: character.appearance,
      accommodation: character.accommodation,
      year: 1,
      semester: 1,
      ...INITIAL_PLAYER_STATS,
    },
    time: { ...INITIAL_GAME_TIME },
    position: { ...CAMPUS_SPAWN },
    activityProgress: { attendedClassKeys: [] },
    academic: createInitialAcademicProgress(),
    status: "playing",
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isNonNegativeFinite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isSurvivalValue(value: unknown): value is number {
  return isNonNegativeFinite(value) && value <= 100;
}

function legacyTime(value: Record<string, unknown>, player: Record<string, unknown>): GameTimeState {
  const academicYear = isPositiveInteger(player.year) ? player.year : 1;
  const semester = player.semester === 2 ? 2 : 1;
  const storedDay = value.currentDay;
  const day =
    typeof storedDay === "number" && Number.isInteger(storedDay) && storedDay >= 1 && storedDay <= DAYS_PER_SEMESTER
      ? storedDay
      : 1;
  const clockMatch = typeof value.currentTime === "string" ? /^(\d{1,2}):(\d{2})$/.exec(value.currentTime) : null;
  const hour = clockMatch ? Number(clockMatch[1]) : INITIAL_GAME_TIME.hour;
  const minute = clockMatch ? Number(clockMatch[2]) : INITIAL_GAME_TIME.minute;
  const validClock = hour >= 6 && hour <= 23 && minute >= 0 && minute <= 59;

  return {
    academicYear,
    semester,
    week: Math.floor((day - 1) / 7) + 1,
    day,
    weekday: WEEKDAYS[(day - 1) % 7],
    hour: validClock ? hour : INITIAL_GAME_TIME.hour,
    minute: validClock ? minute : INITIAL_GAME_TIME.minute,
    speed: INITIAL_GAME_TIME.speed,
  };
}

function restoredTime(value: Record<string, unknown>, player: Record<string, unknown>): GameTimeState {
  const fallback = legacyTime(value, player);
  if (!isRecord(value.time)) {
    if ("time" in value) console.warn("Dữ liệu thời gian đã lưu không hợp lệ; đã dùng mốc thời gian an toàn.");
    return fallback;
  }

  const saved = value.time;
  if (!isGameTimeState(saved)) {
    console.warn("Dữ liệu thời gian đã lưu không hợp lệ; đã khôi phục các trường hợp lệ.");
  }
  const academicYear = isPositiveInteger(saved.academicYear) ? saved.academicYear : fallback.academicYear;
  const semester = saved.semester === 2 ? 2 : saved.semester === 1 ? 1 : fallback.semester;
  const day =
    typeof saved.day === "number" && Number.isInteger(saved.day) && saved.day >= 1 && saved.day <= DAYS_PER_SEMESTER
      ? saved.day
      : fallback.day;
  const hour =
    typeof saved.hour === "number" && Number.isInteger(saved.hour) && saved.hour >= 6 && saved.hour <= 23
      ? saved.hour
      : fallback.hour;
  const minute =
    typeof saved.minute === "number" && Number.isInteger(saved.minute) && saved.minute >= 0 && saved.minute <= 59
      ? saved.minute
      : fallback.minute;

  return {
    academicYear,
    semester,
    week: Math.floor((day - 1) / 7) + 1,
    day,
    weekday: WEEKDAYS[(day - 1) % 7],
    hour,
    minute,
    speed: isTimeSpeed(saved.speed) ? saved.speed : fallback.speed,
  };
}

function restoredNumber(
  player: Record<string, unknown>,
  key: keyof PlayerStats,
  fallback: number,
  isValid: (value: unknown) => value is number,
): number {
  const value = player[key];
  if (value === undefined) return fallback;
  if (isValid(value)) return value;
  console.warn(`Dữ liệu ${key} đã lưu không hợp lệ; đã dùng giá trị mặc định.`);
  return fallback;
}

function restoredPlayer(value: Record<string, unknown>, time: GameTimeState): Player {
  const name = typeof value.name === "string" && value.name.trim() ? value.name : "Tân sinh viên";
  const appearance = value.appearance === "female" ? "female" : "male";
  const accommodation = value.accommodation === "rental" ? "rental" : "dormitory";
  const stats: PlayerStats = {
    money: restoredNumber(value, "money", INITIAL_PLAYER_STATS.money, isNonNegativeFinite),
    energy: restoredNumber(value, "energy", INITIAL_PLAYER_STATS.energy, isSurvivalValue),
    health: restoredNumber(value, "health", INITIAL_PLAYER_STATS.health, isSurvivalValue),
    mental: restoredNumber(value, "mental", INITIAL_PLAYER_STATS.mental, isSurvivalValue),
    knowledge: restoredNumber(value, "knowledge", INITIAL_PLAYER_STATS.knowledge, isNonNegativeFinite),
    gpa: value.gpa === undefined || value.gpa === null
      ? null
      : typeof value.gpa === "number" && Number.isFinite(value.gpa) && value.gpa >= 0 && value.gpa <= 4
        ? value.gpa
        : null,
  };

  if (value.gpa !== undefined && value.gpa !== null && stats.gpa === null) {
    console.warn("Dữ liệu GPA đã lưu không hợp lệ; đã dùng giá trị mặc định.");
  }
  if (!validatePlayerStats(stats)) {
    throw new Error("Unable to restore valid player statistics.");
  }

  return {
    name,
    appearance,
    accommodation,
    year: time.academicYear,
    semester: time.semester,
    ...stats,
  };
}

function restoredActivityProgress(value: unknown): ActivityProgress {
  if (!isRecord(value) || !Array.isArray(value.attendedClassKeys)) {
    if (value !== undefined) console.warn("Dữ liệu hoạt động đã lưu không hợp lệ; đã dùng tiến trình mặc định.");
    return { attendedClassKeys: [] };
  }

  const classIds = new Set(BUILDING_DATA.hall.timetable.map((entry) => entry.id));
  const validKeys = value.attendedClassKeys.filter((key): key is string => {
    if (typeof key !== "string") return false;
    const match = /^(\d+):([12]):(\d+):([a-z0-9-]+)$/.exec(key);
    if (!match) return false;
    const year = Number(match[1]);
    const day = Number(match[3]);
    return isPositiveInteger(year) && day >= 1 && day <= DAYS_PER_SEMESTER && classIds.has(match[4]);
  });
  if (validKeys.length !== value.attendedClassKeys.length) {
    console.warn("Một số điểm danh đã lưu không hợp lệ và đã được bỏ qua.");
  }
  return { attendedClassKeys: [...new Set(validKeys)] };
}

export function restoreSavedGame(value: unknown): GameState | null {
  if (!isRecord(value) || !isRecord(value.player)) return null;
  if (value.status !== undefined && value.status !== "playing") return null;

  const time = restoredTime(value, value.player);
  const position = isValidPlayerPosition(value.position) ? value.position : { ...CAMPUS_SPAWN };
  if (value.position !== undefined && !isValidPlayerPosition(value.position)) {
    console.warn("Vị trí nhân vật đã lưu không an toàn; đã đưa nhân vật về cổng trường.");
  }

  const game: GameState = {
    player: restoredPlayer(value.player, time),
    time,
    position,
    activityProgress: restoredActivityProgress(value.activityProgress),
    academic: createInitialAcademicProgress(),
    status: "playing",
  };
  return restoreGameAcademicState(game, value.academic);
}
