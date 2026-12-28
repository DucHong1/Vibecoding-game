import type { Appearance, PlayerPosition } from "../types/game";
import {
  CAMPUS_BUILDINGS,
  CAMPUS_LOCATIONS,
  CAMPUS_TREES,
  CAMPUS_WORLD,
} from "../data/campusMapData";

interface CampusPath {
  points: readonly { x: number; y: number }[];
  width: number;
  type: "road" | "walkway";
}

const CAMPUS_PATHS: readonly CampusPath[] = [
  { type: "road", width: 100, points: [{ x: 0, y: 900 }, { x: 2400, y: 900 }] },
  { type: "road", width: 92, points: [{ x: 1210, y: 0 }, { x: 1210, y: 1800 }] },
  { type: "walkway", width: 66, points: [{ x: 365, y: 900 }, { x: 520, y: 900 }, { x: 590, y: 740 }, { x: 710, y: 620 }] },
  { type: "walkway", width: 66, points: [{ x: 1210, y: 800 }, { x: 1360, y: 660 }, { x: 1510, y: 600 }] },
  { type: "walkway", width: 66, points: [{ x: 1210, y: 900 }, { x: 1630, y: 900 }, { x: 1835, y: 900 }] },
  { type: "walkway", width: 66, points: [{ x: 1210, y: 1000 }, { x: 1350, y: 1200 }, { x: 1460, y: 1300 }] },
  { type: "walkway", width: 66, points: [{ x: 1210, y: 1000 }, { x: 1050, y: 1210 }, { x: 940, y: 1320 }] },
  { type: "walkway", width: 58, points: [{ x: 705, y: 625 }, { x: 690, y: 790 }, { x: 620, y: 850 }] },
];

const GARDENS = [
  { x: 200, y: 310, width: 245, height: 165, kind: "pond" },
  { x: 910, y: 375, width: 195, height: 185, kind: "flower" },
  { x: 980, y: 1190, width: 190, height: 180, kind: "flower" },
  { x: 1875, y: 1225, width: 190, height: 180, kind: "flower" },
  { x: 2060, y: 360, width: 170, height: 210, kind: "flower" },
] as const;

const LAMPS = [
  { x: 960, y: 830 }, { x: 1470, y: 835 }, { x: 1150, y: 640 }, { x: 1270, y: 1090 },
  { x: 520, y: 1000 }, { x: 1780, y: 920 }, { x: 1060, y: 1040 },
];

const BENCHES = [
  { x: 500, y: 690 }, { x: 1090, y: 745 }, { x: 1360, y: 745 },
  { x: 1030, y: 1150 }, { x: 1400, y: 1110 }, { x: 1860, y: 1110 },
];

const BINS = [{ x: 585, y: 990 }, { x: 1360, y: 1020 }, { x: 1795, y: 980 }, { x: 1010, y: 980 }];

const NPCS = [
  { x: 1070, y: 760, shirt: "#718aa0", pants: "#4b5360", phase: 0.4, range: 48, walking: true },
  { x: 1330, y: 1040, shirt: "#b76c55", pants: "#4c5a65", phase: 2.3, range: 38, walking: true },
  { x: 500, y: 1190, shirt: "#8071a0", pants: "#596050", phase: 1.5, range: 0, walking: false },
  { x: 1830, y: 1150, shirt: "#d0a246", pants: "#475661", phase: 3.1, range: 0, walking: false },
];

const TREE_TONES = ["#537442", "#63844b", "#4b6c43"];

function drawGround(context: CanvasRenderingContext2D, camera: { x: number; y: number }, width: number, height: number) {
  context.fillStyle = "#9db77c";
  context.fillRect(0, 0, CAMPUS_WORLD.width, CAMPUS_WORLD.height);

  const tileSize = 32;
  const startX = Math.max(0, Math.floor(camera.x / tileSize) * tileSize);
  const startY = Math.max(0, Math.floor(camera.y / tileSize) * tileSize);
  const endX = Math.min(CAMPUS_WORLD.width, camera.x + width + tileSize);
  const endY = Math.min(CAMPUS_WORLD.height, camera.y + height + tileSize);

  for (let y = startY; y < endY; y += tileSize) {
    for (let x = startX; x < endX; x += tileSize) {
      const tile = Math.abs((x / tileSize * 17 + y / tileSize * 31) % 9);
      if (tile === 0 || tile === 4) {
        context.fillStyle = tile === 0 ? "#a5bd83" : "#94b075";
        context.fillRect(x, y, tileSize, tileSize);
      }
      if (tile === 2 || tile === 7) {
        context.fillStyle = "#819f67";
        context.fillRect(x + 7, y + 9, 3, 3);
        context.fillRect(x + 21, y + 23, 3, 3);
      }
    }
  }

  context.strokeStyle = "#819d69";
  context.lineWidth = 1;
  context.beginPath();
  for (let x = startX; x <= endX; x += tileSize) {
    context.moveTo(x, startY);
    context.lineTo(x, endY);
  }
  for (let y = startY; y <= endY; y += tileSize) {
    context.moveTo(startX, y);
    context.lineTo(endX, y);
  }
  context.stroke();
}

function drawGardens(context: CanvasRenderingContext2D, timestamp: number) {
  for (const garden of GARDENS) {
    context.fillStyle = "#7f9e63";
    context.fillRect(garden.x - 8, garden.y - 8, garden.width + 16, garden.height + 16);
    context.fillStyle = "#afc18a";
    context.fillRect(garden.x, garden.y, garden.width, garden.height);
    context.strokeStyle = "#718f5c";
    context.lineWidth = 5;
    context.strokeRect(garden.x + 2, garden.y + 2, garden.width - 4, garden.height - 4);

    if (garden.kind === "pond") {
      context.fillStyle = "#80b7b6";
      context.fillRect(garden.x + 34, garden.y + 32, garden.width - 68, garden.height - 64);
      context.fillStyle = "#a3d0c0";
      context.fillRect(garden.x + 42, garden.y + 40, garden.width - 84, garden.height - 80);
      context.fillStyle = "#7bb4b7";
      context.fillRect(garden.x + 48, garden.y + 48, garden.width - 96, garden.height - 96);
      const waveX = garden.x + 64 + (timestamp / 65) % 95;
      context.fillStyle = "#bfe0d1";
      context.fillRect(waveX, garden.y + 75, 28, 4);
      context.fillRect(garden.x + 70 + (timestamp / 100) % 75, garden.y + 112, 18, 3);
      context.fillStyle = "#dbe6b1";
      context.fillRect(garden.x + 125, garden.y + 65, 20, 7);
    } else {
      for (let i = 0; i < 13; i += 1) {
        const flowerX = garden.x + 16 + (i * 43) % (garden.width - 28);
        const flowerY = garden.y + 18 + (i * 67) % (garden.height - 32);
        context.fillStyle = i % 2 === 0 ? "#f0d47f" : "#e4a77d";
        context.fillRect(flowerX, flowerY, 7, 7);
        context.fillStyle = "#f4e3b2";
        context.fillRect(flowerX + 2, flowerY + 2, 3, 3);
      }
    }
  }

  context.fillStyle = "#ddc78d";
  context.fillRect(1115, 800, 190, 195);
  context.fillStyle = "#c7b783";
  context.fillRect(1123, 808, 174, 179);
  context.fillStyle = "#d9c99b";
  context.fillRect(1132, 817, 156, 161);
  context.fillStyle = "#b59462";
  context.fillRect(1195, 866, 30, 60);
  context.fillStyle = "#f2e7c7";
  context.font = "bold 12px 'Courier New', monospace";
  context.textAlign = "center";
  context.fillText("SÂN TRƯỜNG", 1210, 955);
}

function drawRoads(context: CanvasRenderingContext2D) {
  for (const path of CAMPUS_PATHS) {
    context.beginPath();
    context.moveTo(path.points[0].x, path.points[0].y);
    for (const point of path.points.slice(1)) context.lineTo(point.x, point.y);
    context.lineCap = "square";
    context.lineJoin = "miter";
    context.strokeStyle = path.type === "road" ? "#b79e70" : "#b9a67c";
    context.lineWidth = path.width + (path.type === "road" ? 14 : 12);
    context.stroke();
    context.strokeStyle = path.type === "road" ? "#d0c095" : "#d5c9a5";
    context.lineWidth = path.width;
    context.stroke();
    context.strokeStyle = path.type === "road" ? "#dfd3b1" : "#ded3b6";
    context.lineWidth = Math.max(3, path.width - 18);
    context.stroke();
  }

  context.save();
  context.setLineDash([26, 22]);
  context.strokeStyle = "#eee1bd";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(40, 900);
  context.lineTo(2360, 900);
  context.stroke();
  context.restore();

  context.fillStyle = "#e9ddb9";
  for (let i = 0; i < 8; i += 1) context.fillRect(465 + i * 7, 868, 4, 64);
}

function drawTree(context: CanvasRenderingContext2D, x: number, y: number, tone: number, timestamp: number) {
  const sway = Math.sin(timestamp / 550 + x) * 2;
  context.fillStyle = "#738455";
  context.fillRect(x - 21, y + 15, 44, 10);
  context.fillStyle = "#74553b";
  context.fillRect(x - 6, y - 2, 13, 30);
  context.fillStyle = "#4d6c44";
  context.fillRect(x - 28, y - 25, 55, 37);
  context.fillStyle = TREE_TONES[tone % TREE_TONES.length];
  context.fillRect(x - 22 + sway, y - 42, 43, 41);
  context.fillRect(x - 32 - sway, y - 25, 22, 27);
  context.fillRect(x + 11 + sway, y - 27, 21, 28);
  context.fillStyle = "#79975b";
  context.fillRect(x - 12 + sway, y - 49, 18, 13);
  context.fillStyle = "#b0c280";
  context.fillRect(x - 15 + sway, y - 26, 5, 4);
}

function drawFence(context: CanvasRenderingContext2D) {
  context.fillStyle = "#765b3e";
  for (const x of [185, 225, 265, 305, 345, 385, 425]) context.fillRect(x, 300, 6, 14);
  context.fillRect(185, 303, 260, 5);
  for (const y of [345, 385, 425, 465]) {
    context.fillRect(185, y, 6, 14);
    context.fillRect(427, y, 6, 14);
  }
  context.fillRect(185, 345, 6, 130);
  context.fillRect(427, 345, 6, 130);
  context.fillStyle = "#c2a474";
  context.fillRect(182, 300, 12, 6);
  context.fillRect(424, 300, 12, 6);
}

function drawBench(context: CanvasRenderingContext2D, x: number, y: number) {
  context.fillStyle = "#79583d";
  context.fillRect(x, y, 54, 7);
  context.fillRect(x + 4, y - 12, 46, 9);
  context.fillStyle = "#b47a4c";
  context.fillRect(x + 3, y + 7, 5, 12);
  context.fillRect(x + 45, y + 7, 5, 12);
}

function drawLamp(context: CanvasRenderingContext2D, x: number, y: number) {
  context.fillStyle = "#70614a";
  context.fillRect(x - 3, y - 4, 7, 28);
  context.fillStyle = "#d6c284";
  context.fillRect(x - 8, y - 12, 17, 12);
  context.fillStyle = "#f4e5a4";
  context.fillRect(x - 4, y - 9, 9, 6);
}

function drawBin(context: CanvasRenderingContext2D, x: number, y: number) {
  context.fillStyle = "#586a5a";
  context.fillRect(x, y, 20, 25);
  context.fillStyle = "#81937a";
  context.fillRect(x - 2, y - 4, 24, 6);
  context.fillStyle = "#d0d5b9";
  context.fillRect(x + 5, y + 7, 10, 3);
}

function drawBuilding(context: CanvasRenderingContext2D, building: (typeof CAMPUS_BUILDINGS)[number], highlighted: boolean) {
  const { x, y, width, height, wall, roof, accent, id } = building;
  context.fillStyle = "#77865b";
  context.fillRect(x + 4, y + height - 19, width, 16);
  context.fillStyle = "#684a36";
  context.fillRect(x + 14, y + 32, width - 28, height - 54);
  context.fillStyle = wall;
  context.fillRect(x + 24, y + 45, width - 48, height - 67);
  context.fillStyle = roof;
  context.fillRect(x + 5, y + 20, width - 10, 42);
  context.fillRect(x + 21, y + 4, width - 42, 23);
  context.fillStyle = "#a6794c";
  context.fillRect(x + 12, y + 56, width - 24, 7);
  context.fillStyle = "#d9a95f";
  context.fillRect(x + 30, y + 30, width - 60, 6);

  if (id === "library") {
    context.fillStyle = "#867252";
    context.fillRect(x + width / 2 - 30, y - 24, 60, 38);
    context.fillStyle = "#e5d09c";
    context.fillRect(x + width / 2 - 17, y - 17, 34, 24);
  }

  const columns = Math.max(3, Math.floor((width - 100) / 58));
  const windowY = y + 94;
  for (let i = 0; i < columns; i += 1) {
    const windowX = x + 47 + i * ((width - 94) / columns);
    context.fillStyle = "#855a3f";
    context.fillRect(windowX, windowY, 31, 45);
    context.fillStyle = accent;
    context.fillRect(windowX + 5, windowY + 5, 21, 34);
    context.fillStyle = "#a77a4b";
    context.fillRect(windowX + 14, windowY + 5, 4, 34);
  }

  context.fillStyle = "#684731";
  context.fillRect(x + width / 2 - 18, y + height - 71, 36, 50);
  context.fillStyle = "#d4b674";
  context.fillRect(x + width / 2 + 5, y + height - 48, 4, 5);

  const signWidth = Math.min(width - 30, Math.max(130, id === "library" ? 220 : 168));
  const signX = x + width / 2 - signWidth / 2;
  context.fillStyle = "#6b533a";
  context.fillRect(signX - 3, y + height - 7, signWidth + 6, 32);
  context.fillStyle = "#efe3bd";
  context.fillRect(signX, y + height - 10, signWidth, 26);
  context.fillStyle = "#4c5940";
  context.font = `bold ${id === "library" ? 11 : 12}px 'Courier New', monospace`;
  context.textAlign = "center";
  context.fillText(CAMPUS_LOCATIONS.find((location) => location.id === id)?.name ?? "", x + width / 2, y + height + 7, signWidth - 8);

  if (highlighted) {
    context.strokeStyle = "#f1cb73";
    context.lineWidth = 6;
    context.setLineDash([12, 7]);
    context.strokeRect(x - 9, y - 30, width + 18, height + 41);
    context.setLineDash([]);
    context.fillStyle = "#f1cb73";
    context.fillRect(x + width / 2 - 7, y - 48, 14, 14);
  }
}

function drawFlag(context: CanvasRenderingContext2D, timestamp: number) {
  const wave = Math.sin(timestamp / 220) * 4;
  context.fillStyle = "#79593d";
  context.fillRect(1638, 262, 6, 63);
  context.fillStyle = "#c55b46";
  context.fillRect(1644, 270, 35 + wave, 19);
  context.fillStyle = "#e7c66e";
  context.fillRect(1650 + wave, 275, 6, 8);
}

function drawNpc(
  context: CanvasRenderingContext2D,
  npc: (typeof NPCS)[number],
  timestamp: number,
) {
  const walkingX = npc.walking ? Math.sin(timestamp / 900 + npc.phase) * npc.range : 0;
  const walkingY = npc.walking ? Math.cos(timestamp / 1400 + npc.phase) * 8 : 0;
  const x = npc.x + walkingX;
  const y = npc.y + walkingY;
  const step = npc.walking && Math.sin(timestamp / 120 + npc.phase) > 0 ? 3 : 0;
  context.fillStyle = "#5e714e";
  context.fillRect(x - 13, y + 14, 27, 7);
  context.fillStyle = "#e3b181";
  context.fillRect(x - 7, y - 20, 15, 15);
  context.fillStyle = "#514038";
  context.fillRect(x - 8, y - 24, 18, 8);
  context.fillStyle = npc.shirt;
  context.fillRect(x - 12, y - 4, 24, 21);
  context.fillStyle = npc.pants;
  context.fillRect(x - 10, y + 16, 8, 17 + step);
  context.fillRect(x + 2, y + 16, 8, 17 - step);
}

function drawPlayer(
  context: CanvasRenderingContext2D,
  position: PlayerPosition,
  appearance: Appearance,
  name: string,
  moving: boolean,
  timestamp: number,
) {
  const idleBob = moving ? 0 : Math.sin(timestamp / 310) * 1.5;
  const x = Math.round(position.x);
  const y = Math.round(position.y + idleBob);
  const legStep = moving && Math.sin(timestamp / 75) > 0 ? 4 : 0;
  const hair = appearance === "female" ? "#46352f" : "#493a31";
  const tunic = appearance === "female" ? "#a45b50" : "#55734c";
  const trim = appearance === "female" ? "#79453d" : "#3e593e";

  context.fillStyle = "#66784e";
  context.fillRect(x - 18, y + 12, 36, 9);
  context.fillStyle = "#344436";
  context.fillRect(x - 10, y + 14, 8, 14 + legStep);
  context.fillRect(x + 2, y + 14, 8, 14 - legStep);
  context.fillStyle = "#463b32";
  context.fillRect(x - 11, y + 26 + legStep, 10, 5);
  context.fillRect(x + 2, y + 26 - legStep, 10, 5);
  context.fillStyle = "#dfb182";
  context.fillRect(x - 17, y - 3, 6, 19);
  context.fillRect(x + 11, y - 3, 6, 19);
  context.fillStyle = trim;
  context.fillRect(x - 15, y - 7, 30, 24);
  context.fillStyle = tunic;
  context.fillRect(x - 12, y - 5, 24, 19);

  if (position.direction !== "north") {
    context.fillStyle = "#e5b685";
    context.fillRect(x - 10, y - 24, 20, 18);
    context.fillStyle = hair;
    context.fillRect(x - 12, y - 29, 24, 9);
    context.fillRect(x - 12, y - 22, 4, 12);
    context.fillRect(x + 8, y - 22, 4, 12);
    if (position.direction === "west" || position.direction === "east") {
      const eyeX = position.direction === "west" ? x - 6 : x + 4;
      context.fillStyle = "#30382e";
      context.fillRect(eyeX, y - 17, 3, 3);
    } else {
      context.fillStyle = "#30382e";
      context.fillRect(x - 6, y - 16, 3, 3);
      context.fillRect(x + 4, y - 16, 3, 3);
    }
  } else {
    context.fillStyle = hair;
    context.fillRect(x - 12, y - 26, 24, 19);
    if (appearance === "female") {
      context.fillRect(x - 15, y - 19, 5, 20);
      context.fillRect(x + 10, y - 19, 5, 20);
    }
  }

  context.fillStyle = "#efdb9e";
  context.fillRect(x - 2, y - 1, 5, 6);
  context.font = "bold 12px 'Courier New', monospace";
  const labelWidth = Math.max(54, context.measureText(name).width + 14);
  context.fillStyle = "#344b38";
  context.fillRect(x - labelWidth / 2, y - 52, labelWidth, 19);
  context.strokeStyle = "#eee5c6";
  context.lineWidth = 1;
  context.strokeRect(x - labelWidth / 2, y - 52, labelWidth, 19);
  context.fillStyle = "#fff4d8";
  context.textAlign = "center";
  context.fillText(name, x, y - 38, labelWidth - 8);
}

export interface CampusDrawState {
  cameraX: number;
  cameraY: number;
  viewportWidth: number;
  viewportHeight: number;
  player: PlayerPosition;
  appearance: Appearance;
  playerName: string;
  moving: boolean;
  nearbyLocationId: string | null;
  timestamp: number;
}

export function drawCampus(context: CanvasRenderingContext2D, state: CampusDrawState): void {
  const { cameraX, cameraY, viewportWidth, viewportHeight, player, appearance, playerName, moving, nearbyLocationId, timestamp } = state;
  context.clearRect(0, 0, viewportWidth, viewportHeight);
  context.save();
  context.translate(-cameraX, -cameraY);

  drawGround(context, { x: cameraX, y: cameraY }, viewportWidth, viewportHeight);
  drawGardens(context, timestamp);
  drawRoads(context);
  drawFence(context);
  for (const bench of BENCHES) drawBench(context, bench.x, bench.y);
  for (const lamp of LAMPS) drawLamp(context, lamp.x, lamp.y);
  for (const bin of BINS) drawBin(context, bin.x, bin.y);
  for (const tree of CAMPUS_TREES) drawTree(context, tree.x, tree.y, tree.tone, timestamp);
  for (const building of CAMPUS_BUILDINGS) drawBuilding(context, building, building.id === nearbyLocationId);
  drawFlag(context, timestamp);
  for (const npc of NPCS) drawNpc(context, npc, timestamp);
  drawPlayer(context, player, appearance, playerName, moving, timestamp);

  context.restore();
}

export function getCameraPosition(
  player: PlayerPosition,
  camera: { x: number; y: number },
  viewportWidth: number,
  viewportHeight: number,
  deltaSeconds: number,
  snap = false,
) {
  const maxX = Math.max(0, CAMPUS_WORLD.width - viewportWidth);
  const maxY = Math.max(0, CAMPUS_WORLD.height - viewportHeight);
  const targetX = Math.min(maxX, Math.max(0, player.x - viewportWidth / 2));
  const targetY = Math.min(maxY, Math.max(0, player.y - viewportHeight / 2));
  const smoothing = 1 - Math.exp(-10 * deltaSeconds);

  return {
    x: snap ? targetX : camera.x + (targetX - camera.x) * smoothing,
    y: snap ? targetY : camera.y + (targetY - camera.y) * smoothing,
  };
}

