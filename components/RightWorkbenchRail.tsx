'use client';

import React from 'react';
import { Lesson } from '@/data/types';

interface RightWorkbenchRailProps {
  lessons: Lesson[];
  activeLesson: Lesson;
  onSelectLesson: (lessonId: string) => void;
  completedLessons: Record<string, boolean>;
  quizAnswers: Record<string, number>;
  darkMode: boolean;
  onJumpToSection: (sectionId: string) => void;
}

const CHAPTERS = [
  { id: 'sec-1', num: '01', title: 'Understand the Problem', tag: 'FOUNDATION', desc: 'FRs, NFRs, scope boundaries & latency vs durability' },
  { id: 'sec-2', num: '02', title: 'The Set Up & Math', tag: 'ENTITIES', desc: 'Core entities, binary APIs & live capacity math' },
  { id: 'sec-3', num: '03', title: 'High-Level Design', tag: 'PROGRESSIVE', desc: 'Step-by-step architecture boards from 0 to 1' },
  { id: 'sec-4', num: '04', title: 'Deep Dives (Unlocked)', tag: 'SIMULATORS', desc: 'Disk I/O, ISR, consensus, rebalancing & failure modes' },
  { id: 'sec-5', num: '05', title: 'The Final Design', tag: 'STACK', desc: 'End-to-end production board & system stack' },
  { id: 'sec-6', num: '06', title: 'Rubric by Level', tag: 'L4 → L6+', desc: 'What interviewers look for at Mid, Senior & Staff' },
  { id: 'sec-7', num: '07', title: 'Follow-Up Questions', tag: 'CURVEBALLS', desc: 'Hot keys, multi-region & architectural alternatives' },
  { id: 'sec-8', num: '08', title: 'How to Say It', tag: '45M SCRIPT', desc: 'Exact interview pacing & 10-point whiteboard list' },
  { id: 'sec-9', num: '09', title: 'Test Yourself', tag: '#QUIZ', desc: 'Interactive scenario checks with explanations' },
];

export function RightWorkbenchRail({
  lessons,
  activeLesson,
  onSelectLesson,
  completedLessons,
  quizAnswers,
  darkMode,
  onJumpToSection,
}: RightWorkbenchRailProps) {
  const totalCompleted = Object.values(completedLessons).filter(Boolean).length;
  const questions = activeLesson.section9.questions;
  const answeredCount = questions.filter((q) => quizAnswers[q.id] !== undefined).length;
  const rightCount = questions.filter((q) => quizAnswers[q.id] === q.correctIndex).length;

  return (
    <aside
      aria-label="Lesson navigation and live workbench metrics"
      className="w-full lg:w-[360px] shrink-0 lg:border-l border-[var(--hairline)] lg:pl-6 space-y-6"
    >
      {/* Workbench Status Box */}
      <div className="border border-[var(--hairline)] bg-[var(--canvas)] p-3 rounded-[4px]">
        <div className="font-mono-tech text-[11px] font-bold uppercase tracking-[1px] text-[var(--ink)] flex items-center gap-2">
          <span className="inline-block w-2 h-2 bg-[var(--primary)]" aria-hidden="true" />
          OPEN ATLAS · WORKBENCH LIVE
        </div>
        <div className="mt-1 font-mono-tech text-[10px] uppercase tracking-[0.8px] text-[var(--muted)]">
          ALL 9 SECTIONS UNLOCKED · {darkMode ? 'DARK' : 'WHITE'} PAPER MODE
        </div>
      </div>

      {/* Problem Switcher */}
      <div>
        <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-1.5 mb-3">
          <h3 className="font-serif-body text-[18px] font-bold text-[var(--ink)]">Distributed Systems</h3>
          <span className="font-mono-tech text-[10px] uppercase text-[var(--muted)] tabular-nums">
            {totalCompleted}/{lessons.length} DONE
          </span>
        </div>
        <div className="space-y-2">
          {lessons.map((l) => {
            const isActive = l.id === activeLesson.id;
            const isDone = !!completedLessons[l.id];
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => onSelectLesson(l.id)}
                className={`w-full text-left p-2.5 cursor-pointer transition-colors ${
                  isActive ? 'task-card-active' : 'task-card hover:bg-[var(--canvas)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-serif-body text-[15px] font-bold text-[var(--ink)] leading-snug">
                    {l.number}. {l.shortTitle}
                  </span>
                  <span
                    className={`font-mono-tech text-[10px] font-bold uppercase shrink-0 ${
                      isDone ? 'text-[var(--link)]' : isActive ? 'text-[var(--primary)]' : 'text-[var(--muted)]'
                    }`}
                  >
                    {isDone ? 'DONE' : isActive ? 'OPEN' : l.difficulty.toUpperCase()}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chapters Index */}
      <div>
        <div className="border-b border-[var(--hairline)] pb-1.5 mb-3">
          <h3 className="font-serif-body text-[18px] font-bold text-[var(--ink)]">Chapters</h3>
        </div>
        <div className="space-y-2">
          {CHAPTERS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => onJumpToSection(ch.id)}
              className="w-full text-left task-card p-3 cursor-pointer hover:bg-[var(--canvas)] transition-colors"
            >
              <div className="font-serif-body text-[15px] font-bold text-[var(--ink)]">{ch.title}</div>
              <p className="mt-0.5 font-serif-body text-[13px] text-[var(--body)] leading-snug">
                – {ch.desc}
              </p>
              <div className="mt-2 flex items-center justify-between">
                <span className="px-1.5 py-0.5 bg-[var(--surface-chip)] border border-[var(--hairline-soft)] font-mono-tech text-[10px] uppercase text-[var(--body)] rounded-[2px]">
                  {ch.tag}
                </span>
                <span className="font-mono-tech text-[10px] uppercase text-[var(--muted)]">
                  {ch.num} / SECTION
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Live Metrics Table */}
      <div>
        <div className="border-b border-[var(--hairline)] pb-1.5 mb-2">
          <h3 className="font-serif-body text-[18px] font-bold text-[var(--ink)]">Study Telemetry</h3>
        </div>
        <div className="divide-y divide-[var(--hairline-soft)] border-b border-[var(--hairline)]">
          <div className="py-2 flex items-center justify-between text-[13px]">
            <span className="font-serif-body text-[var(--body)]">Active Lesson</span>
            <span className="font-mono-tech text-[11px] font-bold text-[var(--ink)]">{activeLesson.number} / 06</span>
          </div>
          <div className="py-2 flex items-center justify-between text-[13px]">
            <span className="font-serif-body text-[var(--body)]">Quiz Score</span>
            <span className="font-mono-tech text-[11px] font-bold text-[var(--primary)] tabular-nums">
              {rightCount} / {questions.length} ({answeredCount} answered)
            </span>
          </div>
          <div className="py-2 flex items-center justify-between text-[13px]">
            <span className="font-serif-body text-[var(--body)]">Curriculum Progress</span>
            <span className="font-mono-tech text-[11px] font-bold text-[var(--ink)] tabular-nums">
              {totalCompleted} / {lessons.length} complete
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
