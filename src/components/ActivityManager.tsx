import { useRef, useState } from "react";
import { getActivitiesForBuilding } from "../systems/activityService";
import type { ActivityExecutionResult, ActivityOption } from "../types/activity";
import type { BuildingId } from "../types/buildings";
import type { GameState } from "../types/game";
import { ActivityConfirmation } from "./ActivityConfirmation";
import { ActivityPanel } from "./ActivityPanel";
import { ActivityResult } from "./ActivityResult";

interface ActivityManagerProps {
  game: GameState;
  buildingId: BuildingId;
  onExecuteActivity: (buildingId: BuildingId, activityId: string) => ActivityExecutionResult;
}

export function ActivityManager({ game, buildingId, onExecuteActivity }: ActivityManagerProps) {
  const [selectedActivity, setSelectedActivity] = useState<ActivityOption | null>(null);
  const [result, setResult] = useState<ActivityExecutionResult | null>(null);
  const [processing, setProcessing] = useState(false);
  const processingRef = useRef(false);
  const listing = getActivitiesForBuilding(game, buildingId);

  const confirmActivity = () => {
    if (!selectedActivity || processingRef.current) return;
    processingRef.current = true;
    setProcessing(true);
    const outcome = onExecuteActivity(buildingId, selectedActivity.activity.id);
    setProcessing(false);
    setSelectedActivity(null);
    setResult(outcome);
  };

  const cancelConfirmation = () => {
    if (processingRef.current) return;
    setSelectedActivity(null);
  };

  const closeResult = () => {
    processingRef.current = false;
    setResult(null);
  };

  return (
    <>
      <ActivityPanel buildingId={buildingId} listing={listing} onSelect={setSelectedActivity} />
      {selectedActivity && (
        <ActivityConfirmation
          activity={selectedActivity.activity}
          processing={processing}
          onCancel={cancelConfirmation}
          onConfirm={confirmActivity}
        />
      )}
      {result && <ActivityResult result={result} onClose={closeResult} />}
    </>
  );
}
