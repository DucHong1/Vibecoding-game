import { COURSES } from "../data/courses";
import { calculateSemesterGpa, getCourseName } from "../systems/academicService";
import type { GameState } from "../types/game";

interface TranscriptPanelProps {
  game: GameState;
  academicYear: number;
  semester: number;
  onChangeTerm: (academicYear: number, semester: number) => void;
}

export function TranscriptPanel({ game, academicYear, semester, onChangeTerm }: TranscriptPanelProps) {
  const semesterCourses = COURSES.filter((course) => course.academicYear === academicYear && course.semester === semester);
  const completed = semesterCourses.filter((course) => game.academic.courses[course.id]?.finalScore !== null);
  const hasAnyFinalizedCourse = COURSES.some((course) => game.academic.courses[course.id]?.finalScore !== null);
  const semesterGpa = calculateSemesterGpa(game.academic, academicYear, semester);

  return (
    <section className="transcript-panel">
      <div className="transcript-controls">
        <label>
          <span>NĂM HỌC</span>
          <select
            value={academicYear}
            onChange={(event) => onChangeTerm(Number(event.target.value), semester)}
          >
            {Array.from({ length: Math.max(1, game.time.academicYear) }, (_, index) => index + 1).map((year) => (
              <option value={year} key={year}>Năm {year}</option>
            ))}
          </select>
        </label>
        <label>
          <span>HỌC KỲ</span>
          <select value={semester} onChange={(event) => onChangeTerm(academicYear, Number(event.target.value))}>
            <option value={1}>Học kỳ 1</option>
            <option value={2}>Học kỳ 2</option>
          </select>
        </label>
      </div>
      {!hasAnyFinalizedCourse ? (
        <div className="transcript-empty">
          <span aria-hidden="true">▤</span>
          <strong>Chưa có bảng điểm. Hãy sống sót qua kỳ học đầu tiên trước đã!</strong>
        </div>
      ) : completed.length === 0 ? (
        <div className="transcript-empty"><strong>Học kỳ này chưa có kết quả được chốt.</strong></div>
      ) : (
        <div className="transcript-table-wrap">
          <table className="transcript-table">
            <thead>
              <tr><th>Môn học</th><th>Tín chỉ</th><th>Điểm / 10</th><th>Điểm chữ</th><th>GPA / 4</th><th>Kết quả</th></tr>
            </thead>
            <tbody>
              {completed.map((course) => {
                const progress = game.academic.courses[course.id];
                if (!progress || progress.finalScore === null) return null;
                return (
                  <tr key={course.id}>
                    <td>{getCourseName(course)}</td>
                    <td>{course.credits}</td>
                    <td>{progress.finalScore.toFixed(1)}</td>
                    <td>{progress.letterGrade}</td>
                    <td>{progress.gradePoint?.toFixed(1)}</td>
                    <td>{progress.status === "passed" ? "Đạt" : "Chưa đạt"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="transcript-summary">
        <div><span>GPA HỌC KỲ</span><strong>{semesterGpa === null ? "N/A" : semesterGpa.toFixed(2)}</strong></div>
        <div><span>CPA TÍCH LŨY</span><strong>{game.academic.cpa === null ? "N/A" : game.academic.cpa.toFixed(2)}</strong></div>
      </div>
      <p className="academic-disclaimer">Bảng điểm và quy tắc quy đổi trong game là dữ liệu hư cấu, không phải quy chế chính thức của HUST.</p>
    </section>
  );
}
