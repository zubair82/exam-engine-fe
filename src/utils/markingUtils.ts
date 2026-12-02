import { Exam, ExamTypeConfig, Question } from '../types';

export interface QuestionMarking {
  positiveMarks: number;
  negativeMarks: number;
}

export function roundScore(val: number): number {
  return Math.round(val * 100) / 100;
}

function pickPositive(val: unknown): number | undefined {
  if (val === undefined || val === null || val === '') return undefined;
  const num = Number(val);
  return !Number.isNaN(num) && num > 0 ? num : undefined;
}

function pickNonNegative(val: unknown): number | undefined {
  if (val === undefined || val === null || val === '') return undefined;
  const num = Number(val);
  return !Number.isNaN(num) && num >= 0 ? num : undefined;
}

/**
 * Resolves marking rules in fallback order matching the backend:
 * question -> exam paper -> exam_types category config -> default (+4 / -1).
 */
export function resolveQuestionMarking(
  question?: Partial<Question> & { positive_marks?: number; negative_marks?: number } | null,
  exam?: Partial<Exam> & { positive_marks?: number; negative_marks?: number } | null,
  examTypeConfig?: Partial<ExamTypeConfig> | null
): QuestionMarking {
  const positiveMarks =
    pickPositive(question?.positiveMarks) ??
    pickPositive(question?.positive_marks) ??
    pickPositive(exam?.positiveMarks) ??
    pickPositive(exam?.positive_marks) ??
    pickPositive(examTypeConfig?.positive_marks) ??
    4;

  const negativeMarks =
    pickNonNegative(question?.negativeMarks) ??
    pickNonNegative(question?.negative_marks) ??
    pickNonNegative(exam?.negativeMarks) ??
    pickNonNegative(exam?.negative_marks) ??
    pickNonNegative(examTypeConfig?.negative_marks) ??
    1;

  return { positiveMarks, negativeMarks };
}
