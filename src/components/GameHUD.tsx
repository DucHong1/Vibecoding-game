import type { GameState, TimeSpeed } from "../types/game";
import { getPlayerStats } from "../systems/playerStats";

interface GameHUDProps {
  game: GameState;
  onTimeSpeedChange: (speed: TimeSpeed) => void;
  onOpenCalendar: () => void;
  onOpenAcademic: () => void;
  onOpenMenu: () => void;
  onOpenProfile: () => void;
}

const speeds: { value: TimeSpeed; label: string; icon: string }[] = [
  { value: "paused", label: "TẠM DỪNG", icon: "Ⅱ" },
  { value: "normal", label: "BÌNH THƯỜNG", icon: "▶" },
  { value: "fast", label: "NHANH", icon: "»" },
];

export function GameHUD({ game, onTimeSpeedChange, onOpenCalendar, onOpenAcademic, onOpenMenu, onOpenProfile }: GameHUDProps) {
  const { player } = game;
  const { time } = game;
  const playerStats = getPlayerStats(player);
  const stats = [
    { label: "NĂNG LƯỢNG", value: playerStats.energy, icon: "✦", color: "energy" },
    { label: "SỨC KHỎE", value: playerStats.health, icon: "♥", color: "health" },
    { label: "TINH THẦN", value: playerStats.mental, icon: "☼", color: "mental" },
  ];
  return (
    <>
      <header className="game-topbar">
        <div className="game-wordmark"><span>H</span><strong>HUST LIFE<br /><i>SIMULATOR</i></strong></div>
        <div className="game-player"><span className="tiny-label">SINH VIÊN</span><strong>{player.name}</strong></div>
        <div className="topbar-fact"><span className="tiny-label">NĂM HỌC</span><strong>Năm {time.academicYear} <i>—</i> Học kỳ {time.semester}</strong></div>
        <div className="topbar-fact"><span className="tiny-label">TUẦN / NGÀY</span><strong>Tuần {time.week} <i>—</i> Ngày {time.day}</strong></div>
        <div className="topbar-clock" aria-live="polite"><span>◷</span><strong>{time.weekday}, {String(time.hour).padStart(2, "0")}:{String(time.minute).padStart(2, "0")}</strong></div>
      </header>
      <div className="status-strip">
        <div className="money-stat"><span className="stat-icon">₫</span><span className="stat-name">TIỀN MẶT</span><strong>{playerStats.money.toLocaleString("vi-VN")} <small>VND</small></strong></div>
        {stats.map((stat) => (
          <div className="bar-stat" key={stat.label}>
            <div className="bar-stat-heading"><span><i className={`stat-icon ${stat.color}`}>{stat.icon}</i>{stat.label}</span><strong>{stat.value}<small>/100</small></strong></div>
            <div className="progress-track"><span className={stat.color} style={{ width: `${stat.value}%` }} /></div>
          </div>
        ))}
        <div className="knowledge-stat"><span className="stat-icon">▤</span><span className="stat-name">KIẾN THỨC</span><strong>{playerStats.knowledge.toLocaleString("vi-VN")}</strong></div>
        <div className="gpa-stat"><span className="stat-icon">★</span><span className="stat-name">GPA</span><strong>{playerStats.gpa === null ? "N/A" : playerStats.gpa.toFixed(2)}</strong></div>
      </div>
      <nav className="game-control-row" aria-label="Điều khiển thời gian và trò chơi">
        <div className="clock-speed-control" role="group" aria-label="Tốc độ thời gian">
          <span className="clock-speed-label">TỐC ĐỘ</span>
          {speeds.map((speed) => (
            <button
              key={speed.value}
              className={`speed-button ${time.speed === speed.value ? "selected" : ""}`}
              onClick={() => onTimeSpeedChange(speed.value)}
              aria-label={`Tốc độ ${speed.value}`}
              aria-pressed={time.speed === speed.value}
              title={speed.label}
            >
              <span>{speed.icon}</span>{speed.label}
            </button>
          ))}
        </div>
        <div className="game-navigation-controls">
          <button className="game-nav-button" onClick={onOpenCalendar}><span>▦</span> LỊCH</button>
          <button className="game-nav-button" onClick={onOpenProfile}><span>☻</span> HỒ SƠ</button>
          <button className="game-nav-button" onClick={onOpenAcademic}><span>✎</span> HỌC TẬP</button>
          <button className="game-nav-button" onClick={onOpenMenu}><span>☰</span> MENU</button>
        </div>
      </nav>
    </>
  );
}
