import { ExamTypeConfig } from '../types';

export const DEFAULT_EXAM_TYPES: ExamTypeConfig[] = [
  {
    exam_code: 'JEE',
    name: 'JEE Main & Advanced',
    subjects: ['Physics', 'Chemistry', 'Mathematics'],
    duration_seconds: 10800,
    total_questions: 75,
    total_marks: 300,
    positive_marks: 4,
    negative_marks: 1,
    is_active: true
  },
  {
    exam_code: 'NEET',
    name: 'NEET UG',
    subjects: ['Physics', 'Chemistry', 'Biology'],
    duration_seconds: 12000,
    total_questions: 180,
    total_marks: 720,
    positive_marks: 4,
    negative_marks: 1,
    is_active: true
  },
  {
    exam_code: 'CAT',
    name: 'Common Admission Test',
    subjects: ['Quantitative Aptitude', 'DILR', 'VARC'],
    duration_seconds: 7200,
    total_questions: 66,
    total_marks: 198,
    positive_marks: 3,
    negative_marks: 1,
    is_active: true
  },
  {
    exam_code: 'GMAT',
    name: 'GMAT Focus Edition',
    subjects: ['Quantitative', 'Verbal', 'Data Insights'],
    duration_seconds: 8100,
    total_questions: 64,
    total_marks: 805,
    positive_marks: 1,
    negative_marks: 0,
    is_active: true
  },
  {
    exam_code: 'CSAT',
    name: 'UPSC Civil Services Aptitude Test',
    subjects: ['General Studies', 'Analytical Reasoning', 'Reading Comprehension'],
    duration_seconds: 7200,
    total_questions: 80,
    total_marks: 200,
    positive_marks: 2.5,
    negative_marks: 0.83,
    is_active: true
  },
  {
    exam_code: 'SSC',
    name: 'SSC CGL',
    subjects: ['General Intelligence', 'General Awareness', 'Quantitative Aptitude', 'English Comprehension'],
    duration_seconds: 3600,
    total_questions: 100,
    total_marks: 200,
    positive_marks: 2,
    negative_marks: 0.5,
    is_active: true
  }
];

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
  const rawPos = Number(item?.positive_marks ?? item?.positiveMarks);
  const rawNeg = item?.negative_marks ?? item?.negativeMarks;
  const parsedNeg = rawNeg !== undefined && rawNeg !== null && rawNeg !== '' ? Number(rawNeg) : NaN;
  return {
    exam_code: code,
    name: item?.name || item?.title || item?.exam_code || '',
    subjects: subjects.length > 0 ? subjects : (defaultMatch?.subjects || ['Section 1', 'Section 2', 'Section 3']),
    duration_seconds: item?.duration_seconds || item?.durationSeconds || defaultMatch?.duration_seconds || 10800,
    total_questions: item?.total_questions || item?.totalQuestions || defaultMatch?.total_questions || 75,
    total_marks: item?.total_marks || item?.totalMarks || defaultMatch?.total_marks || 300,
    positive_marks: !Number.isNaN(rawPos) && rawPos > 0 ? rawPos : (defaultMatch?.positive_marks ?? 4),
    negative_marks: !Number.isNaN(parsedNeg) && parsedNeg >= 0 ? parsedNeg : (defaultMatch?.negative_marks ?? 1),
    is_active: item?.is_active !== undefined ? Boolean(item.is_active) : true,
  };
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
      if (Array.isArray(data) && data.length > 0) {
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
    console.warn('Could not fetch server-driven /api/v1/exam-types, falling back to discovered & default types:', error);
  }

  return cachedExamTypes || DEFAULT_EXAM_TYPES;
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

  for (const config of configuredTypes) {
    const c = config.exam_code.toUpperCase();
    if (
      code === c ||
      code.startsWith(c + '_') ||
      code.startsWith(c + '-') ||
      code.startsWith(c + ' ') ||
      code.includes(c) ||
      title.startsWith(c) ||
      title.includes(c)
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
  const detected = normalizeExamCategory(exam, configuredTypes).toUpperCase();

  if (detected === target) return true;

  const code = (exam.exam_code || '').trim().toUpperCase();
  const title = (exam.title || '').trim().toUpperCase();
  const cat = (exam.category || '').trim().toUpperCase();

  return cat.includes(target) || code.includes(target) || title.includes(target);
}
