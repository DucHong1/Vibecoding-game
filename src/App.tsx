import { useEffect, useRef, useState } from "react";
import { CharacterConfirmation } from "./components/CharacterConfirmation";
import { CharacterCreation } from "./components/CharacterCreation";
import { GameScreen } from "./components/GameScreen";
import { StartScreen } from "./components/StartScreen";
import { executeActivity as performActivity } from "./systems/activityService";
import {
  answerAssessmentQuestion,
  startAssessment,
  submitAssessment,
} from "./systems/academicService";
import { createInitialGameState, restoreSavedGame, STORAGE_KEY } from "./data/initialGameData";
import type { ActivityExecutionResult } from "./types/activity";
import type { AcademicActionResult, AssessmentKind, CourseId } from "./types/academic";
import type { BuildingId } from "./types/buildings";
import type { CharacterDraft, GameState, GameTimeState, PlayerPosition } from "./types/game";

type Screen = "title" | "creation" | "confirmation" | "game";

const EMPTY_DRAFT: CharacterDraft = { name: "", appearance: "male", accommodation: "dormitory" };

function readSavedGame(): GameState | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return null;
    const parsed: unknown = JSON.parse(saved);
    const restored = restoreSavedGame(parsed);
    if (!restored) console.warn("Dữ liệu trò chơi đã lưu không hợp lệ; chưa tải tiến trình.");
    return restored;
  } catch (error) {
    console.error("Không thể đọc dữ liệu trò chơi đã lưu.", error);
    return null;
  }
}

export default function App() {
  const [game, setGame] = useState<GameState | null>(() => readSavedGame());
  const [draft, setDraft] = useState<CharacterDraft>(EMPTY_DRAFT);
  const [screen, setScreen] = useState<Screen>("title");
  const activityLock = useRef(false);
  const submittedAssessmentIds = useRef(new Set<string>());

  useEffect(() => {
    if (!game) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
    } catch (error) {
      console.error("Không thể lưu dữ liệu trò chơi.", error);
    }
  }, [game]);

  const beginNewGame = () => {
    const initial = createInitialGameState(draft);
    submittedAssessmentIds.current.clear();
    setGame(initial);
    setScreen("game");
  };

  const updateGameTime = (time: GameTimeState) => {
    setGame((current) => current ? {
      ...current,
      player: { ...current.player, year: time.academicYear, semester: time.semester },
      time,
    } : current);
  };

  const updatePlayerPosition = (position: PlayerPosition) => {
    setGame((current) => current ? { ...current, position } : current);
  };

  const runActivity = (buildingId: BuildingId, activityId: string): ActivityExecutionResult => {
    if (activityLock.current) {
      return { success: false, message: "Một hoạt động khác đang được xử lý." };
    }
    if (!game) return { success: false, message: "Chưa có nhân vật để thực hiện hoạt động." };

    activityLock.current = true;
    try {
      const outcome = performActivity(game, buildingId, activityId);
      if (!outcome.success) return outcome;
      const { nextGame, ...displayResult } = outcome;
      setGame(nextGame);
      return displayResult;
    } finally {
      activityLock.current = false;
    }
  };

  const runAcademicAction = (action: (current: GameState) => AcademicActionResult): AcademicActionResult => {
    if (!game) return { success: false, message: "Chưa có nhân vật để thực hiện thao tác học vụ." };
    const outcome = action(game);
    if (outcome.success) setGame(outcome.nextGame);
    return outcome;
  };

  const beginAssessment = (courseId: CourseId, kind: AssessmentKind) =>
    runAcademicAction((current) => startAssessment(current, courseId, kind));

  const answerQuestion = (questionId: string, answerIndex: number) =>
    runAcademicAction((current) => answerAssessmentQuestion(current, questionId, answerIndex));

  const finishAssessment = (): AcademicActionResult => {
    if (!game?.academic.activeAssessment) {
      return { success: false, message: "Không có bài đánh giá nào đang mở." };
    }
    const active = game.academic.activeAssessment;
    const submissionId = `${active.courseId}:${active.kind}:${active.startedAt}`;
    if (submittedAssessmentIds.current.has(submissionId)) {
      return { success: false, message: "Bài đánh giá này đã được nộp." };
    }
    const outcome = submitAssessment(game);
    if (!outcome.success) return outcome;
    submittedAssessmentIds.current.add(submissionId);
    setGame(outcome.nextGame);
    return outcome;
  };

  const resetSavedGame = () => {
    if (!game || !window.confirm("Bắt đầu nhân vật mới sẽ xóa tiến trình hiện tại trên thiết bị. Bạn có chắc chắn không?")) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error("Không thể xóa dữ liệu trò chơi.", error);
      return;
    }
    setGame(null);
    setDraft(EMPTY_DRAFT);
    setScreen("creation");
  };

  if (screen === "game" && game) {
    return (
      <GameScreen
        game={game}
        onTimeChange={updateGameTime}
        onPositionChange={updatePlayerPosition}
        onExecuteActivity={runActivity}
        onStartAssessment={beginAssessment}
        onAnswerAssessmentQuestion={answerQuestion}
        onSubmitAssessment={finishAssessment}
        onReturnToTitle={() => setScreen("title")}
      />
    );
  }
  if (screen === "creation") return <CharacterCreation draft={draft} onChange={setDraft} onBack={() => setScreen("title")} onContinue={() => setScreen("confirmation")} />;
  if (screen === "confirmation") return <CharacterConfirmation draft={draft} onEdit={() => setScreen("creation")} onConfirm={beginNewGame} />;

  return (
    <StartScreen
      hasSave={game !== null}
      onStart={() => setScreen("creation")}
      onContinue={() => game && setScreen("game")}
      onReset={resetSavedGame}
    />
  );
}
