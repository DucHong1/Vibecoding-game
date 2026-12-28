import type { GameState } from "./game";

export const COURSE_IDS = [
  "calculus",
  "algebra",
  "physics",
  "programming",
  "physical-education",
] as const;

export type CourseId = (typeof COURSE_IDS)[number];
export type AssessmentKind = "coursework" | "midterm" | "final";
export type LetterGrade = "A" | "B+" | "B" | "C+" | "C" | "D+" | "D" | "F";
export type CourseStatus = "in-progress" | "passed" | "failed" | "attendance-ineligible";

export interface AssessmentQuestion {
  id: string;
  prompt: string;
  options: readonly string[];
  answerIndex: number;
  explanation: string;
}

export interface CourseDefinition {
  id: CourseId;
  code: string;
  credits: number;
  academicYear: number;
  semester: 1 | 2;
  timetableReference: string;
  questions: readonly AssessmentQuestion[];
}

export interface CourseAssessmentResult {
  score: number;
  correctCount: number;
  totalQuestions: number;
  questionIds: string[];
  answers: Record<string, number>;
  knowledgeAdjustment: number;
  submittedAt: number;
}

export interface CourseProgress {
  courseId: CourseId;
  assessments: Partial<Record<AssessmentKind, CourseAssessmentResult>>;
  finalScore: number | null;
  letterGrade: LetterGrade | null;
  gradePoint: number | null;
  status: CourseStatus;
}

export interface ActiveAssessment {
  courseId: CourseId;
  kind: AssessmentKind;
  questionIds: string[];
  answers: Record<string, number>;
  startedAt: number;
  deadlineAt: number | null;
  timeLimitSeconds: number;
  gameDurationMinutes: number;
  knowledgeAdjustment: number;
}

export interface AcademicProgress {
  courses: Record<CourseId, CourseProgress>;
  activeAssessment: ActiveAssessment | null;
  cpa: number | null;
}

export interface AttendanceSummary {
  attended: number;
  missed: number;
  expected: number;
  percentage: number | null;
}

export interface AssessmentCompletion {
  courseId: CourseId;
  kind: AssessmentKind;
  result: CourseAssessmentResult;
  courseFinalized: boolean;
}

export type AcademicActionResult =
  | {
      success: true;
      message: string;
      nextGame: GameState;
      completion?: AssessmentCompletion;
    }
  | {
      success: false;
      message: string;
    };
