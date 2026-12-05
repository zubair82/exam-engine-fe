import { Exam, ExamTypeConfig, Question } from '../types';

export interface QuestionMarking {
  positiveMarks: number;
  negativeMarks: number;
  positiveMarksFraction?: string | null;
  negativeMarksFraction?: string | null;
}

export interface Rational {
  num: bigint;
  den: bigint;
}

function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x === 0n ? 1n : x;
}

function normalizeRational(num: bigint, den: bigint): Rational {
  if (den === 0n) return { num: 0n, den: 1n };
  let n = num;
  let d = den;
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcdBigInt(n, d);
  return { num: n / g, den: d / g };
}

export function roundScore(val: number): number {
  const rounded = Math.round(val * 100) / 100;
  return rounded === 0 ? 0 : rounded;
}

export function parseMarkExpression(raw: unknown): { value: number; fraction: string | null } | undefined {
  if (raw === undefined || raw === null || typeof raw === 'boolean') return undefined;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? { value: raw, fraction: null } : undefined;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    const fracMatch = trimmed.match(/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/);
    if (fracMatch) {
      const n = BigInt(fracMatch[1]);
      const d = BigInt(fracMatch[2]);
      if (d === 0n) return undefined;
      const norm = normalizeRational(n, d);
      const val = Number(norm.num) / Number(norm.den);
      if (!Number.isFinite(val)) return undefined;
      return {
        value: val,
        fraction: norm.den > 1n ? `${norm.num}/${norm.den}` : null,
      };
    }
    const parsed = Number(trimmed);
    return !Number.isNaN(parsed) && Number.isFinite(parsed)
      ? { value: parsed, fraction: null }
      : undefined;
  }
  return undefined;
}

export function markToRational(value: number, fraction?: string | null): Rational {
  if (fraction && typeof fraction === 'string') {
    const fracMatch = fraction.trim().match(/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/);
    if (fracMatch) {
      const n = BigInt(fracMatch[1]);
      const d = BigInt(fracMatch[2]);
      if (d !== 0n) return normalizeRational(n, d);
    }
  }
  if (!Number.isFinite(value)) return { num: 0n, den: 1n };
  // Format finite float into base-10 rational so decimals like 0.83 stay exact 83/100
  const str = Number(value.toPrecision(15)).toString();
  if (str.includes('e') || str.includes('E')) {
    const approx = Math.round(value * 1_000_000);
    return normalizeRational(BigInt(approx), 1_000_000n);
  }
  const [intPart, decPart = ''] = str.split('.');
  const cleanDec = decPart.replace(/0+$/, '');
  if (!cleanDec) {
    return { num: BigInt(intPart || '0'), den: 1n };
  }
  const sign = intPart.startsWith('-') ? -1n : 1n;
  const absInt = intPart.replace(/^[+-]/, '') || '0';
  const den = 10n ** BigInt(cleanDec.length);
  const num = sign * (BigInt(absInt) * den + BigInt(cleanDec));
  return normalizeRational(num, den);
}

export function addRational(a: Rational, b: Rational): Rational {
  return normalizeRational(a.num * b.den + b.num * a.den, a.den * b.den);
}

export function subtractRational(a: Rational, b: Rational): Rational {
  return normalizeRational(a.num * b.den - b.num * a.den, a.den * b.den);
}

export function rationalToScore(r: Rational): number {
  if (r.den === 0n) return 0;
  return roundScore(Number(r.num) / Number(r.den));
}

export function formatMarkDisplay(value: unknown, fraction?: string | null, fallback: string = '0'): string {
  if (fraction && fraction.trim()) return fraction.trim();
  const parsed = parseMarkExpression(value);
  if (!parsed) return fallback;
  if (parsed.fraction) return parsed.fraction;
  const rounded = Math.round(parsed.value * 10000) / 10000;
  return String(rounded === 0 ? 0 : rounded);
}

function pickPositive(val: unknown): number | undefined {
  const parsed = parseMarkExpression(val);
  return parsed && parsed.value > 0 ? parsed.value : undefined;
}

function pickNonNegative(val: unknown): number | undefined {
  const parsed = parseMarkExpression(val);
  return parsed && parsed.value >= 0 ? parsed.value : undefined;
}

function pickFraction(val: unknown, rawNum?: unknown): string | null | undefined {
  if (typeof val === 'string' && val.trim()) {
    const parsed = parseMarkExpression(val);
    if (parsed?.fraction) return parsed.fraction;
  }
  const parsedNum = parseMarkExpression(rawNum);
  return parsedNum?.fraction;
}

type MarkingSource =
  | (Partial<Question> & {
      positive_marks?: number | string;
      negative_marks?: number | string;
      positive_marks_fraction?: string | null;
      negative_marks_fraction?: string | null;
    })
  | (Partial<Exam> & {
      positive_marks?: number | string;
      negative_marks?: number | string;
      positive_marks_fraction?: string | null;
      negative_marks_fraction?: string | null;
    })
  | Partial<ExamTypeConfig>
  | null
  | undefined;

/**
 * Resolves marking rules in fallback order matching the backend:
 * question -> exam paper -> exam_types category config -> default (+4 / -1).
 */
export function resolveQuestionMarking(
  question?: MarkingSource,
  exam?: MarkingSource,
  examTypeConfig?: Partial<ExamTypeConfig> | null
): QuestionMarking {
  const qAny = question as any;
  const eAny = exam as any;
  const etAny = examTypeConfig as any;

  let positiveMarks = 4;
  let positiveMarksFraction: string | null = null;
  const posCandidates: Array<[unknown, unknown]> = [
    [qAny?.positiveMarks, qAny?.positiveMarksFraction ?? qAny?.positive_marks_fraction],
    [qAny?.positive_marks, qAny?.positive_marks_fraction ?? qAny?.positiveMarksFraction],
    [eAny?.positiveMarks, eAny?.positiveMarksFraction ?? eAny?.positive_marks_fraction],
    [eAny?.positive_marks, eAny?.positive_marks_fraction ?? eAny?.positiveMarksFraction],
    [etAny?.positive_marks, etAny?.positive_marks_fraction],
  ];
  for (const [val, frac] of posCandidates) {
    const resolved = pickPositive(val);
    if (resolved !== undefined) {
      positiveMarks = resolved;
      positiveMarksFraction = pickFraction(frac, val) ?? null;
      break;
    }
  }

  let negativeMarks = 1;
  let negativeMarksFraction: string | null = null;
  const negCandidates: Array<[unknown, unknown]> = [
    [qAny?.negativeMarks, qAny?.negativeMarksFraction ?? qAny?.negative_marks_fraction],
    [qAny?.negative_marks, qAny?.negative_marks_fraction ?? qAny?.negativeMarksFraction],
    [eAny?.negativeMarks, eAny?.negativeMarksFraction ?? eAny?.negative_marks_fraction],
    [eAny?.negative_marks, eAny?.negative_marks_fraction ?? eAny?.negativeMarksFraction],
    [etAny?.negative_marks, etAny?.negative_marks_fraction],
  ];
  for (const [val, frac] of negCandidates) {
    const resolved = pickNonNegative(val);
    if (resolved !== undefined) {
      negativeMarks = resolved;
      negativeMarksFraction = pickFraction(frac, val) ?? null;
      break;
    }
  }

  return { positiveMarks, negativeMarks, positiveMarksFraction, negativeMarksFraction };
}
