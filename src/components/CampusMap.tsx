import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import type { ActivityExecutionResult } from "../types/activity";
import type { BuildingId } from "../types/buildings";
import type { FacingDirection, GameState, PlayerPosition } from "../types/game";
import { CAMPUS_LOCATIONS, CAMPUS_WORLD, getNearbyCampusLocation, isWalkablePosition } from "../data/campusMapData";
import { BuildingModal } from "./BuildingModal";
import {
  drawCampus,
  getCameraPosition,
} from "./campusMapRenderer";

interface CampusMapProps {
  game: GameState;
  movementBlocked: boolean;
  onPositionChange: (position: PlayerPosition) => void;
  onInteractionModalChange: (isOpen: boolean) => void;
  onExecuteActivity: (buildingId: BuildingId, activityId: string) => ActivityExecutionResult;
}

const KEY_DIRECTIONS: Record<string, string> = {
  w: "KeyW",
  arrowup: "ArrowUp",
  s: "KeyS",
  arrowdown: "ArrowDown",
  a: "KeyA",
  arrowleft: "ArrowLeft",
  d: "KeyD",
  arrowright: "ArrowRight",
};

function isEditableTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement &&
    (target.isContentEditable || target.matches("input, textarea, select, [contenteditable='true']"));
}

export function CampusMap({
  game,
  movementBlocked,
  onPositionChange,
  onInteractionModalChange,
  onExecuteActivity,
}: CampusMapProps) {
  const { player, position } = game;
  const { name: playerName, appearance } = player;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const positionRef = useRef<PlayerPosition>({ ...position });
  const nearbyRef = useRef<(typeof CAMPUS_LOCATIONS)[number] | null>(null);
  const selectedRef = useRef<(typeof CAMPUS_LOCATIONS)[number] | null>(null);
  const pressedKeysRef = useRef(new Set<string>());
  const blockedRef = useRef(movementBlocked);
  const positionChangeRef = useRef(onPositionChange);
  const modalChangeRef = useRef(onInteractionModalChange);
  const playerNameRef = useRef(playerName);
  const appearanceRef = useRef(appearance);
  const [nearbyLocation, setNearbyLocation] = useState<(typeof CAMPUS_LOCATIONS)[number] | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<(typeof CAMPUS_LOCATIONS)[number] | null>(null);

  blockedRef.current = movementBlocked;
  positionChangeRef.current = onPositionChange;
  modalChangeRef.current = onInteractionModalChange;
  playerNameRef.current = playerName;
  appearanceRef.current = appearance;

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) {
      console.error("Canvas không khả dụng; không thể hiển thị bản đồ khuôn viên.");
      return;
    }

    const pressedKeys = pressedKeysRef.current;
    const viewport = { width: 0, height: 0, pixelRatio: 1 };
    const camera = { x: 0, y: 0 };
    let cameraInitialized = false;
    let lastTimestamp = 0;
    let lastPositionPublish = 0;
    let lastPublishedPosition = { ...positionRef.current };
    let animationFrame = 0;

    const resizeCanvas = () => {
      const bounds = canvas.getBoundingClientRect();
      viewport.width = Math.max(1, bounds.width);
      viewport.height = Math.max(1, bounds.height);
      viewport.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(viewport.width * viewport.pixelRatio);
      canvas.height = Math.round(viewport.height * viewport.pixelRatio);
      context.imageSmoothingEnabled = false;
      context.setTransform(viewport.pixelRatio, 0, 0, viewport.pixelRatio, 0, 0);
    };

    const publishPosition = () => {
      const current = positionRef.current;
      if (
        current.x === lastPublishedPosition.x &&
        current.y === lastPublishedPosition.y &&
        current.direction === lastPublishedPosition.direction
      ) {
        return;
      }
      lastPublishedPosition = { ...current };
      lastPositionPublish = performance.now();
      positionChangeRef.current({ ...current });
    };

    const clearMovement = () => {
      pressedKeys.clear();
      publishPosition();
    };

    const openLocation = (location: (typeof CAMPUS_LOCATIONS)[number]) => {
      selectedRef.current = location;
      setSelectedLocation(location);
      modalChangeRef.current(true);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target) || blockedRef.current || selectedRef.current) return;

      const directionKey = KEY_DIRECTIONS[event.key.toLowerCase()];
      if (directionKey) {
        pressedKeys.add(directionKey);
        event.preventDefault();
        return;
      }
      if (event.key === "Shift") {
        pressedKeys.add(event.code);
        return;
      }
      if (event.key.toLowerCase() === "e" && !event.repeat) {
        const nearby = nearbyRef.current;
        if (nearby) {
          event.preventDefault();
          openLocation(nearby);
        }
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      const directionKey = KEY_DIRECTIONS[event.key.toLowerCase()];
      if (directionKey) pressedKeys.delete(directionKey);
      if (event.key === "Shift") pressedKeys.delete(event.code);
    };

    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(canvas);
    resizeCanvas();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearMovement);
    document.addEventListener("visibilitychange", clearMovement);

    const frame = (timestamp: number) => {
      const deltaSeconds = lastTimestamp === 0 ? 0 : Math.min((timestamp - lastTimestamp) / 1000, 0.25);
      lastTimestamp = timestamp;
      const player = positionRef.current;
      let moved = false;

      if (blockedRef.current || document.hidden || selectedRef.current) {
        pressedKeys.clear();
      } else {
        let horizontal =
          Number(pressedKeys.has("KeyD") || pressedKeys.has("ArrowRight")) -
          Number(pressedKeys.has("KeyA") || pressedKeys.has("ArrowLeft"));
        let vertical =
          Number(pressedKeys.has("KeyS") || pressedKeys.has("ArrowDown")) -
          Number(pressedKeys.has("KeyW") || pressedKeys.has("ArrowUp"));
        const magnitude = Math.hypot(horizontal, vertical);
        if (magnitude > 0) {
          horizontal /= magnitude;
          vertical /= magnitude;
          const speed = pressedKeys.has("ShiftLeft") || pressedKeys.has("ShiftRight") ? 220 : 140;
          const stepX = horizontal * speed * deltaSeconds;
          const stepY = vertical * speed * deltaSeconds;
          const next = { ...player };
          const substeps = Math.max(1, Math.ceil(Math.max(Math.abs(stepX), Math.abs(stepY)) / 8));

          for (let step = 0; step < substeps; step += 1) {
            if (stepX !== 0) {
              next.direction = stepX > 0 ? "east" : "west";
              const candidateX = Math.min(CAMPUS_WORLD.width - 10, Math.max(10, next.x + stepX / substeps));
              if (isWalkablePosition(candidateX, next.y)) next.x = candidateX;
            }
            if (stepY !== 0) {
              if (Math.abs(vertical) > Math.abs(horizontal)) next.direction = stepY > 0 ? "south" : "north";
              const candidateY = Math.min(CAMPUS_WORLD.height - 8, Math.max(8, next.y + stepY / substeps));
              if (isWalkablePosition(next.x, candidateY)) next.y = candidateY;
            }
          }
          moved = next.x !== player.x || next.y !== player.y;
          positionRef.current = next;
        }
      }

      const currentPosition = positionRef.current;
      const nearby = getNearbyCampusLocation(currentPosition);
      if (nearbyRef.current?.id !== nearby?.id) {
        nearbyRef.current = nearby;
        setNearbyLocation(nearby);
      }

      if (
        (currentPosition.x !== lastPublishedPosition.x ||
          currentPosition.y !== lastPublishedPosition.y ||
          currentPosition.direction !== lastPublishedPosition.direction) &&
        timestamp - lastPositionPublish >= 500
      ) {
        publishPosition();
      }

      const nextCamera = getCameraPosition(
        currentPosition,
        camera,
        viewport.width,
        viewport.height,
        deltaSeconds,
        !cameraInitialized,
      );
      camera.x = nextCamera.x;
      camera.y = nextCamera.y;
      cameraInitialized = true;

      context.setTransform(viewport.pixelRatio, 0, 0, viewport.pixelRatio, 0, 0);
      drawCampus(context, {
        cameraX: camera.x,
        cameraY: camera.y,
        viewportWidth: viewport.width,
        viewportHeight: viewport.height,
        player: currentPosition,
        appearance: appearanceRef.current,
        playerName: playerNameRef.current,
        moving: moved,
        nearbyLocationId: nearby?.id ?? null,
        timestamp,
      });

      animationFrame = window.requestAnimationFrame(frame);
    };

    animationFrame = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      observer.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearMovement);
      document.removeEventListener("visibilitychange", clearMovement);
      publishPosition();
    };
  }, []);

  const setTouchDirection = (direction: FacingDirection, isDown: boolean, event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (movementBlocked || selectedLocation) return;
    const key = direction === "north" ? "ArrowUp" : direction === "south" ? "ArrowDown" : direction === "east" ? "ArrowRight" : "ArrowLeft";
    if (isDown) {
      pressedKeysRef.current.add(key);
      event.currentTarget.setPointerCapture(event.pointerId);
    } else {
      pressedKeysRef.current.delete(key);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const touchButton = (direction: FacingDirection, label: string, icon: string) => (
    <button
      type="button"
      className={`dpad-${direction}`}
      aria-label={label}
      disabled={movementBlocked || selectedLocation !== null}
      onPointerDown={(event) => setTouchDirection(direction, true, event)}
      onPointerUp={(event) => setTouchDirection(direction, false, event)}
      onPointerCancel={(event) => setTouchDirection(direction, false, event)}
      onLostPointerCapture={(event) => setTouchDirection(direction, false, event)}
    >
      {icon}
    </button>
  );

  const closeSelectedLocation = () => {
    selectedRef.current = null;
    setSelectedLocation(null);
    onInteractionModalChange(false);
  };

  return (
    <section className="map-frame map-explorer" aria-label="Bản đồ khuôn viên Bách Khoa">
      <div className="map-topline">
        <span><i /> KHUÔN VIÊN · {CAMPUS_WORLD.width} × {CAMPUS_WORLD.height}</span>
        <span>GÓC NHÌN TỪ TRÊN XUỐNG</span>
      </div>
      <div className="campus-map explorer-viewport">
        <canvas
          ref={canvasRef}
          className="campus-canvas"
          aria-label="Bản đồ 2D có thể khám phá bằng bàn phím hoặc phím điều hướng"
          tabIndex={0}
        >
          Trình duyệt này không hỗ trợ hiển thị bản đồ.
        </canvas>
        <div className="map-overlay-top">
          <div className="map-coordinate-card"><span>VỊ TRÍ NHÂN VẬT</span><strong>{Math.round(positionRef.current.x)} · {Math.round(positionRef.current.y)}</strong></div>
          <div className="map-compass"><span>N</span><b>↑</b></div>
        </div>
        {nearbyLocation && !selectedLocation && !movementBlocked && (
          <div className="nearby-interaction" aria-live="polite">
            <kbd>E</kbd>
            <div><strong>{nearbyLocation.name}</strong><span>NHẤN E ĐỂ TƯƠNG TÁC</span></div>
          </div>
        )}
        {!nearbyLocation && (
          <div className="map-control-reminder"><span>WASD / ↑↓←→ DI CHUYỂN</span><span>SHIFT CHẠY</span><span>E TƯƠNG TÁC</span></div>
        )}
        <div className="mobile-dpad" aria-label="Điều khiển di chuyển">
          <div>{touchButton("north", "Đi lên", "▲")}</div>
          <div>{touchButton("west", "Đi sang trái", "◀")}{touchButton("south", "Đi xuống", "▼")}{touchButton("east", "Đi sang phải", "▶")}</div>
        </div>
        {selectedLocation && (
          <BuildingModal
            buildingId={selectedLocation.id}
            game={game}
            onExecuteActivity={onExecuteActivity}
            onClose={closeSelectedLocation}
          />
        )}
      </div>
      <div className="map-caption">
        <span><i className="legend-dot" />WASD / PHÍM MŨI TÊN: DI CHUYỂN</span>
        <span>SHIFT: CHẠY <i>·</i> E: TƯƠNG TÁC</span>
        <span>BẢN ĐỒ MINH HỌA · KHÔNG THEO TỶ LỆ THỰC</span>
      </div>
    </section>
  );
}
