import { useState } from "react";
import { advanceGameDays, advanceGameMinutes, formatGameTime, setGameTimeForTesting, WEEKDAYS } from "../data/gameTime";
import type { GameTimeState } from "../types/game";

interface CalendarPanelProps {
  time: GameTimeState;
  onClose: () => void;
  onTimeChange: (time: GameTimeState) => void;
}

const sampleSchedule = [
  { course: "Calculus", note: "Toán học" },
  { course: "Programming", note: "Lập trình" },
  { course: "Physics", note: "Vật lý" },
  { course: "Self-study", note: "Tự học" },
  { course: "Mathematics", note: "Toán học" },
  { course: "Free time", note: "Thời gian tự do" },
  { course: "Rest", note: "Nghỉ ngơi" },
];

export function CalendarPanel({ time, onClose, onTimeChange }: CalendarPanelProps) {
  const [debugToolsOpen, setDebugToolsOpen] = useState(false);
  const currentWeekdayIndex = WEEKDAYS.indexOf(time.weekday);

  return (
    <div className="game-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="calendar-dialog" role="dialog" aria-modal="true" aria-labelledby="calendar-title">
        <header className="calendar-heading">
          <div>
            <p className="eyebrow">SỔ TAY TÂN SINH VIÊN</p>
            <h2 id="calendar-title">Lịch học</h2>
          </div>
          <button className="dialog-close" aria-label="Đóng lịch" onClick={onClose}>×</button>
        </header>
        <div className="calendar-current">
          <div><span>NĂM HỌC</span><strong>Năm {time.academicYear}</strong></div>
          <div><span>HỌC KỲ</span><strong>{time.semester}</strong></div>
          <div><span>TUẦN</span><strong>{time.week} / 15</strong></div>
          <div><span>NGÀY</span><strong>{time.day} / 105</strong></div>
          <div><span>THỨ</span><strong>{time.weekday}</strong></div>
          <div><span>GIỜ</span><strong>{formatGameTime(time)}</strong></div>
        </div>
        <div className="weekly-calendar">
          {sampleSchedule.map((entry, index) => {
            const weekday = WEEKDAYS[index];
            const dayNumber = Math.floor((time.day - 1) / 7) * 7 + index + 1;
            const inSemester = dayNumber <= 105;
            return (
              <article className={`calendar-day ${index === currentWeekdayIndex ? "today" : ""} ${!inSemester ? "outside-semester" : ""}`} key={weekday}>
                <div className="calendar-day-heading"><strong>{weekday.slice(0, 3).toUpperCase()}</strong><span>NGÀY {dayNumber}</span></div>
                <p>{entry.course}</p>
                <small>{entry.note}</small>
                {index === currentWeekdayIndex && <span className="today-tag">HÔM NAY</span>}
              </article>
            );
          })}
        </div>
        <p className="calendar-disclaimer">Thời khóa biểu minh họa, không phải lịch học chính thức của HUST.</p>
        {import.meta.env.DEV && (
          <details className="calendar-dev-tools" open={debugToolsOpen} onToggle={(event) => setDebugToolsOpen(event.currentTarget.open)}>
            <summary>CÔNG CỤ KIỂM TRA LỊCH · DEV</summary>
            <div className="calendar-dev-buttons">
              <button onClick={() => onTimeChange({ ...time, academicYear: 1, semester: 1, week: 1, day: 1, weekday: "Monday", hour: 7, minute: 0 })}>ĐẶT ĐẦU NĂM</button>
              <button onClick={() => onTimeChange(setGameTimeForTesting(time, 23, 59))}>ĐẶT 23:59</button>
              <button onClick={() => onTimeChange(advanceGameMinutes(time, 1))}>+1 PHÚT</button>
              <button onClick={() => onTimeChange(advanceGameDays(time, 1))}>+1 NGÀY</button>
              <button onClick={() => onTimeChange(advanceGameDays(time, 7))}>+7 NGÀY</button>
              <button onClick={() => onTimeChange(advanceGameDays(time, 105))}>+105 NGÀY</button>
              <button onClick={() => onTimeChange(advanceGameDays(time, 210))}>+210 NGÀY</button>
            </div>
          </details>
        )}
      </section>
    </div>
  );
}
