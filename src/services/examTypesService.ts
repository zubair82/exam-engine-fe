import { ExamTypeConfig } from '../types';
import { parseMarkExpression } from '../utils/markingUtils';

export const DEFAULT_EXAM_TYPES: ExamTypeConfig[] = [];

let cachedExamTypes: ExamTypeConfig[] | null = null;
const cachedExamTypeByCode = new Map<string, ExamTypeConfig>();

function parseSubjectsList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((entry) => {
        if (typeof entry === 'string') return entry.trim();
        if (entry && typeof entry === 'object') {
          const obj = entry as Record<string, unknown>;
          return String(obj.subject || obj.name || obj.title || '').trim();
        }
        return '';
      })
      .filter(Boolean);
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        return parseSubjectsList(JSON.parse(trimmed));
      } catch {
        return [];
      }
    }
    return trimmed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function mapExamTypeItem(item: any): ExamTypeConfig {
  const code = String(item?.exam_code || item?.code || item?.id || '').toUpperCase();
  const defaultMatch = DEFAULT_EXAM_TYPES.find((d) => d.exam_code === code);
  const subjects = parseSubjectsList(item?.subjects);
  const parsedPos = parseMarkExpression(item?.positive_marks ?? item?.positiveMarks);
  const parsedNeg = parseMarkExpression(item?.negative_marks ?? item?.negativeMarks);
  const parsedTotalMarks = parseMarkExpression(item?.total_marks ?? item?.totalMarks);
  const posFraction =
    typeof item?.positive_marks_fraction === 'string' && item.positive_marks_fraction.trim()
      ? item.positive_marks_fraction.trim()
      : parsedPos?.fraction ?? null;
  const negFraction =
    typeof item?.negative_marks_fraction === 'string' && item.negative_marks_fraction.trim()
      ? item.negative_marks_fraction.trim()
      : parsedNeg?.fraction ?? null;
  const rawId = item?.id !== undefined && item?.id !== null ? Number(item.id) : defaultMatch?.id;
  const rawParentId =
    item?.parent_id !== undefined && item?.parent_id !== null
      ? Number(item.parent_id)
      : item?.parentId !== undefined && item?.parentId !== null
        ? Number(item.parentId)
        : (defaultMatch?.parent_id ?? null);
  const rawOrder = item?.display_order ?? item?.displayOrder;
  const parsedOrder = rawOrder !== undefined && rawOrder !== null && !Number.isNaN(Number(rawOrder))
    ? Number(rawOrder)
    : (defaultMatch?.display_order ?? 0);

  return {
    id: rawId,
    parent_id: rawParentId,
    exam_code: code,
    name: item?.name || item?.title || item?.exam_code || '',
    subjects: subjects.length > 0 ? subjects : (defaultMatch?.subjects || ['Section 1', 'Section 2', 'Section 3']),
    duration_seconds: item?.duration_seconds || item?.durationSeconds || defaultMatch?.duration_seconds || 10800,
    total_questions: item?.total_questions || item?.totalQuestions || defaultMatch?.total_questions || 75,
    total_marks: parsedTotalMarks && parsedTotalMarks.value > 0 ? parsedTotalMarks.value : (defaultMatch?.total_marks || 300),
    positive_marks: parsedPos && parsedPos.value > 0 ? parsedPos.value : (defaultMatch?.positive_marks ?? 4),
    negative_marks: parsedNeg && parsedNeg.value >= 0 ? parsedNeg.value : (defaultMatch?.negative_marks ?? 1),
    positive_marks_fraction: posFraction,
    negative_marks_fraction: negFraction,
    display_order: parsedOrder,
    is_active: item?.is_active !== undefined ? Boolean(item.is_active) : true,
  };
}

export interface NavbarExamCategory {
  parent: ExamTypeConfig;
  children: ExamTypeConfig[];
}

export function buildExamCategoryTree(configuredTypes: ExamTypeConfig[]): NavbarExamCategory[] {
  const sortByOrder = (a: ExamTypeConfig, b: ExamTypeConfig) =>
    (a.display_order ?? 0) - (b.display_order ?? 0) || (a.id ?? 0) - (b.id ?? 0);

  const rootIds = new Set(
    configuredTypes.filter((t) => t.parent_id == null && t.id != null).map((t) => t.id as number)
  );
  const roots = configuredTypes
    .filter((t) => t.parent_id == null || !rootIds.has(t.parent_id))
    .sort(sortByOrder);

  return roots.map((parent) => {
    const children = parent.id != null
      ? configuredTypes.filter((c) => c.parent_id === parent.id).sort(sortByOrder)
      : [];
    return { parent, children };
  });
}

export async function fetchExamTypes(token?: string | null): Promise<ExamTypeConfig[]> {
  const apiUrl = import.meta.env.VITE_EXAM_API_URL || 'http://localhost:8080';

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${apiUrl}/api/v1/exam-types`, { headers });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        cachedExamTypes = data
          .map(mapExamTypeItem)
          .filter((item) => item.is_active !== false);

        cachedExamTypes.forEach((item) => {
          if (item.exam_code) cachedExamTypeByCode.set(item.exam_code, item);
        });

        return cachedExamTypes;
      }
    }
  } catch (error) {
    console.warn('Could not fetch server-driven /api/v1/exam-types:', error);
  }

  return cachedExamTypes || [];
}

export async function fetchExamTypeByCode(
  examTypeCode: string,
  token?: string | null
): Promise<ExamTypeConfig | null> {
  const cleanCode = (examTypeCode || '').trim().toUpperCase();
  if (!cleanCode) return null;

  const cached = cachedExamTypeByCode.get(cleanCode);
  if (cached && cached.subjects.length > 0) {
    return cached;
  }

  const apiUrl = import.meta.env.VITE_EXAM_API_URL || 'http://localhost:8080';
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${apiUrl}/api/v1/exam-types/${encodeURIComponent(cleanCode)}`, { headers });
    if (res.ok) {
      const json = await res.json();
      const payload = json?.data || json?.exam_type || json;
      if (payload && typeof payload === 'object') {
        const mapped = mapExamTypeItem(payload);
        if (!mapped.exam_code) mapped.exam_code = cleanCode;
        cachedExamTypeByCode.set(cleanCode, mapped);
        cachedExamTypeByCode.set(mapped.exam_code, mapped);
        return mapped;
      }
    }
  } catch (error) {
    console.warn(`Could not fetch /api/v1/exam-types/${cleanCode}:`, error);
  }

  return null;
}

export async function resolveExamTypeConfig(
  examMeta: { category?: string; exam_code?: string; examCode?: string; title?: string; metadata?: any } | null | undefined,
  token?: string | null
): Promise<ExamTypeConfig | null> {
  if (!examMeta) return null;

  let metaObj: Record<string, any> = {};
  if (typeof examMeta.metadata === 'string') {
    try {
      metaObj = JSON.parse(examMeta.metadata) || {};
    } catch {
      metaObj = {};
    }
  } else if (examMeta.metadata && typeof examMeta.metadata === 'object') {
    metaObj = examMeta.metadata;
  }

  const rawCategory = String(examMeta.category || metaObj.category || '').trim().toUpperCase();
  const rawExamCode = String(examMeta.exam_code || examMeta.examCode || metaObj.exam_code || '').trim().toUpperCase();
  const detectedCategory = normalizeExamCategory(
    {
      category: rawCategory || undefined,
      exam_code: rawExamCode || undefined,
      title: examMeta.title,
    },
    cachedExamTypes || DEFAULT_EXAM_TYPES
  ).toUpperCase();

  const candidates = Array.from(
    new Set([rawCategory, detectedCategory, rawExamCode].filter(Boolean))
  );

  for (const candidate of candidates) {
    const config = await fetchExamTypeByCode(candidate, token);
    if (config && config.subjects.length > 0) {
      return config;
    }
  }

  const allTypes = await fetchExamTypes(token);
  const matched = allTypes.find((t) => candidates.includes(t.exam_code.toUpperCase()));
  return matched || null;
}

export function normalizeExamCategory(
  exam: { exam_code?: string; title?: string; category?: string },
  configuredTypes: ExamTypeConfig[] = DEFAULT_EXAM_TYPES
): string {
  const rawCat = (exam.category || '').trim();
  if (rawCat) return rawCat.toUpperCase();

  const code = (exam.exam_code || '').trim().toUpperCase();
  const title = (exam.title || '').trim().toUpperCase();

  // 1. Prefer exact exam_code match first (so JEE_MAIN matches JEE_MAIN before JEE)
  for (const config of configuredTypes) {
    const c = config.exam_code.toUpperCase();
    if (code === c) return c;
  }

  // 2. Match longest exam_code / name prefix or substring next (child sub-exams before parent)
  const bySpecificity = [...configuredTypes].sort(
    (a, b) => b.exam_code.length - a.exam_code.length
  );
  for (const config of bySpecificity) {
    const c = config.exam_code.toUpperCase();
    const spaced = c.replace(/_/g, ' ');
    const nameUpper = (config.name || '').trim().toUpperCase();
    if (
      code.startsWith(c + '_') ||
      code.startsWith(c + '-') ||
      code.startsWith(c + ' ') ||
      code.includes(c) ||
      title.includes(c) ||
      (spaced !== c && title.includes(spaced)) ||
      (nameUpper && config.parent_id != null && title.includes(nameUpper))
    ) {
      return c;
    }
  }

  if (code.includes('_')) return code.split('_')[0];
  if (code.includes('-')) return code.split('-')[0];
  if (code) return code;

  return configuredTypes[0]?.exam_code || 'JEE';
}

export function matchesExamCategory(
  exam: { exam_code?: string; title?: string; category?: string },
  selectedCategory: string,
  configuredTypes: ExamTypeConfig[] = DEFAULT_EXAM_TYPES
): boolean {
  if (!selectedCategory || selectedCategory === 'All') return true;
  const target = selectedCategory.trim().toUpperCase();
  const selectedConfig = configuredTypes.find((t) => t.exam_code.toUpperCase() === target);

  // If selected category is a parent group (e.g. JEE or SSC), match parent code AND any child sub-exam codes
  const childCodes =
    selectedConfig && selectedConfig.parent_id == null && selectedConfig.id != null
      ? configuredTypes
          .filter((c) => c.parent_id === selectedConfig.id)
          .map((c) => c.exam_code.toUpperCase())
      : [];
  const allowedTargets = [target, ...childCodes];

  const detected = normalizeExamCategory(exam, configuredTypes).toUpperCase();
  if (allowedTargets.includes(detected)) return true;

  const code = (exam.exam_code || '').trim().toUpperCase();
  const title = (exam.title || '').trim().toUpperCase();
  const cat = (exam.category || '').trim().toUpperCase();

  for (const allowed of allowedTargets) {
    const spaced = allowed.replace(/_/g, ' ');
    if (
      cat === allowed ||
      code === allowed ||
      cat.includes(allowed) ||
      code.includes(allowed) ||
      title.includes(allowed) ||
      (spaced !== allowed && title.includes(spaced))
    ) {
      return true;
    }
  }

  return false;
}
