import { useEffect, useRef, useState } from "react";
import { ASSESSMENT_RULES } from "../data/courses";
import { getCourse } from "../systems/academicService";
import type { ActiveAssessment, AssessmentQuestion } from "../types/academic";

interface ExamPanelProps {
  assessment: ActiveAssessment;
  onAnswer: (questionId: string, answerIndex: number) => void;
  onSubmit: () => void;
}

function formatCountdown(milliseconds: number): string {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function ExamPanel({ assessment, onAnswer, onSubmit }: ExamPanelProps) {
  const course = getCourse(assessment.courseId);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const submittedRef = useRef(false);
  const onSubmitRef = useRef(onSubmit);
  onSubmitRef.current = onSubmit;

  const questions = assessment.questionIds
    .map((id) => course.questions.find((question) => question.id === id))
    .filter((question): question is AssessmentQuestion => Boolean(question));
  const question = questions[questionIndex];
  const deadlineAt = assessment.deadlineAt;
  const remaining = deadlineAt === null ? null : deadlineAt - now;

  useEffect(() => {
    if (deadlineAt === null) return;
    const updateCountdown = () => {
      const currentTime = Date.now();
      setNow(currentTime);
      if (currentTime >= deadlineAt && !submittedRef.current) {
        submittedRef.current = true;
        onSubmitRef.current();
      }
    };
    updateCountdown();
    const intervalId = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(intervalId);
  }, [deadlineAt, assessment.startedAt]);

  if (!question) {
    return (
      <section className="assessment-active">
        <p className="academic-error">Không thể mở bộ câu hỏi đã lưu. Tiến trình vẫn được giữ nguyên.</p>
        <button className="button button-outline" onClick={onSubmit}>NỘP BÀI TRỐNG</button>
      </section>
    );
  }

  const selectedAnswer = assessment.answers[question.id];
  const rules = ASSESSMENT_RULES[assessment.kind];
  const gameDuration = assessment.gameDurationMinutes < 60
    ? `${assessment.gameDurationMinutes} phút`
    : `${Math.floor(assessment.gameDurationMinutes / 60)} giờ${assessment.gameDurationMinutes % 60 ? ` ${assessment.gameDurationMinutes % 60} phút` : ""}`;

  return (
    <section className="assessment-active">
      <div className="assessment-running-heading">
        <div>
          <p className="eyebrow">{course.code} · {rules.label.toLocaleUpperCase("vi-VN")}</p>
          <h3>{questionIndex + 1}. {question.prompt}</h3>
        </div>
        {remaining !== null && (
          <div className={`assessment-countdown${remaining <= 30000 ? " urgent" : ""}`} aria-live="polite">
            <span>THỜI GIAN CÒN</span><strong>{formatCountdown(remaining)}</strong>
          </div>
        )}
      </div>
      <p className="assessment-question-progress">CÂU {questionIndex + 1} / {questions.length} · ĐÃ CHỌN {Object.keys(assessment.answers).length}</p>
      <fieldset className="assessment-choices">
        <legend className="visually-hidden">Chọn một đáp án</legend>
        {question.options.map((option, index) => (
          <label className={`assessment-choice${selectedAnswer === index ? " selected" : ""}`} key={`${question.id}-${index}`}>
            <input
              type="radio"
              name={`answer-${question.id}`}
              checked={selectedAnswer === index}
              onChange={() => onAnswer(question.id, index)}
            />
            <span className="assessment-choice-marker">{String.fromCharCode(65 + index)}</span>
            <span>{option}</span>
          </label>
        ))}
      </fieldset>
      <div className="assessment-question-actions">
        <button
          className="button button-outline"
          disabled={questionIndex === 0}
          onClick={() => setQuestionIndex((index) => Math.max(0, index - 1))}
        >
          ← CÂU TRƯỚC
        </button>
        {questionIndex < questions.length - 1 ? (
          <button className="button button-primary" onClick={() => setQuestionIndex((index) => Math.min(questions.length - 1, index + 1))}>
            CÂU TIẾP THEO →
          </button>
        ) : (
          <button
            className="button button-primary"
            disabled={submittedRef.current}
            onClick={() => {
              if (submittedRef.current) return;
              submittedRef.current = true;
              onSubmit();
            }}
          >
            NỘP BÀI
          </button>
        )}
      </div>
      <p className="assessment-clock-note">Đồng hồ trò chơi tạm dừng trong khi làm bài. Sau khi nộp, thời gian học kỳ sẽ được cập nhật một lần.</p>
      <p className="assessment-knowledge-note">
        Mức ảnh hưởng kiến thức đã chốt khi bắt đầu: {assessment.knowledgeAdjustment >= 0 ? "+" : ""}{assessment.knowledgeAdjustment.toFixed(2)} điểm tiềm năng · thời gian học kỳ sau khi nộp: {gameDuration}.
      </p>
    </section>
  );
}
