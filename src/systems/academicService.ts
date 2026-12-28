import { ASSESSMENT_RULES, COURSES, TEACHING_WEEKS } from "../data/courses";
import { BUILDING_DATA } from "../data/buildingInteractionData";
import { advanceGameMinutes, DAYS_PER_SEMESTER, DAYS_PER_WEEK, isGameTimeState, WEEKS_PER_SEMESTER } from "../data/gameTime";
import { updateGPA, validatePlayerStats } from "./playerStats";
import type {
  AcademicActionResult,
  AcademicProgress,
  ActiveAssessment,
  AssessmentKind,
  AssessmentQuestion,
  AttendanceSummary,
  CourseAssessmentResult,
  CourseDefinition,
  CourseId,
  CourseProgress,
  CourseStatus,
  LetterGrade,
} from "../types/academic";
import type { GameState } from "../types/game";

const WEEKDAY_INDEX: Record<string, number> = {
  "Thứ Hai": 0,
  "Thứ Ba": 1,
  "Thứ Tư": 2,
  "Thứ Năm": 3,
  "Thứ Sáu": 4,
  "Thứ Bảy": 5,
  "Chủ Nhật": 6,
};

const ASSESSMENT_ORDER: readonly AssessmentKind[] = ["coursework", "midterm", "final"];
const MINIMUM_ATTENDANCE_PERCENT = 50;
const MAX_KNOWLEDGE_ADJUSTMENT = 1.5;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isCourseId(value: unknown): value is CourseId {
  return typeof value === "string" && COURSES.some((course) => course.id === value);
}

function isAssessmentKind(value: unknown): value is AssessmentKind {
  return value === "coursework" || value === "midterm" || value === "final";
}

function timetableEntry(course: CourseDefinition) {
  return BUILDING_DATA.hall.timetable.find((entry) => entry.id === course.timetableReference);
}

export function getCourseName(courseOrId: CourseDefinition | CourseId): string {
  const course = typeof courseOrId === "string"
    ? COURSES.find((entry) => entry.id === courseOrId)
    : courseOrId;
  if (!course) return "Môn học";
  return timetableEntry(course)?.course ?? "Môn học";
}

export function getCourse(courseId: CourseId): CourseDefinition {
  const course = COURSES.find((entry) => entry.id === courseId);
  if (!course) throw new RangeError(`Unknown course: ${courseId}`);
  return course;
}

function emptyCourseProgress(courseId: CourseId): CourseProgress {
  return {
    courseId,
    assessments: {},
    finalScore: null,
    letterGrade: null,
    gradePoint: null,
    status: "in-progress",
  };
}

export function createInitialAcademicProgress(): AcademicProgress {
  const courses: Record<CourseId, CourseProgress> = {
    calculus: emptyCourseProgress("calculus"),
    algebra: emptyCourseProgress("algebra"),
    physics: emptyCourseProgress("physics"),
    programming: emptyCourseProgress("programming"),
    "physical-education": emptyCourseProgress("physical-education"),
  };
  return { courses, activeAssessment: null, cpa: null };
}

function allQuestions(course: CourseDefinition): Map<string, AssessmentQuestion> {
  return new Map(course.questions.map((question) => [question.id, question]));
}

function boundedScore(value: number): number {
  return Math.min(10, Math.max(0, value));
}

function restoreAnswers(
  value: unknown,
  questionIds: readonly string[],
  questionMap: ReadonlyMap<string, AssessmentQuestion>,
): Record<string, number> | null {
  if (!isRecord(value)) return null;
  const answers: Record<string, number> = {};
  for (const [questionId, answer] of Object.entries(value)) {
    const question = questionMap.get(questionId);
    if (
      !questionIds.includes(questionId) ||
      !question ||
      typeof answer !== "number" ||
      !Number.isInteger(answer) ||
      answer < 0 ||
      answer >= question.options.length
    ) {
      return null;
    }
    answers[questionId] = answer as number;
  }
  return answers;
}

function isValidQuestionIds(value: unknown, course: CourseDefinition, kind: AssessmentKind): value is string[] {
  if (!Array.isArray(value) || value.length !== ASSESSMENT_RULES[kind].questionCount) return false;
  const knownIds = new Set(course.questions.map((question) => question.id));
  const expected = selectedQuestionIds(course, kind);
  return value.every((id) => typeof id === "string" && knownIds.has(id)) &&
    new Set(value).size === value.length &&
    expected.every((id, index) => value[index] === id);
}

function restoredAssessmentResult(
  value: unknown,
  course: CourseDefinition,
  kind: AssessmentKind,
): CourseAssessmentResult | null {
  if (!isRecord(value) || !isValidQuestionIds(value.questionIds, course, kind)) return null;
  const questionIds = value.questionIds;
  const questionMap = allQuestions(course);
  const answers = restoreAnswers(value.answers, questionIds, questionMap);
  const adjustment = value.knowledgeAdjustment;
  const submittedAt = value.submittedAt;
  if (
    !answers ||
    !isFiniteNumber(adjustment) ||
    Math.abs(adjustment) > MAX_KNOWLEDGE_ADJUSTMENT ||
    !isFiniteNumber(submittedAt) ||
    submittedAt < 0
  ) {
    return null;
  }

  const correctCount = questionIds.filter((id) => answers[id] === questionMap.get(id)?.answerIndex).length;
  const expectedScore = boundedScore((correctCount / questionIds.length) * 10 + adjustment);
  if (
    value.correctCount !== correctCount ||
    value.totalQuestions !== questionIds.length ||
    !isFiniteNumber(value.score) ||
    Math.abs(value.score - expectedScore) > 1e-8
  ) {
    return null;
  }
  return {
    score: expectedScore,
    correctCount,
    totalQuestions: questionIds.length,
    questionIds: [...questionIds],
    answers,
    knowledgeAdjustment: adjustment,
    submittedAt,
  };
}

function restoreActiveAssessment(value: unknown, progress: AcademicProgress): ActiveAssessment | null {
  if (!isRecord(value) || !isCourseId(value.courseId) || !isAssessmentKind(value.kind)) return null;
  const course = getCourse(value.courseId);
  const kind = value.kind;
  if (progress.courses[course.id].assessments[kind]) return null;
  if (!isValidQuestionIds(value.questionIds, course, kind)) return null;
  const answers = restoreAnswers(value.answers, value.questionIds, allQuestions(course));
  const rules = ASSESSMENT_RULES[kind];
  const startedAt = value.startedAt;
  const deadlineAt = value.deadlineAt;
  const knowledgeAdjustment = value.knowledgeAdjustment;
  const validStartedAt = isFiniteNumber(startedAt) && startedAt >= 0;
  const restoredDeadlineAt = rules.timeLimitSeconds === 0
    ? null
    : isFiniteNumber(deadlineAt)
      ? deadlineAt
      : null;
  const validDeadline = validStartedAt && (rules.timeLimitSeconds === 0
    ? deadlineAt === null
    : restoredDeadlineAt === startedAt + rules.timeLimitSeconds * 1000);
  if (
    !answers ||
    !validStartedAt ||
    !validDeadline ||
    !isFiniteNumber(knowledgeAdjustment) ||
    Math.abs(knowledgeAdjustment) > MAX_KNOWLEDGE_ADJUSTMENT ||
    value.timeLimitSeconds !== rules.timeLimitSeconds ||
    value.gameDurationMinutes !== rules.gameDurationMinutes
  ) {
    return null;
  }
  return {
    courseId: course.id,
    kind,
    questionIds: [...value.questionIds],
    answers,
    startedAt,
    deadlineAt: restoredDeadlineAt,
    timeLimitSeconds: rules.timeLimitSeconds,
    gameDurationMinutes: rules.gameDurationMinutes,
    knowledgeAdjustment,
  };
}

function semesterOrdinal(year: number, semester: number): number {
  return (year - 1) * 2 + semester;
}

function scheduledDay(course: CourseDefinition, kind: "midterm" | "final"): number {
  const entry = timetableEntry(course);
  const dayIndex = entry ? WEEKDAY_INDEX[entry.day] : undefined;
  if (dayIndex === undefined) throw new Error(`Missing timetable reference for ${course.id}.`);
  const examWeek = kind === "midterm" ? 8 : WEEKS_PER_SEMESTER;
  const firstDay = (examWeek - 1) * DAYS_PER_WEEK + 1;
  return firstDay + dayIndex;
}

function expectedTeachingDays(course: CourseDefinition, throughDay: number): number[] {
  const entry = timetableEntry(course);
  const weekdayIndex = entry ? WEEKDAY_INDEX[entry.day] : undefined;
  if (weekdayIndex === undefined || throughDay < 1) return [];
  return TEACHING_WEEKS
    .map((week) => (week - 1) * 7 + weekdayIndex + 1)
    .filter((day) => day <= throughDay);
}

export function getAttendanceSummary(game: GameState, courseId: CourseId): AttendanceSummary {
  const course = getCourse(courseId);
  const currentOrdinal = semesterOrdinal(game.time.academicYear, game.time.semester);
  const courseOrdinal = semesterOrdinal(course.academicYear, course.semester);
  const throughDay = currentOrdinal < courseOrdinal
    ? 0
    : currentOrdinal === courseOrdinal
      ? game.time.day
      : DAYS_PER_SEMESTER;
  const entry = timetableEntry(course);
  const scheduledWeekday = entry ? WEEKDAY_INDEX[entry.day] : undefined;
  const scheduledTime = entry?.time.split(":").map(Number);
  const currentMinute = game.time.hour * 60 + game.time.minute;
  const classHasStarted = scheduledTime
    ? currentMinute >= scheduledTime[0] * 60 + scheduledTime[1]
    : true;
  const todayIsScheduledClassDay =
    currentOrdinal === courseOrdinal &&
    scheduledWeekday === (game.time.day - 1) % 7 &&
    TEACHING_WEEKS.includes(game.time.week as (typeof TEACHING_WEEKS)[number]);
  const effectiveThroughDay = todayIsScheduledClassDay && !classHasStarted ? throughDay - 1 : throughDay;
  const expectedDays = expectedTeachingDays(course, effectiveThroughDay);
  const expectedDaySet = new Set(expectedDays);
  const attendedDays = new Set<number>();
  const prefix = `${course.academicYear}:${course.semester}:`;
  for (const key of game.activityProgress.attendedClassKeys) {
    const match = /^(\d+):([12]):(\d+):([a-z0-9-]+)$/.exec(key);
    if (!match || `${match[1]}:${match[2]}:` !== prefix || match[4] !== course.timetableReference) continue;
    const day = Number(match[3]);
    if (expectedDaySet.has(day)) attendedDays.add(day);
  }
  const attended = attendedDays.size;
  const expected = expectedDays.length;
  const missed = Math.max(0, expected - attended);
  return {
    attended,
    missed,
    expected,
    percentage: expected === 0 ? null : Math.min(100, (attended / expected) * 100),
  };
}

export function calculateFinalScore(scores: {
  coursework: number;
  midterm: number;
  final: number;
}): number {
  const values = [scores.coursework, scores.midterm, scores.final];
  if (values.some((score) => !Number.isFinite(score) || score < 0 || score > 10)) {
    throw new RangeError("Assessment scores must be finite values from 0 to 10.");
  }
  return scores.coursework * ASSESSMENT_RULES.coursework.weight +
    scores.midterm * ASSESSMENT_RULES.midterm.weight +
    scores.final * ASSESSMENT_RULES.final.weight;
}

export function convertGrade(score: number): { letterGrade: LetterGrade; gradePoint: number } {
  if (!Number.isFinite(score) || score < 0 || score > 10) {
    throw new RangeError("Final score must be a finite value from 0 to 10.");
  }
  if (score >= 9) return { letterGrade: "A", gradePoint: 4 };
  if (score >= 8) return { letterGrade: "B+", gradePoint: 3.5 };
  if (score >= 7) return { letterGrade: "B", gradePoint: 3 };
  if (score >= 6.5) return { letterGrade: "C+", gradePoint: 2.5 };
  if (score >= 5.5) return { letterGrade: "C", gradePoint: 2 };
  if (score >= 5) return { letterGrade: "D+", gradePoint: 1.5 };
  if (score >= 4) return { letterGrade: "D", gradePoint: 1 };
  return { letterGrade: "F", gradePoint: 0 };
}

export function calculateWeightedGpa(progresses: readonly CourseProgress[]): number | null {
  const seen = new Set<CourseId>();
  let weightedPoints = 0;
  let totalCredits = 0;
  for (const progress of progresses) {
    if (
      seen.has(progress.courseId) ||
      progress.finalScore === null ||
      progress.gradePoint === null ||
      !Number.isFinite(progress.finalScore) ||
      progress.finalScore < 0 ||
      progress.finalScore > 10 ||
      !Number.isFinite(progress.gradePoint) ||
      progress.gradePoint < 0 ||
      progress.gradePoint > 4
    ) continue;
    const course = getCourse(progress.courseId);
    if (!Number.isInteger(course.credits) || course.credits <= 0) continue;
    seen.add(progress.courseId);
    weightedPoints += progress.gradePoint * course.credits;
    totalCredits += course.credits;
  }
  return totalCredits === 0 ? null : weightedPoints / totalCredits;
}

export function calculateSemesterGpa(
  academic: AcademicProgress,
  academicYear: number,
  semester: number,
): number | null {
  const progresses = COURSES
    .filter((course) => course.academicYear === academicYear && course.semester === semester)
    .map((course) => academic.courses[course.id])
    .filter((progress): progress is CourseProgress => Boolean(progress));
  return calculateWeightedGpa(progresses);
}

export function calculateCpa(academic: AcademicProgress): number | null {
  return calculateWeightedGpa(COURSES
    .map((course) => academic.courses[course.id])
    .filter((progress): progress is CourseProgress => Boolean(progress)));
}

function finalizeCourseProgress(
  courseId: CourseId,
  assessments: CourseProgress["assessments"],
  game: GameState,
): CourseProgress {
  const coursework = assessments.coursework;
  const midterm = assessments.midterm;
  const final = assessments.final;
  if (!coursework || !midterm || !final) {
    return {
      courseId,
      assessments,
      finalScore: null,
      letterGrade: null,
      gradePoint: null,
      status: "in-progress",
    };
  }

  const attendance = getAttendanceSummary(game, courseId);
  if (attendance.percentage === null || attendance.percentage < MINIMUM_ATTENDANCE_PERCENT) {
    return {
      courseId,
      assessments,
      finalScore: null,
      letterGrade: null,
      gradePoint: null,
      status: "attendance-ineligible",
    };
  }

  const finalScore = calculateFinalScore({
    coursework: coursework.score,
    midterm: midterm.score,
    final: final.score,
  });
  const grade = convertGrade(finalScore);
  const status: CourseStatus = finalScore >= 4 ? "passed" : "failed";
  return { courseId, assessments, finalScore, ...grade, status };
}

function restoreCourseProgress(
  value: unknown,
  course: CourseDefinition,
  game: GameState,
): CourseProgress {
  const progress = emptyCourseProgress(course.id);
  if (!isRecord(value) || !isRecord(value.assessments)) return progress;
  const assessments: CourseProgress["assessments"] = {};
  for (const kind of ASSESSMENT_ORDER) {
    const rawResult = value.assessments[kind];
    if (rawResult === undefined) continue;
    const result = restoredAssessmentResult(rawResult, course, kind);
    if (result) assessments[kind] = result;
    else console.warn(`Kết quả ${kind} của môn ${course.id} không hợp lệ và đã được bỏ qua.`);
  }
  return finalizeCourseProgress(course.id, assessments, game);
}

export function restoreAcademicProgress(
  value: unknown,
  game: GameState,
): AcademicProgress {
  const restored = createInitialAcademicProgress();
  if (value !== undefined && !isRecord(value)) {
    console.warn("Dữ liệu học tập đã lưu không hợp lệ; đã khởi tạo phần học tập an toàn.");
    return restored;
  }
  if (!isRecord(value)) return restored;

  if (isRecord(value.courses)) {
    for (const course of COURSES) {
      restored.courses[course.id] = restoreCourseProgress(value.courses[course.id], course, game);
    }
  } else if (value.courses !== undefined) {
    console.warn("Danh sách môn học đã lưu không hợp lệ; đã dùng dữ liệu môn học mặc định.");
  }
  restored.activeAssessment = restoreActiveAssessment(value.activeAssessment, restored);
  if (value.activeAssessment !== undefined && value.activeAssessment !== null && !restored.activeAssessment) {
    console.warn("Bài đánh giá đang làm không hợp lệ; đã hủy phiên chưa hoàn tất.");
  }
  restored.cpa = calculateCpa(restored);
  return restored;
}

export interface AssessmentAvailability {
  available: boolean;
  status: "available" | "upcoming" | "completed" | "missed" | "locked";
  reason: string | null;
  scheduledDay: number | null;
  scheduledTime: string | null;
}

function courseTermPosition(game: GameState, course: CourseDefinition): "upcoming" | "current" | "past" {
  const current = semesterOrdinal(game.time.academicYear, game.time.semester);
  const target = semesterOrdinal(course.academicYear, course.semester);
  return current < target ? "upcoming" : current > target ? "past" : "current";
}

function availability(
  game: GameState,
  course: CourseDefinition,
  kind: AssessmentKind,
): AssessmentAvailability {
  const active = game.academic.activeAssessment;
  const existing = game.academic.courses[course.id]?.assessments[kind];
  const day = kind === "coursework" ? null : scheduledDay(course, kind);
  const time = kind === "coursework" ? null : "09:00";
  if (existing) return { available: false, status: "completed", reason: "Đã hoàn thành, không thể nộp lại.", scheduledDay: day, scheduledTime: time };
  if (active) {
    const same = active.courseId === course.id && active.kind === kind;
    return {
      available: same,
      status: same ? "available" : "locked",
      reason: same ? null : "Hãy hoàn thành bài đánh giá đang mở trước.",
      scheduledDay: day,
      scheduledTime: time,
    };
  }
  if (courseTermPosition(game, course) !== "current") {
    const past = courseTermPosition(game, course) === "past";
    return {
      available: false,
      status: past ? "missed" : "upcoming",
      reason: past ? "Học kỳ của môn này đã kết thúc." : "Môn học chưa đến học kỳ.",
      scheduledDay: day,
      scheduledTime: time,
    };
  }

  if (kind === "coursework") {
    if (TEACHING_WEEKS.includes(game.time.week as (typeof TEACHING_WEEKS)[number])) {
      return { available: true, status: "available", reason: null, scheduledDay: null, scheduledTime: null };
    }
    const reason = game.time.week < 8
      ? "Bài tập quá trình mở trong các tuần học 1–7 và 9–14."
      : game.time.week === 8
        ? "Tuần 8 dành cho đợt đánh giá giữa kỳ."
        : "Đã bước vào tuần thi cuối kỳ; bài tập quá trình đã đóng.";
    return {
      available: false,
        status: game.time.week >= WEEKS_PER_SEMESTER ? "missed" : "upcoming",
      reason,
      scheduledDay: null,
      scheduledTime: null,
    };
  }

  const examWeek = kind === "midterm" ? 8 : WEEKS_PER_SEMESTER;
  const scheduled = day ?? scheduledDay(course, kind);
  const currentMinute = game.time.hour * 60 + game.time.minute;
  const examMinute = 9 * 60;
  if (game.time.week < examWeek || game.time.day < scheduled) {
    return { available: false, status: "upcoming", reason: `Lịch thi dự kiến: ngày ${scheduled}, lúc 09:00.`, scheduledDay: scheduled, scheduledTime: "09:00" };
  }
  if (game.time.week > examWeek || game.time.day > scheduled) {
    return { available: false, status: "missed", reason: "Lịch thi của môn này đã qua.", scheduledDay: scheduled, scheduledTime: "09:00" };
  }
  if (currentMinute < examMinute) {
    return { available: false, status: "upcoming", reason: "Bài thi mở lúc 09:00 trong ngày đã xếp lịch.", scheduledDay: scheduled, scheduledTime: "09:00" };
  }
  if (kind === "final") {
    const attendance = getAttendanceSummary(game, course.id);
    if (attendance.percentage === null || attendance.percentage < MINIMUM_ATTENDANCE_PERCENT) {
      const percent = attendance.percentage === null ? 0 : Math.floor(attendance.percentage);
      return {
        available: false,
        status: "locked",
        reason: `Tỷ lệ điểm danh hiện là ${percent}%; cần đạt ít nhất 50% để nhận kết quả thi cuối kỳ.`,
        scheduledDay: scheduled,
        scheduledTime: "09:00",
      };
    }
  }
  return { available: true, status: "available", reason: null, scheduledDay: scheduled, scheduledTime: "09:00" };
}

export function getAssessmentAvailability(
  game: GameState,
  courseId: CourseId,
  kind: AssessmentKind,
): AssessmentAvailability {
  return availability(game, getCourse(courseId), kind);
}

export interface ExamScheduleItem {
  courseId: CourseId;
  courseName: string;
  code: string;
  kind: "midterm" | "final";
  label: string;
  scheduledDay: number;
  scheduledWeek: number;
  status: AssessmentAvailability["status"];
  reason: string | null;
}

export function getExamSchedule(game: GameState): ExamScheduleItem[] {
  return COURSES.flatMap((course) => (["midterm", "final"] as const).map((kind) => {
    const state = availability(game, course, kind);
    const day = state.scheduledDay ?? scheduledDay(course, kind);
    return {
      courseId: course.id,
      courseName: getCourseName(course),
      code: course.code,
      kind,
      label: ASSESSMENT_RULES[kind].label,
      scheduledDay: day,
      scheduledWeek: kind === "midterm" ? 8 : WEEKS_PER_SEMESTER,
      status: state.status,
      reason: state.reason,
    };
  }));
}

function selectedQuestionIds(course: CourseDefinition, kind: AssessmentKind): string[] {
  const count = ASSESSMENT_RULES[kind].questionCount;
  const offset = kind === "coursework" ? 0 : kind === "midterm" ? 1 : 2;
  return Array.from({ length: count }, (_, index) =>
    course.questions[(offset + index) % course.questions.length].id,
  );
}

function knowledgeAdjustment(knowledge: number, kind: AssessmentKind): number {
  const normalized = Math.min(1, Math.max(-1, (knowledge - 50) / 50));
  return normalized * ASSESSMENT_RULES[kind].knowledgeScale;
}

export function startAssessment(game: GameState, courseId: CourseId, kind: AssessmentKind): AcademicActionResult {
  if (!isGameTimeState(game.time)) {
    return { success: false, message: "Thời gian trong trò chơi không hợp lệ; chưa thể bắt đầu đánh giá." };
  }
  if (!validatePlayerStats(game.player)) {
    return { success: false, message: "Chỉ số nhân vật không hợp lệ; chưa thể bắt đầu đánh giá." };
  }
  const course = getCourse(courseId);
  if (game.academic.activeAssessment) {
    return { success: false, message: "Hãy hoàn thành bài đánh giá đang mở trước." };
  }
  const state = availability(game, course, kind);
  if (!state.available) return { success: false, message: state.reason ?? "Bài đánh giá hiện chưa thể bắt đầu." };

  const now = Date.now();
  const rules = ASSESSMENT_RULES[kind];
  const activeAssessment: ActiveAssessment = {
    courseId,
    kind,
    questionIds: selectedQuestionIds(course, kind),
    answers: {},
    startedAt: now,
    deadlineAt: rules.timeLimitSeconds > 0 ? now + rules.timeLimitSeconds * 1000 : null,
    timeLimitSeconds: rules.timeLimitSeconds,
    gameDurationMinutes: rules.gameDurationMinutes,
    knowledgeAdjustment: knowledgeAdjustment(game.player.knowledge, kind),
  };
  return {
    success: true,
    message: `Đã mở ${rules.label.toLocaleLowerCase("vi-VN")} môn ${getCourseName(course)}.`,
    nextGame: {
      ...game,
      academic: { ...game.academic, activeAssessment },
    },
  };
}

export function answerAssessmentQuestion(
  game: GameState,
  questionId: string,
  answerIndex: number,
): AcademicActionResult {
  const active = game.academic.activeAssessment;
  if (!active) return { success: false, message: "Hiện không có bài đánh giá nào đang mở." };
  if (active.deadlineAt !== null && Date.now() >= active.deadlineAt) {
    return { success: false, message: "Đã hết giờ; bài đánh giá sẽ được nộp tự động." };
  }
  const question = allQuestions(getCourse(active.courseId)).get(questionId);
  if (
    !question ||
    !active.questionIds.includes(questionId) ||
    !Number.isInteger(answerIndex) ||
    answerIndex < 0 ||
    answerIndex >= question.options.length
  ) {
    return { success: false, message: "Câu trả lời không hợp lệ; đáp án chưa được lưu." };
  }
  return {
    success: true,
    message: "Đã lưu lựa chọn.",
    nextGame: {
      ...game,
      academic: {
        ...game.academic,
        activeAssessment: {
          ...active,
          answers: { ...active.answers, [questionId]: answerIndex },
        },
      },
    },
  };
}

export function submitAssessment(game: GameState, submittedAt = Date.now()): AcademicActionResult {
  if (!isGameTimeState(game.time) || !validatePlayerStats(game.player)) {
    return { success: false, message: "Dữ liệu trò chơi không hợp lệ; bài đánh giá chưa được nộp." };
  }
  const active = game.academic.activeAssessment;
  if (!active) return { success: false, message: "Bài đánh giá này đã được nộp hoặc chưa được mở." };
  if (!Number.isFinite(submittedAt) || submittedAt < 0) {
    return { success: false, message: "Thời điểm nộp bài không hợp lệ." };
  }
  const course = getCourse(active.courseId);
  const questionMap = allQuestions(course);
  const correctCount = active.questionIds.filter((id) =>
    active.answers[id] === questionMap.get(id)?.answerIndex,
  ).length;
  const score = boundedScore((correctCount / active.questionIds.length) * 10 + active.knowledgeAdjustment);
  const result: CourseAssessmentResult = {
    score,
    correctCount,
    totalQuestions: active.questionIds.length,
    questionIds: [...active.questionIds],
    answers: { ...active.answers },
    knowledgeAdjustment: active.knowledgeAdjustment,
    submittedAt,
  };
  const previous = game.academic.courses[course.id] ?? emptyCourseProgress(course.id);
  const assessments = { ...previous.assessments, [active.kind]: result };
  const provisional = finalizeCourseProgress(course.id, assessments, game);
  const finalTime = advanceGameMinutes(game.time, active.gameDurationMinutes);
  let player = { ...game.player, year: finalTime.academicYear, semester: finalTime.semester };
  const academic: AcademicProgress = {
    ...game.academic,
    courses: { ...game.academic.courses, [course.id]: provisional },
    activeAssessment: null,
    cpa: null,
  };
  const cpa = calculateCpa(academic);
  academic.cpa = cpa;
  if (provisional.finalScore !== null) {
    const semesterGpa = calculateSemesterGpa(academic, course.academicYear, course.semester);
    player = updateGPA(player, semesterGpa);
  }
  const nextGame: GameState = { ...game, player, time: finalTime, academic };
  return {
    success: true,
    message: `Đã nộp ${ASSESSMENT_RULES[active.kind].label.toLocaleLowerCase("vi-VN")} môn ${getCourseName(course)}.`,
    nextGame,
    completion: {
      courseId: course.id,
      kind: active.kind,
      result,
      courseFinalized: provisional.finalScore !== null,
    },
  };
}

export function restoreGameAcademicState(game: GameState, rawAcademic: unknown): GameState {
  const academic = restoreAcademicProgress(rawAcademic, game);
  const player = rawAcademic === undefined
    ? game.player
    : updateGPA(game.player, calculateSemesterGpa(academic, game.time.academicYear, game.time.semester));
  return { ...game, player, academic };
}
