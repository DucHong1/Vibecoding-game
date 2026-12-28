import { useEffect, useState } from "react";
import type { GameState, GameTimeState, PlayerPosition, TimeSpeed } from "../types/game";
import type { ActivityExecutionResult } from "../types/activity";
import type { AcademicActionResult, AssessmentKind, CourseId } from "../types/academic";
import type { BuildingId } from "../types/buildings";
import { CalendarPanel } from "./CalendarPanel";
import { CampusMap } from "./CampusMap";
import { GameHUD } from "./GameHUD";
import { PixelCharacter } from "./PixelCharacter";
import { StudentProfile } from "./StudentProfile";
import { useGameClock } from "../hooks/useGameClock";
import { AcademicDashboard } from "./AcademicDashboard";

interface GameScreenProps {
  game: GameState;
  onTimeChange: (time: GameTimeState) => void;
  onPositionChange: (position: PlayerPosition) => void;
  onExecuteActivity: (buildingId: BuildingId, activityId: string) => ActivityExecutionResult;
  onStartAssessment: (courseId: CourseId, kind: AssessmentKind) => AcademicActionResult;
  onAnswerAssessmentQuestion: (questionId: string, answerIndex: number) => AcademicActionResult;
  onSubmitAssessment: () => AcademicActionResult;
  onReturnToTitle: () => void;
}

export function GameScreen({
  game,
  onTimeChange,
  onPositionChange,
  onExecuteActivity,
  onStartAssessment,
  onAnswerAssessmentQuestion,
  onSubmitAssessment,
  onReturnToTitle,
}: GameScreenProps) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);
  const [academicOpen, setAcademicOpen] = useState(() => game.academic.activeAssessment !== null);
  const { player, time } = game;
  const accommodation = player.accommodation === "dormitory" ? "Ký túc xá" : "Phòng trọ";

  const movementBlocked = calendarOpen || menuOpen || profileOpen || locationOpen || academicOpen || game.academic.activeAssessment !== null;
  useGameClock({ time, onTimeChange, paused: movementBlocked });

  useEffect(() => {
    if (!calendarOpen && !menuOpen && !profileOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCalendarOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [calendarOpen, menuOpen, profileOpen]);

  const changeSpeed = (speed: TimeSpeed) => onTimeChange({ ...time, speed });

  return (
    <main className="game-screen">
      <GameHUD
        game={game}
        onTimeSpeedChange={changeSpeed}
        onOpenCalendar={() => setCalendarOpen(true)}
        onOpenAcademic={() => setAcademicOpen(true)}
        onOpenMenu={() => setMenuOpen(true)}
        onOpenProfile={() => setProfileOpen(true)}
      />
      <div className="game-welcome">
        <span className="welcome-spark">✦</span>
        <div>
          <strong>Chào mừng {player.name} đến với Bách Khoa!</strong>
          <span>Năm {time.academicYear} · Học kỳ {time.semester} · Tuần {time.week} · Ngày {time.day} · {time.weekday}, {String(time.hour).padStart(2, "0")}:{String(time.minute).padStart(2, "0")}</span>
        </div>
        <span className="welcome-stamp">TÂN BINH<br />2026</span>
      </div>
      <div className="game-layout">
        <CampusMap
          game={game}
          movementBlocked={movementBlocked}
          onPositionChange={onPositionChange}
          onInteractionModalChange={setLocationOpen}
          onExecuteActivity={onExecuteActivity}
        />
        <aside className="student-panel">
          <div className="panel-heading"><span>HỒ SƠ CỦA BẠN</span><span className="online-mark">● ĐANG HỌC</span></div>
          <button className="portrait-card profile-open" onClick={() => setProfileOpen(true)} aria-label="Mở hồ sơ sinh viên">
            <div className="portrait-scene"><span className="portrait-sun" /><span className="portrait-building"><i /><i /><i /></span><PixelCharacter appearance={player.appearance} /></div>
            <div className="portrait-label"><span>TÂN SINH VIÊN</span><strong>{player.name}</strong></div>
          </button>
          <div className="detail-pair"><span>CHỖ Ở</span><strong><i>{player.accommodation === "dormitory" ? "⌂" : "▤"}</i>{accommodation}</strong></div>
          <div className="detail-pair"><span>NĂM HỌC</span><strong><i>▣</i>Năm {time.academicYear} · Học kỳ {time.semester}</strong></div>
          <div className="objective-card"><div className="objective-heading"><span>✳</span> MỤC TIÊU HIỆN TẠI</div><strong>Khám phá ngôi trường mới của bạn!</strong><p>Đi lại gần một địa điểm rồi nhấn E để tìm hiểu thêm.</p></div>
          <button className="button button-outline return-button" onClick={() => setMenuOpen(true)}>☰ MỞ MENU TRÒ CHƠI</button>
          <p className="save-note"><i /> TIẾN TRÌNH ĐƯỢC LƯU TRÊN THIẾT BỊ</p>
        </aside>
      </div>
      <footer className="game-footer"><span>HUST LIFE SIMULATOR <i>·</i> BẢN 01.02</span><span>KHÁM PHÁ KHUÔN VIÊN CỦA BẠN</span></footer>
      {calendarOpen && (
        <CalendarPanel
          time={time}
          onClose={() => setCalendarOpen(false)}
          onTimeChange={onTimeChange}
        />
      )}
      {profileOpen && <StudentProfile game={game} onClose={() => setProfileOpen(false)} />}
      {academicOpen && (
        <AcademicDashboard
          game={game}
          onClose={() => setAcademicOpen(false)}
          onStartAssessment={onStartAssessment}
          onAnswerQuestion={onAnswerAssessmentQuestion}
          onSubmitAssessment={onSubmitAssessment}
        />
      )}
      {menuOpen && (
        <div className="game-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setMenuOpen(false); }}>
          <section className="dialog-card game-menu-dialog" role="dialog" aria-modal="true" aria-labelledby="game-menu-title">
            <button className="dialog-close" aria-label="Đóng menu" onClick={() => setMenuOpen(false)}>×</button>
            <p className="eyebrow">TẠM DỪNG MỘT CHÚT</p>
            <h2 id="game-menu-title">Menu sinh viên</h2>
            <p>Thời gian đang tạm dừng khi menu mở. Tiến trình của bạn vẫn được lưu trên thiết bị.</p>
            <div className="game-menu-actions">
              <button className="button button-primary" onClick={() => setMenuOpen(false)}>TIẾP TỤC CUỘC SỐNG</button>
              <button className="button button-outline" onClick={onReturnToTitle}>VỀ MÀN HÌNH TIÊU ĐỀ</button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
