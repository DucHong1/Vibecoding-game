import { useState } from "react";
import type { GameState } from "../types/game";
import { getPlayerStats } from "../systems/playerStats";
import { runPlayerStatsDevChecks, type PlayerStatsCheckResult } from "../systems/playerStatsDevChecks";
import { COURSES } from "../data/courses";
import { PixelCharacter } from "./PixelCharacter";

interface StudentProfileProps {
  game: GameState;
  onClose: () => void;
}

const survivalStats = [
  { key: "energy", label: "NĂNG LƯỢNG", color: "energy" },
  { key: "health", label: "SỨC KHỎE", color: "health" },
  { key: "mental", label: "TINH THẦN", color: "mental" },
] as const;

export function StudentProfile({ game, onClose }: StudentProfileProps) {
  const [checkResults, setCheckResults] = useState<PlayerStatsCheckResult[] | null>(null);
  const { player, time } = game;
  const stats = getPlayerStats(player);
  const finalizedCourses = COURSES.filter((course) => game.academic.courses[course.id]?.finalScore !== null);
  const passedCourses = finalizedCourses.filter((course) => game.academic.courses[course.id]?.status === "passed");

  return (
    <div className="game-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="student-profile-dialog" role="dialog" aria-modal="true" aria-labelledby="student-profile-title">
        <header className="profile-heading">
          <div>
            <p className="eyebrow">HỒ SƠ SINH VIÊN · BÁCH KHOA</p>
            <h2 id="student-profile-title">Thông tin nhân vật</h2>
          </div>
          <button className="dialog-close" aria-label="Đóng hồ sơ" onClick={onClose}>×</button>
        </header>

        <div className="profile-person">
          <div className="profile-avatar"><PixelCharacter appearance={player.appearance} size="small" /></div>
          <div><span className="profile-section-label">TÂN SINH VIÊN</span><strong>{player.name}</strong></div>
        </div>

        <div className="profile-columns">
          <section className="profile-section">
            <h3>THÔNG TIN CÁ NHÂN</h3>
            <div className="profile-line"><span>Tên sinh viên</span><strong>{player.name}</strong></div>
            <div className="profile-line"><span>Diện mạo</span><strong>{player.appearance === "male" ? "Nam" : "Nữ"}</strong></div>
            <div className="profile-line"><span>Nơi ở</span><strong>{player.accommodation === "dormitory" ? "Ký túc xá" : "Phòng trọ"}</strong></div>
            <div className="profile-line"><span>Năm học</span><strong>Năm {time.academicYear}</strong></div>
            <div className="profile-line"><span>Học kỳ</span><strong>{time.semester}</strong></div>
          </section>

          <section className="profile-section">
            <h3>CHỈ SỐ SINH TỒN</h3>
            {survivalStats.map((stat) => (
              <div className="profile-stat" key={stat.key}>
                <div><span>{stat.label}</span><strong>{stats[stat.key]}/100</strong></div>
                <div className="progress-track"><span className={stat.color} style={{ width: `${stats[stat.key]}%` }} /></div>
              </div>
            ))}
          </section>

          <section className="profile-section">
            <h3>CHỈ SỐ HỌC TẬP</h3>
            <div className="profile-highlight"><span>KIẾN THỨC</span><strong>{stats.knowledge.toLocaleString("vi-VN")}</strong></div>
            <div className="profile-line"><span>GPA</span><strong>{stats.gpa === null ? "N/A" : stats.gpa.toFixed(2)}</strong></div>
            <div className="profile-line"><span>Tình trạng</span><strong>{finalizedCourses.length === 0 ? "Chưa có kết quả" : `Đạt ${passedCourses.length}/${finalizedCourses.length} môn`}</strong></div>
          </section>

          <section className="profile-section">
            <h3>TÀI CHÍNH</h3>
            <div className="profile-money"><span>SỐ DƯ HIỆN TẠI</span><strong>{stats.money.toLocaleString("vi-VN")} <small>VND</small></strong></div>
          </section>
        </div>

        {import.meta.env.DEV && (
          <details className="profile-dev-checks">
            <summary>KIỂM TRA BIÊN THÔNG SỐ · DEV</summary>
            <button className="dev-check-button" onClick={() => setCheckResults(runPlayerStatsDevChecks(player))}>CHẠY KIỂM TRA</button>
            {checkResults && (
              <ul>
                {checkResults.map((result) => (
                  <li className={result.passed ? "check-passed" : "check-failed"} key={result.label}>
                    <span>{result.passed ? "✓" : "!"}</span>{result.label}
                  </li>
                ))}
              </ul>
            )}
          </details>
        )}
      </section>
    </div>
  );
}
