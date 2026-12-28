import type { GameTimeState, TimeSpeed, Weekday } from "../types/game";

export const DAYS_PER_WEEK = 7;
export const WEEKS_PER_SEMESTER = 15;
export const DAYS_PER_SEMESTER = DAYS_PER_WEEK * WEEKS_PER_SEMESTER;
export const SEMESTERS_PER_YEAR = 2;
export const DAYS_PER_YEAR = DAYS_PER_SEMESTER * SEMESTERS_PER_YEAR;
export const GAME_DAY_START_HOUR = 6;
export const GAME_DAY_MINUTES = (24 - GAME_DAY_START_HOUR) * 60;

export const WEEKDAYS: readonly Weekday[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export const INITIAL_GAME_TIME: GameTimeState = {
  academicYear: 1,
  semester: 1,
  week: 1,
  day: 1,
  weekday: "Monday",
  hour: 7,
  minute: 0,
  speed: "normal",
};

export function isTimeSpeed(value: unknown): value is TimeSpeed {
  return value === "paused" || value === "normal" || value === "fast";
}

export function isGameTimeState(value: unknown): value is GameTimeState {
  if (typeof value !== "object" || value === null) return false;
  const time = value as Partial<GameTimeState>;
  if (
    !Number.isInteger(time.academicYear) ||
    (time.academicYear ?? 0) < 1 ||
    (time.semester !== 1 && time.semester !== 2) ||
    !Number.isInteger(time.week) ||
    (time.week ?? 0) < 1 ||
    (time.week ?? 0) > WEEKS_PER_SEMESTER ||
    !Number.isInteger(time.day) ||
    (time.day ?? 0) < 1 ||
    (time.day ?? 0) > DAYS_PER_SEMESTER ||
    !WEEKDAYS.some((weekday) => weekday === time.weekday) ||
    !Number.isInteger(time.hour) ||
    (time.hour ?? 0) < GAME_DAY_START_HOUR ||
    (time.hour ?? 0) > 23 ||
    !Number.isInteger(time.minute) ||
    (time.minute ?? -1) < 0 ||
    (time.minute ?? 60) > 59 ||
    !isTimeSpeed(time.speed)
  ) {
    return false;
  }

  return (
    time.week === Math.floor(((time.day ?? 1) - 1) / DAYS_PER_WEEK) + 1 &&
    time.weekday === WEEKDAYS[((time.day ?? 1) - 1) % DAYS_PER_WEEK]
  );
}

export function formatGameTime(time: Pick<GameTimeState, "hour" | "minute">): string {
  return `${String(time.hour).padStart(2, "0")}:${String(time.minute).padStart(2, "0")}`;
}

function withElapsedDays(time: GameTimeState, elapsedDays: number): GameTimeState {
  const absoluteDay =
    (time.academicYear - 1) * DAYS_PER_YEAR +
    (time.semester - 1) * DAYS_PER_SEMESTER +
    (time.day - 1) +
    elapsedDays;
  const academicYear = Math.floor(absoluteDay / DAYS_PER_YEAR) + 1;
  const dayOfYear = absoluteDay % DAYS_PER_YEAR;
  const semester = (Math.floor(dayOfYear / DAYS_PER_SEMESTER) + 1) as 1 | 2;
  const day = (dayOfYear % DAYS_PER_SEMESTER) + 1;

  return {
    ...time,
    academicYear,
    semester,
    week: Math.floor((day - 1) / DAYS_PER_WEEK) + 1,
    day,
    weekday: WEEKDAYS[(day - 1) % DAYS_PER_WEEK],
  };
}

export function advanceGameMinutes(time: GameTimeState, elapsedMinutes: number): GameTimeState {
  if (!Number.isFinite(elapsedMinutes) || elapsedMinutes <= 0) return time;

  const currentMinute = (time.hour - GAME_DAY_START_HOUR) * 60 + time.minute;
  const totalMinutes = currentMinute + Math.floor(elapsedMinutes);
  const elapsedDays = Math.floor(totalMinutes / GAME_DAY_MINUTES);
  const minuteOfDay = totalMinutes % GAME_DAY_MINUTES;

  return {
    ...withElapsedDays(time, elapsedDays),
    hour: GAME_DAY_START_HOUR + Math.floor(minuteOfDay / 60),
    minute: minuteOfDay % 60,
  };
}

export function advanceGameDays(time: GameTimeState, elapsedDays: number): GameTimeState {
  if (!Number.isInteger(elapsedDays) || elapsedDays <= 0) return time;
  return withElapsedDays(time, elapsedDays);
}

export function setGameTimeForTesting(time: GameTimeState, hour: number, minute: number): GameTimeState {
  if (
    !Number.isInteger(hour) ||
    hour < GAME_DAY_START_HOUR ||
    hour > 23 ||
    !Number.isInteger(minute) ||
    minute < 0 ||
    minute > 59
  ) {
    return time;
  }
  return { ...time, hour, minute };
}
