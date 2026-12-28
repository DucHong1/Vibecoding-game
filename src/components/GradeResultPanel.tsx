import { ASSESSMENT_RULES } from "../data/courses";
import { calculateSemesterGpa, getCourse, getCourseName } from "../systems/academicService";
import type { AssessmentCompletion, AssessmentQuestion, CourseProgress, CourseId } from "../types/academic";
import type { GameState } from "../types/game";

interface GradeResultPanelProps {
  completion: AssessmentCompletion;
  game: GameState;
  onClose: () => void;
}

function findQuestion(courseId: CourseId, questionId: string): AssessmentQuestion | undefined {
  return getCourse(courseId).questions.find((question) => question.id === questionId);
}

function gradeSummary(progress: CourseProgress | undefined): string {
  if (!progress) return "Chưa đủ điểm thành phần để tính điểm tổng kết.";
  if (progress.status === "attendance-ineligible") return "Chưa đủ chuyên cần để nhận kết quả môn học.";
  if (progress.finalScore === null) return "Chưa đủ điểm thành phần để tính điểm tổng kết.";
  return `${progress.letterGrade} · ${progress.gradePoint?.toFixed(1)} điểm hệ 4`;
}

export function GradeResultPanel({ completion, game, onClose }: GradeResultPanelProps) {
  const { courseId, kind, result } = completion;
  const course = getCourse(courseId);
  const progress = game.academic.courses[courseId];
  const semesterGpa = calculateSemesterGpa(game.academic, course.academicYear, course.semester);

  return (
    <section className="grade-result-panel" aria-live="polite">
      <p className="eyebrow">KẾT QUẢ · {course.code}</p>
      <h3>{getCourseName(course)} — {ASSESSMENT_RULES[kind].label}</h3>
      <div className="grade-result-score">
        <span>ĐIỂM THÀNH PHẦN</span>
        <strong>{result.score.toFixed(1)}<small> / 10</small></strong>
        <p>Đúng {result.correctCount}/{result.totalQuestions} câu · Ảnh hưởng kiến thức {result.knowledgeAdjustment >= 0 ? "+" : ""}{result.knowledgeAdjustment.toFixed(2)}</p>
      </div>
      <div className="grade-result-course">
        <div><span>ĐIỂM TỔNG KẾT</span><strong>{progress?.finalScore === null || progress?.finalScore === undefined ? "Chưa có" : progress.finalScore.toFixed(1)}</strong></div>
        <div><span>XẾP LOẠI</span><strong>{gradeSummary(progress)}</strong></div>
        <div><span>GPA HỌC KỲ</span><strong>{semesterGpa === null ? "N/A" : semesterGpa.toFixed(2)}</strong></div>
        <div><span>CPA</span><strong>{game.academic.cpa === null ? "N/A" : game.academic.cpa.toFixed(2)}</strong></div>
      </div>
      <h4>ĐÁP ÁN VÀ GIẢI THÍCH</h4>
      <ol className="assessment-review-list">
        {result.questionIds.map((questionId) => {
          const question = findQuestion(courseId, questionId);
          if (!question) return null;
          const answer = result.answers[questionId];
          const correct = answer === question.answerIndex;
          return (
            <li className={correct ? "correct" : "incorrect"} key={questionId}>
              <strong>{question.prompt}</strong>
              <span>Bạn chọn: {answer === undefined ? "Chưa trả lời" : question.options[answer]}</span>
              <span>Đáp án đúng: {question.options[question.answerIndex]}</span>
              <p>{question.explanation}</p>
            </li>
          );
        })}
      </ol>
      <button className="button button-primary" onClick={onClose}>TIẾP TỤC HỌC KỲ</button>
    </section>
  );
}
