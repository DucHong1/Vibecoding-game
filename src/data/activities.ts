import { BUILDING_DATA } from "./buildingInteractionData";
import type { ActivityDefinition, ActivityEffects } from "../types/activity";
import type { ClubId, FoodId } from "../types/buildings";

const noEffects: ActivityEffects = { money: 0, energy: 0, health: 0, mental: 0, knowledge: 0 };

const FOOD_ACTIVITY_RULES: Record<FoodId, { durationMinutes: number; energy: number }> = {
  "fried-rice": { durationMinutes: 30, energy: 35 },
  "stir-fried-noodles": { durationMinutes: 25, energy: 25 },
  "banh-mi": { durationMinutes: 15, energy: 20 },
  "iced-tea": { durationMinutes: 10, energy: 5 },
};

const CLUB_ACTIVITY_RULES: Record<ClubId, { durationMinutes: number; effects: ActivityEffects }> = {
  computer: { durationMinutes: 90, effects: { ...noEffects, energy: -12, mental: 3, knowledge: 5 } },
  robotics: { durationMinutes: 90, effects: { ...noEffects, energy: -15, mental: 5, knowledge: 4 } },
  english: { durationMinutes: 60, effects: { ...noEffects, energy: -8, mental: 8, knowledge: 3 } },
  music: { durationMinutes: 60, effects: { ...noEffects, energy: -8, mental: 15, knowledge: 1 } },
  sports: { durationMinutes: 60, effects: { ...noEffects, energy: -15, mental: 12, knowledge: 1 } },
};

export const FOOD_ACTIVITIES: readonly ActivityDefinition[] = BUILDING_DATA.canteen.menu.map((food) => {
  const rules = FOOD_ACTIVITY_RULES[food.id];
  const foodDescription = food.name === "Trà đá" ? "một ly trà đá" : `một suất ${food.name.toLocaleLowerCase("vi-VN")}`;
  const price = food.price.toLocaleString("vi-VN");
  return {
    id: `eat:${food.id}`,
    name: food.name,
    description: `Dùng ${food.name.toLocaleLowerCase("vi-VN")} tại căng tin.`,
    location: "canteen",
    durationMinutes: rules.durationMinutes,
    effects: { ...noEffects, money: -food.price, energy: rules.energy },
    availability: { minimumMoney: food.price },
    resultMessage: `Bạn vừa nạp năng lượng bằng ${foodDescription}. Ví tiền của bạn vừa nhẹ đi ${price} VNĐ. Sinh viên Bách khoa có thể thiếu tiền, nhưng không thể thiếu cơm.`,
    illustration: food.illustration,
  };
});

export const SLEEP_ACTIVITIES: readonly ActivityDefinition[] = [
  {
    id: "sleep:short",
    name: "Ngủ ngắn",
    description: "Chợp mắt một lúc để lấy lại chút sức.",
    location: "dorm",
    durationMinutes: 120,
    effects: { ...noEffects, energy: 25, health: 2, mental: 5 },
    availability: { requiresRecovery: true },
    resultMessage: "Bạn đã ngủ một giấc khá ngon. Deadline vẫn còn đó, nhưng ít nhất bạn đã tỉnh táo hơn.",
  },
  {
    id: "sleep:full",
    name: "Ngủ đủ giấc",
    description: "Dành trọn một đêm để nghỉ ngơi.",
    location: "dorm",
    durationMinutes: 480,
    effects: { ...noEffects, energy: 70, health: 5, mental: 15 },
    availability: { requiresRecovery: true },
    resultMessage: "Bạn đã ngủ một giấc khá ngon. Deadline vẫn còn đó, nhưng ít nhất bạn đã tỉnh táo hơn.",
  },
];

export const STUDY_ACTIVITIES: readonly ActivityDefinition[] = [
  {
    id: "study:light",
    name: "Ôn tập nhẹ",
    description: "Ôn lại kiến thức đã học với nhịp độ vừa phải.",
    location: "library",
    durationMinutes: 60,
    effects: { ...noEffects, energy: -10, mental: -2, knowledge: 5 },
    availability: { minimumEnergy: 10 },
    resultMessage: "Bạn vừa hiểu thêm một chút về môn Giải tích.",
  },
  {
    id: "study:deep",
    name: "Học chuyên sâu",
    description: "Tập trung cao độ cho một buổi học dài.",
    location: "library",
    durationMinutes: 120,
    effects: { ...noEffects, energy: -25, mental: -8, knowledge: 15 },
    availability: { minimumEnergy: 10 },
    resultMessage: "Kiến thức tăng lên, nhưng não bộ đang yêu cầu nghỉ giải lao.",
  },
];

export const CLUB_ACTIVITIES: readonly ActivityDefinition[] = BUILDING_DATA.club.clubs.map((club) => {
  const rules = CLUB_ACTIVITY_RULES[club.id];
  return {
    id: `club:${club.id}`,
    name: club.name,
    description: club.description,
    location: "club",
    durationMinutes: rules.durationMinutes,
    effects: rules.effects,
    availability: { minimumEnergy: Math.max(0, -rules.effects.energy) },
    resultMessage: `Bạn vừa tham gia một buổi sinh hoạt của ${club.name}.`,
    icon: club.icon,
  };
});
