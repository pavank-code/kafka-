'use client';

import React, { useState, useEffect } from 'react';
import { ALL_LESSONS, LESSON_MAP } from '@/data';
import { TopHeader } from '@/components/TopHeader';
import { LessonArticle } from '@/components/LessonArticle';
import { RightWorkbenchRail } from '@/components/RightWorkbenchRail';
import { CurriculumView } from '@/components/CurriculumModal';

const STORAGE_COMPLETED_KEY = 'open-atlas-completed-v1';
const STORAGE_QUIZ_KEY = 'open-atlas-quiz-v1';
const STORAGE_THEME_KEY = 'open-atlas-theme-v1';

export default function HomePage() {
  const [activeLessonId, setActiveLessonId] = useState<string>('kafka');
  const [showCurriculum, setShowCurriculum] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [completedLessons, setCompletedLessons] = useState<Record<string, boolean>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  // Hydrate persisted state from localStorage safely after mount
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const savedCompleted = localStorage.getItem(STORAGE_COMPLETED_KEY);
        if (savedCompleted) setCompletedLessons(JSON.parse(savedCompleted));

        const savedQuiz = localStorage.getItem(STORAGE_QUIZ_KEY);
        if (savedQuiz) setQuizAnswers(JSON.parse(savedQuiz));

        const savedTheme = localStorage.getItem(STORAGE_THEME_KEY);
        if (savedTheme === 'dark') {
          setDarkMode(true);
          document.documentElement.classList.add('dark');
        }
      } catch {
        // Ignore storage failures
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        localStorage.setItem(STORAGE_THEME_KEY, 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem(STORAGE_THEME_KEY, 'light');
      }
      return next;
    });
  };

  const handleSelectLesson = (lessonId: string) => {
    if (!LESSON_MAP[lessonId]) return;
    setActiveLessonId(lessonId);
    setShowCurriculum(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToSection = (sectionId: string) => {
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleToggleComplete = () => {
    setCompletedLessons((prev) => {
      const next = { ...prev, [activeLessonId]: !prev[activeLessonId] };
      try {
        localStorage.setItem(STORAGE_COMPLETED_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleSelectQuizOption = (questionId: string, optionIndex: number) => {
    setQuizAnswers((prev) => {
      const next = { ...prev, [questionId]: optionIndex };
      try {
        localStorage.setItem(STORAGE_QUIZ_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleResetQuiz = () => {
    const activeLesson = LESSON_MAP[activeLessonId] ?? ALL_LESSONS[0];
    setQuizAnswers((prev) => {
      const next = { ...prev };
      for (const q of activeLesson.section9.questions) {
        delete next[q.id];
      }
      try {
        localStorage.setItem(STORAGE_QUIZ_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const activeIdx = ALL_LESSONS.findIndex((l) => l.id === activeLessonId);
  const activeLesson = ALL_LESSONS[activeIdx >= 0 ? activeIdx : 0];
  const prevLesson = activeIdx > 0 ? ALL_LESSONS[activeIdx - 1] : undefined;
  const nextLesson = activeIdx < ALL_LESSONS.length - 1 ? ALL_LESSONS[activeIdx + 1] : undefined;

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] flex flex-col">
      <TopHeader
        darkMode={darkMode}
        onToggleDarkMode={toggleDarkMode}
        showCurriculum={showCurriculum}
        onToggleCurriculum={() => {
          setShowCurriculum((v) => !v);
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        onJumpToSection={handleJumpToSection}
      />

      <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 lg:px-8 pt-8 pb-12">
        {showCurriculum ? (
          <CurriculumView
            lessons={ALL_LESSONS}
            activeLessonId={activeLesson.id}
            completedLessons={completedLessons}
            onSelectLesson={handleSelectLesson}
          />
        ) : (
          <div className="flex flex-col lg:flex-row items-start gap-8 lg:gap-10">
            <LessonArticle
              lesson={activeLesson}
              isCompleted={!!completedLessons[activeLesson.id]}
              onToggleComplete={handleToggleComplete}
              quizAnswers={quizAnswers}
              onSelectQuizOption={handleSelectQuizOption}
              onResetQuiz={handleResetQuiz}
              prevLesson={prevLesson}
              nextLesson={nextLesson}
              onSelectLesson={handleSelectLesson}
            />
            <div className="w-full lg:w-[360px] lg:sticky lg:top-[112px] shrink-0">
              <RightWorkbenchRail
                lessons={ALL_LESSONS}
                activeLesson={activeLesson}
                onSelectLesson={handleSelectLesson}
                completedLessons={completedLessons}
                quizAnswers={quizAnswers}
                darkMode={darkMode}
                onJumpToSection={handleJumpToSection}
              />
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-[var(--hairline)] bg-[var(--canvas-soft)] px-4 lg:px-8 py-6">
        <div className="max-w-[1220px] mx-auto flex flex-wrap items-center justify-between gap-4 font-mono-tech text-[11px] uppercase tracking-[0.8px] text-[var(--muted)]">
          <span>OPEN ATLAS · FREE DISTRIBUTED SYSTEMS CURRICULUM FOR STUDENTS</span>
          <span>6 COMPLETE 9-SECTION GUIDES · ZERO PAYWALLS</span>
        </div>
      </footer>
    </div>
  );
}
