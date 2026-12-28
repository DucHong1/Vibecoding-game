import type { Accommodation } from "./game";

export const BUILDING_IDS = ["gate", "hall", "library", "canteen", "dorm", "club"] as const;
export type BuildingId = (typeof BUILDING_IDS)[number];
export type FoodIllustration = "rice" | "noodles" | "bread" | "tea";
export type FoodId = "fried-rice" | "stir-fried-noodles" | "banh-mi" | "iced-tea";
export type ClubId = "computer" | "robotics" | "english" | "music" | "sports";

interface BuildingDataBase {
  id: BuildingId;
  title: string;
  category: string;
}

export interface GateData extends BuildingDataBase {
  id: "gate";
  welcome: string;
  introduction: string;
  information: readonly string[];
}

export interface LectureHallData extends BuildingDataBase {
  id: "hall";
  courses: readonly string[];
  timetable: readonly { id: string; day: string; time: string; course: string }[];
}

export interface LibraryData extends BuildingDataBase {
  id: "library";
  introduction: string;
  hours: string;
  hoursNote: string;
  message: string;
}

export interface CanteenData extends BuildingDataBase {
  id: "canteen";
  menu: readonly { id: FoodId; name: string; price: number; illustration: FoodIllustration }[];
}

export interface DormitoryData extends BuildingDataBase {
  id: "dorm";
  accommodationDescriptions: Record<Accommodation, string>;
  introduction: string;
  message: string;
}

export interface ClubData extends BuildingDataBase {
  id: "club";
  clubs: readonly { id: ClubId; name: string; description: string; icon: string }[];
}

export type BuildingData =
  | GateData
  | LectureHallData
  | LibraryData
  | CanteenData
  | DormitoryData
  | ClubData;
