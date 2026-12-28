import { BUILDING_DATA } from "../data/buildingInteractionData";
import {
  CLUB_ACTIVITIES,
  FOOD_ACTIVITIES,
  SLEEP_ACTIVITIES,
  STUDY_ACTIVITIES,
} from "../data/activities";
import { advanceGameMinutes, formatGameTime, isGameTimeState } from "../data/gameTime";
import { getNearbyCampusLocation } from "../data/campusMapData";
import {
  updateEnergy,
  updateHealth,
  updateKnowledge,
  updateMental,
  updateMoney,
  validatePlayerStats,
} from "./playerStats";
import type { ActivityDefinition, ActivityListing, ActivityOption, ActivityServiceOutcome } from "../types/activity";
import type { BuildingId } from "../types/buildings";
import type { GameState, Weekday } from "../types/game";

const DAY_LABELS: Record<Weekday, string> = {
  Monday: "Thứ Hai",
  Tuesday: "Thứ Ba",
  Wednesday: "Thứ Tư",
  Thursday: "Thứ Năm",
  Friday: "Thứ Sáu",
  Saturday: "Thứ Bảy",
  Sunday: "Chủ Nhật",
};

const CLASS_DURATION_MINUTES = 90;
const CLASS_EFFECTS = { money: 0, energy: -12, health: 0, mental: -3, knowledge: 8 } as const;

function classActivitiesForToday(game: GameState): ActivityDefinition[] {
  const today = DAY_LABELS[game.time.weekday];
  return BUILDING_DATA.hall.timetable
    .filter((entry) => entry.day === today && entry.time !== "—")
    .map((entry) => ({
      id: `class:${entry.id}`,
      name: `Tham dự lớp ${entry.course}`,
      description: `Tham dự buổi học ${entry.course} theo thời khóa biểu mẫu.`,
      location: "hall",
      durationMinutes: CLASS_DURATION_MINUTES,
      effects: CLASS_EFFECTS,
      availability: { schedule: { id: entry.id, startTime: entry.time } },
      resultMessage: `Bạn đã tham dự buổi học môn ${entry.course}.`,
    }));
}

function attendanceKey(game: GameState, scheduleId: string): string {
  return `${game.time.academicYear}:${game.time.semester}:${game.time.day}:${scheduleId}`;
}

function unavailableReason(game: GameState, buildingId: BuildingId, activity: ActivityDefinition): string | null {
  if (getNearbyCampusLocation(game.position)?.id !== buildingId) {
    return "Bạn cần ở trong khu vực tương tác của địa điểm này.";
  }
  if (!validatePlayerStats(game.player)) return "Dữ liệu chỉ số hiện không hợp lệ.";
  if (
    activity.availability.minimumMoney !== undefined &&
    game.player.money < activity.availability.minimumMoney
  ) {
    return "Bạn không đủ tiền cho hoạt động này.";
  }
  if (
    activity.availability.minimumEnergy !== undefined &&
    game.player.energy < activity.availability.minimumEnergy
  ) {
    return `Cần ít nhất ${activity.availability.minimumEnergy} năng lượng để bắt đầu.`;
  }
  if (
    activity.availability.requiresRecovery &&
    game.player.energy >= 100 &&
    game.player.health >= 100 &&
    game.player.mental >= 100
  ) {
    return "Bạn đang có đủ năng lượng, sức khỏe và tinh thần; chưa cần nghỉ ngơi.";
  }
  if (activity.availability.schedule) {
    const key = attendanceKey(game, activity.availability.schedule.id);
    if (game.activityProgress.attendedClassKeys.includes(key)) {
      return "Bạn đã tham dự lớp này trong ngày hôm nay.";
    }

    const [startHour, startMinute] = activity.availability.schedule.startTime.split(":").map(Number);
    const start = startHour * 60 + startMinute;
    const now = game.time.hour * 60 + game.time.minute;
    if (now < start) return `Lớp bắt đầu lúc ${activity.availability.schedule.startTime}; chưa đến giờ vào lớp.`;
    const end = start + CLASS_DURATION_MINUTES;
    if (now >= end) {
      const endTime = formatGameTime({ hour: Math.floor(end / 60), minute: end % 60 });
      return `Lớp đã kết thúc lúc ${endTime}; bạn đã đến quá muộn.`;
    }
  }
  return null;
}

function isValidActivity(activity: ActivityDefinition, buildingId: BuildingId): boolean {
  const { minimumEnergy, minimumMoney, schedule } = activity.availability;
  const validSchedule = schedule === undefined || (
    typeof schedule.id === "string" &&
    BUILDING_DATA.hall.timetable.some((entry) => entry.id === schedule.id && entry.time === schedule.startTime)
  );
  return (
    activity.location === buildingId &&
    Number.isInteger(activity.durationMinutes) &&
    activity.durationMinutes > 0 &&
    Object.values(activity.effects).every(Number.isFinite) &&
    (minimumEnergy === undefined || (Number.isFinite(minimumEnergy) && minimumEnergy >= 0 && minimumEnergy <= 100)) &&
    (minimumMoney === undefined || (Number.isFinite(minimumMoney) && minimumMoney >= 0)) &&
    validSchedule
  );
}

export function getActivitiesForBuilding(game: GameState, buildingId: BuildingId): ActivityListing {
  let activities: ActivityDefinition[] = [];
  let emptyMessage: string | null = null;

  switch (buildingId) {
    case "canteen":
      activities = [...FOOD_ACTIVITIES];
      break;
    case "dorm":
      activities = [...SLEEP_ACTIVITIES];
      break;
    case "library":
      activities = [...STUDY_ACTIVITIES];
      break;
    case "hall":
      activities = classActivitiesForToday(game);
      if (activities.length === 0) emptyMessage = "Hôm nay không có lớp học nào trong thời khóa biểu mẫu.";
      break;
    case "club":
      activities = [...CLUB_ACTIVITIES];
      break;
    case "gate":
      return { options: [], emptyMessage: null };
  }

  const options: ActivityOption[] = activities.map((activity) => {
    if (!isValidActivity(activity, buildingId)) {
      return { activity, available: false, unavailableReason: "Thông tin hoạt động không hợp lệ." };
    }
    const reason = unavailableReason(game, buildingId, activity);
    return { activity, available: reason === null, unavailableReason: reason };
  });
  return { options, emptyMessage };
}

function applyEffects(game: GameState, activity: ActivityDefinition): GameState {
  let player = game.player;
  const { money, energy, health, mental, knowledge } = activity.effects;
  if (money !== 0) player = updateMoney(player, money);
  if (energy !== 0) player = updateEnergy(player, energy);
  if (health !== 0) player = updateHealth(player, health);
  if (mental !== 0) player = updateMental(player, mental);
  if (knowledge !== 0) player = updateKnowledge(player, knowledge);

  const time = advanceGameMinutes(game.time, activity.durationMinutes);
  player = { ...player, year: time.academicYear, semester: time.semester };

  const attendedClassKeys = activity.availability.schedule
    ? [...game.activityProgress.attendedClassKeys, attendanceKey(game, activity.availability.schedule.id)]
    : game.activityProgress.attendedClassKeys;

  return {
    ...game,
    player,
    time,
    activityProgress: { attendedClassKeys },
  };
}

export function executeActivity(
  game: GameState,
  buildingId: BuildingId,
  activityId: string,
): ActivityServiceOutcome {
  if (!isGameTimeState(game.time)) {
    return { success: false, message: "Thời gian trong trò chơi không hợp lệ. Hãy tải lại tiến trình." };
  }
  if (!validatePlayerStats(game.player)) {
    return { success: false, message: "Chỉ số nhân vật không hợp lệ; hoạt động chưa được thực hiện." };
  }

  const listing = getActivitiesForBuilding(game, buildingId);
  const option = listing.options.find((item) => item.activity.id === activityId);
  if (!option) {
    return { success: false, message: "Hoạt động này không có tại địa điểm hiện tại." };
  }
  if (!option.available) {
    return { success: false, message: option.unavailableReason ?? "Hiện chưa thể thực hiện hoạt động này." };
  }

  const activity = option.activity;
  const timeBefore = game.time;
  const nextGame = applyEffects(game, activity);
  return {
    success: true,
    message: activity.resultMessage,
    activity,
    effects: activity.effects,
    timeBefore,
    timeAfter: nextGame.time,
    nextGame,
  };
}
