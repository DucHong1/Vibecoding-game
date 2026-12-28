import { ASSESSMENT_RULES } from "../data/courses";
import {
  getAssessmentAvailability,
  getAttendanceSummary,
  getCourseName,
} from "../systems/academicService";
import type { AssessmentKind, CourseDefinition } from "../types/academic";
import type { AcademicActionResult } from "../types/academic";
import type { GameState } from "../types/game";

interface CourseDetailPanelProps {
  game: GameState;
  course: CourseDefinition;
  onStartAssessment: (courseId: CourseDefinition["id"], kind: AssessmentKind) => AcademicActionResult;
}

const ASSESSMENT_KINDS: readonly AssessmentKind[] = ["coursework", "midterm", "final"];

function statusLabel(status: ReturnType<typeof getAssessmentAvailability>["status"]): string {
  switch (status) {
    case "available": return "SẴN SÀNG";
    case "upcoming": return "SẮP TỚI";
    case "completed": return "ĐÃ HOÀN THÀNH";
    case "missed": return "ĐÃ QUA LỊCH";
    case "locked": return "ĐANG KHÓA";
  }
}

export function CourseDetailPanel({ game, course, onStartAssessment }: CourseDetailPanelProps) {
  const progress = game.academic.courses[course.id];
  const attendance = getAttendanceSummary(game, course.id);

  return (
    <section className="course-detail-panel">
      <header className="course-detail-heading">
        <div>
          <p className="eyebrow">{course.code} · {course.credits} TÍN CHỈ</p>
          <h3>{getCourseName(course)}</h3>
        </div>
        <span className={`course-status-badge ${progress?.status ?? "in-progress"}`}>
          {progress?.status === "passed" ? "ĐẠT" : progress?.status === "failed" ? "CHƯA ĐẠT" : progress?.status === "attendance-ineligible" ? "THIẾU CHUYÊN CẦN" : "ĐANG HỌC"}
        </span>
      </header>
      <div className="course-attendance-card">
        <div><span>ĐIỂM DANH</span><strong>{attendance.percentage === null ? "Chưa có buổi học" : `${attendance.percentage.toFixed(0)}%`}</strong></div>
        <p>Đã dự {attendance.attended} / {attendance.expected} buổi · Vắng {attendance.missed} buổi</p>
        {attendance.percentage !== null && attendance.percentage < 50 && (
          <small>Điểm danh dưới 50% sẽ khóa quyền nhận kết quả thi cuối kỳ.</small>
        )}
      </div>
      <h4>THÀNH PHẦN ĐÁNH GIÁ</h4>
      <div className="course-assessment-list">
        {ASSESSMENT_KINDS.map((kind) => {
          const state = getAssessmentAvailability(game, course.id, kind);
          const result = progress?.assessments[kind];
          return (
            <article className="course-assessment-card" key={kind}>
              <div className="course-assessment-title">
                <strong>{ASSESSMENT_RULES[kind].label}</strong>
                <span>{Math.round(ASSESSMENT_RULES[kind].weight * 100)}%</span>
              </div>
              <div className="course-assessment-meta">
                <span>{result ? `Điểm: ${result.score.toFixed(1)} / 10` : "Chưa có điểm"}</span>
                <span className={`assessment-status ${state.status}`}>{statusLabel(state.status)}</span>
              </div>
              {state.reason && <p className="assessment-availability-reason">{state.reason}</p>}
              <button
                className="button button-outline"
                disabled={!state.available}
                onClick={() => onStartAssessment(course.id, kind)}
              >
                {state.available ? "BẮT ĐẦU" : state.status === "completed" ? "ĐÃ NỘP" : "CHƯA THỂ BẮT ĐẦU"}
              </button>
            </article>
          );
        })}
      </div>
      <div className="course-final-grade">
        <span>ĐIỂM TỔNG KẾT</span>
        {progress?.finalScore === null || progress?.finalScore === undefined
          ? <strong>{progress?.status === "attendance-ineligible" ? "Chưa đủ điều kiện" : "Chưa có điểm"}</strong>
          : <strong>{progress.finalScore.toFixed(1)} / 10 · {progress.letterGrade} · {progress.gradePoint?.toFixed(1)} GPA</strong>}
      </div>
    </section>
  );
}
