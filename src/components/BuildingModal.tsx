import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import type { ActivityExecutionResult } from "../types/activity";
import type { BuildingId } from "../types/buildings";
import type { GameState } from "../types/game";
import { BUILDING_DATA } from "../data/buildingInteractionData";
import { ActivityManager } from "./ActivityManager";
import {
  CanteenPanel,
  ClubPanel,
  DormitoryPanel,
  LectureHallPanel,
  LibraryPanel,
  MainGatePanel,
} from "./BuildingPanels";

interface BuildingModalProps {
  buildingId: BuildingId;
  game: GameState;
  onExecuteActivity: (buildingId: BuildingId, activityId: string) => ActivityExecutionResult;
  onClose: () => void;
}

export function BuildingModal({ buildingId, game, onExecuteActivity, onClose }: BuildingModalProps) {
  const content = BUILDING_DATA[buildingId];
  let panel: ReactNode = null;
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);

  const requestClose = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    closeTimerRef.current = window.setTimeout(onClose, 150);
  };

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") requestClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  switch (buildingId) {
    case "gate":
      panel = <MainGatePanel data={BUILDING_DATA.gate} />;
      break;
    case "hall":
      panel = <LectureHallPanel data={BUILDING_DATA.hall} time={game.time} />;
      break;
    case "library":
      panel = <LibraryPanel data={BUILDING_DATA.library} />;
      break;
    case "canteen":
      panel = <CanteenPanel />;
      break;
    case "dorm":
      panel = <DormitoryPanel data={BUILDING_DATA.dorm} accommodation={game.player.accommodation} />;
      break;
    case "club":
      panel = <ClubPanel />;
      break;
  }

  return createPortal(
    <div className={`game-modal-backdrop building-modal-backdrop${closing ? " closing" : ""}`} onMouseDown={(event) => { if (event.target === event.currentTarget) requestClose(); }}>
      <section className="building-dialog" role="dialog" aria-modal="true" aria-labelledby="building-dialog-title">
        <header className="building-dialog-heading">
          <div><p className="eyebrow">{content.category}</p><h2 id="building-dialog-title">{content.title}</h2></div>
          <button className="dialog-close" aria-label="Đóng địa điểm" onClick={requestClose}>×</button>
        </header>
        <div className="building-dialog-content">
          {panel}
          <ActivityManager game={game} buildingId={buildingId} onExecuteActivity={onExecuteActivity} />
        </div>
        <footer className="building-dialog-footer"><button className="button button-outline" onClick={requestClose}>ĐÓNG</button></footer>
      </section>
    </div>,
    document.body,
  );
}
