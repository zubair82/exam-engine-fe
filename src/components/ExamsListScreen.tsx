import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import ThemeToggle from './ThemeToggle';
import ExamSimulaLogo from './Logo';
import PromoBanner from './PromoBanner';
import DefaultBanner from './DefaultBanner';
import { getExamMetadata } from '../data/examMetadata';
import { ExamTypeConfig, TutorData } from '../types';
import { fetchExamTypes, matchesExamCategory, normalizeExamCategory, buildExamCategoryTree, DEFAULT_EXAM_TYPES } from '../services/examTypesService';
import { useRazorpayCheckout } from '../hooks/useRazorpayCheckout';
import { extractExamDurationSeconds, formatDurationFriendly } from '../utils/durationUtils';

interface ExamsListScreenProps {
  onStartExam: (paperId: number) => void;
  onViewReport: (paperId: number) => void;
}

export interface ExamItem {
  id: string;
  title: string;
  raw_title?: string;
  paper_id: number;
  total_questions: number;
  duration_seconds: number;
  status: string;
  exam_code?: string;
  category?: string;
  subject?: string;
  metadata?: Record<string, any>;
  paper_type?: string;
  display_name?: string;
  bio?: string;
  banner_url?: string;
  teacher_id?: string;
  teacher_slug?: string;
  referral_code?: string;
  price_paise?: number;
  is_free?: boolean;
  is_purchased?: boolean;
  positive_marks?: number;
  negative_marks?: number;
  positive_marks_fraction?: string | null;
  negative_marks_fraction?: string | null;
  has_negative_marking?: boolean;
}

/**
 * Categorize exam paper into one of the three tabs:
 * 'Full Mocks' | 'Subject Tests' | 'Previous Year Papers'
 * Matches metadata.paper_type case-insensitively, with fallback heuristics for title/code.
 */
export function getExamPaperType(exam: ExamItem): 'Full Mocks' | 'Subject Tests' | 'Previous Year Papers' {
  const rawType = (exam.paper_type || '').toLowerCase().trim();

  if (rawType) {
    if (
      rawType === 'full mock' ||
      rawType === 'full mocks' ||
      rawType === 'full_mock' ||
      rawType === 'full-mock' ||
      rawType.includes('full mock')
    ) {
      return 'Full Mocks';
    }
    if (
      rawType === 'subject test' ||
      rawType === 'subject tests' ||
      rawType === 'subject_test' ||
      rawType === 'subject-test' ||
      rawType.includes('subject test') ||
      rawType === 'subject'
    ) {
      return 'Subject Tests';
    }
    if (
      rawType === 'previous year paper' ||
      rawType === 'previous year papers' ||
      rawType === 'previous tear paper' ||
      rawType === 'previous tear papers' ||
      rawType === 'previous year' ||
      rawType === 'previous tear' ||
      rawType === 'previous_year_paper' ||
      rawType === 'previous-year-paper' ||
      rawType.includes('previous year') ||
      rawType.includes('previous tear') ||
      rawType === 'pyq' ||
      rawType.includes('pyq')
    ) {
      return 'Previous Year Papers';
    }
  }

  // Fallback heuristics when paper_type metadata is not provided
  const title = (exam.title || '').toLowerCase();
  const rawTitle = (exam.raw_title || '').toLowerCase();
  const code = (exam.exam_code || '').toLowerCase();
  const combined = `${title} ${rawTitle} ${code}`;

  if (
    combined.includes('pyq') ||
    combined.includes('previous year') ||
    combined.includes('previous-year') ||
    combined.includes('prev year') ||
    combined.includes('previous') ||
    combined.includes('previous tear') ||
    /\b20\d\d\b/.test(combined)
  ) {
    return 'Previous Year Papers';
  }

  if (
    combined.includes('subject test') ||
    combined.includes('chapter test') ||
    combined.includes('chapter') ||
    combined.includes('part test') ||
    combined.includes('sectional') ||
    combined.includes('topic test')
  ) {
    return 'Subject Tests';
  }

  return 'Full Mocks';
}

export default function ExamsListScreen({ onStartExam, onViewReport }: ExamsListScreenProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { token, logout, user } = useAuth();
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Referral URL and storage state
  const urlTeacher = searchParams.get('teacher') || '';
  const urlRef = searchParams.get('ref') || '';
  const viewParam = searchParams.get('view'); // 'teacher' | 'all'

  const storedTeacher = localStorage.getItem('referral_teacher') || sessionStorage.getItem('referral_teacher') || '';
  const storedRef = localStorage.getItem('referral_code') || sessionStorage.getItem('referral_code') || '';

  const teacherSlug = urlTeacher || storedTeacher;
  const refCode = urlRef || storedRef;

  // The option button will be available only when localStorage or URL has some referral value.
  const hasReferral = Boolean(teacherSlug || refCode);

  // Resolved teacher details from referral code
  const [referredTeacher, setReferredTeacher] = useState<{ teacher_id: string; display_name: string; banner_url?: string } | null>(null);
  const [viewOverride, setViewOverride] = useState<'teacher' | 'all' | null>(null);

  const { buyPaper, isCheckingOut, activePaperId } = useRazorpayCheckout({
    onSuccess: (_, paperId) => {
      setExams(prev => prev.map(ex => ex.paper_id === paperId ? { ...ex, is_purchased: true } : ex));
    }
  });

  useEffect(() => {
    if (urlRef || urlTeacher) {
      setViewOverride('teacher');
    }
  }, [urlRef, urlTeacher]);

  useEffect(() => {
    if (urlRef) {
      const existingRef = localStorage.getItem('referral_code');
      if (existingRef && existingRef !== urlRef) {
        localStorage.removeItem('referral_teacher');
        sessionStorage.removeItem('referral_teacher');
      }
      localStorage.setItem('referral_code', urlRef);
      sessionStorage.setItem('referral_code', urlRef);
      if (!urlTeacher) {
        localStorage.removeItem('referral_teacher');
        sessionStorage.removeItem('referral_teacher');
      }
    }
    if (urlTeacher) {
      localStorage.setItem('referral_teacher', urlTeacher);
      sessionStorage.setItem('referral_teacher', urlTeacher);
    }
  }, [urlRef, urlTeacher]);

  useEffect(() => {
    if (!refCode) return;
    fetch(`${import.meta.env.VITE_EXAM_API_URL || 'http://localhost:8080'}/api/v1/teacher/referral/${refCode}`)
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data) {
          const resolvedId = String(data.teacher_id || data.teacherId || data.id || data.user_id || '').trim();
          const resolvedName = String(data.display_name || data.displayName || data.name || '').trim();
          const resolvedBanner = String(data.banner_url || data.bannerUrl || '').trim();
          if (resolvedId || resolvedName) {
            setReferredTeacher({
              teacher_id: resolvedId,
              display_name: resolvedName,
              banner_url: resolvedBanner
            });
            if (resolvedName) {
              const cleanSlug = resolvedName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
              localStorage.setItem('referral_teacher', cleanSlug);
              sessionStorage.setItem('referral_teacher', cleanSlug);
            }
          }
        }
      })
      .catch(err => console.error("Failed to resolve teacher by referral code:", err));
  }, [refCode]);

  // Active view:
  // - If viewOverride is explicitly set via user toggle, honor it.
  // - If 'view' param is explicitly 'all', show 'all'.
  // - If 'view' param is explicitly 'teacher', show 'teacher'.
  // - If URL has referral params (?ref= or ?teacher=), default to 'teacher'.
  // - If URL does not have referral params (e.g. redirected to /question-papers on Explore All), show 'all'.
  const activeView: 'teacher' | 'all' = useMemo(() => {
    if (!hasReferral) return 'all';
    if (viewOverride) return viewOverride;
    if (viewParam === 'all') return 'all';
    if (viewParam === 'teacher') return 'teacher';
    if (urlRef || urlTeacher) return 'teacher';
    return 'all';
  }, [hasReferral, viewOverride, viewParam, urlRef, urlTeacher]);

  const handleToggleView = (newView: 'teacher' | 'all') => {
    setViewOverride(newView);
    if (newView === 'all') {
      // Clear referral query parameters and redirect cleanly to all marketplace exam papers
      navigate(location.pathname, { replace: true });
    } else {
      const targetRef = urlRef || storedRef;
      const targetTeacher = urlTeacher || (referredTeacher?.display_name ? referredTeacher.display_name.toLowerCase().replace(/[^a-z0-9]+/g, '-') : storedTeacher);
      const nextParams = new URLSearchParams();
      if (targetRef) nextParams.set('ref', targetRef);
      if (targetTeacher) nextParams.set('teacher', targetTeacher);
      navigate(`${location.pathname}?${nextParams.toString()}`, { replace: true });
    }
    setCurrentPage(1);
    setStatusFilter('All Tests');
    setSearchQuery('');
    setSelectedSubjects([]);
    setSelectedTutor(null);
  };

  const [examTypes, setExamTypes] = useState<ExamTypeConfig[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>('JEE');
  const [hoveredNavCode, setHoveredNavCode] = useState<string | null>(null);
  const hoverCloseTimerRef = useRef<number | null>(null);
  const [activeTab, setActiveTab] = useState<'Full Mocks' | 'Subject Tests' | 'Previous Year Papers'>('Full Mocks');

  const handleSelectCategory = (code: string) => {
    setActiveCategory(code);
    setSelectedSubjects([]);
    setCurrentPage(1);
    setHoveredNavCode(null);
  };

  const handleNavMouseEnter = (code: string) => {
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
    setHoveredNavCode(code);
  };

  const handleNavMouseLeave = () => {
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
    }
    hoverCloseTimerRef.current = window.setTimeout(() => {
      setHoveredNavCode(null);
    }, 140);
  };

  useEffect(() => {
    return () => {
      if (hoverCloseTimerRef.current !== null) {
        window.clearTimeout(hoverCloseTimerRef.current);
      }
    };
  }, []);
  const [statusFilter, setStatusFilter] = useState('All Tests');
  const [sortBy, setSortBy] = useState<'Latest First' | 'Difficulty: High to Low' | 'Difficulty: Low to High' | 'Title (A-Z)'>('Latest First');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Selected tutor filter (can be set via query param ?tutor= or by clicking tutor filter)
  const tutorParam = searchParams.get('tutor');
  const [selectedTutor, setSelectedTutor] = useState<string | null>(tutorParam || null);

  useEffect(() => {
    const param = searchParams.get('tutor');
    setSelectedTutor(param || null);
  }, [searchParams]);

  const handleSelectTutor = (tutorId: string | null) => {
    setSelectedTutor(tutorId);
    setCurrentPage(1);
    const nextParams = new URLSearchParams(searchParams);
    if (tutorId) {
      nextParams.set('tutor', tutorId);
    } else {
      nextParams.delete('tutor');
    }
    setSearchParams(nextParams, { replace: true });
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // 1. Fetch server-driven exam types and mock test papers concurrently
  useEffect(() => {
    const loadData = async () => {
      if (!token) return;
      try {
        setLoading(true);
        const [typesData, examsRes] = await Promise.all([
          fetchExamTypes(token),
          fetch(`${import.meta.env.VITE_EXAM_API_URL || 'http://localhost:8080'}/api/v1/exams`, {
            headers: { 'Authorization': `Bearer ${token}` }
          }).then(r => r.ok ? r.json() : []).catch(() => [])
        ]);

        // Map exams
        const mappedExams: ExamItem[] = Array.isArray(examsRes) ? examsRes.map((e: any) => {
          const rawTitle = e.title || e.exam_code || `Mock Test ${e.paper_id}`;
          const displayName = (e.display_name || e.displayName || '').trim();
          const title = displayName && !rawTitle.toLowerCase().includes(`by ${displayName.toLowerCase()}`)
            ? `${rawTitle} by ${displayName}`
            : rawTitle;
          const isFree = e.is_free !== undefined ? Boolean(e.is_free) : (!e.price_paise && !e.price);
          const isPurchased = Boolean(e.is_purchased || e.purchased || e.has_access);
          const pricePaise = e.price_paise ?? (e.price ? e.price * 100 : 0);

          // Extract metadata and paper_type
          let metadataObj: Record<string, any> = {};
          if (e.metadata) {
            if (typeof e.metadata === 'string') {
              try {
                metadataObj = JSON.parse(e.metadata);
              } catch {
                metadataObj = {};
              }
            } else if (typeof e.metadata === 'object') {
              metadataObj = e.metadata;
            }
          } else if (e.paper_metadata) {
            if (typeof e.paper_metadata === 'string') {
              try {
                metadataObj = JSON.parse(e.paper_metadata);
              } catch {
                metadataObj = {};
              }
            } else if (typeof e.paper_metadata === 'object') {
              metadataObj = e.paper_metadata;
            }
          }

          const paperType = (
            metadataObj.paper_type ||
            metadataObj.paperType ||
            metadataObj.type ||
            e.paper_type ||
            e.paperType ||
            ''
          ).toString().trim();

          const paperIdNum = Number(e.paper_id ?? e.id ?? e.paperId) || 0;
          const bannerUrl = (
            e.banner_url ||
            e.bannerUrl ||
            metadataObj.banner_url ||
            metadataObj.bannerUrl ||
            ''
          ).toString().trim();

          const rawTeacherId = (
            e.teacher_id ||
            e.teacherId ||
            e.creator_id ||
            e.creatorId ||
            e.user_id ||
            e.userId ||
            e.author_id ||
            e.authorId ||
            metadataObj.teacher_id ||
            metadataObj.teacherId ||
            metadataObj.creator_id ||
            metadataObj.creatorId ||
            metadataObj.user_id ||
            metadataObj.userId ||
            metadataObj.author_id ||
            metadataObj.authorId ||
            ''
          ).toString().trim();

          const rawTeacherSlug = (
            e.teacher_slug ||
            e.teacherSlug ||
            metadataObj.teacher_slug ||
            metadataObj.teacherSlug ||
            ''
          ).toString().trim();

          const rawReferralCode = (
            e.referral_code ||
            e.referralCode ||
            metadataObj.referral_code ||
            metadataObj.referralCode ||
            ''
          ).toString().trim();

          const rawExamCode = (
            e.exam_code ||
            e.examCode ||
            metadataObj.exam_code ||
            metadataObj.examCode ||
            ''
          ).toString().trim();

          return {
            id: String(paperIdNum),
            title,
            raw_title: rawTitle,
            paper_id: paperIdNum,
            total_questions: e.total_questions || 75,
            duration_seconds: extractExamDurationSeconds(e, 10800),
            status: e.status || 'Unattempted',
            exam_code: rawExamCode,
            category: e.category || '',
            subject: e.subject || '',
            metadata: metadataObj,
            paper_type: paperType,
            display_name: displayName,
            bio: e.bio || '',
            banner_url: bannerUrl,
            teacher_id: rawTeacherId,
            teacher_slug: rawTeacherSlug,
            referral_code: rawReferralCode,
            price_paise: pricePaise,
            is_free: isFree,
            is_purchased: isPurchased,
            positive_marks: e.positive_marks !== undefined ? Number(e.positive_marks) : undefined,
            negative_marks: e.negative_marks !== undefined ? Number(e.negative_marks) : undefined,
            positive_marks_fraction: e.positive_marks_fraction ?? null,
            negative_marks_fraction: e.negative_marks_fraction ?? null,
            has_negative_marking: e.has_negative_marking
          };
        }) : [];

        // Deduplicate exams by paper_id to prevent any duplicate card rendering
        const seenIds = new Set<number>();
        const uniqueExams = mappedExams.filter(exam => {
          if (seenIds.has(exam.paper_id)) return false;
          seenIds.add(exam.paper_id);
          return true;
        });

        setExams(uniqueExams);

        setExamTypes(typesData);

        // Ensure activeCategory exists in table-driven exam types
        if (typesData.length > 0 && !typesData.some(t => t.exam_code.toUpperCase() === activeCategory.toUpperCase())) {
          setActiveCategory(typesData[0].exam_code);
        }
      } catch (error) {
        console.error("Error loading exam list & types:", error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [token]);

  // Current active exam type config & hierarchy tree
  const examCategoryTree = useMemo(() => buildExamCategoryTree(examTypes), [examTypes]);

  const activeTreeGroup = useMemo(() => {
    const target = activeCategory.toUpperCase();
    return (
      examCategoryTree.find(
        (group) =>
          group.parent.exam_code.toUpperCase() === target ||
          group.children.some((c) => c.exam_code.toUpperCase() === target)
      ) || examCategoryTree[0]
    );
  }, [examCategoryTree, activeCategory]);

  const currentExamType = useMemo(() => {
    return examTypes.find(t => t.exam_code.toUpperCase() === activeCategory.toUpperCase()) || examTypes[0] || null;
  }, [examTypes, activeCategory]);

  // Dynamic subjects from server-driven config
  const availableSubjects = useMemo(() => {
    if (currentExamType && Array.isArray(currentExamType.subjects) && currentExamType.subjects.length > 0) {
      return currentExamType.subjects;
    }
    return [];
  }, [currentExamType]);

  // Derive teacher display name
  const formattedTeacherName = useMemo(() => {
    if (referredTeacher?.display_name) {
      return referredTeacher.display_name;
    }
    if (teacherSlug) {
      return teacherSlug
        .split(/[-_]/)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
    }
    return 'Teacher';
  }, [referredTeacher, teacherSlug]);

  // Check if an exam belongs to the referred teacher by comparing teacher_id, display_name, or slug
  const isExamByReferredTeacher = (exam: ExamItem): boolean => {
    if (!hasReferral) return true;

    // 1. If we have the referred teacher's teacher_id resolved from the referral code
    if (referredTeacher?.teacher_id) {
      const cleanReferredId = String(referredTeacher.teacher_id).replace(/-/g, '').toLowerCase().trim();

      // If the paper has a teacher_id, this is the definitive authority
      if (exam.teacher_id) {
        const cleanPaperTeacherId = String(exam.teacher_id).replace(/-/g, '').toLowerCase().trim();
        return cleanPaperTeacherId === cleanReferredId;
      }

      // If the paper does NOT have a teacher_id, check referral_code
      if (refCode && exam.referral_code) {
        return exam.referral_code.trim().toLowerCase() === refCode.trim().toLowerCase();
      }

      // If the paper does NOT have a teacher_id, match display_name if both exist
      if (referredTeacher.display_name && exam.display_name) {
        return exam.display_name.trim().toLowerCase() === referredTeacher.display_name.trim().toLowerCase();
      }

      return false;
    }

    // 2. If we have a referral code but teacher_id resolution hasn't finished or returned an empty ID
    if (refCode) {
      if (exam.referral_code && exam.referral_code.trim().toLowerCase() === refCode.trim().toLowerCase()) {
        return true;
      }
      if (referredTeacher?.display_name && exam.display_name) {
        return exam.display_name.trim().toLowerCase() === referredTeacher.display_name.trim().toLowerCase();
      }
      if (urlTeacher) {
        const cleanSlug = urlTeacher.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
        if (exam.teacher_slug && exam.teacher_slug.trim().toLowerCase() === cleanSlug) return true;
        if (exam.display_name) {
          const slugFromName = exam.display_name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
          if (slugFromName === cleanSlug) return true;
        }
      }
      return false;
    }

    // 3. Fallback to teacherSlug if only teacher slug is present
    if (teacherSlug) {
      const cleanSlug = teacherSlug.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (exam.teacher_slug && exam.teacher_slug.trim().toLowerCase() === cleanSlug) {
        return true;
      }
      if (exam.display_name) {
        const slugFromName = exam.display_name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
        if (slugFromName === cleanSlug) return true;
      }
      return false;
    }

    return false;
  };

  // Count of teacher-specific exams in the current category
  const teacherExamsCount = useMemo(() => {
    return exams.filter(e => isExamByReferredTeacher(e) && matchesExamCategory(e, activeCategory, examTypes)).length;
  }, [exams, activeCategory, examTypes, referredTeacher, hasReferral, teacherSlug, refCode]);

  // Dynamically extract unique tutors from loaded exams - NO hardcoded tutors
  const availableTutors = useMemo<TutorData[]>(() => {
    const tutorMap = new Map<string, TutorData>();

    exams.forEach(exam => {
      const displayName = (exam.display_name || '').trim();
      const rawId = exam.teacher_id || exam.teacher_slug || (displayName ? displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-') : '');
      if (!displayName && !rawId) return;

      const id = rawId || displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (!tutorMap.has(id)) {
        tutorMap.set(id, {
          id,
          name: displayName || 'Educator',
          tagline: exam.bio || `Educator on ExamSimula`,
          banner_url: exam.banner_url || '',
          avatar_url: ''
        });
      } else {
        const existing = tutorMap.get(id)!;
        if (!existing.banner_url && exam.banner_url) {
          existing.banner_url = exam.banner_url;
        }
        if (!existing.name && displayName) {
          existing.name = displayName;
        }
      }
    });

    if (referredTeacher?.display_name) {
      const rawId = referredTeacher.teacher_id || referredTeacher.display_name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (!tutorMap.has(rawId)) {
        tutorMap.set(rawId, {
          id: rawId,
          name: referredTeacher.display_name,
          tagline: `Educator on ExamSimula`,
          banner_url: referredTeacher.banner_url || '',
          avatar_url: ''
        });
      }
    }

    return Array.from(tutorMap.values());
  }, [exams, referredTeacher]);

  // Check if an exam belongs to a specific tutor
  const isExamByTutor = (exam: ExamItem, tutorId: string): boolean => {
    if (!tutorId) return true;
    const cleanTutorId = tutorId.toLowerCase().trim();

    if (exam.teacher_id) {
      const cleanExamTeacherId = String(exam.teacher_id).replace(/-/g, '').toLowerCase().trim();
      if (cleanExamTeacherId === cleanTutorId.replace(/-/g, '') || String(exam.teacher_id).toLowerCase().trim() === cleanTutorId) {
        return true;
      }
    }
    if (exam.teacher_slug && exam.teacher_slug.toLowerCase().trim() === cleanTutorId) {
      return true;
    }
    if (exam.display_name) {
      const slugFromName = exam.display_name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (slugFromName === cleanTutorId || exam.display_name.trim().toLowerCase() === cleanTutorId) {
        return true;
      }
    }
    return false;
  };

  // Active tutor for dynamic banner display:
  // Condition 1: All Marketplace selected / ExamSimula -> returns null, which triggers <DefaultBanner />
  // Condition 2: Specific tutor selected via filter OR active referral session -> returns tutor info, which triggers <PromoBanner />
  const activeTutor = useMemo<{ name: string; banner_url?: string } | null>(() => {
    const apiBase = import.meta.env.VITE_EXAM_API_URL || 'http://localhost:8080';

    if (selectedTutor) {
      const found = availableTutors.find(t => t.id === selectedTutor);
      const tutorExam = exams.find(e => isExamByTutor(e, selectedTutor) && e.teacher_id);
      const tutorId = tutorExam?.teacher_id || found?.id || selectedTutor;
      const bannerUrl = found?.banner_url || (tutorId ? `${apiBase}/api/v1/exam/banner/${tutorId}` : undefined);
      return {
        name: found?.name || 'Educator',
        banner_url: bannerUrl
      };
    }

    if (hasReferral && activeView === 'teacher') {
      const teacherId = referredTeacher?.teacher_id || exams.find(e => isExamByReferredTeacher(e) && e.teacher_id)?.teacher_id;
      const examWithBanner = exams.find(e => isExamByReferredTeacher(e) && Boolean(e.banner_url));
      const apiBannerUrl = teacherId ? `${apiBase}/api/v1/exam/banner/${teacherId}` : undefined;
      const bannerUrl = referredTeacher?.banner_url || examWithBanner?.banner_url || apiBannerUrl;

      return {
        name: formattedTeacherName,
        banner_url: bannerUrl
      };
    }

    return null;
  }, [selectedTutor, availableTutors, hasReferral, activeView, referredTeacher, formattedTeacherName, exams]);

  // Auto-switch to category and tab containing exams if currently empty
  useEffect(() => {
    if (exams.length === 0) return;

    if (hasReferral && activeView === 'teacher') {
      const teacherExams = exams.filter(e => isExamByReferredTeacher(e));
      if (teacherExams.length > 0) {
        // 1. Resolve category: ensure activeCategory has teacher's exams
        let targetCategory = activeCategory;
        const hasExamsInCurrentCat = teacherExams.some(e => matchesExamCategory(e, activeCategory, examTypes));
        if (!hasExamsInCurrentCat) {
          for (const type of examTypes) {
            if (teacherExams.some(e => matchesExamCategory(e, type.exam_code, examTypes))) {
              targetCategory = type.exam_code;
              setActiveCategory(targetCategory);
              break;
            }
          }
        }

        // 2. Resolve tab: ensure activeTab has teacher's exams in targetCategory
        const examsInCat = teacherExams.filter(e => matchesExamCategory(e, targetCategory, examTypes));
        const hasExamsInCurrentTab = examsInCat.some(e => getExamPaperType(e) === activeTab);
        if (!hasExamsInCurrentTab && examsInCat.length > 0) {
          const tabOrder: ('Full Mocks' | 'Subject Tests' | 'Previous Year Papers')[] = ['Full Mocks', 'Subject Tests', 'Previous Year Papers'];
          for (const tab of tabOrder) {
            if (examsInCat.some(e => getExamPaperType(e) === tab)) {
              setActiveTab(tab);
              break;
            }
          }
        }
      }
    } else if (activeView === 'all') {
      // In explore all mode, if activeCategory has 0 exams in activeTab, switch to a tab with exams
      const allInCat = exams.filter(e => matchesExamCategory(e, activeCategory, examTypes));
      if (allInCat.length > 0) {
        const hasExamsInCurrentTab = allInCat.some(e => getExamPaperType(e) === activeTab);
        if (!hasExamsInCurrentTab) {
          const tabOrder: ('Full Mocks' | 'Subject Tests' | 'Previous Year Papers')[] = ['Full Mocks', 'Subject Tests', 'Previous Year Papers'];
          for (const tab of tabOrder) {
            if (allInCat.some(e => getExamPaperType(e) === tab)) {
              setActiveTab(tab);
              break;
            }
          }
        }
      }
    }
  }, [exams, referredTeacher, hasReferral, activeView, activeCategory, examTypes]);

  // Reset pagination on filter or view changes
  useEffect(() => {
    setCurrentPage(1);
    setSelectedSubjects([]);
  }, [activeCategory, searchQuery, statusFilter, activeTab, activeView, selectedTutor]);

  // Filtered exams
  const filteredExams = useMemo(() => {
    return exams.filter((exam) => {
      // 0. Teacher Referral View Filter (compares exam_paper teacher_id with referral teacher_id)
      if (hasReferral && activeView === 'teacher') {
        if (!isExamByReferredTeacher(exam)) {
          return false;
        }
      }

      // 0.1 Tutor filter (from sidebar selection)
      if (selectedTutor && !isExamByTutor(exam, selectedTutor)) {
        return false;
      }

      // 1. Server-driven Category match (case-insensitive)
      if (!matchesExamCategory(exam, activeCategory, examTypes)) {
        return false;
      }

      // 2. Status filter
      if (statusFilter !== 'All Tests') {
        const examStatus = (exam.status || '').toLowerCase();
        const targetStatus = statusFilter.toLowerCase();
        if (examStatus !== targetStatus) {
          return false;
        }
      }

      // 3. Tab filter (Mock Type: Full Mocks / Subject Tests / Previous Year Papers)
      const paperCategory = getExamPaperType(exam);
      if (activeTab === 'Full Mocks' && paperCategory !== 'Full Mocks') {
        return false;
      }
      if (activeTab === 'Subject Tests' && paperCategory !== 'Subject Tests') {
        return false;
      }
      if (activeTab === 'Previous Year Papers' && paperCategory !== 'Previous Year Papers') {
        return false;
      }

      // 4. Subject filter (if subjects selected)
      if (selectedSubjects.length > 0) {
        const examSubj = (exam.subject || '').toLowerCase();
        const examTitle = exam.title.toLowerCase();
        const hasMatchingSubject = selectedSubjects.some(s =>
          examSubj.includes(s.toLowerCase()) || examTitle.includes(s.toLowerCase())
        );
        if (!hasMatchingSubject && examSubj !== '') return false;
      }

      // 5. Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const titleMatch = exam.title.toLowerCase().includes(q);
        const codeMatch = (exam.exam_code || '').toLowerCase().includes(q);
        const subjectMatch = (exam.subject || '').toLowerCase().includes(q);
        if (!titleMatch && !codeMatch && !subjectMatch) {
          return false;
        }
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'Title (A-Z)') {
        return a.title.localeCompare(b.title);
      }
      if (sortBy === 'Difficulty: High to Low') {
        return b.total_questions - a.total_questions;
      }
      if (sortBy === 'Difficulty: Low to High') {
        return a.total_questions - b.total_questions;
      }
      return b.paper_id - a.paper_id;
    });
  }, [exams, activeCategory, examTypes, statusFilter, activeTab, selectedSubjects, searchQuery, sortBy, hasReferral, activeView, teacherSlug, refCode, referredTeacher, selectedTutor]);

  const totalPages = Math.ceil(filteredExams.length / itemsPerPage) || 1;
  const paginatedExams = filteredExams.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const getCategoryCount = (categoryCode: string) => {
    return exams.filter(e => {
      if (hasReferral && activeView === 'teacher' && !isExamByReferredTeacher(e)) return false;
      if (selectedTutor && !isExamByTutor(e, selectedTutor)) return false;
      return matchesExamCategory(e, categoryCode, examTypes);
    }).length;
  };

  return (
    <div className="bg-slate-50 dark:bg-[#1a1e29] text-slate-900 dark:text-slate-100 font-sans min-h-screen transition-colors duration-200">
      {/* Top Navigation Bar */}
      <header className="bg-white dark:bg-[#222736] border-b border-slate-200 dark:border-slate-700/60 w-full h-16 fixed top-0 z-50 transition-colors duration-200">
        <div className="flex justify-between items-center w-full px-4 md:px-8 max-w-[1440px] mx-auto h-full">
          <div className="flex items-center gap-6 md:gap-8 min-w-0">
            <span
              className="text-xl font-bold text-blue-900 dark:text-blue-400 cursor-pointer shrink-0 flex items-center gap-2"
              onClick={() => navigate('/dashboard')}
            >
              <ExamSimulaLogo size={28} />
              ExamSimula
            </span>

            {/* Server-Driven Exam Category Tabs with Sub-Exam Hover Menus */}
            <nav className="hidden md:flex items-center gap-4 lg:gap-6 overflow-visible py-2">
              {examCategoryTree.map(({ parent, children }) => {
                const isParentSelected = activeCategory.toUpperCase() === parent.exam_code.toUpperCase();
                const activeChild = children.find(
                  (c) => c.exam_code.toUpperCase() === activeCategory.toUpperCase()
                );
                const isHighlighted = isParentSelected || Boolean(activeChild);
                const count = getCategoryCount(parent.exam_code);
                const isDropdownOpen = hoveredNavCode === parent.exam_code && children.length > 0;

                return (
                  <div
                    key={parent.exam_code}
                    className="relative flex items-center"
                    onMouseEnter={() => children.length > 0 && handleNavMouseEnter(parent.exam_code)}
                    onMouseLeave={() => children.length > 0 && handleNavMouseLeave()}
                  >
                    <button
                      onClick={() => handleSelectCategory(parent.exam_code)}
                      className={`pb-1 text-sm font-semibold transition-all whitespace-nowrap cursor-pointer relative flex items-center gap-1.5 ${isHighlighted
                        ? 'text-blue-900 dark:text-blue-400 border-b-2 border-blue-900 dark:border-blue-500 font-bold'
                        : 'text-slate-500 dark:text-slate-400 hover:text-blue-900 dark:hover:text-blue-300'
                        }`}
                      title={parent.name}
                      aria-expanded={children.length > 0 ? isDropdownOpen : undefined}
                    >
                      <span>{parent.exam_code}</span>
                      {activeChild && (
                        <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded-md">
                          {activeChild.name.replace(new RegExp(`^${parent.exam_code}\\s*`, 'i'), '').trim() || activeChild.name}
                        </span>
                      )}
                      {count > 0 && (
                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${isHighlighted
                          ? 'bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300'
                          : 'bg-slate-100 dark:bg-[#1e2330] text-slate-500 dark:text-slate-400'
                          }`}>
                          {count}
                        </span>
                      )}
                      {children.length > 0 && (
                        <span
                          className={`material-symbols-outlined transition-transform duration-150 ${isDropdownOpen ? 'rotate-180 text-blue-700 dark:text-blue-300' : 'opacity-70'}`}
                          style={{ fontSize: '16px' }}
                        >
                          expand_more
                        </span>
                      )}
                    </button>

                    {isDropdownOpen && (
                      <div
                        className="absolute left-0 top-full pt-2 z-50"
                        onMouseEnter={() => handleNavMouseEnter(parent.exam_code)}
                        onMouseLeave={handleNavMouseLeave}
                      >
                        <div className="w-64 bg-white dark:bg-[#252b3b] rounded-xl shadow-xl border border-slate-200 dark:border-slate-700/80 py-2">
                          <button
                            onClick={() => handleSelectCategory(parent.exam_code)}
                            className={`w-full px-4 py-2.5 text-left flex items-center justify-between transition-colors cursor-pointer ${isParentSelected
                              ? 'bg-blue-50/90 dark:bg-blue-950/50 text-blue-900 dark:text-blue-300'
                              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#2d3448]'
                              }`}
                          >
                            <div>
                              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400">
                                All {parent.exam_code} Exams
                              </p>
                              <p className="text-sm font-semibold mt-0.5">{parent.name}</p>
                            </div>
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-[#1e2330] text-slate-600 dark:text-slate-300">
                              {count}
                            </span>
                          </button>

                          <div className="my-1.5 border-t border-slate-100 dark:border-slate-700/60" />

                          <div className="space-y-0.5 px-1.5">
                            {children.map((child) => {
                              const isChildSelected = activeCategory.toUpperCase() === child.exam_code.toUpperCase();
                              const childCount = getCategoryCount(child.exam_code);
                              return (
                                <button
                                  key={child.exam_code}
                                  onClick={() => handleSelectCategory(child.exam_code)}
                                  className={`w-full px-3 py-2 rounded-lg text-left flex items-center justify-between transition-colors cursor-pointer ${isChildSelected
                                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-300'
                                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#2d3448]'
                                    }`}
                                >
                                  <div className="min-w-0 pr-2">
                                    <p className={`text-sm truncate ${isChildSelected ? 'font-bold' : 'font-medium'}`}>
                                      {child.name}
                                    </p>
                                    {(child.total_questions || child.total_marks) && (
                                      <p className="text-[11px] text-slate-400 dark:text-slate-400 truncate">
                                        {child.total_questions ? `${child.total_questions} Qs` : ''}
                                        {child.total_questions && child.total_marks ? ' • ' : ''}
                                        {child.total_marks ? `${child.total_marks} Marks` : ''}
                                      </p>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {childCount > 0 && (
                                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${isChildSelected
                                        ? 'bg-blue-100 dark:bg-blue-900/70 text-blue-800 dark:text-blue-200'
                                        : 'bg-slate-100 dark:bg-[#1e2330] text-slate-500 dark:text-slate-400'
                                        }`}>
                                        {childCount}
                                      </span>
                                    )}
                                    {isChildSelected && (
                                      <span className="material-symbols-outlined text-blue-700 dark:text-blue-400" style={{ fontSize: '16px' }}>
                                        check
                                      </span>
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Realtime Search Bar */}
            <div className={`hidden sm:flex items-center bg-slate-50 dark:bg-[#1a1e29] px-4 py-1.5 rounded-full border transition-all ${isSearchFocused ? 'ring-2 ring-blue-500/20 border-blue-500 dark:border-blue-500' : 'border-slate-300 dark:border-slate-700'}`}>
              <span className="material-symbols-outlined text-slate-400 mr-2" style={{ fontSize: '18px' }}>search</span>
              <input
                className="bg-transparent border-none focus:ring-0 text-sm w-36 lg:w-48 outline-none text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-400"
                placeholder={`Search ${currentExamType?.name || activeCategory || 'exam'} tests...`}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setIsSearchFocused(false)}
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>close</span>
                </button>
              )}
            </div>

            <ThemeToggle size="md" />

            <div className="relative" ref={profileMenuRef}>
              <button
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className="w-10 h-10 bg-slate-100 dark:bg-[#1e2330] text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-full flex items-center justify-center font-bold text-sm hover:ring-2 hover:ring-blue-500/20 transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined">person</span>
              </button>

              {isProfileMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-[#252b3b] rounded-xl shadow-lg border border-slate-200 dark:border-slate-700/70 py-2 z-50">
                  <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-700/60">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{user?.name || 'Student'}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user?.email || 'student@example.com'}</p>
                  </div>
                  <button
                    onClick={async () => {
                      await logout();
                      navigate('/home');
                    }}
                    className="w-full px-4 py-2 text-left text-red-600 dark:text-rose-400 hover:bg-red-50 dark:hover:bg-rose-950/40 flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>logout</span>
                    <span className="text-sm font-semibold">Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Exam Category Switcher Ribbon */}
      <div className="md:hidden bg-white dark:bg-[#222736] border-b border-slate-200 dark:border-slate-700/60 pt-20 px-4 pb-2 space-y-2">
        <div className="flex gap-2 overflow-x-auto hide-scrollbar">
          {examCategoryTree.map(({ parent, children }) => {
            const isParentSelected = activeCategory.toUpperCase() === parent.exam_code.toUpperCase();
            const hasSelectedChild = children.some(
              (c) => c.exam_code.toUpperCase() === activeCategory.toUpperCase()
            );
            const isSelected = isParentSelected || hasSelectedChild;
            const count = getCategoryCount(parent.exam_code);
            return (
              <button
                key={parent.exam_code}
                onClick={() => handleSelectCategory(parent.exam_code)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${isSelected
                  ? 'bg-blue-900 dark:bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-[#1e2330] text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                  }`}
              >
                <span>{parent.exam_code}</span>
                {count > 0 && <span className="opacity-80 text-[10px]">({count})</span>}
              </button>
            );
          })}
        </div>

        {activeTreeGroup && activeTreeGroup.children.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto hide-scrollbar pt-1 border-t border-slate-100 dark:border-slate-700/50">
            <button
              onClick={() => handleSelectCategory(activeTreeGroup.parent.exam_code)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${activeCategory.toUpperCase() === activeTreeGroup.parent.exam_code.toUpperCase()
                ? 'bg-blue-100 dark:bg-blue-950/70 text-blue-900 dark:text-blue-300'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1e2330]'
                }`}
            >
              All {activeTreeGroup.parent.exam_code}
            </button>
            {activeTreeGroup.children.map((child) => {
              const isChildSelected = activeCategory.toUpperCase() === child.exam_code.toUpperCase();
              return (
                <button
                  key={child.exam_code}
                  onClick={() => handleSelectCategory(child.exam_code)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${isChildSelected
                    ? 'bg-blue-100 dark:bg-blue-950/70 text-blue-900 dark:text-blue-300'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1e2330]'
                    }`}
                >
                  {child.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <main className="pt-8 md:pt-24 pb-20 px-4 md:px-8 max-w-[1440px] mx-auto min-h-screen">
        {/* Tab Navigation (Full Mocks / Subject Tests / PYQs) & Referral Toggle */}
        <div className="mb-8 border-b border-slate-200 dark:border-slate-700/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-px">
            {/* Left: Tab options */}
            <div className="flex gap-6 sm:gap-8 overflow-x-auto hide-scrollbar -mb-px">
              {(['Full Mocks', 'Subject Tests', 'Previous Year Papers'] as const).map((tab) => {
                const count = exams.filter(e => {
                  if (hasReferral && activeView === 'teacher' && !isExamByReferredTeacher(e)) return false;
                  if (selectedTutor && !isExamByTutor(e, selectedTutor)) return false;
                  if (!matchesExamCategory(e, activeCategory, examTypes)) return false;
                  return getExamPaperType(e) === tab;
                }).length;

                return (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`pb-4 border-b-2 text-base md:text-lg flex items-center gap-2 font-semibold whitespace-nowrap cursor-pointer transition-colors ${activeTab === tab
                      ? 'border-blue-900 dark:border-blue-500 text-blue-900 dark:text-blue-400 font-bold'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-blue-900 dark:hover:text-blue-300'
                      }`}
                  >
                    <span>{tab}</span>
                    {count > 0 && (
                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${activeTab === tab
                        ? 'bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300'
                        : 'bg-slate-100 dark:bg-[#1e2330] text-slate-500 dark:text-slate-400'
                        }`}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Right: Referral Toggle Button (as in design image) */}
            {hasReferral && (
              <div className="pb-3 sm:pb-3 shrink-0 self-start sm:self-auto overflow-x-auto max-w-full hide-scrollbar">
                <div className="inline-flex items-center bg-slate-200/70 dark:bg-[#161a24] p-1 rounded-full border border-slate-300/70 dark:border-slate-700/60 shadow-xs">
                  <button
                    onClick={() => handleToggleView('teacher')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${activeView === 'teacher'
                        ? 'bg-white dark:bg-[#252b3b] text-blue-900 dark:text-blue-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                  >
                    <span className="material-symbols-outlined text-[17px]">person</span>
                    <span>{formattedTeacherName}'s Tests</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${activeView === 'teacher'
                        ? 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300'
                        : 'bg-slate-300/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}>
                      {teacherExamsCount}
                    </span>
                  </button>

                  <button
                    onClick={() => handleToggleView('all')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${activeView === 'all'
                        ? 'bg-white dark:bg-[#252b3b] text-blue-900 dark:text-blue-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                  >
                    <span className="material-symbols-outlined text-[17px]">grid_view</span>
                    <span>Explore All</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar Filters */}
          <aside className="w-full lg:w-64 flex-shrink-0 space-y-6">
            <div className="bg-white dark:bg-[#252b3b] border border-slate-200 dark:border-slate-700/70 p-5 rounded-2xl shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg text-slate-900 dark:text-slate-100 font-bold">Filters</h3>
                  <button
                    className="lg:hidden bg-slate-100 dark:bg-[#1e2330] hover:bg-slate-200 dark:hover:bg-slate-700 px-3 py-1 rounded-full text-xs text-blue-900 dark:text-blue-400 font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                    onClick={() => setIsFiltersOpen(!isFiltersOpen)}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>tune</span>
                    {isFiltersOpen ? 'Hide' : 'Show'}
                  </button>
                </div>
                <button
                  onClick={() => {
                    setStatusFilter('All Tests');
                    setSearchQuery('');
                    setSelectedSubjects([]);
                    handleSelectTutor(null);
                  }}
                  className="text-xs text-blue-700 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              </div>

              {/* Filter Groups */}
              <div className={`space-y-6 ${!isFiltersOpen ? 'hidden lg:block' : ''}`}>
                {/* Dynamic Subjects from Server-driven config */}
                <div>
                  <label className="block text-sm font-semibold mb-3 text-slate-900 dark:text-slate-200">
                    {currentExamType?.name || activeCategory.replace(/_/g, ' ')} Subjects
                  </label>
                  <div className="flex flex-row lg:flex-col gap-4 lg:gap-2 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0 hide-scrollbar">
                    {availableSubjects.map((subj) => (
                      <label key={subj} className="flex items-center gap-2 cursor-pointer group whitespace-nowrap">
                        <input
                          checked={selectedSubjects.includes(subj)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedSubjects([...selectedSubjects, subj]);
                            } else {
                              setSelectedSubjects(selectedSubjects.filter(s => s !== subj));
                            }
                          }}
                          className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 accent-blue-600 dark:accent-blue-500 dark:bg-[#1a1e29]"
                          type="checkbox"
                        />
                        <span className="text-sm text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-slate-100">{subj}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <hr className="border-slate-200 dark:border-slate-700/60 hidden lg:block" />

                {/* Status Radio Filters */}
                <div>
                  <label className="block text-sm font-semibold mb-3 text-slate-900 dark:text-slate-200">Attempt Status</label>
                  <div className="flex flex-row lg:flex-col gap-4 lg:gap-2 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0 hide-scrollbar">
                    {(['All Tests', 'In Progress', 'Attempted', 'Unattempted'] as const).map((status) => (
                      <label key={status} className="flex items-center gap-2 cursor-pointer group whitespace-nowrap">
                        <input
                          checked={statusFilter === status}
                          onChange={() => { setStatusFilter(status); setCurrentPage(1); }}
                          className="w-4 h-4 border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 accent-blue-600 dark:accent-blue-500 dark:bg-[#1a1e29]"
                          name="status"
                          type="radio"
                        />
                        <span className="text-sm text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-slate-100">{status}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Dynamically Extracted Educators / Tutors - zero hardcoded entries */}
                {availableTutors.length > 0 && (
                  <div>
                    <hr className="border-slate-200 dark:border-slate-700/60 hidden lg:block" />
                    <div className="flex items-center justify-between mb-3 mt-4">
                      <label className="block text-sm font-semibold text-slate-900 dark:text-slate-200">
                        Educators / Tutors
                      </label>
                      {selectedTutor && (
                        <button
                          onClick={() => handleSelectTutor(null)}
                          className="text-xs text-blue-700 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="flex flex-row lg:flex-col gap-4 lg:gap-2 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0 hide-scrollbar">
                      {availableTutors.map((tutor) => {
                        const isSelected = selectedTutor === tutor.id;
                        const tutorExamsCount = exams.filter(e => isExamByTutor(e, tutor.id) && matchesExamCategory(e, activeCategory, examTypes)).length;
                        return (
                          <label key={tutor.id} className="flex items-center justify-between gap-2 cursor-pointer group whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <input
                                type="radio"
                                name="tutor_filter"
                                checked={isSelected}
                                onChange={() => handleSelectTutor(isSelected ? null : tutor.id)}
                                onClick={() => {
                                  if (isSelected) handleSelectTutor(null);
                                }}
                                className="w-4 h-4 border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 accent-blue-600 dark:accent-blue-500 dark:bg-[#1a1e29]"
                              />
                              <span className={`text-sm group-hover:text-slate-900 dark:group-hover:text-slate-100 ${
                                isSelected ? 'font-bold text-blue-900 dark:text-blue-400' : 'text-slate-600 dark:text-slate-300'
                              }`}>
                                {tutor.name}
                              </span>
                            </div>
                            {tutorExamsCount > 0 && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-[#1e2330] text-slate-500 dark:text-slate-400 font-semibold">
                                {tutorExamsCount}
                              </span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </aside>

          {/* Test Grid Section */}
          <div className="flex-1 min-w-0">
            {/* Dynamic Promotional Banner: Switches between PromoBanner (Tutor) and DefaultBanner (ExamSimula) */}
            <div className="mb-6">
              {activeTutor ? (
                <PromoBanner bannerUrl={activeTutor.banner_url} tutorName={activeTutor.name} />
              ) : (
                <DefaultBanner activeCategory={activeCategory} categoryName={currentExamType?.name} />
              )}
            </div>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Showing <span className="font-bold text-slate-900 dark:text-slate-100">{filteredExams.length}</span> mock tests for <span className="font-bold text-blue-900 dark:text-blue-400">{currentExamType?.name || activeCategory}</span>
                {activeTutor && (
                  <span className="text-blue-700 dark:text-blue-400 font-semibold ml-1">
                    by {activeTutor.name}
                  </span>
                )}
              </p>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e: any) => setSortBy(e.target.value)}
                  className="bg-transparent border-none text-xs font-bold text-blue-900 dark:text-blue-400 focus:ring-0 cursor-pointer outline-none pl-1"
                >
                  <option value="Latest First" className="dark:bg-[#252b3b]">Latest First</option>
                  <option value="Title (A-Z)" className="dark:bg-[#252b3b]">Title (A - Z)</option>
                  <option value="Difficulty: High to Low" className="dark:bg-[#252b3b]">Difficulty: High to Low</option>
                  <option value="Difficulty: Low to High" className="dark:bg-[#252b3b]">Difficulty: Low to High</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center items-center py-20 min-h-[400px]">
                <div className="w-8 h-8 border-4 border-blue-900 dark:border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : paginatedExams.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 min-h-[400px] content-start">
                {paginatedExams.map((exam) => {
                  const meta = getExamMetadata(exam.title, exam.exam_code);
                  const totalQuestions = exam.total_questions || currentExamType?.total_questions || parseInt(meta.questions) || 75;
                  const durationSecs = exam.duration_seconds || currentExamType?.duration_seconds || 10800;
                  const matchedExamType =
                    examTypes.find(t => exam.exam_code && t.exam_code.toUpperCase() === exam.exam_code.toUpperCase()) ||
                    examTypes.find(t => t.exam_code.toUpperCase() === normalizeExamCategory(exam, examTypes).toUpperCase()) ||
                    currentExamType;
                  const posMarks = exam.positive_marks && exam.positive_marks > 0
                    ? exam.positive_marks
                    : (matchedExamType?.positive_marks && matchedExamType.positive_marks > 0 ? matchedExamType.positive_marks : 4);
                  const marks = Math.round(totalQuestions * posMarks * 100) / 100;
                  const cardBadgeLabel = exam.exam_code || normalizeExamCategory(exam, examTypes);

                  return (
                    <div key={`exam-${exam.paper_id}`} className="bg-white dark:bg-[#252b3b] border border-slate-200 dark:border-slate-700/70 rounded-2xl p-6 hover:shadow-md transition-all flex flex-col justify-between group">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border border-blue-100 dark:border-blue-500/30">
                            {cardBadgeLabel}
                          </span>
                          <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${exam.status.toLowerCase() === 'attempted'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                            : exam.status.toLowerCase() === 'in progress'
                              ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
                              : 'bg-slate-100 dark:bg-[#1e2330] text-slate-500 dark:text-slate-400'
                            }`}>
                            {exam.status}
                          </span>
                        </div>

                        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4 line-clamp-2 leading-snug group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                          {exam.title}
                        </h3>

                        <div className="grid grid-cols-2 gap-y-3 mb-6">
                          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                            <span className="material-symbols-outlined text-slate-400" style={{ fontSize: '18px' }}>schedule</span>
                            <span className="text-xs">{formatDurationFriendly(durationSecs)}</span>
                          </div>
                          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                            <span className="material-symbols-outlined text-slate-400" style={{ fontSize: '18px' }}>quiz</span>
                            <span className="text-xs">{totalQuestions} Qs</span>
                          </div>
                          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                            <span className="material-symbols-outlined text-slate-400" style={{ fontSize: '18px' }}>workspace_premium</span>
                            <span className="text-xs">{marks} Marks</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-between items-center mt-4 pt-4 border-t border-slate-200 dark:border-slate-700/60">
                        <div>
                          <span className="text-xs font-semibold text-slate-400 dark:text-slate-400">
                            {exam.status.toLowerCase() === 'attempted'
                              ? 'Completed'
                              : exam.status.toLowerCase() === 'in progress'
                                ? 'Ongoing'
                                : exam.is_purchased || exam.is_free
                                  ? 'Available'
                                  : `₹${((exam.price_paise || 4900) / 100).toFixed(0)}`}
                          </span>
                        </div>
                        {exam.status.toLowerCase() === 'attempted' ? (
                          <button
                            className="px-5 py-2 rounded-full text-xs font-bold transition-all shadow-sm cursor-pointer bg-blue-600 hover:bg-blue-700 text-white dark:bg-blue-600 dark:hover:bg-blue-700"
                            onClick={() => {
                              try {
                                onViewReport(exam.paper_id);
                              } catch (e: any) {
                                alert("Error in onViewReport: " + e.message);
                              }
                            }}
                          >
                            View Report
                          </button>
                        ) : exam.status.toLowerCase() === 'in progress' ? (
                          <button
                            className="px-5 py-2 rounded-full text-xs font-bold transition-all shadow-sm cursor-pointer bg-blue-900 hover:bg-blue-800 text-white dark:bg-blue-600 dark:hover:bg-blue-700"
                            onClick={() => onStartExam(exam.paper_id)}
                          >
                            Resume
                          </button>
                        ) : exam.is_purchased || exam.is_free ? (
                          <button
                            className="px-5 py-2 rounded-full text-xs font-bold transition-all shadow-sm cursor-pointer bg-blue-600 hover:bg-blue-700 text-white dark:bg-blue-600 dark:hover:bg-blue-700"
                            onClick={() => onStartExam(exam.paper_id)}
                          >
                            Start Now
                          </button>
                        ) : (
                          <button
                            disabled={isCheckingOut && activePaperId === exam.paper_id}
                            className="px-5 py-2 rounded-full text-xs font-bold transition-all shadow-sm cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-600 dark:hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1.5"
                            onClick={() => {
                              buyPaper({
                                paperId: exam.paper_id,
                                paperTitle: exam.title,
                                pricePaise: exam.price_paise || 4900,
                                referralCode: refCode || exam.referral_code
                              });
                            }}
                          >
                            <span className="material-symbols-outlined text-[16px]">shopping_cart</span>
                            <span>{isCheckingOut && activePaperId === exam.paper_id ? 'Opening...' : `Buy Paper (₹${((exam.price_paise || 4900) / 100).toFixed(0)})`}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-20 text-center bg-white dark:bg-[#252b3b] rounded-2xl border border-slate-200 dark:border-slate-700/70 p-8 shadow-sm">
                <div className="w-16 h-16 bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="material-symbols-outlined text-3xl">
                    {hasReferral && activeView === 'teacher' ? 'person_search' : 'menu_book'}
                  </span>
                </div>
                <h4 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-2">
                  {hasReferral && activeView === 'teacher'
                    ? `No ${activeCategory} Tests Found by ${formattedTeacherName}`
                    : `No ${activeCategory} Mock Tests Found`}
                </h4>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-6">
                  {hasReferral && activeView === 'teacher'
                    ? `There are currently no mock tests uploaded under ${activeCategory} by ${formattedTeacherName}. You can switch to explore all tests across the marketplace.`
                    : `There are currently no question papers matching your filters for ${currentExamType?.name || activeCategory}. Any newly uploaded papers will appear here automatically.`}
                </p>
                <div className="flex items-center justify-center gap-3">
                  {hasReferral && activeView === 'teacher' && (
                    <button
                      onClick={() => handleToggleView('all')}
                      className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 px-6 rounded-xl transition-all cursor-pointer shadow-sm flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>explore</span>
                      <span>Explore All Marketplace Tests</span>
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setStatusFilter('All Tests');
                      setSearchQuery('');
                      setSelectedSubjects([]);
                      handleSelectTutor(null);
                    }}
                    className="bg-slate-100 hover:bg-slate-200 dark:bg-[#1e2330] dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold py-2.5 px-6 rounded-xl transition-all cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              </div>
            )}

            {/* Pagination Controls */}
            {filteredExams.length > itemsPerPage && (
              <div className="mt-12 flex justify-center items-center gap-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="w-10 h-10 flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-[#1e2330] text-slate-600 dark:text-slate-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span className="material-symbols-outlined">chevron_left</span>
                </button>

                {Array.from({ length: totalPages }).map((_, idx) => {
                  const pageNumber = idx + 1;
                  if (
                    pageNumber === 1 ||
                    pageNumber === totalPages ||
                    (pageNumber >= currentPage - 1 && pageNumber <= currentPage + 1)
                  ) {
                    return (
                      <button
                        key={pageNumber}
                        onClick={() => setCurrentPage(pageNumber)}
                        className={`w-10 h-10 flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${currentPage === pageNumber
                          ? 'border-blue-600 bg-blue-600 text-white font-bold'
                          : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-[#1e2330] text-slate-700 dark:text-slate-300'
                          }`}
                      >
                        {pageNumber}
                      </button>
                    );
                  } else if (
                    pageNumber === currentPage - 2 ||
                    pageNumber === currentPage + 2
                  ) {
                    return <span key={pageNumber} className="text-slate-400 dark:text-slate-500">...</span>;
                  }
                  return null;
                })}

                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages}
                  className="w-10 h-10 flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-[#1e2330] text-slate-600 dark:text-slate-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span className="material-symbols-outlined">chevron_right</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-100 dark:bg-[#222736] border-t border-slate-200 dark:border-slate-700/60 mt-20 transition-colors duration-200">
        <div className="w-full py-12 px-4 md:px-8 flex flex-col md:flex-row justify-between items-start max-w-[1440px] mx-auto gap-8">
          <div className="max-w-sm">
            <span className="text-xl font-bold text-blue-900 dark:text-blue-400 flex items-center gap-2 mb-4">
              <ExamSimulaLogo size={28} />
              ExamSimula
            </span>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
              Empowering students with industry-standard mock examinations and real-time performance analytics across competitive exams.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-12">
            <div>
              <h5 className="text-sm font-semibold text-blue-900 dark:text-blue-400 mb-4">Exams</h5>
              <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
                {examTypes.map(t => (
                  <li key={t.exam_code}>
                    <button
                      onClick={() => {
                        handleSelectCategory(t.exam_code);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="hover:text-blue-900 dark:hover:text-blue-300 transition-colors cursor-pointer text-left"
                    >
                      {t.name || t.exam_code}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h5 className="text-sm font-semibold text-blue-900 dark:text-blue-400 mb-4">Support & Office</h5>
              <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
                <li><Link className="hover:text-blue-900 dark:hover:text-blue-300 transition-colors" to="/contact">Contact Support</Link></li>
                <li><Link className="hover:text-blue-900 dark:hover:text-blue-300 transition-colors" to="/contact">Bengaluru Office</Link></li>
                <li><Link className="hover:text-blue-900 dark:hover:text-blue-300 transition-colors" to="/legal">Compliance Desk</Link></li>
              </ul>
            </div>
            <div className="col-span-2 md:col-span-1">
              <h5 className="text-sm font-semibold text-blue-900 dark:text-blue-400 mb-4">Policies & Legal</h5>
              <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
                <li><Link className="hover:text-blue-900 dark:hover:text-blue-300 transition-colors" to="/terms">Terms of Use</Link></li>
                <li><Link className="hover:text-blue-900 dark:hover:text-blue-300 transition-colors" to="/privacy">Privacy Policy</Link></li>
                <li><Link className="hover:text-blue-900 dark:hover:text-blue-300 transition-colors" to="/refund-policy">Cancellation & Refund</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-6 border-t border-slate-200 dark:border-slate-700/60 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">&copy; {new Date().getFullYear()} ExamSimula. All rights reserved.</p>
          <div className="flex items-center gap-6 text-xs text-slate-500 dark:text-slate-400">
            <Link to="/terms" className="hover:underline">Terms</Link>
            <Link to="/privacy" className="hover:underline">Privacy</Link>
            <Link to="/refund-policy" className="hover:underline">Refund Policy</Link>
            <Link to="/contact" className="hover:underline">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export const PapersPage = ExamsListScreen;
