import type { ChapterItem, ConceptItem, SubtopicItem, TopicItem, TaxonomyFacets, CanonicalQuestion } from '../types/content';

export const EMPTY_TAXONOMY_FACETS: TaxonomyFacets = {
  exams: [],
  years: [],
  tiers: [],
  shifts: [],
  difficulties: [],
  counts: {
    chapters: 0,
    topics: 0,
    subtopics: 0,
    concepts: 0,
    formulas: 0,
    rules: 0,
    tricks: 0,
    solvedExamples: 0,
    totalCanonicalQuestions: 0,
    readyQuestions: 0,
    reviewRequiredQuestions: 0,
    ineligibleQuestions: 0,
  },
};

export function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export function looksLikeHtmlPayload(text: string): boolean {
  if (!text || typeof text !== 'string') return false;
  const trimmed = text.trim().toLowerCase();
  return (
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<html') ||
    trimmed.startsWith('<head') ||
    trimmed.startsWith('<body') ||
    trimmed.includes('</html>')
  );
}

export function normalizeTaxonomyFacets(raw: unknown): TaxonomyFacets {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...EMPTY_TAXONOMY_FACETS, counts: { ...EMPTY_TAXONOMY_FACETS.counts } };
  }
  const obj = raw as Partial<TaxonomyFacets>;
  return {
    exams: asArray(obj.exams),
    years: asArray(obj.years),
    tiers: asArray(obj.tiers),
    shifts: asArray(obj.shifts),
    difficulties: asArray(obj.difficulties),
    counts: { ...EMPTY_TAXONOMY_FACETS.counts, ...(obj.counts ?? {}) },
  };
}

export function normalizeTaxonomyPayload(raw: unknown): {
  chapters: ChapterItem[];
  topics: TopicItem[];
  subtopics: SubtopicItem[];
  concepts: ConceptItem[];
  facets: TaxonomyFacets;
} | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.chapters) && !Array.isArray(obj.concepts)) return null;
  return {
    chapters: asArray<ChapterItem>(obj.chapters),
    topics: asArray<TopicItem>(obj.topics),
    subtopics: asArray<SubtopicItem>(obj.subtopics),
    concepts: asArray<ConceptItem>(obj.concepts),
    facets: normalizeTaxonomyFacets(obj.facets),
  };
}

export function normalizeItemsListResponse<T>(raw: unknown): {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
} | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const items = asArray<T>(obj.items);
  return {
    items,
    total: typeof obj.total === 'number' ? obj.total : items.length,
    page: typeof obj.page === 'number' ? obj.page : 1,
    limit: typeof obj.limit === 'number' ? obj.limit : 20,
    totalPages: typeof obj.totalPages === 'number' ? obj.totalPages : 1,
  };
}

export function normalizeAllocatedResponse(raw: unknown): {
  allocated: CanonicalQuestion[];
  availableRemainingCount: number;
  totalMatchingPoolCount: number;
  excludedCompletedCount: number;
} | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  return {
    allocated: asArray<CanonicalQuestion>(obj.allocated),
    availableRemainingCount: typeof obj.availableRemainingCount === 'number' ? obj.availableRemainingCount : 0,
    totalMatchingPoolCount: typeof obj.totalMatchingPoolCount === 'number' ? obj.totalMatchingPoolCount : 0,
    excludedCompletedCount: typeof obj.excludedCompletedCount === 'number' ? obj.excludedCompletedCount : 0,
  };
}
