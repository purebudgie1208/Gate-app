import { describe, it, expect } from 'vitest';
import { GATE2027_SYLLABUS, TOTAL_GATE_HOURS } from '../core/data/gate2027Syllabus';

describe('GATE 2027 CS Syllabus Data', () => {
  it('has exactly 11 subjects (10 CS sections + General Aptitude)', () => {
    expect(GATE2027_SYLLABUS).toHaveLength(11);
  });

  it('total calibrated hours sum to 932', () => {
    // EM 80 + DL 76 + COA 74 + PDS 154 + Algo 96 + TOC 86 + CD 50 + OS 68 + DBMS 110 + CN 86 + GA 52
    expect(TOTAL_GATE_HOURS).toBe(932);
  });

  it('each subject has the correct user-calibrated hours', () => {
    const expected: Record<string, number> = {
      em: 80,
      dl: 76,
      coa: 74,
      pds: 154,
      algo: 96,
      toc: 86,
      cd: 50,
      os: 68,
      dbms: 110,
      cn: 86,
      ga: 52,
    };
    for (const subject of GATE2027_SYLLABUS) {
      expect(subject.estimatedTotalHours).toBe(expected[subject.id]);
    }
  });

  it('all subjects have at least 5 topics', () => {
    for (const subject of GATE2027_SYLLABUS) {
      expect(subject.topics.length).toBeGreaterThanOrEqual(5);
    }
  });

  it('all topic IDs within a subject are unique', () => {
    for (const subject of GATE2027_SYLLABUS) {
      const ids = subject.topics.map((t) => t.id);
      const unique = new Set(ids);
      expect(unique.size).toBe(ids.length);
    }
  });

  it('all subjects have non-empty shortCode and sectionNumber', () => {
    for (const subject of GATE2027_SYLLABUS) {
      expect(subject.shortCode.length).toBeGreaterThan(0);
      expect(subject.sectionNumber.length).toBeGreaterThan(0);
    }
  });

  it('PDS has the highest hours (154h)', () => {
    const pds = GATE2027_SYLLABUS.find((s) => s.id === 'pds');
    expect(pds?.estimatedTotalHours).toBe(154);
    const maxHours = Math.max(...GATE2027_SYLLABUS.map((s) => s.estimatedTotalHours));
    expect(pds?.estimatedTotalHours).toBe(maxHours);
  });

  it('CD has the lowest hours (50h)', () => {
    const cd = GATE2027_SYLLABUS.find((s) => s.id === 'cd');
    expect(cd?.estimatedTotalHours).toBe(50);
    const minHours = Math.min(...GATE2027_SYLLABUS.map((s) => s.estimatedTotalHours));
    expect(cd?.estimatedTotalHours).toBe(minHours);
  });

  it('DBMS and GA have correct hours', () => {
    const dbms = GATE2027_SYLLABUS.find((s) => s.id === 'dbms');
    const ga = GATE2027_SYLLABUS.find((s) => s.id === 'ga');
    expect(dbms?.estimatedTotalHours).toBe(110);
    expect(ga?.estimatedTotalHours).toBe(52);
  });

  it('topics include key GATE concepts', () => {
    const allTopicNames = GATE2027_SYLLABUS.flatMap((s) => s.topics.map((t) => t.name.toLowerCase()));
    const mustContain = [
      'pipelining',
      'b-trees',
      'pumping lemma',
      'cidr',
      'dynamic programming',
      'normalization',
    ];
    for (const keyword of mustContain) {
      const found = allTopicNames.some((name) => name.includes(keyword.toLowerCase()));
      expect(found, `Topic containing "${keyword}" not found in syllabus`).toBe(true);
    }
  });

  it('topics have subCategory fields for grouping', () => {
    for (const subject of GATE2027_SYLLABUS) {
      const withCategory = subject.topics.filter((t) => t.subCategory);
      // At least 70% of topics should have a subCategory
      expect(withCategory.length / subject.topics.length).toBeGreaterThan(0.7);
    }
  });

  it('calculateSyllabusStats accurately computes total, completed, and remaining hours', async () => {
    const { calculateSyllabusStats } = await import('../store/subjectStore');
    const mockProgress = {
      pds: {
        subjectId: 'pds',
        coverage: 50, // 50% of 154h = 77h
        pyqProgress: 20,
        revisionStatus: 'IN_PROGRESS' as const,
        topicProgress: {},
        useManualOverride: true,
      },
    };

    const stats = calculateSyllabusStats(GATE2027_SYLLABUS, mockProgress);
    expect(stats.totalHours).toBe(932);
    expect(stats.completedHours).toBe(77);
    expect(stats.remainingHours).toBe(932 - 77);
  });
});

