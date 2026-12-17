'use client';

import React, { useState, useMemo } from 'react';
import { Lesson, Difficulty } from '@/data/types';

interface CurriculumViewProps {
  lessons: Lesson[];
  activeLessonId: string;
  completedLessons: Record<string, boolean>;
  onSelectLesson: (id: string) => void;
}

export function CurriculumView({
  lessons,
  activeLessonId,
  completedLessons,
  onSelectLesson,
}: CurriculumViewProps) {
  const [filterDiff, setFilterDiff] = useState<'ALL' | Difficulty>('ALL');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return lessons.filter((l) => {
      if (filterDiff !== 'ALL' && l.difficulty !== filterDiff) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          l.title.toLowerCase().includes(q) ||
          l.subtitle.toLowerCase().includes(q) ||
          l.conceptsUsed.some((c) => c.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [lessons, filterDiff, search]);

  const completedCount = Object.values(completedLessons).filter(Boolean).length;

  return (
    <section className="max-w-[1140px] mx-auto space-y-6 pb-16">
      <div className="border-b border-[var(--hairline)] pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono-tech text-[11px] uppercase tracking-[1.1px] text-[var(--primary)] font-bold">
            DISTRIBUTED SYSTEMS & INFRASTRUCTURE TRACK · 100% FREE
          </p>
          <h1 className="mt-1 font-display text-[44px] sm:text-[54px] leading-[1.06] tracking-[-1.4px] text-[var(--ink)]">
            Complete System Design Curriculum
          </h1>
          <p className="mt-2 font-serif-body text-[18px] text-[var(--body)] max-w-2xl">
            Every problem below includes all 9 sections—requirements, estimates, progressive HLD boards, unlocked deep dives, interactive simulators, level rubrics, and self-test quizzes.
          </p>
        </div>
        <div className="font-mono-tech text-[12px] font-bold uppercase text-[var(--ink)] tabular-nums shrink-0">
          PROGRESS: {completedCount} / {lessons.length} COMPLETED
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {(['ALL', 'Easy', 'Medium', 'Hard'] as const).map((diff) => (
            <button
              key={diff}
              type="button"
              onClick={() => setFilterDiff(diff)}
              className={`px-3 py-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                filterDiff === diff ? 'btn-bevel-dark' : 'btn-bevel-light'
              }`}
            >
              {diff.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label htmlFor="curriculum-search" className="font-mono-tech text-[11px] uppercase text-[var(--muted)] shrink-0">
            SEARCH:
          </label>
          <input
            id="curriculum-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Kafka, quorum, fencing..."
            className="px-3 py-1.5 border border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink)] font-mono-tech text-[12px] rounded-[2px] w-full sm:w-60"
          />
        </div>
      </div>

      {/* Lesson Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((l) => {
          const isActive = l.id === activeLessonId;
          const isDone = !!completedLessons[l.id];

          return (
            <button
              key={l.id}
              type="button"
              onClick={() => onSelectLesson(l.id)}
              className={`text-left p-5 cursor-pointer flex flex-col justify-between transition-colors ${
                isActive ? 'task-card-active' : 'task-card hover:bg-[var(--canvas)]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px] uppercase tracking-[0.8px] text-[var(--muted)]">
                  <span>
                    {l.number} · {l.difficulty.toUpperCase()} · {l.readTime.toUpperCase()}
                  </span>
                  <span className={isDone ? 'text-[var(--link)] font-bold' : 'text-[var(--primary)] font-bold'}>
                    {isDone ? '✓ COMPLETED' : '9/9 SECTIONS FREE'}
                  </span>
                </div>
                <h2 className="mt-2 font-serif-body text-[22px] font-bold text-[var(--ink)] leading-snug">
                  {l.title}
                </h2>
                <p className="mt-1.5 font-serif-body text-[15px] leading-[1.55] text-[var(--body)]">
                  {l.subtitle}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[var(--hairline-soft)] flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-tech text-[10px] uppercase text-[var(--body)] leading-relaxed">
                  {l.conceptsUsed.slice(0, 3).join(' · ')}
                </span>
                <span className="font-mono-tech text-[11px] font-bold text-[var(--link)] shrink-0">
                  OPEN LESSON →
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
