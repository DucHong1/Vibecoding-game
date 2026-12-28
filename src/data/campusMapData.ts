import type { FacingDirection, PlayerPosition } from "../types/game";
import type { BuildingId } from "../types/buildings";

export const CAMPUS_WORLD = { width: 2400, height: 1800 } as const;
export const PLAYER_COLLIDER = { halfWidth: 10, halfHeight: 8 } as const;

export const CAMPUS_SPAWN: PlayerPosition = { x: 510, y: 900, direction: "west" };

export interface CampusLocation {
  id: BuildingId;
  name: string;
  description: string;
  x: number;
  y: number;
  radius: number;
  sign: string;
}

export interface CampusBuilding {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  wall: string;
  roof: string;
  accent: string;
}

export interface CollisionBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const CAMPUS_LOCATIONS: readonly CampusLocation[] = [
  {
    id: "gate",
    name: "CỔNG TRƯỜNG",
    description: "Bước qua đây là sinh viên Bách Khoa chính hiệu. Xin chúc mừng, deadline đã bắt đầu để ý bạn.",
    x: 365,
    y: 900,
    radius: 185,
    sign: "HUST",
  },
  {
    id: "hall",
    name: "GIẢNG ĐƯỜNG",
    description: "Nơi những bài giảng, câu hỏi khó và những chiếc ghế quen thuộc đang chờ bạn.",
    x: 790,
    y: 520,
    radius: 180,
    sign: "GIẢNG ĐƯỜNG",
  },
  {
    id: "library",
    name: "THƯ VIỆN TẠ QUANG BỬU",
    description: "Một địa điểm lý tưởng để học tập và tránh xa những cám dỗ của cuộc sống.",
    x: 1640,
    y: 535,
    radius: 205,
    sign: "TẠ QUANG BỬU",
  },
  {
    id: "canteen",
    name: "CĂNG TIN",
    description: "Trạm tiếp tế tinh thần của sinh viên. Hôm nay mình chỉ ghé thăm thôi nhé!",
    x: 1995,
    y: 915,
    radius: 185,
    sign: "CĂNG TIN",
  },
  {
    id: "dorm",
    name: "KÝ TÚC XÁ",
    description: "Nơi ở của nhiều sinh viên Bách Khoa, cùng những câu chuyện phòng ở khó đoán.",
    x: 1630,
    y: 1380,
    radius: 190,
    sign: "KÝ TÚC XÁ",
  },
  {
    id: "club",
    name: "KHU VỰC CÂU LẠC BỘ",
    description: "Nơi những sở thích mới có thể biến thành những buổi họp kéo dài.",
    x: 800,
    y: 1390,
    radius: 180,
    sign: "KHU CLB",
  },
];

export const CAMPUS_BUILDINGS: readonly CampusBuilding[] = [
  { id: "gate", x: 260, y: 790, width: 190, height: 155, wall: "#ba7548", roof: "#81533b", accent: "#e5bd70" },
  { id: "hall", x: 610, y: 330, width: 360, height: 245, wall: "#c7804e", roof: "#76523b", accent: "#f0d496" },
  { id: "library", x: 1420, y: 300, width: 440, height: 265, wall: "#d0b779", roof: "#76664e", accent: "#f2e4bb" },
  { id: "canteen", x: 1835, y: 785, width: 340, height: 225, wall: "#d49a58", roof: "#87513b", accent: "#f2db99" },
  { id: "dorm", x: 1430, y: 1240, width: 395, height: 260, wall: "#ca8255", roof: "#75483a", accent: "#efd092" },
  { id: "club", x: 610, y: 1275, width: 360, height: 230, wall: "#bd7951", roof: "#75513c", accent: "#e7d19c" },
];

export const CAMPUS_TREES: readonly { x: number; y: number; tone: number }[] = [
  { x: 210, y: 460, tone: 0 }, { x: 410, y: 560, tone: 1 }, { x: 1040, y: 280, tone: 2 },
  { x: 1235, y: 330, tone: 0 }, { x: 1985, y: 345, tone: 1 }, { x: 2230, y: 500, tone: 2 },
  { x: 2260, y: 1160, tone: 0 }, { x: 1980, y: 1190, tone: 2 }, { x: 1250, y: 1510, tone: 1 },
  { x: 1080, y: 1400, tone: 0 }, { x: 465, y: 1170, tone: 2 }, { x: 355, y: 1515, tone: 1 },
  { x: 1000, y: 720, tone: 0 }, { x: 1350, y: 730, tone: 1 }, { x: 1045, y: 1110, tone: 2 },
  { x: 1300, y: 1155, tone: 0 }, { x: 2040, y: 1510, tone: 1 }, { x: 2200, y: 1550, tone: 2 },
  { x: 175, y: 1080, tone: 1 }, { x: 305, y: 665, tone: 0 }, { x: 1150, y: 540, tone: 2 },
  { x: 930, y: 1650, tone: 0 }, { x: 1350, y: 1640, tone: 1 }, { x: 510, y: 280, tone: 2 },
];

export const CAMPUS_COLLISIONS: readonly CollisionBox[] = [
  { x: 275, y: 800, width: 26, height: 132 },
  { x: 410, y: 800, width: 26, height: 132 },
  { x: 275, y: 790, width: 161, height: 23 },
  { x: 655, y: 395, width: 270, height: 150 },
  { x: 1470, y: 370, width: 340, height: 165 },
  { x: 1875, y: 845, width: 260, height: 145 },
  { x: 1475, y: 1310, width: 305, height: 155 },
  { x: 655, y: 1335, width: 270, height: 145 },
  ...CAMPUS_TREES.map(({ x, y }) => ({ x: x - 11, y: y + 3, width: 22, height: 25 })),
  { x: 520, y: 720, width: 55, height: 18 },
  { x: 1000, y: 980, width: 55, height: 18 },
  { x: 1360, y: 970, width: 55, height: 18 },
  { x: 1110, y: 650, width: 16, height: 16 },
  { x: 1280, y: 1000, width: 16, height: 16 },
  { x: 465, y: 1000, width: 24, height: 26 },
  { x: 1040, y: 880, width: 24, height: 26 },
  { x: 1330, y: 890, width: 24, height: 26 },
  { x: 185, y: 310, width: 260, height: 18 },
  { x: 185, y: 310, width: 18, height: 165 },
  { x: 427, y: 310, width: 18, height: 165 },
];

export function isWalkablePosition(x: number, y: number): boolean {
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    x < PLAYER_COLLIDER.halfWidth ||
    y < PLAYER_COLLIDER.halfHeight ||
    x > CAMPUS_WORLD.width - PLAYER_COLLIDER.halfWidth ||
    y > CAMPUS_WORLD.height - PLAYER_COLLIDER.halfHeight
  ) {
    return false;
  }

  return !CAMPUS_COLLISIONS.some((box) =>
    x + PLAYER_COLLIDER.halfWidth > box.x &&
    x - PLAYER_COLLIDER.halfWidth < box.x + box.width &&
    y + PLAYER_COLLIDER.halfHeight > box.y &&
    y - PLAYER_COLLIDER.halfHeight < box.y + box.height
  );
}

export function isFacingDirection(value: unknown): value is FacingDirection {
  return value === "north" || value === "south" || value === "east" || value === "west";
}

export function isValidPlayerPosition(value: unknown): value is PlayerPosition {
  if (typeof value !== "object" || value === null) return false;
  const position = value as Partial<PlayerPosition>;
  return (
    typeof position.x === "number" &&
    typeof position.y === "number" &&
    isFacingDirection(position.direction) &&
    isWalkablePosition(position.x, position.y)
  );
}

export function getNearbyCampusLocation(position: Pick<PlayerPosition, "x" | "y">): CampusLocation | null {
  let nearest: CampusLocation | null = null;
  let nearestDistance = Number.POSITIVE_INFINITY;
  for (const location of CAMPUS_LOCATIONS) {
    const distance = Math.hypot(location.x - position.x, location.y - position.y);
    if (distance <= location.radius && distance < nearestDistance) {
      nearest = location;
      nearestDistance = distance;
    }
  }
  return nearest;
}
