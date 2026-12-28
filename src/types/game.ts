import type { ActivityProgress } from "./activity";
import type { AcademicProgress } from "./academic";

export type Appearance = "male" | "female";
export type Accommodation = "dormitory" | "rental";
export type Weekday = "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday" | "Sunday";
export type TimeSpeed = "paused" | "normal" | "fast";
export type FacingDirection = "north" | "south" | "east" | "west";

export interface PlayerPosition {
  x: number;
  y: number;
  direction: FacingDirection;
}

export interface GameTimeState {
  academicYear: number;
  semester: 1 | 2;
  week: number;
  day: number;
  weekday: Weekday;
  hour: number;
  minute: number;
  speed: TimeSpeed;
}

export interface PlayerStats {
  money: number;
  energy: number;
  health: number;
  mental: number;
  knowledge: number;
  gpa: number | null;
}

export interface Player extends PlayerStats {
  name: string;
  appearance: Appearance;
  accommodation: Accommodation;
  year: number;
  semester: 1 | 2;
}

export interface GameState {
  player: Player;
  time: GameTimeState;
  position: PlayerPosition;
  activityProgress: ActivityProgress;
  academic: AcademicProgress;
  status: "playing";
}

export interface CharacterDraft {
  name: string;
  appearance: Appearance;
  accommodation: Accommodation;
}
