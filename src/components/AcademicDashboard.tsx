import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { COURSES } from "../data/courses";
import {
  getAssessmentAvailability,
  getCourseName,
  getExamSchedule,
} from "../systems/academicService";
import type {
  AcademicActionResult,
  AssessmentCompletion,
  AssessmentKind,
  CourseId,
} from "../types/academic";
import type { GameState } from "../types/game";
import { CourseDetailPanel } from "./CourseDetailPanel";
import { ExamPanel } from "./ExamPanel";
import { GradeResultPanel } from "./GradeResultPanel";
import { TranscriptPanel } from "./TranscriptPanel";

type DashboardTab = "overview" | "courses" | "exams" | "transcript";

interface AcademicDashboardProps {
  game: GameState;
  onClose: () => void;
  onStartAssessment: (courseId: CourseId, kind: AssessmentKind) => AcademicActionResult;
  onAnswerQuestion: (questionId: string, answerIndex: number) => AcademicActionResult;
  onSubmitAssessment: () => AcademicActionResult;
}

const TABS: readonly { id: DashboardTab; label: string }[] = [
  { id: "overview", label: "TỔNG QUAN" },
  { id: "courses", label: "MÔN HỌC" },
  { id: "exams", label: "LỊCH THI" },
  { id: "transcript", label: "BẢNG ĐIỂM" },
];

function isCourseInTerm(course: (typeof COURSES)[number], year: number, semester: number): boolean {
  return course.academicYear === year && course.semester === semester;
}

function statusText(status: ReturnType<typeof getAssessmentAvailability>["status"]): string {
  switch (status) {
    case "available": return "Có thể bắt đầu";
    case "upcoming": return "Sắp tới";
    case "completed": return "Đã hoàn thành";
    case "missed": return "Đã qua lịch";
    case "locked": return "Đang khóa";
  }
}

export function AcademicDashboard({
  game,
  onClose,
  onStartAssessment,
  onAnswerQuestion,
  onSubmitAssessment,
}: AcademicDashboardProps) {
  const [tab, setTab] = useState<DashboardTab>("overview");
  const [selectedCourseId, setSelectedCourseId] = useState<CourseId>(() => {
    const currentCourse = COURSES.find((course) => isCourseInTerm(course, game.time.academicYear, game.time.semester));
    return currentCourse?.id ?? COURSES[0].id;
  });
  const [transcriptYear, setTranscriptYear] = useState(game.time.academicYear);
  const [transcriptSemester, setTranscriptSemester] = useState<number>(game.time.semester);
  const [completion, setCompletion] = useState<AssessmentCompletion | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const activeAssessment = game.academic.activeAssessment;
  const coursesInTerm = COURSES.filter((course) => isCourseInTerm(course, game.time.academicYear, game.time.semester));
  const selectedCourse = COURSES.find((course) => course.id === selectedCourseId) ?? COURSES[0];
  const exams = getExamSchedule(game).filter((exam) =>
    COURSES.some((course) => course.id === exam.courseId && isCourseInTerm(course, game.time.academicYear, game.time.semester)),
  );
  const completedAssessments = coursesInTerm.reduce((total, course) => {
    return total + Object.keys(game.academic.courses[course.id]?.assessments ?? {}).length;
  }, 0);
  const totalAssessments = coursesInTerm.length * 3;
  const completedCourses = COURSES.filter((course) => game.academic.courses[course.id]?.finalScore !== null);
  const completedCoursesInTerm = coursesInTerm.filter((course) => game.academic.courses[course.id]?.finalScore !== null);
  const passedCourses = completedCoursesInTerm.filter((course) => game.academic.courses[course.id]?.status === "passed");
  const failedCourses = completedCoursesInTerm.filter((course) => game.academic.courses[course.id]?.status === "failed");
  const completedCredits = completedCourses.reduce((total, course) => total + course.credits, 0);
  const sortedExams = [...exams].sort((first, second) => first.scheduledDay - second.scheduledDay);

  const startAssessment = (courseId: CourseId, kind: AssessmentKind) => {
    const outcome = onStartAssessment(courseId, kind);
    setActionMessage(outcome.success ? null : outcome.message);
    return outcome;
  };

  const answerQuestion = (questionId: string, answerIndex: number) => {
    const outcome = onAnswerQuestion(questionId, answerIndex);
    if (!outcome.success) setActionMessage(outcome.message);
  };

  const submitAssessment = () => {
    const outcome = onSubmitAssessment();
    if (!outcome.success) {
      setActionMessage(outcome.message);
      return;
    }
    if (outcome.completion) setCompletion(outcome.completion);
    setActionMessage(null);
  };

  useEffect(() => {
    if (activeAssessment) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [activeAssessment, onClose]);

  return createPortal(
    <div
      className="game-modal-backdrop academic-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !activeAssessment) onClose();
      }}
    >
      <section className="academic-dialog" role="dialog" aria-modal="true" aria-labelledby="academic-dashboard-title">
        <header className="academic-heading">
          <div>
            <p className="eyebrow">SỔ TAY HỌC TẬP · DỮ LIỆU MÔ PHỎNG</p>
            <h2 id="academic-dashboard-title">Học vụ sinh viên</h2>
          </div>
          <button
            className="dialog-close"
            aria-label="Đóng bảng học vụ"
            disabled={Boolean(activeAssessment)}
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <div className="academic-current-term">
          <span>NĂM {game.time.academicYear} · HỌC KỲ {game.time.semester}</span>
          <strong>Tuần {game.time.week} · Ngày {game.time.day} · {game.time.weekday}</strong>
          <small>Quy tắc và lịch học trong đây là hư cấu, không phải quy chế chính thức của HUST.</small>
        </div>
        {activeAssessment ? (
          <div className="academic-content assessment-content">
            <p className="assessment-lock-notice">Bài đánh giá đang được lưu tự động. Không thể đóng bảng này cho đến khi nộp bài.</p>
            {actionMessage && <p className="academic-error" role="alert">{actionMessage}</p>}
            <ExamPanel assessment={activeAssessment} onAnswer={answerQuestion} onSubmit={submitAssessment} />
          </div>
        ) : completion ? (
          <div className="academic-content">
            <GradeResultPanel completion={completion} game={game} onClose={() => setCompletion(null)} />
          </div>
        ) : (
          <>
            <nav className="academic-tabs" aria-label="Các mục học vụ">
              {TABS.map((item) => (
                <button
                  className={tab === item.id ? "selected" : ""}
                  aria-pressed={tab === item.id}
                  key={item.id}
                  onClick={() => { setTab(item.id); setActionMessage(null); }}
                >
                  {item.label}
                </button>
              ))}
            </nav>
            <div className="academic-content">
              {actionMessage && <p className="academic-error" role="alert">{actionMessage}</p>}
              {tab === "overview" && (
                <section className="academic-overview">
                  <div className="academic-metrics">
                    <div><span>MÔN HỌC</span><strong>{coursesInTerm.length}</strong></div>
                    <div><span>ĐÁNH GIÁ ĐÃ XONG</span><strong>{completedAssessments} / {totalAssessments}</strong></div>
                    <div><span>CÒN LẠI</span><strong>{Math.max(0, totalAssessments - completedAssessments)}</strong></div>
                    <div><span>GPA HỌC KỲ</span><strong>{game.player.gpa === null ? "N/A" : game.player.gpa.toFixed(2)}</strong></div>
                    <div><span>CPA</span><strong>{game.academic.cpa === null ? "N/A" : game.academic.cpa.toFixed(2)}</strong></div>
                    <div><span>TÍN CHỈ ĐÃ CHỐT</span><strong>{completedCredits}</strong></div>
                  </div>
                  <div className="academic-progress-summary">
                    <span>ĐẠT {passedCourses.length} MÔN</span>
                    <span>CHƯA ĐẠT {failedCourses.length} MÔN</span>
                    <span>ĐANG HỌC {coursesInTerm.length - completedCoursesInTerm.length} MÔN</span>
                  </div>
                  <div className="academic-section-heading"><h3>LỊCH ĐÁNH GIÁ GẦN NHẤT</h3><span>HỌC KỲ {game.time.semester}</span></div>
                  <div className="academic-upcoming-list">
                    {sortedExams.filter((exam) => exam.status !== "completed").slice(0, 5).map((exam) => (
                      <article key={`${exam.courseId}-${exam.kind}`}>
                        <div>
                          <strong>{exam.courseName}</strong>
                          <span>{exam.label} · Tuần {exam.scheduledWeek} · Ngày {exam.scheduledDay}</span>
                        </div>
                        <span className={`assessment-status ${exam.status}`}>{statusText(exam.status)}</span>
                      </article>
                    ))}
                    {exams.every((exam) => exam.status === "completed") && <p>Chưa có kỳ thi nào trong học kỳ này.</p>}
                  </div>
                  <p className="academic-disclaimer">Tiến trình học vụ không tự tăng điểm GPA; điểm chỉ được tính sau khi hoàn tất đủ thành phần đánh giá.</p>
                </section>
              )}
              {tab === "courses" && (
                <div className="academic-course-layout">
                  <nav className="academic-course-list" aria-label="Danh sách môn học">
                    {coursesInTerm.map((course) => {
                      const progress = game.academic.courses[course.id];
                      return (
                        <button
                          className={selectedCourse.id === course.id ? "selected" : ""}
                          key={course.id}
                          onClick={() => setSelectedCourseId(course.id)}
                        >
                          <span>{course.code}</span>
                          <strong>{getCourseName(course)}</strong>
                          <small>{progress?.finalScore === null || progress?.finalScore === undefined ? "Chưa có điểm tổng kết" : `${progress.finalScore.toFixed(1)} / 10`}</small>
                        </button>
                      );
                    })}
                    {coursesInTerm.length === 0 && <p>Chưa có môn học mẫu cho học kỳ này.</p>}
                  </nav>
                  {coursesInTerm.length > 0 && (
                    <CourseDetailPanel game={game} course={selectedCourse} onStartAssessment={startAssessment} />
                  )}
                </div>
              )}
              {tab === "exams" && (
                <section className="academic-exam-schedule">
                  <p>Lịch thi hư cấu: giữa kỳ ở tuần 8, cuối kỳ ở tuần 15. Mỗi môn có ngày dự kiến riêng theo thời khóa biểu.</p>
                  {exams.map((exam) => (
                    <article key={`${exam.courseId}-${exam.kind}`}>
                      <div>
                        <strong>{exam.courseName}</strong>
                        <span>{exam.code} · {exam.label} · Tuần {exam.scheduledWeek}, ngày {exam.scheduledDay}, 09:00</span>
                        {exam.reason && exam.status !== "upcoming" && <small>{exam.reason}</small>}
                      </div>
                      <span className={`assessment-status ${exam.status}`}>{statusText(exam.status)}</span>
                      {exam.status === "available" && (
                        <button className="button button-outline" onClick={() => startAssessment(exam.courseId, exam.kind)}>
                          BẮT ĐẦU
                        </button>
                      )}
                    </article>
                  ))}
                </section>
              )}
              {tab === "transcript" && (
                <TranscriptPanel
                  game={game}
                  academicYear={transcriptYear}
                  semester={transcriptSemester}
                  onChangeTerm={(year, semester) => {
                    setTranscriptYear(year);
                    setTranscriptSemester(semester);
                  }}
                />
              )}
            </div>
          </>
        )}
        {!activeAssessment && !completion && (
          <footer className="academic-footer">
            <button className="button button-outline" onClick={onClose}>ĐÓNG SỔ TAY</button>
          </footer>
        )}
      </section>
    </div>,
    document.body,
  );
}
